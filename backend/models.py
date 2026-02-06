"""
Database Models for Ghost Worker Detection System
PostgreSQL Schema with SQLAlchemy ORM
"""

from sqlalchemy import create_engine, Column, Integer, String, Float, DateTime, Boolean, ForeignKey, Text, Enum, JSON
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker, relationship
from datetime import datetime
import enum

Base = declarative_base()

class UserRole(enum.Enum):
    SUPER_ADMIN = "super_admin"
    MANAGER = "manager"
    EMPLOYEE = "employee"

class GhostStatus(enum.Enum):
    HEALTHY = "healthy"
    POTENTIAL_GHOST = "potential_ghost"
    FLAGGED_GHOST = "flagged_ghost"

class User(Base):
    __tablename__ = "users"
    
    id = Column(Integer, primary_key=True, index=True)
    email = Column(String(255), unique=True, index=True, nullable=False)
    hashed_password = Column(String(255), nullable=False)
    full_name = Column(String(255), nullable=False)
    role = Column(Enum(UserRole), default=UserRole.EMPLOYEE)
    department_id = Column(Integer, ForeignKey("departments.id"), nullable=True)
    profile_picture = Column(String(500), nullable=True)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Relationships
    department = relationship("Department", back_populates="users")
    employee_data = relationship("Employee", back_populates="user", uselist=False)
    audit_logs = relationship("AuditLog", back_populates="manager")
    comments = relationship("Comment", back_populates="author")

class Department(Base):
    __tablename__ = "departments"
    
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), unique=True, nullable=False)
    description = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    
    # Relationships
    users = relationship("User", back_populates="department")
    employees = relationship("Employee", back_populates="department")

class Employee(Base):
    __tablename__ = "employees"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), unique=True)
    employee_id = Column(String(50), unique=True, nullable=False)
    department_id = Column(Integer, ForeignKey("departments.id"))
    job_title = Column(String(255), nullable=False)
    hire_date = Column(DateTime, nullable=False)
    salary = Column(Float, nullable=False)
    
    # Ghost Index Metrics
    ghost_index = Column(Float, default=0.0)
    ghost_status = Column(Enum(GhostStatus), default=GhostStatus.HEALTHY)
    confidence_score = Column(Float, default=0.0)
    last_evaluated = Column(DateTime, nullable=True)
    
    # Data gaps tracking
    biometric_gap_days = Column(Integer, default=0)
    activity_gap_score = Column(Float, default=0.0)
    geolocation_gap_score = Column(Float, default=0.0)
    
    # Relationships
    user = relationship("User", back_populates="employee_data")
    department = relationship("Department", back_populates="employees")
    biometric_logs = relationship("BiometricLog", back_populates="employee")
    activity_logs = relationship("ActivityLog", back_populates="employee")
    geolocation_logs = relationship("GeolocationLog", back_populates="employee")
    flags = relationship("Flag", back_populates="employee")
    comments = relationship("Comment", back_populates="employee")

class BiometricLog(Base):
    __tablename__ = "biometric_logs"
    
    id = Column(Integer, primary_key=True, index=True)
    employee_id = Column(Integer, ForeignKey("employees.id"), index=True)
    timestamp = Column(DateTime, default=datetime.utcnow, index=True)
    device_id = Column(String(100), nullable=False)
    location = Column(String(255), nullable=True)
    verification_type = Column(String(50), default="fingerprint")  # fingerprint, face, card
    is_verified = Column(Boolean, default=True)
    
    # Relationships
    employee = relationship("Employee", back_populates="biometric_logs")

class ActivityLog(Base):
    __tablename__ = "activity_logs"
    
    id = Column(Integer, primary_key=True, index=True)
    employee_id = Column(Integer, ForeignKey("employees.id"), index=True)
    timestamp = Column(DateTime, default=datetime.utcnow, index=True)
    activity_type = Column(String(100), nullable=False)  # login, file_access, meeting, etc.
    description = Column(Text, nullable=True)
    system_id = Column(String(100), nullable=False)
    metadata = Column(JSON, nullable=True)
    
    # Relationships
    employee = relationship("Employee", back_populates="activity_logs")

class GeolocationLog(Base):
    __tablename__ = "geolocation_logs"
    
    id = Column(Integer, primary_key=True, index=True)
    employee_id = Column(Integer, ForeignKey("employees.id"), index=True)
    timestamp = Column(DateTime, default=datetime.utcnow, index=True)
    latitude = Column(Float, nullable=False)
    longitude = Column(Float, nullable=False)
    accuracy = Column(Float, nullable=True)
    device_id = Column(String(100), nullable=False)
    is_within_geofence = Column(Boolean, default=True)
    
    # Relationships
    employee = relationship("Employee", back_populates="geolocation_logs")

