"""
Seed data generator for Ghost Worker Detection System
Creates sample data for demonstration purposes
"""

from datetime import datetime, timedelta
import random
from passlib.context import CryptContext

from models import (
    Base, User, Employee, Department, BiometricLog, ActivityLog, 
    GeolocationLog, Flag, Comment, AuditLog, SystemConfig, 
    APIHeartbeat, UserRole, GhostStatus, get_engine, get_session
)

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

def seed_database():
    """Populate database with sample data"""
    engine = get_engine()
    Base.metadata.create_all(bind=engine)
    
    db = get_session()
    
    # Check if data already exists
    if db.query(User).first():
        print("Database already seeded")
        return
    
    # Create departments
    departments = [
        Department(name="Engineering", description="Software development team"),
        Department(name="Sales", description="Sales and marketing team"),
        Department(name="HR", description="Human resources team"),
        Department(name="Finance", description="Finance and accounting team"),
    ]
    for dept in departments:
        db.add(dept)
    db.commit()
    
    # Create users with different roles
    users_data = [
        # Super Admin
        {
            "email": "admin@company.com",
            "password": "admin123",
            "full_name": "System Administrator",
            "role": UserRole.SUPER_ADMIN,
            "department_id": None,
        },
        # Managers
        {
            "email": "manager@company.com",
            "password": "manager123",
            "full_name": "Department Manager",
            "role": UserRole.MANAGER,
            "department_id": 1,
        },
        {
            "email": "sales.manager@company.com",
            "password": "manager123",
            "full_name": "Sales Manager",
            "role": UserRole.MANAGER,
            "department_id": 2,
        },
        # Employees
        {
            "email": "employee@company.com",
            "password": "employee123",
            "full_name": "John Employee",
            "role": UserRole.EMPLOYEE,
            "department_id": 1,
        },
        {
            "email": "sarah.dev@company.com",
            "password": "password123",
            "full_name": "Sarah Developer",
            "role": UserRole.EMPLOYEE,
            "department_id": 1,
        },
        {
            "email": "mike.sales@company.com",
            "password": "password123",
            "full_name": "Mike Salesperson",
            "role": UserRole.EMPLOYEE,
            "department_id": 2,
        },
        {
            "email": "lisa.hr@company.com",
            "password": "password123",
            "full_name": "Lisa HR Specialist",
            "role": UserRole.EMPLOYEE,
            "department_id": 3,
        },
        {
            "email": "tom.finance@company.com",
            "password": "password123",
            "full_name": "Tom Accountant",
            "role": UserRole.EMPLOYEE,
            "department_id": 4,
        },
    ]
    
    created_users = []
    for user_data in users_data:
        user = User(
            email=user_data["email"],
            hashed_password=pwd_context.hash(user_data["password"]),
            full_name=user_data["full_name"],
            role=user_data["role"],
            department_id=user_data["department_id"],
        )
        db.add(user)
        created_users.append(user)
    db.commit()
    
    # Create employee records for employee users
    job_titles = {
        1: ["Senior Software Engineer", "DevOps Engineer", "QA Engineer"],
        2: ["Sales Representative", "Account Executive", "Sales Coordinator"],
        3: ["HR Specialist", "Recruiter", "HR Coordinator"],
        4: ["Accountant", "Financial Analyst", "Bookkeeper"],
    }
    
    employee_users = [u for u in created_users if u.role == UserRole.EMPLOYEE]
    
    for i, user in enumerate(employee_users):
        dept_id = user.department_id or 1
        
        # Generate varied ghost index values for demo
        # Mix of healthy, potential, and flagged employees
        if i % 5 == 0:
            ghost_index = random.uniform(0.7, 0.95)  # Flagged
            ghost_status = GhostStatus.FLAGGED_GHOST
        elif i % 3 == 0:
            ghost_index = random.uniform(0.4, 0.7)  # Potential
            ghost_status = GhostStatus.POTENTIAL_GHOST
        else:
            ghost_index = random.uniform(0.0, 0.4)  # Healthy
            ghost_status = GhostStatus.HEALTHY
        
        employee = Employee(
            user_id=user.id,
            employee_id=f"EMP{1000 + i:04d}",
            department_id=dept_id,
            job_title=random.choice(job_titles.get(dept_id, ["Employee"])),
            hire_date=datetime.utcnow() - timedelta(days=random.randint(30, 1000)),
            salary=random.uniform(40000, 120000),
            ghost_index=round(ghost_index, 2),
            ghost_status=ghost_status,
            confidence_score=round(random.uniform(70, 95), 1),
            last_evaluated=datetime.utcnow() - timedelta(days=random.randint(0, 7)),
            biometric_gap_days=random.randint(0, 15),
            activity_gap_score=random.uniform(0, 0.8),
            geolocation_gap_score=random.uniform(0, 0.6),
        )
        db.add(employee)
    db.commit()
    
    # Create sample biometric logs
    employees = db.query(Employee).all()
    for employee in employees:
        # Create logs for the past 30 days
        for day in range(30):
            if random.random() > 0.3:  # 70% chance of having a log
                log = BiometricLog(
                    employee_id=employee.id,
                    timestamp=datetime.utcnow() - timedelta(days=day, hours=random.randint(0, 8)),
                    device_id=f"BIO_{random.randint(1, 10):03d}",
                    location=random.choice(["Main Entrance", "Side Door", "Parking Garage"]),
                    verification_type=random.choice(["fingerprint", "face", "card"]),
                    is_verified=True,
                )
                db.add(log)
    db.commit()
    
    # Create sample activity logs
    for employee in employees:
        for day in range(7):
            # 5-15 activity logs per day
            for _ in range(random.randint(5, 15)):
                log = ActivityLog(
                    employee_id=employee.id,
                    timestamp=datetime.utcnow() - timedelta(days=day, hours=random.randint(0, 23)),
                    activity_type=random.choice([
                        "login", "file_access", "email_sent", "meeting_joined",
                        "document_edited", "system_access", "report_generated"
                    ]),
                    description="Sample activity",
                    system_id=f"SYS_{random.randint(1, 5):03d}",
                )
                db.add(log)
    db.commit()
    
    # Create sample geolocation logs
    for employee in employees:
        for day in range(14):
            if random.random() > 0.2:  # 80% chance
                log = GeolocationLog(
                    employee_id=employee.id,
                    timestamp=datetime.utcnow() - timedelta(days=day, hours=random.randint(0, 23)),
                    latitude=random.uniform(37.7, 37.8),  # SF area
                    longitude=random.uniform(-122.5, -122.4),
                    accuracy=random.uniform(5, 50),
                    device_id=f"GPS_{random.randint(1, 20):03d}",
                    is_within_geofence=random.random() > 0.1,  # 90% within geofence
                )
                db.add(log)
    db.commit()
    
    # Create some flags for flagged employees
    flagged_employees = db.query(Employee).filter(
        Employee.ghost_status.in_([GhostStatus.FLAGGED_GHOST, GhostStatus.POTENTIAL_GHOST])
    ).all()
    
    for employee in flagged_employees[:5]:  # Create flags for first 5
        flag = Flag(
            employee_id=employee.id,
            flagged_by=created_users[1].id,  # Manager
            flag_type=employee.ghost_status,
            ghost_index_at_flag=employee.ghost_index,
            evidence=[
                {
                    "type": "biometric",
                    "severity": "high",
                    "message": f"Missing biometrics for {employee.biometric_gap_days} days",
                    "detail": "Last biometric ping was several days ago"
                }
            ],
        )
        db.add(flag)
    db.commit()
    
    # Create sample comments
    for employee in employees[:3]:
        comment = Comment(
            employee_id=employee.id,
            author_id=created_users[1].id,  # Manager
            content=f"Reviewed employee status. Ghost Index: {employee.ghost_index}",
            is_internal=True,
        )
        db.add(comment)
    db.commit()
    
    # Create sample audit logs
    audit_actions = ["clear_flag", "escalate_to_hr", "add_comment", "view_employee"]
    for action in audit_actions:
        log = AuditLog(
            manager_id=created_users[1].id,
            action=action,
            target_employee_id=random.choice(employees).id,
            details={"note": f"Sample {action} action"},
            ip_address="192.168.1.100",
        )
        db.add(log)
    db.commit()
    
    # Initialize system config
    config = SystemConfig()
    db.add(config)
    db.commit()
    
    # Initialize API heartbeats
    for api_name in ['biometrics', 'geolocation', 'activity']:
        heartbeat = APIHeartbeat(
            api_name=api_name,
            last_heartbeat=datetime.utcnow(),
            status='online',
        )
        db.add(heartbeat)
    db.commit()
    
    print("Database seeded successfully!")
    print(f"Created {len(departments)} departments")
    print(f"Created {len(created_users)} users")
    print(f"Created {len(employees)} employees")
    print(f"Created sample logs and flags")

if __name__ == "__main__":
    seed_database()
