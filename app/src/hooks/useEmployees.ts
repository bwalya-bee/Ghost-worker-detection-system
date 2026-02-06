import { useState, useEffect, useCallback } from 'react';
import type { Employee, EmployeeDetail, GhostStatus } from '@/types';
import { api } from '@/services/api';

interface UseEmployeesOptions {
  status?: GhostStatus;
  departmentId?: number;
  search?: string;
}

export function useEmployees(options: UseEmployeesOptions = {}) {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchEmployees = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await api.listEmployees({
        status: options.status,
        department_id: options.departmentId,
        search: options.search,
      });
      setEmployees(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch employees');
    } finally {
      setIsLoading(false);
    }
  }, [options.status, options.departmentId, options.search]);

  useEffect(() => {
    fetchEmployees();
  }, [fetchEmployees]);

  return {
    employees,
    isLoading,
    error,
    refresh: fetchEmployees,
  };
}

export function useEmployeeDetail(id: number | null) {
  const [employee, setEmployee] = useState<EmployeeDetail | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchEmployee = useCallback(async () => {
    if (!id) return;
    setIsLoading(true);
    setError(null);
    try {
      const data = await api.getEmployeeDetail(id);
      setEmployee(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch employee');
    } finally {
      setIsLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchEmployee();
  }, [fetchEmployee]);

  return {
    employee,
    isLoading,
    error,
    refresh: fetchEmployee,
  };
}
