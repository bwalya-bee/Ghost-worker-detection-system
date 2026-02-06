import { useState } from 'react';
import { 
  Bell, Settings, LogOut, User, Shield, 
  AlertTriangle
} from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import type { Notification, HeartbeatStatus } from '@/types';

interface NavigationBarProps {
  notifications?: Notification[];
  heartbeatStatus?: HeartbeatStatus[];
  onMarkNotificationRead?: (id: number) => void;
}

export function NavigationBar({ 
  notifications = [], 
  heartbeatStatus = [],
  onMarkNotificationRead 
}: NavigationBarProps) {
  const { user, logout, hasRole } = useAuth();
  const [showNotifications, setShowNotifications] = useState(false);
  const [showSettings, setShowSettings] = useState(false);

  const unreadCount = notifications.filter(n => !n.read).length;
  const staleApis = heartbeatStatus.filter(h => h.status !== 'online');

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'online': return 'bg-green-500';
      case 'stale': return 'bg-yellow-500';
      case 'offline': return 'bg-red-500';
      default: return 'bg-gray-500';
    }
  };

  return (
    <nav className="bg-white border-b border-gray-200 px-4 py-3 sticky top-0 z-50">
      <div className="flex items-center justify-between max-w-7xl mx-auto">
        {/* Left: Logo and Profile */}
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-gradient-to-br from-red-600 to-orange-500 rounded-lg flex items-center justify-center">
              <Shield className="w-5 h-5 text-white" />
            </div>
            <span className="font-bold text-lg text-gray-900 hidden sm:block">
              GhostWatch
            </span>
          </div>
          
          {user && (
            <div className="flex items-center gap-3 pl-4 border-l border-gray-200">
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white font-semibold">
                {user.profile_picture ? (
                  <img 
                    src={user.profile_picture} 
                    alt={user.full_name}
                    className="w-full h-full rounded-full object-cover"
                  />
                ) : (
                  user.full_name.split(' ').map(n => n[0]).join('').toUpperCase()
                )}
              </div>
              <div className="hidden sm:block">
                <p className="text-sm font-medium text-gray-900">{user.full_name}</p>
                <p className="text-xs text-gray-500 capitalize">{user.role.replace('_', ' ')}</p>
              </div>
            </div>
          )}
        </div>

        {/* Right: Actions */}
        <div className="flex items-center gap-2">
          {/* Data Stale Warning */}
          {staleApis.length > 0 && (
            <div className="hidden md:flex items-center gap-2 px-3 py-1.5 bg-amber-50 border border-amber-200 rounded-full mr-2">
              <AlertTriangle className="w-4 h-4 text-amber-600" />
              <span className="text-xs font-medium text-amber-700">
                {staleApis.length} API{staleApis.length > 1 ? 's' : ''} Offline
              </span>
            </div>
          )}

          {/* Notifications */}
          <DropdownMenu open={showNotifications} onOpenChange={setShowNotifications}>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="relative">
                <Bell className="w-5 h-5 text-gray-600" />
                {unreadCount > 0 && (
                  <Badge 
                    variant="destructive" 
                    className="absolute -top-1 -right-1 h-5 w-5 flex items-center justify-center p-0 text-xs"
                  >
                    {unreadCount}
                  </Badge>
                )}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-80">
              <DropdownMenuLabel className="flex items-center justify-between">
                <span>Notifications</span>
                {unreadCount > 0 && (
                  <span className="text-xs text-gray-500">{unreadCount} unread</span>
                )}
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              {notifications.length === 0 ? (
                <div className="py-8 text-center text-gray-500">
                  <Bell className="w-8 h-8 mx-auto mb-2 opacity-50" />
                  <p className="text-sm">No notifications</p>
                </div>
              ) : (
                notifications.slice(0, 5).map((notification) => (
                  <DropdownMenuItem 
                    key={notification.id}
                    className="flex items-start gap-3 p-3 cursor-pointer"
                    onClick={() => onMarkNotificationRead?.(notification.id)}
                  >
                    <div className={`w-2 h-2 rounded-full mt-1.5 flex-shrink-0 ${
                      notification.type === 'error' ? 'bg-red-500' :
                      notification.type === 'warning' ? 'bg-amber-500' : 'bg-blue-500'
                    }`} />
                    <div className="flex-1 min-w-0">
                      <p className={`text-sm font-medium ${notification.read ? 'text-gray-600' : 'text-gray-900'}`}>
                        {notification.title}
                      </p>
                      <p className="text-xs text-gray-500 truncate">{notification.message}</p>
                      <p className="text-xs text-gray-400 mt-1">
                        {new Date(notification.created_at).toLocaleTimeString()}
                      </p>
                    </div>
                    {!notification.read && (
                      <div className="w-2 h-2 bg-blue-500 rounded-full flex-shrink-0" />
                    )}
                  </DropdownMenuItem>
                ))
              )}
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Settings */}
          <Dialog open={showSettings} onOpenChange={setShowSettings}>
            <Button variant="ghost" size="icon" onClick={() => setShowSettings(true)}>
              <Settings className="w-5 h-5 text-gray-600" />
            </Button>
            <DialogContent className="max-w-md">
              <DialogHeader>
                <DialogTitle>Settings</DialogTitle>
              </DialogHeader>
              <div className="space-y-6 py-4">
                {/* API Status */}
                <div>
                  <h4 className="text-sm font-medium text-gray-900 mb-3">API Status</h4>
                  <div className="space-y-2">
                    {heartbeatStatus.map((api) => (
                      <div key={api.api} className="flex items-center justify-between p-2 bg-gray-50 rounded-lg">
                        <div className="flex items-center gap-2">
                          <div className={`w-2.5 h-2.5 rounded-full ${getStatusColor(api.status)}`} />
                          <span className="text-sm capitalize">{api.api}</span>
                        </div>
                        <span className={`text-xs ${
                          api.status === 'online' ? 'text-green-600' :
                          api.status === 'stale' ? 'text-amber-600' : 'text-red-600'
                        }`}>
                          {api.status} ({api.hours_since}h)
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* User Settings */}
                <div>
                  <h4 className="text-sm font-medium text-gray-900 mb-3">Account</h4>
                  <div className="space-y-2">
                    <Button variant="outline" className="w-full justify-start" disabled>
                      <User className="w-4 h-4 mr-2" />
                      Edit Profile
                    </Button>
                    {hasRole('super_admin') && (
                      <Button variant="outline" className="w-full justify-start" disabled>
                        <Shield className="w-4 h-4 mr-2" />
                        System Configuration
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            </DialogContent>
          </Dialog>

          {/* Logout */}
          <Button variant="ghost" size="icon" onClick={logout}>
            <LogOut className="w-5 h-5 text-gray-600" />
          </Button>
        </div>
      </div>
    </nav>
  );
}
