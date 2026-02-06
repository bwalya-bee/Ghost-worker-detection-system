// Mock API Service for Demo purposes
// Simulates backend responses without requiring the Python server

import type { 
  User, Employee, EmployeeDetail, DashboardStats, ChartData, 
  AIEvaluationResult, HeartbeatStatus, AuditLog, SystemConfig
} from '@/types';

const MOCK_USERS: Record<string, { password: string; user: User }> = {
  'admin@company.com': {
    password: 'admin123',
    user: {
      id: 1,
      email: 'admin@company.com',
      full_name: 'System Administrator',
      role: 'super_admin',
      profile_picture: undefined,
    }
  },
  'manager@company.com': {
    password: 'manager123',
    user: {
      id: 2,
      email: 'manager@company.com',
      full_name: 'Department Manager',
      role: 'manager',
      department_id: 1,
      profile_picture: undefined,
    }
  },
  'sales.manager@company.com': {
    password: 'manager123',
    user: {
      id: 3,
      email: 'sales.manager@company.com',
      full_name: 'Sales Manager',
      role: 'manager',
      department_id: 2,
      profile_picture: undefined,
    }
  },
  'employee@company.com': {
    password: 'employee123',
    user: {
      id: 4,
      email: 'employee@company.com',
      full_name: 'John Employee',
      role: 'employee',
      department_id: 1,
      profile_picture: undefined,
    }
  }
};

const MOCK_EMPLOYEES: Employee[] = [
  { id: 1, employee_id: 'EMP1001', full_name: 'Sarah Developer', department: 'Engineering', job_title: 'Senior Software Engineer', ghost_index: 0.15, ghost_status: 'healthy', confidence_score: 92.5, last_evaluated: new Date().toISOString() },
  { id: 2, employee_id: 'EMP1002', full_name: 'Mike Salesperson', department: 'Sales', job_title: 'Account Executive', ghost_index: 0.55, ghost_status: 'potential_ghost', confidence_score: 78.3, last_evaluated: new Date().toISOString() },
  { id: 3, employee_id: 'EMP1003', full_name: 'Lisa HR Specialist', department: 'HR', job_title: 'HR Coordinator', ghost_index: 0.22, ghost_status: 'healthy', confidence_score: 88.1, last_evaluated: new Date().toISOString() },
  { id: 4, employee_id: 'EMP1004', full_name: 'Tom Accountant', department: 'Finance', job_title: 'Financial Analyst', ghost_index: 0.85, ghost_status: 'flagged_ghost', confidence_score: 95.2, last_evaluated: new Date().toISOString() },
  { id: 5, employee_id: 'EMP1005', full_name: 'Alice Engineer', department: 'Engineering', job_title: 'DevOps Engineer', ghost_index: 0.12, ghost_status: 'healthy', confidence_score: 91.0, last_evaluated: new Date().toISOString() },
  { id: 6, employee_id: 'EMP1006', full_name: 'Bob Designer', department: 'Engineering', job_title: 'UI/UX Designer', ghost_index: 0.68, ghost_status: 'potential_ghost', confidence_score: 72.4, last_evaluated: new Date().toISOString() },
  { id: 7, employee_id: 'EMP1007', full_name: 'Carol Manager', department: 'Sales', job_title: 'Sales Coordinator', ghost_index: 0.91, ghost_status: 'flagged_ghost', confidence_score: 89.7, last_evaluated: new Date().toISOString() },
  { id: 8, employee_id: 'EMP1008', full_name: 'David Analyst', department: 'Finance', job_title: 'Accountant', ghost_index: 0.08, ghost_status: 'healthy', confidence_score: 94.3, last_evaluated: new Date().toISOString() },
];

