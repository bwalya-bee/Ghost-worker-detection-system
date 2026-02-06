import { useState } from 'react';
import { 
  Users, AlertTriangle, AlertOctagon, RefreshCw,
  TrendingUp, Activity, Fingerprint
} from 'lucide-react';
import { useDashboard } from '@/hooks/useDashboard';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Alert, AlertDescription } from '@/components/ui/alert';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';
import type { GhostStatus } from '@/types';

interface DashboardProps {
  onFilterByStatus?: (status: GhostStatus) => void;
}

const GHOST_INDEX_COLORS = {
  '0.0-0.2': '#22c55e',  // Green
  '0.2-0.4': '#84cc16',  // Lime
  '0.4-0.6': '#eab308',  // Yellow
  '0.6-0.8': '#f97316',  // Orange
  '0.8-1.0': '#ef4444',  // Red
};

const STATUS_COLORS = {
  healthy: '#22c55e',
  potential_ghost: '#eab308',
  flagged_ghost: '#ef4444',
};

export function Dashboard({ onFilterByStatus }: DashboardProps) {
  const { stats, chartData, heartbeatStatus, isLoading, error, refresh } = useDashboard();
  const [isRefreshing, setIsRefreshing] = useState(false);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await refresh();
    setIsRefreshing(false);
  };

  const handleStatCardClick = (status: GhostStatus) => {
    onFilterByStatus?.(status);
  };

  if (isLoading) {
    return <DashboardSkeleton />;
  }

  if (error) {
    return (
      <Alert variant="destructive" className="m-4">
        <AlertOctagon className="w-4 h-4" />
        <AlertDescription>{error}</AlertDescription>
      </Alert>
    );
  }

  const staleApis = heartbeatStatus.filter(h => h.status !== 'online');

  // Prepare chart data
  const giDistributionData = chartData?.ghost_index_distribution 
    ? Object.entries(chartData.ghost_index_distribution).map(([range, count]) => ({
        range,
        count,
        fill: GHOST_INDEX_COLORS[range as keyof typeof GHOST_INDEX_COLORS],
      }))
    : [];

  const deptData = chartData?.department_breakdown
    ? Object.entries(chartData.department_breakdown).map(([dept, data]) => ({
        name: dept,
        total: data.total,
        potential: data.potential,
        flagged: data.flagged,
      }))
    : [];

  const statusData = stats ? [
    { name: 'Healthy', value: stats.total_employees - stats.potential_ghosts - stats.flagged_ghosts, fill: STATUS_COLORS.healthy },
    { name: 'Potential', value: stats.potential_ghosts, fill: STATUS_COLORS.potential_ghost },
    { name: 'Flagged', value: stats.flagged_ghosts, fill: STATUS_COLORS.flagged_ghost },
  ] : [];

  return (
    <div className="space-y-6 p-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
          <p className="text-gray-500">Monitor and identify ghost workers across your organization</p>
        </div>
        <Button 
          variant="outline" 
          size="sm" 
          onClick={handleRefresh}
          disabled={isRefreshing}
        >
          <RefreshCw className={`w-4 h-4 mr-2 ${isRefreshing ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      </div>

      {/* Data Stale Warning */}
      {staleApis.length > 0 && (
        <Alert className="bg-amber-50 border-amber-200">
          <AlertTriangle className="w-4 h-4 text-amber-600" />
          <AlertDescription className="text-amber-800">
            <strong>Data Stale Warning:</strong> {staleApis.length} API{staleApis.length > 1 ? 's are' : ' is'} offline. 
            AI flagging is paused to prevent false positives.
            <div className="mt-2 flex gap-2">
              {staleApis.map(api => (
                <Badge key={api.api} variant="outline" className="bg-white">
                  {api.api}: {api.hours_since}h offline
                </Badge>
              ))}
            </div>
          </AlertDescription>
        </Alert>
      )}

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card 
          className="cursor-pointer hover:shadow-lg transition-shadow"
          onClick={() => handleStatCardClick('healthy')}
        >
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">Total Employees</CardTitle>
            <div className="p-2 bg-blue-100 rounded-lg">
              <Users className="w-5 h-5 text-blue-600" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-gray-900">{stats?.total_employees || 0}</div>
            <p className="text-xs text-gray-500 mt-1">Active in system</p>
          </CardContent>
        </Card>

        <Card 
          className="cursor-pointer hover:shadow-lg transition-shadow border-amber-200"
          onClick={() => handleStatCardClick('potential_ghost')}
        >
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">Potential Ghosts</CardTitle>
            <div className="p-2 bg-amber-100 rounded-lg">
              <AlertTriangle className="w-5 h-5 text-amber-600" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-amber-600">{stats?.potential_ghosts || 0}</div>
            <p className="text-xs text-gray-500 mt-1">GI: 0.4 - 0.7 (Yellow Flag)</p>
          </CardContent>
        </Card>

        <Card 
          className="cursor-pointer hover:shadow-lg transition-shadow border-red-200"
          onClick={() => handleStatCardClick('flagged_ghost')}
        >
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">Flagged Ghosts</CardTitle>
            <div className="p-2 bg-red-100 rounded-lg">
              <AlertOctagon className="w-5 h-5 text-red-600" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-red-600">{stats?.flagged_ghosts || 0}</div>
            <p className="text-xs text-gray-500 mt-1">GI: &gt; 0.7 (Red Flag)</p>
          </CardContent>
        </Card>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Ghost Index Distribution */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Activity className="w-5 h-5 text-gray-500" />
              Ghost Index Distribution
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={giDistributionData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="range" />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                    {giDistributionData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.fill} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="flex justify-center gap-4 mt-4 text-xs">
              <div className="flex items-center gap-1">
                <div className="w-3 h-3 rounded-full bg-green-500" />
                <span>Healthy</span>
              </div>
              <div className="flex items-center gap-1">
                <div className="w-3 h-3 rounded-full bg-yellow-500" />
                <span>Potential</span>
              </div>
              <div className="flex items-center gap-1">
                <div className="w-3 h-3 rounded-full bg-red-500" />
                <span>Flagged</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Status Overview */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-gray-500" />
              Status Overview
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={statusData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {statusData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.fill} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Department Breakdown */}
      {deptData.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Department Breakdown</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={deptData} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis type="number" />
                  <YAxis dataKey="name" type="category" width={100} />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="total" fill="#3b82f6" name="Total" radius={[0, 4, 4, 0]} />
                  <Bar dataKey="potential" fill="#eab308" name="Potential" radius={[0, 4, 4, 0]} />
                  <Bar dataKey="flagged" fill="#ef4444" name="Flagged" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Data Sources Status */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Fingerprint className="w-5 h-5 text-gray-500" />
            Data Sources Status
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {heartbeatStatus.map((api) => (
              <div 
                key={api.api} 
                className={`p-4 rounded-lg border ${
                  api.status === 'online' ? 'bg-green-50 border-green-200' :
                  api.status === 'stale' ? 'bg-amber-50 border-amber-200' : 'bg-red-50 border-red-200'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className={`w-3 h-3 rounded-full ${
                    api.status === 'online' ? 'bg-green-500' :
                    api.status === 'stale' ? 'bg-amber-500' : 'bg-red-500'
                  }`} />
                  <div>
                    <p className="font-medium capitalize">{api.api}</p>
                    <p className={`text-sm ${
                      api.status === 'online' ? 'text-green-600' :
                      api.status === 'stale' ? 'text-amber-600' : 'text-red-600'
                    }`}>
                      {api.status} • {api.hours_since}h ago
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6 p-6">
      <div className="flex items-center justify-between">
        <div>
          <Skeleton className="h-8 w-32" />
          <Skeleton className="h-4 w-64 mt-2" />
        </div>
        <Skeleton className="h-10 w-24" />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {[1, 2, 3].map((i) => (
          <Card key={i}>
            <CardHeader>
              <Skeleton className="h-5 w-32" />
            </CardHeader>
            <CardContent>
              <Skeleton className="h-10 w-20" />
              <Skeleton className="h-4 w-40 mt-2" />
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {[1, 2].map((i) => (
          <Card key={i}>
            <CardHeader>
              <Skeleton className="h-6 w-40" />
            </CardHeader>
            <CardContent>
              <Skeleton className="h-64 w-full" />
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
