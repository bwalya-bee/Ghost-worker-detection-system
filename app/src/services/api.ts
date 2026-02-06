// API Service - Using Mock API for Demo
// In production, switch back to the real backend

import type { 
  User, Employee, EmployeeDetail, DashboardStats, ChartData, 
  AIEvaluationResult, HeartbeatStatus, AuditLog, SystemConfig 
} from '@/types';
import { mockApi } from './mockApi';

// Toggle between mock and real API
const USE_MOCK = true;

class ApiService {
  private token: string | null = null;

  setToken(token: string) {
    this.token = token;
    localStorage.setItem('token', token);
    if (USE_MOCK) mockApi.setToken(token);
  }

  getToken(): string | null {
    if (!this.token) {
      this.token = localStorage.getItem('token');
    }
    return this.token;
  }

  clearToken() {
    this.token = null;
    localStorage.removeItem('token');
    if (USE_MOCK) mockApi.clearToken();
  }

  // Auth
  async login(email: string, password: string): Promise<{ access_token: string; user: User }> {
    if (USE_MOCK) return mockApi.login(email, password);
    
    const response = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    if (!response.ok) throw new Error('Login failed');
    const data = await response.json();
    this.setToken(data.access_token);
    return data;
  }

  async getMe(): Promise<User> {
    if (USE_MOCK) return mockApi.getMe();
    
    const response = await fetch('/api/auth/me', {
      headers: { 'Authorization': `Bearer ${this.getToken()}` },
    });
    if (!response.ok) throw new Error('Failed to get user');
    return response.json();
  }

  // Dashboard
  async getDashboardStats(): Promise<DashboardStats> {
    if (USE_MOCK) return mockApi.getDashboardStats();
    const response = await fetch('/api/dashboard/stats', {
      headers: { 'Authorization': `Bearer ${this.getToken()}` },
    });
    if (!response.ok) throw new Error('Failed to get stats');
    return response.json();
  }

  async getChartData(): Promise<ChartData> {
    if (USE_MOCK) return mockApi.getChartData();
    const response = await fetch('/api/dashboard/chart-data', {
      headers: { 'Authorization': `Bearer ${this.getToken()}` },
    });
    if (!response.ok) throw new Error('Failed to get chart data');
    return response.json();
  }

  // Employees
  async listEmployees(params?: { status?: string; department_id?: number; search?: string }): Promise<Employee[]> {
    if (USE_MOCK) return mockApi.listEmployees(params);
    const query = new URLSearchParams();
    if (params?.status) query.append('status', params.status);
    if (params?.search) query.append('search', params.search);
    const response = await fetch(`/api/employees?${query}`, {
      headers: { 'Authorization': `Bearer ${this.getToken()}` },
    });
    if (!response.ok) throw new Error('Failed to list employees');
    return response.json();
  }

  async getEmployeeDetail(id: number): Promise<EmployeeDetail> {
    if (USE_MOCK) return mockApi.getEmployeeDetail(id);
    const response = await fetch(`/api/employees/${id}`, {
      headers: { 'Authorization': `Bearer ${this.getToken()}` },
    });
    if (!response.ok) throw new Error('Failed to get employee');
    return response.json();
  }