const MOCK_EMPLOYEE_DETAILS: Record<number, EmployeeDetail> = {
  1: {
    ...MOCK_EMPLOYEES[0],
    email: 'sarah.dev@company.com',
    hire_date: '2022-03-15T00:00:00Z',
    gaps: { biometric_gap_days: 1, activity_gap_score: 0.1, geolocation_gap_score: 0.05 },
    recent_biometric: [
      { timestamp: new Date(Date.now() - 1000 * 60 * 60 * 2).toISOString(), location: 'Main Entrance' },
      { timestamp: new Date(Date.now() - 1000 * 60 * 60 * 26).toISOString(), location: 'Main Entrance' },
      { timestamp: new Date(Date.now() - 1000 * 60 * 60 * 50).toISOString(), location: 'Side Door' },
    ],
    recent_activity: [
      { timestamp: new Date(Date.now() - 1000 * 60 * 30).toISOString(), type: 'code_commit' },
      { timestamp: new Date(Date.now() - 1000 * 60 * 60 * 2).toISOString(), type: 'meeting_joined' },
      { timestamp: new Date(Date.now() - 1000 * 60 * 60 * 4).toISOString(), type: 'file_access' },
    ],
    recent_geolocation: [
      { timestamp: new Date(Date.now() - 1000 * 60 * 60 * 2).toISOString(), within_geofence: true },
      { timestamp: new Date(Date.now() - 1000 * 60 * 60 * 8).toISOString(), within_geofence: true },
    ],
    flags: [],
    comments: [
      { id: 1, author: 'Department Manager', content: 'Regular check-in completed. Employee is actively contributing to projects.', created_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 7).toISOString(), is_internal: true }
    ]
  },
  2: {
    ...MOCK_EMPLOYEES[1],
    email: 'mike.sales@company.com',
    hire_date: '2021-06-20T00:00:00Z',
    gaps: { biometric_gap_days: 5, activity_gap_score: 0.45, geolocation_gap_score: 0.35 },
    recent_biometric: [
      { timestamp: new Date(Date.now() - 1000 * 60 * 60 * 24 * 5).toISOString(), location: 'Main Entrance' },
      { timestamp: new Date(Date.now() - 1000 * 60 * 60 * 24 * 6).toISOString(), location: 'Main Entrance' },
    ],
    recent_activity: [
      { timestamp: new Date(Date.now() - 1000 * 60 * 60 * 24 * 2).toISOString(), type: 'email_sent' },
      { timestamp: new Date(Date.now() - 1000 * 60 * 60 * 24 * 4).toISOString(), type: 'crm_login' },
    ],
    recent_geolocation: [
      { timestamp: new Date(Date.now() - 1000 * 60 * 60 * 24 * 3).toISOString(), within_geofence: false },
      { timestamp: new Date(Date.now() - 1000 * 60 * 60 * 24 * 5).toISOString(), within_geofence: true },
    ],
    flags: [
      { id: 1, flagged_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 3).toISOString(), flag_type: 'potential_ghost', is_resolved: false }
    ],
    comments: [
      { id: 2, author: 'Sales Manager', content: 'Low activity observed. Following up with 1:1 meeting.', created_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 2).toISOString(), is_internal: true }
    ]
  },
  4: {
    ...MOCK_EMPLOYEES[3],
    email: 'tom.finance@company.com',
    hire_date: '2020-01-10T00:00:00Z',
    gaps: { biometric_gap_days: 12, activity_gap_score: 0.75, geolocation_gap_score: 0.85 },
    recent_biometric: [
      { timestamp: new Date(Date.now() - 1000 * 60 * 60 * 24 * 12).toISOString(), location: 'Parking Garage' },
    ],
    recent_activity: [
      { timestamp: new Date(Date.now() - 1000 * 60 * 60 * 24 * 10).toISOString(), type: 'system_login' },
    ],
    recent_geolocation: [
      { timestamp: new Date(Date.now() - 1000 * 60 * 60 * 24 * 11).toISOString(), within_geofence: false },
    ],
    flags: [
      { id: 2, flagged_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 7).toISOString(), flag_type: 'flagged_ghost', is_resolved: false }
    ],
    comments: [
      { id: 3, author: 'Department Manager', content: 'URGENT: No biometric data for 12 days. Escalating to HR.', created_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 5).toISOString(), is_internal: true },
      { id: 4, author: 'HR Specialist', content: 'Investigation initiated. Awaiting response from employee.', created_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 2).toISOString(), is_internal: true }
    ]
  }
};

// Fill in missing employee details with defaults
MOCK_EMPLOYEES.forEach(emp => {
  if (!MOCK_EMPLOYEE_DETAILS[emp.id]) {
    MOCK_EMPLOYEE_DETAILS[emp.id] = {
      ...emp,
      email: `${emp.full_name.toLowerCase().replace(' ', '.')}@company.com`,
      hire_date: '2021-01-01T00:00:00Z',
      gaps: { 
        biometric_gap_days: Math.floor(Math.random() * 10), 
        activity_gap_score: Math.random() * 0.5, 
        geolocation_gap_score: Math.random() * 0.4 
      },
      recent_biometric: [],
      recent_activity: [],
      recent_geolocation: [],
      flags: [],
      comments: []
    };
  }
});

const MOCK_HEARTBEAT: HeartbeatStatus[] = [
  { api: 'biometrics', status: 'online', hours_since: 0.5, last_heartbeat: new Date().toISOString() },
  { api: 'geolocation', status: 'online', hours_since: 0.3, last_heartbeat: new Date().toISOString() },
  { api: 'activity', status: 'stale', hours_since: 7.2, last_heartbeat: new Date(Date.now() - 1000 * 60 * 60 * 7).toISOString() },
];

