import { useState, useEffect, useCallback } from 'react';
import type { DashboardStats, ChartData, HeartbeatStatus } from '@/types';
import { api } from '@/services/api';

export function useDashboard() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [chartData, setChartData] = useState<ChartData | null>(null);
  const [heartbeatStatus, setHeartbeatStatus] = useState<HeartbeatStatus[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchDashboardData = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [statsData, chartDataResult, heartbeatData] = await Promise.all([
        api.getDashboardStats(),
        api.getChartData(),
        api.getHeartbeatStatus(),
      ]);
      setStats(statsData);
      setChartData(chartDataResult);
      setHeartbeatStatus(heartbeatData);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch dashboard data');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboardData();
    
    // Refresh every 5 minutes
    const interval = setInterval(fetchDashboardData, 5 * 60 * 1000);
    return () => clearInterval(interval);
  }, [fetchDashboardData]);

  return {
    stats,
    chartData,
    heartbeatStatus,
    isLoading,
    error,
    refresh: fetchDashboardData,
  };
}