  // AI Evaluation
  async evaluateEmployee(id: number): Promise<AIEvaluationResult | { error: string; stale_apis: string[] }> {
    if (USE_MOCK) return mockApi.evaluateEmployee(id);
    const response = await fetch(`/api/ai/evaluate/${id}`, {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${this.getToken()}` },
    });
    if (!response.ok) throw new Error('Evaluation failed');
    return response.json();
  }

  // Actions
  async clearFlag(employeeId: number, reasoning: string): Promise<{ message: string }> {
    if (USE_MOCK) return mockApi.clearFlag(employeeId, reasoning);
    const response = await fetch(`/api/actions/clear-flag/${employeeId}`, {
      method: 'POST',
      headers: { 
        'Authorization': `Bearer ${this.getToken()}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ reasoning }),
    });
    if (!response.ok) throw new Error('Failed to clear flag');
    return response.json();
  }

  async escalateToHR(employeeId: number): Promise<{ message: string; hr_email: string }> {
    if (USE_MOCK) return mockApi.escalateToHR(employeeId);
    const response = await fetch(`/api/actions/escalate/${employeeId}`, {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${this.getToken()}` },
    });
    if (!response.ok) throw new Error('Failed to escalate');
    return response.json();
  }

  async addComment(employeeId: number, content: string, isInternal: boolean = true): Promise<{ message: string; id: number }> {
    if (USE_MOCK) return mockApi.addComment(employeeId, content);
    const response = await fetch(`/api/actions/comment/${employeeId}`, {
      method: 'POST',
      headers: { 
        'Authorization': `Bearer ${this.getToken()}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ content, is_internal: isInternal }),
    });
    if (!response.ok) throw new Error('Failed to add comment');
    return response.json();
  }

  // Disputes
  async submitDispute(employeeId: number, description: string, evidenceFiles: string[] = []): Promise<{ message: string; id: number }> {
    if (USE_MOCK) return mockApi.submitDispute(employeeId, description);
    const response = await fetch(`/api/disputes/${employeeId}`, {
      method: 'POST',
      headers: { 
        'Authorization': `Bearer ${this.getToken()}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ description, evidence_files: evidenceFiles }),
    });
    if (!response.ok) throw new Error('Failed to submit dispute');
    return response.json();
  }

  // Admin
  async getAuditLogs(managerId?: number): Promise<AuditLog[]> {
    if (USE_MOCK) return mockApi.getAuditLogs();
    const query = managerId ? `?manager_id=${managerId}` : '';
    const response = await fetch(`/api/admin/audit-logs${query}`, {
      headers: { 'Authorization': `Bearer ${this.getToken()}` },
    });
    if (!response.ok) throw new Error('Failed to get audit logs');
    return response.json();
  }

  async getSystemConfig(): Promise<SystemConfig> {
    if (USE_MOCK) return mockApi.getSystemConfig();
    const response = await fetch('/api/admin/config', {
      headers: { 'Authorization': `Bearer ${this.getToken()}` },
    });
    if (!response.ok) throw new Error('Failed to get config');
    return response.json();
  }

  async updateSystemConfig(config: Partial<SystemConfig>): Promise<{ message: string }> {
    if (USE_MOCK) return mockApi.updateSystemConfig(config);
    const response = await fetch('/api/admin/config', {
      method: 'PUT',
      headers: { 
        'Authorization': `Bearer ${this.getToken()}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(config),
    });
    if (!response.ok) throw new Error('Failed to update config');
    return response.json();
  }

  async cleanupOldData(): Promise<{ message: string; biometric_logs_deleted: number; geolocation_logs_deleted: number }> {
    if (USE_MOCK) return mockApi.cleanupOldData();
    const response = await fetch('/api/admin/cleanup-old-data', {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${this.getToken()}` },
    });
    if (!response.ok) throw new Error('Failed to cleanup');
    return response.json();
  }

  // Heartbeat
  async getHeartbeatStatus(): Promise<HeartbeatStatus[]> {
    if (USE_MOCK) return mockApi.getHeartbeatStatus();
    const response = await fetch('/api/heartbeat/status', {
      headers: { 'Authorization': `Bearer ${this.getToken()}` },
    });
    if (!response.ok) throw new Error('Failed to get heartbeat');
    return response.json();
  }

  // Export
  async exportCSV(status?: string): Promise<Blob> {
    if (USE_MOCK) return mockApi.exportCSV(status);
    const query = status ? `?status=${status}` : '';
    const response = await fetch(`/api/export/csv${query}`, {
      headers: { 'Authorization': `Bearer ${this.getToken()}` },
    });
    if (!response.ok) throw new Error('Export failed');
    return response.blob();
  }
}

export const api = new ApiService();