const MOCK_AUDIT_LOGS: AuditLog[] = [
  { id: 1, manager: 'Department Manager', action: 'clear_flag', target_employee_id: 2, details: { reasoning: 'Employee was on approved PTO' }, timestamp: new Date(Date.now() - 1000 * 60 * 60 * 24 * 5).toISOString() },
  { id: 2, manager: 'Sales Manager', action: 'escalate_to_hr', target_employee_id: 4, details: { hr_email: 'hr@company.com' }, timestamp: new Date(Date.now() - 1000 * 60 * 60 * 24 * 3).toISOString() },
  { id: 3, manager: 'Department Manager', action: 'add_comment', target_employee_id: 1, details: { note: 'Regular check-in' }, timestamp: new Date(Date.now() - 1000 * 60 * 60 * 24 * 7).toISOString() },
  { id: 4, manager: 'System Administrator', action: 'update_weights', details: { old_weights: { biometric: 0.4, activity: 0.3, geolocation: 0.3 } }, timestamp: new Date(Date.now() - 1000 * 60 * 60 * 24 * 14).toISOString() },
];

const MOCK_CONFIG: SystemConfig = {
  weights: { biometric: 0.5, activity: 0.3, geolocation: 0.2 },
  thresholds: { healthy: 0.4, potential: 0.7 },
  retention: { biometric_days: 90, geolocation_days: 90 },
  heartbeat_timeout_hours: 6
};

// Simulate network delay
const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

class MockApiService {
  private token: string | null = null;
  private currentUser: User | null = null;

  setToken(token: string) {
    this.token = token;
    localStorage.setItem('token', token);
  }

  getToken(): string | null {
    if (!this.token) {
      this.token = localStorage.getItem('token');
    }
    return this.token;
  }

  clearToken() {
    this.token = null;
    this.currentUser = null;
    localStorage.removeItem('token');
  }

  // Auth
  async login(email: string, password: string): Promise<{ access_token: string; user: User }> {
    await delay(500);
    const mockUser = MOCK_USERS[email];
    if (!mockUser || mockUser.password !== password) {
      throw new Error('Invalid credentials');
    }
    const token = 'mock-jwt-token-' + Date.now();
    this.setToken(token);
    this.currentUser = mockUser.user;
    return { access_token: token, user: mockUser.user };
  }

  async getMe(): Promise<User> {
    await delay(200);
    if (!this.getToken()) throw new Error('Unauthorized');
    if (this.currentUser) return this.currentUser;
    // Try to find user from token (simplified)
    return MOCK_USERS['admin@company.com'].user;
  }

  // Dashboard
  async getDashboardStats(): Promise<DashboardStats> {
    await delay(300);
    const potential = MOCK_EMPLOYEES.filter(e => e.ghost_status === 'potential_ghost').length;
    const flagged = MOCK_EMPLOYEES.filter(e => e.ghost_status === 'flagged_ghost').length;
    const staleApis = MOCK_HEARTBEAT.filter(h => h.status !== 'online');
    return {
      total_employees: MOCK_EMPLOYEES.length,
      potential_ghosts: potential,
      flagged_ghosts: flagged,
      data_stale: staleApis.length > 0,
      stale_apis: staleApis.map(a => ({ api: a.api, hours_since: a.hours_since })),
      last_updated: new Date().toISOString()
    };
  }

  async getChartData(): Promise<ChartData> {
    await delay(300);
    const giDist = { '0.0-0.2': 0, '0.2-0.4': 0, '0.4-0.6': 0, '0.6-0.8': 0, '0.8-1.0': 0 };
    MOCK_EMPLOYEES.forEach(e => {
      if (e.ghost_index < 0.2) giDist['0.0-0.2']++;
      else if (e.ghost_index < 0.4) giDist['0.2-0.4']++;
      else if (e.ghost_index < 0.6) giDist['0.4-0.6']++;
      else if (e.ghost_index < 0.8) giDist['0.6-0.8']++;
      else giDist['0.8-1.0']++;
    });

    const deptBreakdown: Record<string, { total: number; potential: number; flagged: number }> = {};
    MOCK_EMPLOYEES.forEach(e => {
      const dept = e.department || 'Unassigned';
      if (!deptBreakdown[dept]) deptBreakdown[dept] = { total: 0, potential: 0, flagged: 0 };
      deptBreakdown[dept].total++;
      if (e.ghost_status === 'potential_ghost') deptBreakdown[dept].potential++;
      if (e.ghost_status === 'flagged_ghost') deptBreakdown[dept].flagged++;
    });

    return { ghost_index_distribution: giDist, department_breakdown: deptBreakdown, trend_data: [] };
  }