class Flag(Base):
    __tablename__ = "flags"
    
    id = Column(Integer, primary_key=True, index=True)
    employee_id = Column(Integer, ForeignKey("employees.id"), index=True)
    flagged_by = Column(Integer, ForeignKey("users.id"))
    flagged_at = Column(DateTime, default=datetime.utcnow)
    flag_type = Column(Enum(GhostStatus), nullable=False)
    ghost_index_at_flag = Column(Float, nullable=False)
    evidence = Column(JSON, nullable=False)  # Store evidence breakdown
    
    # Resolution
    is_resolved = Column(Boolean, default=False)
    resolved_by = Column(Integer, ForeignKey("users.id"), nullable=True)
    resolved_at = Column(DateTime, nullable=True)
    resolution_reason = Column(Text, nullable=True)
    
    # Escalation
    is_escalated = Column(Boolean, default=False)
    escalated_at = Column(DateTime, nullable=True)
    hr_report_sent = Column(Boolean, default=False)
    
    # Relationships
    employee = relationship("Employee", back_populates="flags")

class Comment(Base):
    __tablename__ = "comments"
    
    id = Column(Integer, primary_key=True, index=True)
    employee_id = Column(Integer, ForeignKey("employees.id"), index=True)
    author_id = Column(Integer, ForeignKey("users.id"))
    content = Column(Text, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)
    is_internal = Column(Boolean, default=True)  # Internal note vs visible to employee
    
    # Relationships
    employee = relationship("Employee", back_populates="comments")
    author = relationship("User", back_populates="comments")

class AuditLog(Base):
    __tablename__ = "audit_logs"
    
    id = Column(Integer, primary_key=True, index=True)
    manager_id = Column(Integer, ForeignKey("users.id"), index=True)
    action = Column(String(100), nullable=False)  # clear_flag, escalate, update_weights, etc.
    target_employee_id = Column(Integer, ForeignKey("employees.id"), nullable=True)
    details = Column(JSON, nullable=True)
    ip_address = Column(String(45), nullable=True)
    timestamp = Column(DateTime, default=datetime.utcnow)
    
    # Relationships
    manager = relationship("User", back_populates="audit_logs")

class Dispute(Base):
    __tablename__ = "disputes"
    
    id = Column(Integer, primary_key=True, index=True)
    employee_id = Column(Integer, ForeignKey("employees.id"), index=True)
    submitted_at = Column(DateTime, default=datetime.utcnow)
    description = Column(Text, nullable=False)
    evidence_files = Column(JSON, nullable=True)  # Array of file paths
    status = Column(String(50), default="pending")  # pending, under_review, resolved, rejected
    reviewed_by = Column(Integer, ForeignKey("users.id"), nullable=True)
    reviewed_at = Column(DateTime, nullable=True)
    resolution_notes = Column(Text, nullable=True)

class SystemConfig(Base):
    __tablename__ = "system_config"
    
    id = Column(Integer, primary_key=True)
    # AI Weights
    weight_biometric = Column(Float, default=0.5)
    weight_activity = Column(Float, default=0.3)
    weight_geolocation = Column(Float, default=0.2)
    
    # Thresholds
    threshold_healthy = Column(Float, default=0.4)
    threshold_potential = Column(Float, default=0.7)
    
    # Data retention (days)
    retention_biometric_days = Column(Integer, default=90)
    retention_geolocation_days = Column(Integer, default=90)
    
    # Heartbeat settings
    heartbeat_timeout_hours = Column(Integer, default=6)
    
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    updated_by = Column(Integer, ForeignKey("users.id"), nullable=True)

class APIHeartbeat(Base):
    __tablename__ = "api_heartbeats"
    
    id = Column(Integer, primary_key=True)
    api_name = Column(String(100), unique=True, nullable=False)  # biometrics, geolocation, activity
    last_heartbeat = Column(DateTime, nullable=False)
    status = Column(String(50), default="online")  # online, offline, stale
    endpoint_url = Column(String(500), nullable=True)

# Database connection helper
DATABASE_URL = "postgresql://ghostuser:ghostpass@localhost:5432/ghostworker_db"

def get_engine():
    return create_engine(DATABASE_URL)

def init_db():
    engine = get_engine()
    Base.metadata.create_all(bind=engine)

def get_session():
    engine = get_engine()
    Session = sessionmaker(bind=engine)
    return Session()
