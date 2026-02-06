// Types for Ghost Worker Detection System

export type UserRole = 'super_admin' | 'manager' | 'employee';
export type GhostStatus = 'healthy' | 'potential_ghost' | 'flagged_ghost';

export interface User {
  id: number;
  email: string;
  full_name: string;
  role: UserRole;
  department_id?: number;
  profile_picture?: string;
}

export interface Employee {
  id: number;
  employee_id: string;
  full_name: string;
  email?: string;
  department?: string;
  job_title: string;
  ghost_index: number;
  ghost_status: GhostStatus;
  confidence_score: number;
  last_evaluated?: string;
  profile_picture?: string;
}

export interface EmployeeDetail extends Employee {
  hire_date?: string;
  gaps: {
    biometric_gap_days: number;
    activity_gap_score: number;
    geolocation_gap_score: number;
  };
  recent_biometric: Array<{ timestamp: string; location?: string }>;
  recent_activity: Array<{ timestamp: string; type: string }>;
  recent_geolocation: Array<{ timestamp: string; within_geofence: boolean }>;
  flags: Array<{
    id: number;
    flagged_at: string;
    flag_type: GhostStatus;
    is_resolved: boolean;
    resolved_at?: string;
    resolution_reason?: string;
  }>;
  comments: Array<{
    id: number;
    author: string;
    content: string;
    created_at: string;
    is_internal: boolean;
  }>;
}

export interface Evidence {
  type: 'biometric' | 'activity' | 'geolocation' | 'geofence';
  severity: 'high' | 'medium' | 'low';
  message: string;
  detail: string;
}

export interface AIEvaluationResult {
  employee_id: string;
  ghost_index: number;
  ghost_status: GhostStatus;
  confidence_score: number;
  is_anomaly: boolean;
  anomaly_score: number;
  gaps: {
    gap_B: number;
    gap_L: number;
    gap_G: number;
    days_since_biometric: number;
    activity_count_7d: number;
    days_since_geolocation: number;
    geofence_violations_7d: number;
  };
  evidence: Evidence[];
  evaluated_at: string;
}

export interface DashboardStats {
  total_employees: number;
  potential_ghosts: number;
  flagged_ghosts: number;
  data_stale: boolean;
  stale_apis: Array<{ api: string; hours_since: number }>;
  last_updated: string;
}

export interface ChartData {
  ghost_index_distribution: Record<string, number>;
  department_breakdown: Record<string, { total: number; potential: number; flagged: number }>;
  trend_data: any[];
}

export interface HeartbeatStatus {
  api: string;
  status: 'online' | 'stale' | 'offline';
  hours_since: number;
  last_heartbeat: string;
}

export interface AuditLog {
  id: number;
  manager: string;
  action: string;
  target_employee_id?: number;
  details: any;
  timestamp: string;
}

export interface SystemConfig {
  weights: {
    biometric: number;
    activity: number;
    geolocation: number;
  };
  thresholds: {
    healthy: number;
    potential: number;
  };
  retention: {
    biometric_days: number;
    geolocation_days: number;
  };
  heartbeat_timeout_hours: number;
}

export interface Notification {
  id: number;
  title: string;
  message: string;
  type: 'info' | 'warning' | 'error';
  created_at: string;
  read: boolean;
}