  // Employees
  async listEmployees(params?: { status?: string; search?: string }): Promise<Employee[]> {
    await delay(300);
    let result = [...MOCK_EMPLOYEES];
    if (params?.status) {
      result = result.filter(e => e.ghost_status === params.status);
    }
    if (params?.search) {
      const search = params.search.toLowerCase();
      result = result.filter(e => e.full_name.toLowerCase().includes(search));
    }
    return result;
  }

  async getEmployeeDetail(id: number): Promise<EmployeeDetail> {
    await delay(300);
    const detail = MOCK_EMPLOYEE_DETAILS[id];
    if (!detail) throw new Error('Employee not found');
    return detail;
  }

  // AI Evaluation
  async evaluateEmployee(id: number): Promise<AIEvaluationResult> {
    await delay(800);
    const staleApis = MOCK_HEARTBEAT.filter(h => h.status !== 'online');
    if (staleApis.length > 0) {
      return { error: 'Data stale', stale_apis: staleApis.map(a => a.api) } as any;
    }
    return {
      employee_id: `EMP${1000 + id}`,
      ghost_index: 0.35,
      ghost_status: 'healthy',
      confidence_score: 88.5,
      is_anomaly: false,
      anomaly_score: 0.2,
      gaps: { gap_B: 0.2, gap_L: 0.3, gap_G: 0.6, days_since_biometric: 2, activity_count_7d: 45, days_since_geolocation: 1, geofence_violations_7d: 0 },
      evidence: [],
      evaluated_at: new Date().toISOString()
    };
  }

  // Actions
  async clearFlag(employeeId: number, _reasoning: string): Promise<{ message: string }> {
    await delay(500);
    const emp = MOCK_EMPLOYEES.find(e => e.id === employeeId);
    if (emp) {
      emp.ghost_status = 'healthy';
      emp.ghost_index = 0.1;
    }
    return { message: 'Flag cleared successfully' };
  }

  async escalateToHR(_employeeId: number): Promise<{ message: string; hr_email: string }> {
    await delay(500);
    return { message: 'Escalated to HR successfully', hr_email: 'hr@company.com' };
  }

  async addComment(employeeId: number, content: string): Promise<{ message: string; id: number }> {
    await delay(300);
    const detail = MOCK_EMPLOYEE_DETAILS[employeeId];
    if (detail) {
      detail.comments.push({
        id: Date.now(),
        author: this.currentUser?.full_name || 'Manager',
        content,
        created_at: new Date().toISOString(),
        is_internal: true
      });
    }
    return { message: 'Comment added successfully', id: Date.now() };
  }

  // Disputes
  async submitDispute(_employeeId: number, _description: string): Promise<{ message: string; id: number }> {
    await delay(500);
    return { message: 'Dispute submitted successfully', id: Date.now() };
  }

  // Admin
  async getAuditLogs(): Promise<AuditLog[]> {
    await delay(300);
    return MOCK_AUDIT_LOGS;
  }

  async getSystemConfig(): Promise<SystemConfig> {
    await delay(200);
    return { ...MOCK_CONFIG };
  }

  async updateSystemConfig(config: Partial<SystemConfig>): Promise<{ message: string }> {
    await delay(300);
    Object.assign(MOCK_CONFIG, config);
    return { message: 'Configuration updated successfully' };
  }

  async cleanupOldData(): Promise<{ message: string; biometric_logs_deleted: number; geolocation_logs_deleted: number }> {
    await delay(1000);
    return { message: 'Cleanup completed', biometric_logs_deleted: 1523, geolocation_logs_deleted: 2847 };
  }

  // Heartbeat
  async getHeartbeatStatus(): Promise<HeartbeatStatus[]> {
    await delay(200);
    return [...MOCK_HEARTBEAT];
  }

  // Export
  async exportCSV(status?: string): Promise<Blob> {
    await delay(500);
    let data = MOCK_EMPLOYEES;
    if (status) data = data.filter(e => e.ghost_status === status);
    
    const csv = [
      'Employee ID,Name,Department,Job Title,Ghost Index,Status,Confidence Score',
      ...data.map(e => `${e.employee_id},"${e.full_name}",${e.department},${e.job_title},${e.ghost_index},${e.ghost_status},${e.confidence_score}`)
    ].join('\n');
    
    return new Blob([csv], { type: 'text/csv' });
  }
}

export const mockApi = new MockApiService();
