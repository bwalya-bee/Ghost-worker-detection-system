"""
Ghost Worker Detection System - FastAPI Backend
Main application with all API endpoints
"""

from fastapi import FastAPI, Depends, HTTPException, status, BackgroundTasks, UploadFile, File
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session
from datetime import datetime, timedelta
from typing import List, Optional
from jose import JWTError, jwt
from passlib.context import CryptContext
import pandas as pd
import io
import csv
import json
import redis

from models import (
    Base, User, Employee, Department, BiometricLog, ActivityLog, 
    GeolocationLog, Flag, Comment, AuditLog, Dispute, SystemConfig, 
    APIHeartbeat, UserRole, GhostStatus, get_engine, get_session
)
from ai_model import get_ghost_model, GhostDetectionModel

# Initialize FastAPI app
app = FastAPI(
    title="Ghost Worker Detection System",
    description="Enterprise AI-powered monitoring system for identifying ghost workers",
    version="1.0.0"
)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Configure for production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Security
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
security = HTTPBearer()
SECRET_KEY = "your-secret-key-change-in-production"
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 60 * 24  # 24 hours

# Redis connection
redis_client = redis.Redis(host='localhost', port=6379, db=0, decode_responses=True)

# Dependency to get DB session
def get_db():
    db = get_session()
    try:
        yield db
    finally:
        db.close()

# ==================== AUTHENTICATION ====================

def create_access_token(data: dict, expires_delta: Optional[timedelta] = None):
    to_encode = data.copy()
    expire = datetime.utcnow() + (expires_delta or timedelta(minutes=15))
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)

def verify_token(credentials: HTTPAuthorizationCredentials = Depends(security)):
    token = credentials.credentials
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        user_id = payload.get("sub")
        if user_id is None:
            raise HTTPException(status_code=401, detail="Invalid token")
        return int(user_id)
    except JWTError:
        raise HTTPException(status_code=401, detail="Invalid token")

def get_current_user(user_id: int = Depends(verify_token), db: Session = Depends(get_db)):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user

def require_role(role: UserRole):
    def role_checker(current_user: User = Depends(get_current_user)):
        if current_user.role != role and current_user.role != UserRole.SUPER_ADMIN:
            raise HTTPException(status_code=403, detail="Insufficient permissions")
        return current_user
    return role_checker

# ==================== INITIALIZATION ====================

@app.on_event("startup")
def startup_event():
    # Create tables
    engine = get_engine()
    Base.metadata.create_all(bind=engine)
    
    # Initialize default config if not exists
    db = get_session()
    config = db.query(SystemConfig).first()
    if not config:
        config = SystemConfig()
        db.add(config)
        db.commit()
    
    # Initialize API heartbeats
    for api_name in ['biometrics', 'geolocation', 'activity']:
        heartbeat = db.query(APIHeartbeat).filter(APIHeartbeat.api_name == api_name).first()
        if not heartbeat:
            heartbeat = APIHeartbeat(
                api_name=api_name,
                last_heartbeat=datetime.utcnow(),
                status='online'
            )
            db.add(heartbeat)
    
    db.commit()
    db.close()

# ==================== AUTH ENDPOINTS ====================

@app.post("/api/auth/login")
def login(credentials: dict, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == credentials.get("email")).first()
    if not user or not pwd_context.verify(credentials.get("password"), user.hashed_password):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    token = create_access_token(
        {"sub": str(user.id), "role": user.role.value},
        expires_delta=timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    )
    
    return {
        "access_token": token,
        "token_type": "bearer",
        "user": {
            "id": user.id,
            "email": user.email,
            "full_name": user.full_name,
            "role": user.role.value,
            "department_id": user.department_id,
            "profile_picture": user.profile_picture
        }
    }

@app.get("/api/auth/me")
def get_me(current_user: User = Depends(get_current_user)):
    return {
        "id": current_user.id,
        "email": current_user.email,
        "full_name": current_user.full_name,
        "role": current_user.role.value,
        "department_id": current_user.department_id,
        "profile_picture": current_user.profile_picture
    }

