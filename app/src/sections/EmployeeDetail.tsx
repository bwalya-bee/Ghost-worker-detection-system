import { useState } from 'react';
import { 
  ArrowLeft, User, Building2, Briefcase, Calendar, 
  Fingerprint, Activity, MapPin, AlertTriangle, 
  CheckCircle, MessageSquare, Send, Upload,
  FileText, CheckSquare, Flag
} from 'lucide-react';
import type { Employee } from '@/types';
import { useEmployeeDetail } from '@/hooks/useEmployees';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  Alert,
  AlertDescription,
} from '@/components/ui/alert';
import { api } from '@/services/api';
import { useAuth } from '@/hooks/useAuth';

interface EmployeeDetailProps {
  employee: Employee;
  onBack: () => void;
  onUpdate?: () => void;
}

export function EmployeeDetailView({ employee, onBack, onUpdate }: EmployeeDetailProps) {
  const { hasRole } = useAuth();
  const { employee: detail, isLoading, error, refresh } = useEmployeeDetail(employee.id);
  const [activeTab, setActiveTab] = useState('overview');
  
  // Action dialogs
  const [showClearDialog, setShowClearDialog] = useState(false);
  const [showEscalateDialog, setShowEscalateDialog] = useState(false);
  const [showCommentDialog, setShowCommentDialog] = useState(false);
  const [showDisputeDialog, setShowDisputeDialog] = useState(false);
  
  // Form states
  const [clearReasoning, setClearReasoning] = useState('');
  const [commentText, setCommentText] = useState('');
  const [disputeText, setDisputeText] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleClearFlag = async () => {
    if (clearReasoning.length < 10) return;
    setIsSubmitting(true);
    try {
      await api.clearFlag(employee.id, clearReasoning);
      setShowClearDialog(false);
      setClearReasoning('');
      refresh();
      onUpdate?.();
    } catch (err) {
      console.error('Failed to clear flag:', err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEscalate = async () => {
    setIsSubmitting(true);
    try {
      await api.escalateToHR(employee.id);
      setShowEscalateDialog(false);
      refresh();
      onUpdate?.();
    } catch (err) {
      console.error('Failed to escalate:', err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleAddComment = async () => {
    if (!commentText.trim()) return;
    setIsSubmitting(true);
    try {
      await api.addComment(employee.id, commentText, true);
      setShowCommentDialog(false);
      setCommentText('');
      refresh();
    } catch (err) {
      console.error('Failed to add comment:', err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSubmitDispute = async () => {
    if (!disputeText.trim()) return;
    setIsSubmitting(true);
    try {
      await api.submitDispute(employee.id, disputeText);
      setShowDisputeDialog(false);
      setDisputeText('');
      refresh();
    } catch (err) {
      console.error('Failed to submit dispute:', err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const getGhostIndexColor = (gi: number) => {
    if (gi < 0.4) return 'text-green-600 bg-green-50';
    if (gi < 0.7) return 'text-amber-600 bg-amber-50';
    return 'text-red-600 bg-red-50';
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'healthy':
        return <Badge className="bg-green-100 text-green-700 border-green-200"><CheckCircle className="w-3 h-3 mr-1" /> Healthy</Badge>;
      case 'potential_ghost':
        return <Badge className="bg-amber-100 text-amber-700 border-amber-200"><AlertTriangle className="w-3 h-3 mr-1" /> Potential Ghost</Badge>;
      case 'flagged_ghost':
        return <Badge className="bg-red-100 text-red-700 border-red-200"><Flag className="w-3 h-3 mr-1" /> Flagged Ghost</Badge>;
      default:
        return null;
    }
  };

  if (isLoading) {
    return <EmployeeDetailSkeleton onBack={onBack} />;
  }

  if (error || !detail) {
    return (
      <div className="p-6">
        <Button variant="outline" onClick={onBack} className="mb-4">
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back
        </Button>
        <Alert variant="destructive">
          <AlertDescription>{error || 'Failed to load employee details'}</AlertDescription>
        </Alert>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="outline" onClick={onBack}>
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back
          </Button>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">{detail.full_name}</h1>
            <p className="text-gray-500">{detail.employee_id} • {detail.job_title}</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          {getStatusBadge(detail.ghost_status)}
          <div className={`px-4 py-2 rounded-lg font-bold ${getGhostIndexColor(detail.ghost_index)}`}>
            GI: {detail.ghost_index.toFixed(2)}
          </div>
        </div>
      </div>

      {/* Action Center - Only for Managers/Admins */}
      {hasRole('manager') && detail.ghost_status !== 'healthy' && (
        <Card className="border-amber-200 bg-amber-50/50">
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <CheckSquare className="w-5 h-5" />
              Action Center
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-3">
              <Button 
                variant="outline" 
                className="bg-white"
                onClick={() => setShowClearDialog(true)}
              >
                <CheckCircle className="w-4 h-4 mr-2 text-green-600" />
                Clear Flag
              </Button>
              <Button 
                variant="outline"
                className="bg-white"
                onClick={() => setShowEscalateDialog(true)}
              >
                <Send className="w-4 h-4 mr-2 text-blue-600" />
                Escalate to HR
              </Button>
              <Button 
                variant="outline"
                className="bg-white"
                onClick={() => setShowCommentDialog(true)}
              >
                <MessageSquare className="w-4 h-4 mr-2 text-gray-600" />
                Add Comment
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Employee Self-Service - Dispute Button */}
      {hasRole('employee') && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Dispute Your Status</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-gray-600 mb-4">
              If you believe your Ghost Index is incorrect, you can submit a dispute with evidence of your work activity.
            </p>
            <Button onClick={() => setShowDisputeDialog(true)}>
              <Upload className="w-4 h-4 mr-2" />
              Submit Dispute
            </Button>
          </CardContent>
        </Card>
      )}

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-4 lg:w-auto">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="evidence">Evidence</TabsTrigger>
          <TabsTrigger value="activity">Activity</TabsTrigger>
          <TabsTrigger value="comments">Comments ({detail.comments.length})</TabsTrigger>
        </TabsList>

        {/* Overview Tab */}
        <TabsContent value="overview" className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Profile Info */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <User className="w-5 h-5 text-gray-500" />
                  Profile Information
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center gap-3">
                  <Building2 className="w-4 h-4 text-gray-400" />
                  <div>
                    <p className="text-sm text-gray-500">Department</p>
                    <p className="font-medium">{detail.department || 'Unassigned'}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <Briefcase className="w-4 h-4 text-gray-400" />
                  <div>
                    <p className="text-sm text-gray-500">Job Title</p>
                    <p className="font-medium">{detail.job_title}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <Calendar className="w-4 h-4 text-gray-400" />
                  <div>
                    <p className="text-sm text-gray-500">Hire Date</p>
                    <p className="font-medium">
                      {detail.hire_date ? new Date(detail.hire_date).toLocaleDateString() : 'N/A'}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Gap Metrics */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <Activity className="w-5 h-5 text-gray-500" />
                  Gap Metrics
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-sm text-gray-600 flex items-center gap-2">
                      <Fingerprint className="w-4 h-4" />
                      Biometric Gap
                    </span>
                    <span className="font-medium">{detail.gaps.biometric_gap_days} days</span>
                  </div>
                  <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                    <div 
                      className={`h-full rounded-full ${detail.gaps.biometric_gap_days > 7 ? 'bg-red-500' : detail.gaps.biometric_gap_days > 3 ? 'bg-amber-500' : 'bg-green-500'}`}
                      style={{ width: `${Math.min((detail.gaps.biometric_gap_days / 30) * 100, 100)}%` }}
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-sm text-gray-600 flex items-center gap-2">
                      <Activity className="w-4 h-4" />
                      Activity Gap
                    </span>
                    <span className="font-medium">{(detail.gaps.activity_gap_score * 100).toFixed(0)}%</span>
                  </div>
                  <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                    <div 
                      className={`h-full rounded-full ${detail.gaps.activity_gap_score > 0.7 ? 'bg-red-500' : detail.gaps.activity_gap_score > 0.4 ? 'bg-amber-500' : 'bg-green-500'}`}
                      style={{ width: `${detail.gaps.activity_gap_score * 100}%` }}
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-sm text-gray-600 flex items-center gap-2">
                      <MapPin className="w-4 h-4" />
                      Geolocation Gap
                    </span>
                    <span className="font-medium">{(detail.gaps.geolocation_gap_score * 100).toFixed(0)}%</span>
                  </div>
                  <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                    <div 
                      className={`h-full rounded-full ${detail.gaps.geolocation_gap_score > 0.7 ? 'bg-red-500' : detail.gaps.geolocation_gap_score > 0.4 ? 'bg-amber-500' : 'bg-green-500'}`}
                      style={{ width: `${detail.gaps.geolocation_gap_score * 100}%` }}
                    />
                  </div>
                </div>

                <div className="pt-4 border-t">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-600">Confidence Score</span>
                    <span className="font-bold text-lg">{detail.confidence_score.toFixed(1)}%</span>
                  </div>
                  <div className="h-3 bg-gray-200 rounded-full overflow-hidden mt-2">
                    <div 
                      className={`h-full rounded-full ${detail.confidence_score > 80 ? 'bg-green-500' : detail.confidence_score > 50 ? 'bg-amber-500' : 'bg-red-500'}`}
                      style={{ width: `${detail.confidence_score}%` }}
                    />
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Evidence Tab */}
        <TabsContent value="evidence">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <FileText className="w-5 h-5 text-gray-500" />
                Evidence Breakdown
              </CardTitle>
            </CardHeader>
            <CardContent>
              {detail.flags.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  <CheckCircle className="w-12 h-12 mx-auto mb-4 text-green-500" />
                  <p className="text-lg font-medium">No Evidence Found</p>
                  <p className="text-sm">This employee has no flagged issues</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {detail.flags.map((flag) => (
                    <div key={flag.id} className="border rounded-lg p-4">
                      <div className="flex items-center justify-between mb-3">
                        <Badge variant={flag.flag_type === 'flagged_ghost' ? 'destructive' : 'default'}>
                          {flag.flag_type.replace('_', ' ').toUpperCase()}
                        </Badge>
                        <span className="text-sm text-gray-500">
                          {new Date(flag.flagged_at).toLocaleString()}
                        </span>
                      </div>
                      {flag.is_resolved && (
                        <div className="mb-3 p-2 bg-green-50 rounded-lg flex items-center gap-2">
                          <CheckCircle className="w-4 h-4 text-green-600" />
                          <span className="text-sm text-green-700">
                            Resolved on {flag.resolved_at ? new Date(flag.resolved_at).toLocaleDateString() : 'N/A'}
                          </span>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Activity Tab */}
        <TabsContent value="activity" className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-sm flex items-center gap-2">
                  <Fingerprint className="w-4 h-4" />
                  Recent Biometric Activity
                </CardTitle>
              </CardHeader>
              <CardContent>
                {detail.recent_biometric.length === 0 ? (
                  <p className="text-gray-500 text-sm">No recent biometric data</p>
                ) : (
                  <div className="space-y-2">
                    {detail.recent_biometric.slice(0, 5).map((log, idx) => (
                      <div key={idx} className="flex items-center justify-between text-sm">
                        <span>{new Date(log.timestamp).toLocaleDateString()}</span>
                        <span className="text-gray-500">{log.location || 'Unknown'}</span>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-sm flex items-center gap-2">
                  <Activity className="w-4 h-4" />
                  Recent System Activity
                </CardTitle>
              </CardHeader>
              <CardContent>
                {detail.recent_activity.length === 0 ? (
                  <p className="text-gray-500 text-sm">No recent activity</p>
                ) : (
                  <div className="space-y-2">
                    {detail.recent_activity.slice(0, 5).map((log, idx) => (
                      <div key={idx} className="flex items-center justify-between text-sm">
                        <span>{log.type}</span>
                        <span className="text-gray-500">{new Date(log.timestamp).toLocaleDateString()}</span>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-sm flex items-center gap-2">
                  <MapPin className="w-4 h-4" />
                  Recent Geolocation
                </CardTitle>
              </CardHeader>
              <CardContent>
                {detail.recent_geolocation.length === 0 ? (
                  <p className="text-gray-500 text-sm">No recent geolocation data</p>
                ) : (
                  <div className="space-y-2">
                    {detail.recent_geolocation.slice(0, 5).map((log, idx) => (
                      <div key={idx} className="flex items-center justify-between text-sm">
                        <span>{new Date(log.timestamp).toLocaleDateString()}</span>
                        <Badge variant={log.within_geofence ? 'default' : 'destructive'} className="text-xs">
                          {log.within_geofence ? 'Inside' : 'Outside'}
                        </Badge>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Comments Tab */}
        <TabsContent value="comments">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-lg flex items-center gap-2">
                <MessageSquare className="w-5 h-5 text-gray-500" />
                Comments & Notes
              </CardTitle>
              {hasRole('manager') && (
                <Button size="sm" onClick={() => setShowCommentDialog(true)}>
                  Add Comment
                </Button>
              )}
            </CardHeader>
            <CardContent>
              {detail.comments.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  <MessageSquare className="w-12 h-12 mx-auto mb-4 opacity-50" />
                  <p className="text-lg font-medium">No Comments</p>
                  <p className="text-sm">No manager notes for this employee</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {detail.comments.map((comment) => (
                    <div key={comment.id} className="border rounded-lg p-4">
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 font-semibold text-sm">
                            {comment.author?.split(' ').map(n => n[0]).join('') || '?'}
                          </div>
                          <span className="font-medium">{comment.author || 'Unknown'}</span>
                          {comment.is_internal && (
                            <Badge variant="outline" className="text-xs">Internal</Badge>
                          )}
                        </div>
                        <span className="text-sm text-gray-500">
                          {new Date(comment.created_at).toLocaleString()}
                        </span>
                      </div>
                      <p className="text-gray-700">{comment.content}</p>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Clear Flag Dialog */}
      <Dialog open={showClearDialog} onOpenChange={setShowClearDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Clear Flag</DialogTitle>
            <DialogDescription>
              You must provide reasoning for clearing this flag. This will be logged for audit purposes.
            </DialogDescription>
          </DialogHeader>
          <Textarea
            placeholder="Enter your reasoning (minimum 10 characters)..."
            value={clearReasoning}
            onChange={(e) => setClearReasoning(e.target.value)}
            className="min-h-[100px]"
          />
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowClearDialog(false)}>Cancel</Button>
            <Button 
              onClick={handleClearFlag}
              disabled={clearReasoning.length < 10 || isSubmitting}
            >
              {isSubmitting ? 'Submitting...' : 'Clear Flag'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Escalate Dialog */}
      <Dialog open={showEscalateDialog} onOpenChange={setShowEscalateDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Escalate to HR</DialogTitle>
            <DialogDescription>
              This will send a detailed PDF report to hr@company.com with all evidence and metrics.
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <div className="flex items-center gap-3 p-3 bg-blue-50 rounded-lg">
              <Send className="w-5 h-5 text-blue-600" />
              <div>
                <p className="font-medium text-blue-900">HR Report</p>
                <p className="text-sm text-blue-700">A comprehensive report will be generated and sent automatically.</p>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowEscalateDialog(false)}>Cancel</Button>
            <Button onClick={handleEscalate} disabled={isSubmitting}>
              {isSubmitting ? 'Escalating...' : 'Escalate to HR'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add Comment Dialog */}
      <Dialog open={showCommentDialog} onOpenChange={setShowCommentDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Comment</DialogTitle>
            <DialogDescription>
              Add a note to this employee's profile. Internal notes are only visible to managers.
            </DialogDescription>
          </DialogHeader>
          <Textarea
            placeholder="Enter your comment..."
            value={commentText}
            onChange={(e) => setCommentText(e.target.value)}
            className="min-h-[100px]"
          />
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCommentDialog(false)}>Cancel</Button>
            <Button 
              onClick={handleAddComment}
              disabled={!commentText.trim() || isSubmitting}
            >
              {isSubmitting ? 'Adding...' : 'Add Comment'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dispute Dialog */}
      <Dialog open={showDisputeDialog} onOpenChange={setShowDisputeDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Submit Dispute</DialogTitle>
            <DialogDescription>
              Explain why you believe your Ghost Index is incorrect. You can also upload supporting documents.
            </DialogDescription>
          </DialogHeader>
          <Textarea
            placeholder="Describe your dispute and provide evidence..."
            value={disputeText}
            onChange={(e) => setDisputeText(e.target.value)}
            className="min-h-[100px]"
          />
          <div className="flex items-center gap-2 p-3 border-2 border-dashed border-gray-300 rounded-lg">
            <Upload className="w-5 h-5 text-gray-400" />
            <span className="text-sm text-gray-500">Drag files here or click to upload (coming soon)</span>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowDisputeDialog(false)}>Cancel</Button>
            <Button 
              onClick={handleSubmitDispute}
              disabled={!disputeText.trim() || isSubmitting}
            >
              {isSubmitting ? 'Submitting...' : 'Submit Dispute'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function EmployeeDetailSkeleton({ onBack }: { onBack: () => void }) {
  return (
    <div className="space-y-6 p-6">
      <div className="flex items-center gap-4">
        <Button variant="outline" onClick={onBack}>
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back
        </Button>
        <div>
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-4 w-32 mt-2" />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Skeleton className="h-64" />
        <Skeleton className="h-64" />
      </div>
    </div>
  );
}
