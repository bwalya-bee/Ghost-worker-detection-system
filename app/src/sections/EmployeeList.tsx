import { useState } from 'react';
import { 
  Search, Filter, Download, RefreshCw, User, 
  AlertTriangle, AlertOctagon, CheckCircle, Eye 
} from 'lucide-react';
import { useEmployees } from '@/hooks/useEmployees';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import type { Employee, GhostStatus } from '@/types';
import { api } from '@/services/api';

interface EmployeeListProps {
  initialFilter?: GhostStatus;
  onViewEmployee?: (employee: Employee) => void;
}

const STATUS_CONFIG: Record<GhostStatus, { label: string; color: string; icon: React.ElementType }> = {
  healthy: { label: 'Healthy', color: 'bg-green-100 text-green-700 border-green-200', icon: CheckCircle },
  potential_ghost: { label: 'Potential Ghost', color: 'bg-amber-100 text-amber-700 border-amber-200', icon: AlertTriangle },
  flagged_ghost: { label: 'Flagged Ghost', color: 'bg-red-100 text-red-700 border-red-200', icon: AlertOctagon },
};

export function EmployeeList({ initialFilter, onViewEmployee }: EmployeeListProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<GhostStatus | 'all'>(initialFilter || 'all');
  const [isExporting, setIsExporting] = useState(false);
  
  const { employees, isLoading, error, refresh } = useEmployees({
    status: statusFilter === 'all' ? undefined : statusFilter,
    search: search || undefined,
  });

  const handleExport = async () => {
    setIsExporting(true);
    try {
      const blob = await api.exportCSV(statusFilter === 'all' ? undefined : statusFilter);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `ghost_workers_${statusFilter}_${new Date().toISOString().split('T')[0]}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error('Export failed:', err);
    } finally {
      setIsExporting(false);
    }
  };

  const getGhostIndexColor = (gi: number) => {
    if (gi < 0.4) return 'text-green-600';
    if (gi < 0.7) return 'text-amber-600';
    return 'text-red-600';
  };

  const getGhostIndexBg = (gi: number) => {
    if (gi < 0.4) return 'bg-green-50';
    if (gi < 0.7) return 'bg-amber-50';
    return 'bg-red-50';
  };

  return (
    <Card className="w-full">
      <CardHeader className="pb-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <CardTitle className="text-xl">Employee List</CardTitle>
          
          {/* Filters */}
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <Input
                placeholder="Search employees..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-10 w-full sm:w-64"
              />
            </div>
            
            <Select 
              value={statusFilter} 
              onValueChange={(v) => setStatusFilter(v as GhostStatus | 'all')}
            >
              <SelectTrigger className="w-full sm:w-44">
                <Filter className="w-4 h-4 mr-2" />
                <SelectValue placeholder="Filter by status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="healthy">Healthy</SelectItem>
                <SelectItem value="potential_ghost">Potential Ghost</SelectItem>
                <SelectItem value="flagged_ghost">Flagged Ghost</SelectItem>
              </SelectContent>
            </Select>

            <Button 
              variant="outline" 
              size="icon"
              onClick={refresh}
              disabled={isLoading}
            >
              <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
            </Button>

            <Button 
              variant="outline" 
              onClick={handleExport}
              disabled={isExporting || isLoading}
            >
              <Download className="w-4 h-4 mr-2" />
              {isExporting ? 'Exporting...' : 'Export CSV'}
            </Button>
          </div>
        </div>
      </CardHeader>

      <CardContent>
        {isLoading ? (
          <EmployeeListSkeleton />
        ) : error ? (
          <div className="text-center py-8 text-red-500">
            <p>{error}</p>
            <Button variant="outline" onClick={refresh} className="mt-4">
              Retry
            </Button>
          </div>
        ) : employees.length === 0 ? (
          <div className="text-center py-12 text-gray-500">
            <User className="w-12 h-12 mx-auto mb-4 opacity-50" />
            <p className="text-lg font-medium">No employees found</p>
            <p className="text-sm">Try adjusting your filters</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Employee</TableHead>
                  <TableHead>Department</TableHead>
                  <TableHead>Job Title</TableHead>
                  <TableHead className="text-center">Ghost Index</TableHead>
                  <TableHead className="text-center">Status</TableHead>
                  <TableHead className="text-center">Confidence</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {employees.map((employee) => {
                  const statusConfig = STATUS_CONFIG[employee.ghost_status];
                  const StatusIcon = statusConfig.icon;
                  
                  return (
                    <TableRow 
                      key={employee.id}
                      className="cursor-pointer hover:bg-gray-50"
                      onClick={() => onViewEmployee?.(employee)}
                    >
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white font-semibold text-sm">
                            {employee.profile_picture ? (
                              <img 
                                src={employee.profile_picture} 
                                alt={employee.full_name}
                                className="w-full h-full rounded-full object-cover"
                              />
                            ) : (
                              employee.full_name.split(' ').map(n => n[0]).join('').toUpperCase()
                            )}
                          </div>
                          <div>
                            <p className="font-medium text-gray-900">{employee.full_name}</p>
                            <p className="text-xs text-gray-500">{employee.employee_id}</p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <span className="text-sm text-gray-700">{employee.department || 'Unassigned'}</span>
                      </TableCell>
                      <TableCell>
                        <span className="text-sm text-gray-700">{employee.job_title}</span>
                      </TableCell>
                      <TableCell className="text-center">
                        <div className={`inline-flex items-center gap-2 px-3 py-1 rounded-full ${getGhostIndexBg(employee.ghost_index)}`}>
                          <span className={`font-bold ${getGhostIndexColor(employee.ghost_index)}`}>
                            {employee.ghost_index.toFixed(2)}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell className="text-center">
                        <Badge variant="outline" className={`${statusConfig.color} flex items-center gap-1 w-fit mx-auto`}>
                          <StatusIcon className="w-3 h-3" />
                          {statusConfig.label}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-center">
                        <div className="flex items-center justify-center gap-2">
                          <div className="w-16 h-2 bg-gray-200 rounded-full overflow-hidden">
                            <div 
                              className={`h-full rounded-full ${
                                employee.confidence_score > 80 ? 'bg-green-500' :
                                employee.confidence_score > 50 ? 'bg-amber-500' : 'bg-red-500'
                              }`}
                              style={{ width: `${employee.confidence_score}%` }}
                            />
                          </div>
                          <span className="text-xs text-gray-600">{employee.confidence_score.toFixed(0)}%</span>
                        </div>
                      </TableCell>
                      <TableCell className="text-right">
                        <Button 
                          variant="ghost" 
                          size="sm"
                          onClick={(e) => {
                            e.stopPropagation();
                            onViewEmployee?.(employee);
                          }}
                        >
                          <Eye className="w-4 h-4 mr-1" />
                          View
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function EmployeeListSkeleton() {
  return (
    <div className="space-y-4">
      {[1, 2, 3, 4, 5].map((i) => (
        <div key={i} className="flex items-center gap-4 p-4">
          <Skeleton className="w-10 h-10 rounded-full" />
          <div className="flex-1">
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-3 w-20 mt-1" />
          </div>
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-8 w-20" />
          <Skeleton className="h-8 w-24" />
        </div>
      ))}
    </div>
  );
}
