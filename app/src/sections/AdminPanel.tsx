import { useState, useEffect } from 'react';
import { 
  Shield, Settings, FileText, Trash2, RefreshCw,
  Save, History, SlidersHorizontal
} from 'lucide-react';
import type { AuditLog, SystemConfig } from '@/types';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { api } from '@/services/api';
import { useAuth } from '@/hooks/useAuth';

export function AdminPanel() {
  const { hasRole } = useAuth();
  const [activeTab, setActiveTab] = useState('audit');
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [config, setConfig] = useState<SystemConfig | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [showCleanupDialog, setShowCleanupDialog] = useState(false);
  const [cleanupResult, setCleanupResult] = useState<{biometric_logs_deleted: number; geolocation_logs_deleted: number} | null>(null);

  // Local state for config editing
  const [localWeights, setLocalWeights] = useState({ biometric: 0.5, activity: 0.3, geolocation: 0.2 });
  const [localThresholds, setLocalThresholds] = useState({ healthy: 0.4, potential: 0.7 });

  useEffect(() => {
    if (hasRole('super_admin')) {
      fetchData();
    }
  }, [hasRole]);

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const [logsData, configData] = await Promise.all([
        api.getAuditLogs(),
        api.getSystemConfig(),
      ]);
      setAuditLogs(logsData);
      setConfig(configData);
      setLocalWeights(configData.weights);
      setLocalThresholds(configData.thresholds);
    } catch (err) {
      console.error('Failed to fetch admin data:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSaveConfig = async () => {
    setIsSaving(true);
    try {
      await api.updateSystemConfig({
        weights: localWeights,
        thresholds: localThresholds,
      });
      await fetchData();
    } catch (err) {
      console.error('Failed to save config:', err);
    } finally {
      setIsSaving(false);
    }
  };

  const handleCleanup = async () => {
    try {
      const result = await api.cleanupOldData();
      setCleanupResult(result);
      setShowCleanupDialog(false);
    } catch (err) {
      console.error('Failed to cleanup:', err);
    }
  };

  if (!hasRole('super_admin')) {
    return (
      <div className="p-6 text-center">
        <Shield className="w-16 h-16 mx-auto mb-4 text-gray-400" />
        <h2 className="text-xl font-bold text-gray-900">Access Denied</h2>
        <p className="text-gray-500">Only Super Admins can access this panel.</p>
      </div>
    );
  }

  if (isLoading) {
    return <AdminPanelSkeleton />;
  }

  return (
    <div className="space-y-6 p-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <Shield className="w-7 h-7 text-purple-600" />
            Admin Panel
          </h1>
          <p className="text-gray-500">System configuration and audit logs</p>
        </div>
        <Button variant="outline" onClick={fetchData}>
          <RefreshCw className="w-4 h-4 mr-2" />
          Refresh
        </Button>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-3 lg:w-auto">
          <TabsTrigger value="audit" className="flex items-center gap-2">
            <History className="w-4 h-4" />
            Audit Logs
          </TabsTrigger>
          <TabsTrigger value="config" className="flex items-center gap-2">
            <SlidersHorizontal className="w-4 h-4" />
            AI Configuration
          </TabsTrigger>
          <TabsTrigger value="maintenance" className="flex items-center gap-2">
            <Settings className="w-4 h-4" />
            Maintenance
          </TabsTrigger>
        </TabsList>

        {/* Audit Logs Tab */}
        <TabsContent value="audit">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <History className="w-5 h-5 text-gray-500" />
                Manager Audit Logs
              </CardTitle>
            </CardHeader>
            <CardContent>
              {auditLogs.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  <FileText className="w-12 h-12 mx-auto mb-4 opacity-50" />
                  <p className="text-lg font-medium">No Audit Logs</p>
                  <p className="text-sm">No manager actions have been recorded yet</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Timestamp</TableHead>
                        <TableHead>Manager</TableHead>
                        <TableHead>Action</TableHead>
                        <TableHead>Target Employee</TableHead>
                        <TableHead>Details</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {auditLogs.map((log) => (
                        <TableRow key={log.id}>
                          <TableCell className="whitespace-nowrap">
                            {new Date(log.timestamp).toLocaleString()}
                          </TableCell>
                          <TableCell>{log.manager}</TableCell>
                          <TableCell>
                            <Badge variant="outline" className="capitalize">
                              {log.action.replace('_', ' ')}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            {log.target_employee_id ? (
                              <span className="font-mono text-sm">#{log.target_employee_id}</span>
                            ) : (
                              <span className="text-gray-400">-</span>
                            )}
                          </TableCell>
                          <TableCell>
                            {log.details ? (
                              <pre className="text-xs bg-gray-50 p-2 rounded max-w-xs overflow-auto">
                                {JSON.stringify(log.details, null, 2)}
                              </pre>
                            ) : (
                              <span className="text-gray-400">-</span>
                            )}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* AI Configuration Tab */}
        <TabsContent value="config">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <SlidersHorizontal className="w-5 h-5 text-gray-500" />
                AI Model Weights
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-8">
              {/* Weights */}
              <div className="space-y-6">
                <h4 className="font-medium text-gray-900">Ghost Index Weights</h4>
                <p className="text-sm text-gray-500">
                  Adjust the weights used in the Ghost Index formula: 
                  GI = (w₁ × Gap<sub>B</sub>) + (w₂ × Gap<sub>L</sub>) + (w₃ × Gap<sub>G</sub>)
                </p>

                <div className="space-y-4">
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <Label className="flex items-center gap-2">
                        <span className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 font-bold">B</span>
                        Biometric Weight (w₁)
                      </Label>
                      <span className="font-mono font-bold">{localWeights.biometric.toFixed(2)}</span>
                    </div>
                    <Slider
                      value={[localWeights.biometric]}
                      onValueChange={([v]) => setLocalWeights({ ...localWeights, biometric: v })}
                      min={0}
                      max={1}
                      step={0.05}
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <Label className="flex items-center gap-2">
                        <span className="w-8 h-8 rounded-full bg-green-100 flex items-center justify-center text-green-600 font-bold">L</span>
                        Activity Weight (w₂)
                      </Label>
                      <span className="font-mono font-bold">{localWeights.activity.toFixed(2)}</span>
                    </div>
                    <Slider
                      value={[localWeights.activity]}
                      onValueChange={([v]) => setLocalWeights({ ...localWeights, activity: v })}
                      min={0}
                      max={1}
                      step={0.05}
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <Label className="flex items-center gap-2">
                        <span className="w-8 h-8 rounded-full bg-purple-100 flex items-center justify-center text-purple-600 font-bold">G</span>
                        Geolocation Weight (w₃)
                      </Label>
                      <span className="font-mono font-bold">{localWeights.geolocation.toFixed(2)}</span>
                    </div>
                    <Slider
                      value={[localWeights.geolocation]}
                      onValueChange={([v]) => setLocalWeights({ ...localWeights, geolocation: v })}
                      min={0}
                      max={1}
                      step={0.05}
                    />
                  </div>
                </div>

                <div className="p-4 bg-blue-50 rounded-lg">
                  <p className="text-sm text-blue-800">
                    <strong>Current Sum:</strong> {(localWeights.biometric + localWeights.activity + localWeights.geolocation).toFixed(2)}
                    {(localWeights.biometric + localWeights.activity + localWeights.geolocation).toFixed(2) !== '1.00' && (
                      <span className="text-amber-600 ml-2">(Will be normalized to 1.0)</span>
                    )}
                  </p>
                </div>
              </div>

              <div className="border-t pt-6">
                <h4 className="font-medium text-gray-900 mb-4">Thresholds</h4>
                
                <div className="space-y-4">
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <Label>Healthy Threshold</Label>
                      <span className="font-mono font-bold text-green-600">{localThresholds.healthy.toFixed(2)}</span>
                    </div>
                    <Slider
                      value={[localThresholds.healthy]}
                      onValueChange={([v]) => setLocalThresholds({ ...localThresholds, healthy: v })}
                      min={0}
                      max={1}
                      step={0.05}
                    />
                    <p className="text-xs text-gray-500 mt-1">GI below this value is considered Healthy</p>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <Label>Potential Ghost Threshold</Label>
                      <span className="font-mono font-bold text-amber-600">{localThresholds.potential.toFixed(2)}</span>
                    </div>
                    <Slider
                      value={[localThresholds.potential]}
                      onValueChange={([v]) => setLocalThresholds({ ...localThresholds, potential: v })}
                      min={0}
                      max={1}
                      step={0.05}
                    />
                    <p className="text-xs text-gray-500 mt-1">GI above this value is Flagged Ghost</p>
                  </div>
                </div>
              </div>

              <div className="flex justify-end">
                <Button onClick={handleSaveConfig} disabled={isSaving}>
                  <Save className="w-4 h-4 mr-2" />
                  {isSaving ? 'Saving...' : 'Save Configuration'}
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Maintenance Tab */}
        <TabsContent value="maintenance">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Trash2 className="w-5 h-5 text-gray-500" />
                Data Retention
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="p-4 bg-gray-50 rounded-lg">
                <h4 className="font-medium text-gray-900 mb-2">Current Retention Policy</h4>
                <ul className="space-y-2 text-sm">
                  <li className="flex items-center justify-between">
                    <span>Biometric Logs</span>
                    <Badge variant="outline">{config?.retention.biometric_days || 90} days</Badge>
                  </li>
                  <li className="flex items-center justify-between">
                    <span>Geolocation Logs</span>
                    <Badge variant="outline">{config?.retention.geolocation_days || 90} days</Badge>
                  </li>
                </ul>
              </div>

              <div className="border border-red-200 rounded-lg p-4">
                <h4 className="font-medium text-red-900 mb-2 flex items-center gap-2">
                  <Trash2 className="w-4 h-4" />
                  Manual Cleanup
                </h4>
                <p className="text-sm text-red-700 mb-4">
                  This will permanently delete all biometric and geolocation logs older than the retention period. 
                  This action cannot be undone.
                </p>
                <Button 
                  variant="destructive" 
                  onClick={() => setShowCleanupDialog(true)}
                >
                  <Trash2 className="w-4 h-4 mr-2" />
                  Run Cleanup Now
                </Button>
              </div>

              {cleanupResult && (
                <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
                  <h4 className="font-medium text-green-900 mb-2">Last Cleanup Result</h4>
                  <div className="flex gap-4 text-sm">
                    <div>
                      <span className="text-green-700">Biometric logs deleted:</span>
                      <span className="font-bold ml-2">{cleanupResult.biometric_logs_deleted}</span>
                    </div>
                    <div>
                      <span className="text-green-700">Geolocation logs deleted:</span>
                      <span className="font-bold ml-2">{cleanupResult.geolocation_logs_deleted}</span>
                    </div>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Cleanup Confirmation Dialog */}
      <Dialog open={showCleanupDialog} onOpenChange={setShowCleanupDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="text-red-600 flex items-center gap-2">
              <Trash2 className="w-5 h-5" />
              Confirm Data Cleanup
            </DialogTitle>
            <DialogDescription>
              This will permanently delete all logs older than {config?.retention.biometric_days || 90} days. 
              This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCleanupDialog(false)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleCleanup}>
              <Trash2 className="w-4 h-4 mr-2" />
              Confirm Cleanup
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function AdminPanelSkeleton() {
  return (
    <div className="space-y-6 p-6">
      <Skeleton className="h-8 w-48" />
      <Skeleton className="h-64" />
    </div>
  );
}
