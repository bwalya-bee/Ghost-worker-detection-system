import { useState } from 'react';
import { NavigationBar } from '@/components/NavigationBar';
import { Dashboard } from '@/sections/Dashboard';
import { EmployeeList } from '@/sections/EmployeeList';
import { EmployeeDetailView } from '@/sections/EmployeeDetail';
import { AdminPanel } from '@/sections/AdminPanel';
import { Login } from '@/sections/Login';
import { useAuth } from '@/hooks/useAuth';
import type { Employee, GhostStatus, Notification } from '@/types';
import { Button } from '@/components/ui/button';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Shield, Users, BarChart3 } from 'lucide-react';

// Mock notifications for demo
const MOCK_NOTIFICATIONS: Notification[] = [
  {
    id: 1,
    title: 'New Flagged Ghost',
    message: 'Employee #1234 has been flagged with GI: 0.85',
    type: 'warning',
    created_at: new Date(Date.now() - 1000 * 60 * 30).toISOString(),
    read: false,
  },
  {
    id: 2,
    title: 'Data Stale Warning',
    message: 'Biometric API has been offline for 6 hours',
    type: 'error',
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 2).toISOString(),
    read: false,
  },
  {
    id: 3,
    title: 'AI Evaluation Complete',
    message: 'Batch evaluation of 150 employees completed',
    type: 'info',
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 4).toISOString(),
    read: true,
  },
];

// Mock heartbeat status for demo
const MOCK_HEARTBEAT = [
  { api: 'biometrics', status: 'online' as const, hours_since: 0.5, last_heartbeat: new Date().toISOString() },
  { api: 'geolocation', status: 'online' as const, hours_since: 0.3, last_heartbeat: new Date().toISOString() },
  { api: 'activity', status: 'online' as const, hours_since: 0.8, last_heartbeat: new Date().toISOString() },
];

type ViewState = 
  | { type: 'dashboard' }
  | { type: 'employees'; filter?: GhostStatus }
  | { type: 'employee-detail'; employee: Employee }
  | { type: 'admin' };

function MainApp() {
  const { user, hasRole } = useAuth();
  const [view, setView] = useState<ViewState>({ type: 'dashboard' });
  const [notifications, setNotifications] = useState<Notification[]>(MOCK_NOTIFICATIONS);
  const [activeTab, setActiveTab] = useState('dashboard');

  const handleMarkNotificationRead = (id: number) => {
    setNotifications(prev => 
      prev.map(n => n.id === id ? { ...n, read: true } : n)
    );
  };

  const handleFilterByStatus = (status: GhostStatus) => {
    setView({ type: 'employees', filter: status });
    setActiveTab('employees');
  };

  const handleViewEmployee = (employee: Employee) => {
    setView({ type: 'employee-detail', employee });
  };

  const handleBackFromDetail = () => {
    setView({ type: 'employees' });
  };

  const handleEmployeeUpdate = () => {
    // Refresh data after actions
  };

  const renderContent = () => {
    switch (view.type) {
      case 'dashboard':
        return <Dashboard onFilterByStatus={handleFilterByStatus} />;
      case 'employees':
        return (
          <EmployeeList 
            initialFilter={view.filter} 
            onViewEmployee={handleViewEmployee}
          />
        );
      case 'employee-detail':
        return (
          <EmployeeDetailView 
            employee={view.employee}
            onBack={handleBackFromDetail}
            onUpdate={handleEmployeeUpdate}
          />
        );
      case 'admin':
        return <AdminPanel />;
      default:
        return <Dashboard onFilterByStatus={handleFilterByStatus} />;
    }
  };

  // Employee view is simplified
  if (hasRole('employee')) {
    return (
      <div className="min-h-screen bg-gray-50">
        <NavigationBar 
          notifications={notifications}
          heartbeatStatus={MOCK_HEARTBEAT}
          onMarkNotificationRead={handleMarkNotificationRead}
        />
        <main className="max-w-7xl mx-auto">
          {user?.id && (
            <EmployeeDetailView 
              employee={{
                id: 1,
                employee_id: 'EMP001',
                full_name: user.full_name,
                email: user.email,
                job_title: 'Software Engineer',
                ghost_index: 0.25,
                ghost_status: 'healthy',
                confidence_score: 85.5,
              }}
              onBack={() => {}}
            />
          )}
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <NavigationBar 
        notifications={notifications}
        heartbeatStatus={MOCK_HEARTBEAT}
        onMarkNotificationRead={handleMarkNotificationRead}
      />
      
      <div className="flex">
        {/* Sidebar Navigation */}
        <aside className="w-64 bg-white border-r border-gray-200 min-h-[calc(100vh-73px)] hidden lg:block">
          <nav className="p-4 space-y-2">
            <Button
              variant={view.type === 'dashboard' ? 'default' : 'ghost'}
              className="w-full justify-start"
              onClick={() => {
                setView({ type: 'dashboard' });
                setActiveTab('dashboard');
              }}
            >
              <BarChart3 className="w-4 h-4 mr-2" />
              Dashboard
            </Button>
            
            <Button
              variant={view.type === 'employees' || view.type === 'employee-detail' ? 'default' : 'ghost'}
              className="w-full justify-start"
              onClick={() => {
                setView({ type: 'employees' });
                setActiveTab('employees');
              }}
            >
              <Users className="w-4 h-4 mr-2" />
              Employees
            </Button>
            
            {hasRole('super_admin') && (
              <Button
                variant={view.type === 'admin' ? 'default' : 'ghost'}
                className="w-full justify-start"
                onClick={() => {
                  setView({ type: 'admin' });
                  setActiveTab('admin');
                }}
              >
                <Shield className="w-4 h-4 mr-2" />
                Admin Panel
              </Button>
            )}
          </nav>
        </aside>

        {/* Mobile Navigation */}
        <div className="lg:hidden w-full bg-white border-b border-gray-200">
          <Tabs value={activeTab} onValueChange={(v) => {
            setActiveTab(v);
            switch (v) {
              case 'dashboard': setView({ type: 'dashboard' }); break;
              case 'employees': setView({ type: 'employees' }); break;
              case 'admin': setView({ type: 'admin' }); break;
            }
          }}>
            <TabsList className="w-full">
              <TabsTrigger value="dashboard" className="flex-1">
                <BarChart3 className="w-4 h-4 mr-1" />
                Dashboard
              </TabsTrigger>
              <TabsTrigger value="employees" className="flex-1">
                <Users className="w-4 h-4 mr-1" />
                Employees
              </TabsTrigger>
              {hasRole('super_admin') && (
                <TabsTrigger value="admin" className="flex-1">
                  <Shield className="w-4 h-4 mr-1" />
                  Admin
                </TabsTrigger>
              )}
            </TabsList>
          </Tabs>
        </div>

        {/* Main Content */}
        <main className="flex-1">
          {renderContent()}
        </main>
      </div>
    </div>
  );
}

function App() {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Login />;
  }

  return <MainApp />;
}

export default App;