# ==================== DASHBOARD ENDPOINTS ====================

@app.get("/api/dashboard/stats")
def get_dashboard_stats(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get dashboard statistics"""
    query = db.query(Employee)
    
    # Managers only see their department
    if current_user.role == UserRole.MANAGER:
        query = query.filter(Employee.department_id == current_user.department_id)
    
    total = query.count()
    potential = query.filter(Employee.ghost_status == GhostStatus.POTENTIAL_GHOST).count()
    flagged = query.filter(Employee.ghost_status == GhostStatus.FLAGGED_GHOST).count()
    
    # Get stale data status
    heartbeats = db.query(APIHeartbeat).all()
    stale_apis = []
    for hb in heartbeats:
        hours_since = (datetime.utcnow() - hb.last_heartbeat).total_seconds() / 3600
        if hours_since > 6:
            stale_apis.append({
                'api': hb.api_name,
                'hours_since': round(hours_since, 1)
            })
    
    return {
        "total_employees": total,
        "potential_ghosts": potential,
        "flagged_ghosts": flagged,
        "data_stale": len(stale_apis) > 0,
        "stale_apis": stale_apis,
        "last_updated": datetime.utcnow().isoformat()
    }

@app.get("/api/dashboard/chart-data")
def get_chart_data(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get data for dashboard charts"""
    query = db.query(Employee)
    
    if current_user.role == UserRole.MANAGER:
        query = query.filter(Employee.department_id == current_user.department_id)
    
    employees = query.all()
    
    # Ghost Index distribution
    gi_ranges = {"0.0-0.2": 0, "0.2-0.4": 0, "0.4-0.6": 0, "0.6-0.8": 0, "0.8-1.0": 0}
    for emp in employees:
        gi = emp.ghost_index
        if gi < 0.2:
            gi_ranges["0.0-0.2"] += 1
        elif gi < 0.4:
            gi_ranges["0.2-0.4"] += 1
        elif gi < 0.6:
            gi_ranges["0.4-0.6"] += 1
        elif gi < 0.8:
            gi_ranges["0.6-0.8"] += 1
        else:
            gi_ranges["0.8-1.0"] += 1
    
    # Department breakdown
    dept_data = {}
    for emp in employees:
        dept_name = emp.department.name if emp.department else "Unassigned"
        if dept_name not in dept_data:
            dept_data[dept_name] = {"total": 0, "potential": 0, "flagged": 0}
        dept_data[dept_name]["total"] += 1
        if emp.ghost_status == GhostStatus.POTENTIAL_GHOST:
            dept_data[dept_name]["potential"] += 1
        elif emp.ghost_status == GhostStatus.FLAGGED_GHOST:
            dept_data[dept_name]["flagged"] += 1
    
    return {
        "ghost_index_distribution": gi_ranges,
        "department_breakdown": dept_data,
        "trend_data": []  # Would be populated with historical data
    }

# ==================== EMPLOYEE ENDPOINTS ====================

@app.get("/api/employees")
def list_employees(
    status: Optional[str] = None,
    department_id: Optional[int] = None,
    search: Optional[str] = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """List employees with filters"""
    query = db.query(Employee).join(User)
    
    # Role-based filtering
    if current_user.role == UserRole.MANAGER:
        query = query.filter(Employee.department_id == current_user.department_id)
    elif current_user.role == UserRole.EMPLOYEE:
        query = query.filter(Employee.user_id == current_user.id)
    
    # Apply filters
    if status:
        query = query.filter(Employee.ghost_status == GhostStatus(status))
    if department_id and current_user.role != UserRole.EMPLOYEE:
        query = query.filter(Employee.department_id == department_id)
    if search:
        query = query.filter(User.full_name.ilike(f"%{search}%"))
    
    employees = query.all()
    
    return [{
        "id": emp.id,
        "employee_id": emp.employee_id,
        "full_name": emp.user.full_name if emp.user else None,
        "department": emp.department.name if emp.department else None,
        "job_title": emp.job_title,
        "ghost_index": emp.ghost_index,
        "ghost_status": emp.ghost_status.value,
        "confidence_score": emp.confidence_score,
        "last_evaluated": emp.last_evaluated.isoformat() if emp.last_evaluated else None
    } for emp in employees]

@app.get("/api/employees/{employee_id}")
def get_employee_detail(
    employee_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get detailed employee information"""
    emp = db.query(Employee).filter(Employee.id == employee_id).first()
    if not emp:
        raise HTTPException(status_code=404, detail="Employee not found")
    
    # Check permissions
    if current_user.role == UserRole.EMPLOYEE and emp.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="Cannot view other employees")
    if current_user.role == UserRole.MANAGER and emp.department_id != current_user.department_id:
        raise HTTPException(status_code=403, detail="Cannot view employees from other departments")
    
    # Get recent logs
    recent_biometric = db.query(BiometricLog).filter(
        BiometricLog.employee_id == employee_id
    ).order_by(BiometricLog.timestamp.desc()).limit(10).all()
    
    recent_activity = db.query(ActivityLog).filter(
        ActivityLog.employee_id == employee_id
    ).order_by(ActivityLog.timestamp.desc()).limit(10).all()
    
    recent_geolocation = db.query(GeolocationLog).filter(
        GeolocationLog.employee_id == employee_id
    ).order_by(GeolocationLog.timestamp.desc()).limit(10).all()
    
    # Get flags
    flags = db.query(Flag).filter(Flag.employee_id == employee_id).order_by(Flag.flagged_at.desc()).all()
    
    # Get comments
    comments = db.query(Comment).filter(
        Comment.employee_id == employee_id
    ).order_by(Comment.created_at.desc()).all()
    
    return {
        "id": emp.id,
        "employee_id": emp.employee_id,
        "full_name": emp.user.full_name if emp.user else None,
        "email": emp.user.email if emp.user else None,
        "profile_picture": emp.user.profile_picture if emp.user else None,
        "department": emp.department.name if emp.department else None,
        "job_title": emp.job_title,
        "hire_date": emp.hire_date.isoformat() if emp.hire_date else None,
        "ghost_index": emp.ghost_index,
        "ghost_status": emp.ghost_status.value,
        "confidence_score": emp.confidence_score,
        "last_evaluated": emp.last_evaluated.isoformat() if emp.last_evaluated else None,
        "gaps": {
            "biometric_gap_days": emp.biometric_gap_days,
            "activity_gap_score": emp.activity_gap_score,
            "geolocation_gap_score": emp.geolocation_gap_score
        },
        "recent_biometric": [{"timestamp": b.timestamp.isoformat(), "location": b.location} for b in recent_biometric],
        "recent_activity": [{"timestamp": a.timestamp.isoformat(), "type": a.activity_type} for a in recent_activity],
        "recent_geolocation": [{"timestamp": g.timestamp.isoformat(), "within_geofence": g.is_within_geofence} for g in recent_geolocation],
        "flags": [{
            "id": f.id,
            "flagged_at": f.flagged_at.isoformat(),
            "flag_type": f.flag_type.value,
            "is_resolved": f.is_resolved,
            "resolved_at": f.resolved_at.isoformat() if f.resolved_at else None,
            "resolution_reason": f.resolution_reason
        } for f in flags],
        "comments": [{
            "id": c.id,
            "author": c.author.full_name if c.author else None,
            "content": c.content,
            "created_at": c.created_at.isoformat(),
            "is_internal": c.is_internal
        } for c in comments]
    }

# ==================== AI EVALUATION ENDPOINTS ====================

@app.post("/api/ai/evaluate/{employee_id}")
def evaluate_employee(
    employee_id: int,
    background_tasks: BackgroundTasks,
    current_user: User = Depends(require_role(UserRole.MANAGER)),
    db: Session = Depends(get_db)
):
    """Run AI evaluation on a single employee"""
    emp = db.query(Employee).filter(Employee.id == employee_id).first()
    if not emp:
        raise HTTPException(status_code=404, detail="Employee not found")
    
    # Check data staleness
    heartbeats = db.query(APIHeartbeat).all()
    stale_apis = []
    for hb in heartbeats:
        hours_since = (datetime.utcnow() - hb.last_heartbeat).total_seconds() / 3600
        if hours_since > 6:
            stale_apis.append(hb.api_name)
    
    if stale_apis:
        return {
            "error": "Data stale",
            "message": f"Cannot evaluate: APIs {stale_apis} are offline",
            "stale_apis": stale_apis
        }
    
    # Gather employee data
    last_biometric = db.query(BiometricLog).filter(
        BiometricLog.employee_id == employee_id
    ).order_by(BiometricLog.timestamp.desc()).first()
    
    last_geolocation = db.query(GeolocationLog).filter(
        GeolocationLog.employee_id == employee_id
    ).order_by(GeolocationLog.timestamp.desc()).first()
    
    activity_count_7d = db.query(ActivityLog).filter(
        ActivityLog.employee_id == employee_id,
        ActivityLog.timestamp >= datetime.utcnow() - timedelta(days=7)
    ).count()
    
    geofence_violations = db.query(GeolocationLog).filter(
        GeolocationLog.employee_id == employee_id,
        GeolocationLog.is_within_geofence == False,
        GeolocationLog.timestamp >= datetime.utcnow() - timedelta(days=7)
    ).count()
    
    employee_data = {
        'employee_id': emp.employee_id,
        'last_biometric_date': last_biometric.timestamp if last_biometric else None,
        'last_geolocation_date': last_geolocation.timestamp if last_geolocation else None,
        'activity_count_7d': activity_count_7d,
        'expected_daily_activity': 10,
        'geofence_violations_7d': geofence_violations,
        'payroll_status': 1,
        'salary': emp.salary
    }
    
    # Run AI evaluation
    model = get_ghost_model()
    result = model.evaluate_employee(employee_data)
    
    # Update employee record
    emp.ghost_index = result['ghost_index']
    emp.ghost_status = GhostStatus(result['ghost_status'])
    emp.confidence_score = result['confidence_score']
    emp.last_evaluated = datetime.utcnow()
    emp.biometric_gap_days = result['gaps']['days_since_biometric']
    emp.activity_gap_score = result['gaps']['gap_L']
    emp.geolocation_gap_score = result['gaps']['gap_G']
    
    # Create flag if needed
    if result['ghost_status'] in ['potential_ghost', 'flagged_ghost']:
        flag = Flag(
            employee_id=employee_id,
            flagged_by=current_user.id,
            flag_type=GhostStatus(result['ghost_status']),
            ghost_index_at_flag=result['ghost_index'],
            evidence=result['evidence']
        )
        db.add(flag)
    
    db.commit()
    
    return result

@app.post("/api/ai/evaluate-all")
def evaluate_all_employees(
    background_tasks: BackgroundTasks,
    current_user: User = Depends(require_role(UserRole.MANAGER)),
    db: Session = Depends(get_db)
):
    """Run AI evaluation on all employees"""
    query = db.query(Employee)
    if current_user.role == UserRole.MANAGER:
        query = query.filter(Employee.department_id == current_user.department_id)
    
    employees = query.all()
    results = []
    
    for emp in employees:
        # Gather data for each employee
        last_biometric = db.query(BiometricLog).filter(
            BiometricLog.employee_id == emp.id
        ).order_by(BiometricLog.timestamp.desc()).first()
        
        last_geolocation = db.query(GeolocationLog).filter(
            GeolocationLog.employee_id == emp.id
        ).order_by(GeolocationLog.timestamp.desc()).first()
        
        activity_count_7d = db.query(ActivityLog).filter(
            ActivityLog.employee_id == emp.id,
            ActivityLog.timestamp >= datetime.utcnow() - timedelta(days=7)
        ).count()
        
        geofence_violations = db.query(GeolocationLog).filter(
            GeolocationLog.employee_id == emp.id,
            GeolocationLog.is_within_geofence == False,
            GeolocationLog.timestamp >= datetime.utcnow() - timedelta(days=7)
        ).count()
        
        employee_data = {
            'employee_id': emp.employee_id,
            'last_biometric_date': last_biometric.timestamp if last_biometric else None,
            'last_geolocation_date': last_geolocation.timestamp if last_geolocation else None,
            'activity_count_7d': activity_count_7d,
            'expected_daily_activity': 10,
            'geofence_violations_7d': geofence_violations,
            'payroll_status': 1,
            'salary': emp.salary
        }
        
        model = get_ghost_model()
        result = model.evaluate_employee(employee_data)
        
        # Update employee
        emp.ghost_index = result['ghost_index']
        emp.ghost_status = GhostStatus(result['ghost_status'])
        emp.confidence_score = result['confidence_score']
        emp.last_evaluated = datetime.utcnow()
        
        results.append(result)
    
    db.commit()
    
    return {
        "evaluated_count": len(results),
        "results": results
    }

# ==================== ACTION ENDPOINTS ====================

@app.post("/api/actions/clear-flag/{employee_id}")
def clear_flag(
    employee_id: int,
    data: dict,
    current_user: User = Depends(require_role(UserRole.MANAGER)),
    db: Session = Depends(get_db)
):
    """Clear a ghost flag with required reasoning"""
    reasoning = data.get("reasoning")
    if not reasoning or len(reasoning.strip()) < 10:
        raise HTTPException(status_code=400, detail="Reasoning must be at least 10 characters")
    
    emp = db.query(Employee).filter(Employee.id == employee_id).first()
    if not emp:
        raise HTTPException(status_code=404, detail="Employee not found")
    
    # Find active flag
    flag = db.query(Flag).filter(
        Flag.employee_id == employee_id,
        Flag.is_resolved == False
    ).first()
    
    if flag:
        flag.is_resolved = True
        flag.resolved_by = current_user.id
        flag.resolved_at = datetime.utcnow()
        flag.resolution_reason = reasoning
    
    # Reset employee status
    emp.ghost_status = GhostStatus.HEALTHY
    emp.ghost_index = 0.0
    
    # Log audit
    audit = AuditLog(
        manager_id=current_user.id,
        action="clear_flag",
        target_employee_id=employee_id,
        details={"reasoning": reasoning}
    )
    db.add(audit)
    db.commit()
    
    return {"message": "Flag cleared successfully"}

@app.post("/api/actions/escalate/{employee_id}")
def escalate_to_hr(
    employee_id: int,
    current_user: User = Depends(require_role(UserRole.MANAGER)),
    db: Session = Depends(get_db)
):
    """Escalate employee to HR"""
    emp = db.query(Employee).filter(Employee.id == employee_id).first()
    if not emp:
        raise HTTPException(status_code=404, detail="Employee not found")
    
    # Find active flag
    flag = db.query(Flag).filter(
        Flag.employee_id == employee_id,
        Flag.is_resolved == False
    ).first()
    
    if flag:
        flag.is_escalated = True
        flag.escalated_at = datetime.utcnow()
        flag.hr_report_sent = True
    
    # Log audit
    audit = AuditLog(
        manager_id=current_user.id,
        action="escalate_to_hr",
        target_employee_id=employee_id,
        details={"hr_email": "hr@company.com"}
    )
    db.add(audit)
    db.commit()
    
    # TODO: Send actual email to HR with PDF report
    
    return {"message": "Escalated to HR successfully", "hr_email": "hr@company.com"}

@app.post("/api/actions/comment/{employee_id}")
def add_comment(
    employee_id: int,
    data: dict,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Add a comment to an employee profile"""
    content = data.get("content")
    is_internal = data.get("is_internal", True)
    
    if not content or len(content.strip()) < 1:
        raise HTTPException(status_code=400, detail="Comment cannot be empty")
    
    comment = Comment(
        employee_id=employee_id,
        author_id=current_user.id,
        content=content,
        is_internal=is_internal and current_user.role != UserRole.EMPLOYEE
    )
    db.add(comment)
    db.commit()
    
    return {"message": "Comment added successfully", "id": comment.id}

# ==================== DISPUTE ENDPOINTS ====================

@app.post("/api/disputes/{employee_id}")
def submit_dispute(
    employee_id: int,
    data: dict,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Employee submits a dispute with proof"""
    # Verify employee can only dispute their own record
    emp = db.query(Employee).filter(Employee.id == employee_id).first()
    if not emp or emp.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="Can only dispute your own record")
    
    dispute = Dispute(
        employee_id=employee_id,
        description=data.get("description"),
        evidence_files=data.get("evidence_files", [])
    )
    db.add(dispute)
    db.commit()
    
    return {"message": "Dispute submitted successfully", "id": dispute.id}

# ==================== ADMIN ENDPOINTS ====================

@app.get("/api/admin/audit-logs")
def get_audit_logs(
    manager_id: Optional[int] = None,
    current_user: User = Depends(require_role(UserRole.SUPER_ADMIN)),
    db: Session = Depends(get_db)
):
    """Get manager audit logs (Super Admin only)"""
    query = db.query(AuditLog)
    if manager_id:
        query = query.filter(AuditLog.manager_id == manager_id)
    
    logs = query.order_by(AuditLog.timestamp.desc()).limit(100).all()
    
    return [{
        "id": log.id,
        "manager": log.manager.full_name if log.manager else None,
        "action": log.action,
        "target_employee_id": log.target_employee_id,
        "details": log.details,
        "timestamp": log.timestamp.isoformat()
    } for log in logs]

@app.get("/api/admin/config")
def get_system_config(
    current_user: User = Depends(require_role(UserRole.SUPER_ADMIN)),
    db: Session = Depends(get_db)
):
    """Get system configuration"""
    config = db.query(SystemConfig).first()
    if not config:
        config = SystemConfig()
        db.add(config)
        db.commit()
    
    return {
        "weights": {
            "biometric": config.weight_biometric,
            "activity": config.weight_activity,
            "geolocation": config.weight_geolocation
        },
        "thresholds": {
            "healthy": config.threshold_healthy,
            "potential": config.threshold_potential
        },
        "retention": {
            "biometric_days": config.retention_biometric_days,
            "geolocation_days": config.retention_geolocation_days
        },
        "heartbeat_timeout_hours": config.heartbeat_timeout_hours
    }

@app.put("/api/admin/config")
def update_system_config(
    data: dict,
    current_user: User = Depends(require_role(UserRole.SUPER_ADMIN)),
    db: Session = Depends(get_db)
):
    """Update system configuration (Super Admin only)"""
    config = db.query(SystemConfig).first()
    if not config:
        config = SystemConfig()
        db.add(config)
    
    weights = data.get("weights", {})
    if "biometric" in weights:
        config.weight_biometric = weights["biometric"]
    if "activity" in weights:
        config.weight_activity = weights["activity"]
    if "geolocation" in weights:
        config.weight_geolocation = weights["geolocation"]
    
    thresholds = data.get("thresholds", {})
    if "healthy" in thresholds:
        config.threshold_healthy = thresholds["healthy"]
    if "potential" in thresholds:
        config.threshold_potential = thresholds["potential"]
    
    config.updated_by = current_user.id
    db.commit()
    
    # Update AI model weights
    model = get_ghost_model()
    model.update_weights(
        weight_biometric=config.weight_biometric,
        weight_activity=config.weight_activity,
        weight_geolocation=config.weight_geolocation
    )
    
    return {"message": "Configuration updated successfully"}

# ==================== EXPORT ENDPOINTS ====================

@app.get("/api/export/csv")
def export_csv(
    status: Optional[str] = None,
    current_user: User = Depends(require_role(UserRole.MANAGER)),
    db: Session = Depends(get_db)
):
    """Export employees to CSV"""
    query = db.query(Employee).join(User)
    
    if current_user.role == UserRole.MANAGER:
        query = query.filter(Employee.department_id == current_user.department_id)
    
    if status:
        query = query.filter(Employee.ghost_status == GhostStatus(status))
    
    employees = query.all()
    
    # Create CSV
    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow([
        "Employee ID", "Name", "Department", "Job Title", 
        "Ghost Index", "Status", "Confidence Score", "Last Evaluated"
    ])
    
    for emp in employees:
        writer.writerow([
            emp.employee_id,
            emp.user.full_name if emp.user else "",
            emp.department.name if emp.department else "",
            emp.job_title,
            emp.ghost_index,
            emp.ghost_status.value,
            emp.confidence_score,
            emp.last_evaluated.isoformat() if emp.last_evaluated else ""
        ])
    
    output.seek(0)
    
    return StreamingResponse(
        io.BytesIO(output.getvalue().encode()),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=ghost_workers_export.csv"}
    )

# ==================== HEARTBEAT ENDPOINTS ====================

@app.post("/api/heartbeat/{api_name}")
def update_heartbeat(
    api_name: str,
    current_user: User = Depends(require_role(UserRole.SUPER_ADMIN)),
    db: Session = Depends(get_db)
):
    """Update API heartbeat (called by external systems)"""
    heartbeat = db.query(APIHeartbeat).filter(APIHeartbeat.api_name == api_name).first()
    if not heartbeat:
        heartbeat = APIHeartbeat(api_name=api_name)
        db.add(heartbeat)
    
    heartbeat.last_heartbeat = datetime.utcnow()
    heartbeat.status = 'online'
    db.commit()
    
    # Also update Redis
    redis_client.set(f"heartbeat:{api_name}", datetime.utcnow().isoformat())
    
    return {"message": "Heartbeat updated"}

@app.get("/api/heartbeat/status")
def get_heartbeat_status(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get status of all API heartbeats"""
    heartbeats = db.query(APIHeartbeat).all()
    
    result = []
    for hb in heartbeats:
        hours_since = (datetime.utcnow() - hb.last_heartbeat).total_seconds() / 3600
        status = 'online'
        if hours_since > 6:
            status = 'stale'
        if hours_since > 24:
            status = 'offline'
        
        result.append({
            "api": hb.api_name,
            "status": status,
            "hours_since": round(hours_since, 1),
            "last_heartbeat": hb.last_heartbeat.isoformat()
        })
    
    return result

# ==================== DATA RETENTION ====================

@app.post("/api/admin/cleanup-old-data")
def cleanup_old_data(
    background_tasks: BackgroundTasks,
    current_user: User = Depends(require_role(UserRole.SUPER_ADMIN)),
    db: Session = Depends(get_db)
):
    """Trigger data retention cleanup (hard delete old logs)"""
    config = db.query(SystemConfig).first()
    
    cutoff_biometric = datetime.utcnow() - timedelta(days=config.retention_biometric_days)
    cutoff_geolocation = datetime.utcnow() - timedelta(days=config.retention_geolocation_days)
    
    # Delete old biometric logs
    biometric_deleted = db.query(BiometricLog).filter(
        BiometricLog.timestamp < cutoff_biometric
    ).delete()
    
    # Delete old geolocation logs
    geolocation_deleted = db.query(GeolocationLog).filter(
        GeolocationLog.timestamp < cutoff_geolocation
    ).delete()
    
    db.commit()
    
    return {
        "message": "Cleanup completed",
        "biometric_logs_deleted": biometric_deleted,
        "geolocation_logs_deleted": geolocation_deleted
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
