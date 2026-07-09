'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { useWorkspace } from '@/contexts/WorkspaceContext';
import api from '@/lib/axios';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { FolderKanban, CheckSquare, CheckCircle2, Clock, FileText, ArrowRight } from 'lucide-react';
import Link from 'next/link';

interface DashboardStats {
  stats: {
    totalWorkspaces: number;
    totalTasksAssigned: number;
    totalTasksCompleted: number;
  };
  myTasks: any[];
  recentTasks: any[];
  recentDocuments: any[];
  workspaces: any[];
}

export default function DashboardPage() {
  const { user, loading: authLoading } = useAuth();
  const { fetchWorkspaces, setActiveWorkspaceId } = useWorkspace();
  const router = useRouter();
  
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [newWorkspaceName, setNewWorkspaceName] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  
  const [data, setData] = useState<DashboardStats | null>(null);
  const [invitations, setInvitations] = useState<any[]>([]);
  const [loadingStats, setLoadingStats] = useState(true);

  useEffect(() => {
    if (!authLoading && !user) {
      router.push('/login');
    }
  }, [user, authLoading, router]);

  useEffect(() => {
    setActiveWorkspaceId('');
    if (user) {
      fetchDashboard();
      fetchInvitations();
      fetchWorkspaces();
    }
  }, [user]);

  const fetchDashboard = async () => {
    try {
      setLoadingStats(true);
      const res = await api.get('/dashboard/home');
      setData(res.data);
    } catch (error) {
      console.error('Failed to fetch dashboard stats', error);
      toast.error('Failed to load dashboard');
    } finally {
      setLoadingStats(false);
    }
  };

  const fetchInvitations = async () => {
    try {
      const res = await api.get('/invitations');
      setInvitations(res.data);
    } catch (error) {
      console.error('Failed to fetch invitations', error);
    }
  };

  const handleAcceptInvitation = async (invitationId: string) => {
    try {
      await api.patch(`/invitations/${invitationId}/accept`);
      toast.success('Invitation accepted!');
      fetchInvitations();
      fetchDashboard();
      fetchWorkspaces();
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to accept invitation');
    }
  };

  const handleDeclineInvitation = async (invitationId: string) => {
    try {
      await api.patch(`/invitations/${invitationId}/decline`);
      toast.success('Invitation declined');
      fetchInvitations();
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to decline invitation');
    }
  };

  const handleCreateWorkspace = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newWorkspaceName.trim()) return;

    setIsCreating(true);
    try {
      const res = await api.post('/workspaces', { name: newWorkspaceName });
      toast.success('Workspace created!');
      setIsCreateOpen(false);
      setNewWorkspaceName('');
      fetchDashboard();
      fetchWorkspaces();
      router.push(`/workspace/${res.data._id}`);
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to create workspace');
    } finally {
      setIsCreating(false);
    }
  };

  if (authLoading || (loadingStats && !data)) {
    return <div className="flex items-center justify-center h-full">Loading...</div>;
  }

  if (!user || !data) return null;

  return (
    <div className="p-6 md:p-12 max-w-6xl mx-auto space-y-8 animate-in fade-in duration-500">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Good morning, {user.name.split(' ')[0]}</h2>
          <p className="text-muted-foreground mt-1">Here is what's happening across your projects today.</p>
        </div>
        
        <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
          {/* @ts-expect-error asChild missing */}
          <DialogTrigger asChild>
            <Button><FolderKanban className="w-4 h-4 mr-2" /> New Project</Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[425px]">
            <DialogHeader>
              <DialogTitle>Create project</DialogTitle>
              <DialogDescription>
                Create a new space for your team to collaborate.
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleCreateWorkspace}>
              <div className="grid gap-4 py-4">
                <div className="grid gap-2">
                  <Label htmlFor="name">Project Name</Label>
                  <Input
                    id="name"
                    placeholder="e.g. Q3 Marketing Launch"
                    value={newWorkspaceName}
                    onChange={(e) => setNewWorkspaceName(e.target.value)}
                    required
                  />
                </div>
              </div>
              <DialogFooter>
                <Button type="submit" disabled={isCreating}>
                  {isCreating ? 'Creating...' : 'Create Project'}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card className="bg-card">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Active Projects</CardTitle>
            <FolderKanban className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{data.stats.totalWorkspaces}</div>
          </CardContent>
        </Card>
        <Card className="bg-card">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">My Open Tasks</CardTitle>
            <CheckSquare className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{data.stats.totalTasksAssigned}</div>
          </CardContent>
        </Card>
        <Card className="bg-card">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Tasks Completed</CardTitle>
            <CheckCircle2 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{data.stats.totalTasksCompleted}</div>
          </CardContent>
        </Card>
      </div>

      {invitations.length > 0 && (
        <Card className="border-primary/20 shadow-sm bg-primary/5">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-primary animate-pulse" />
              Pending Invitations
            </CardTitle>
            <CardDescription>You have been invited to join the following projects.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {invitations.map(invitation => (
                <div key={invitation._id} className="flex items-center justify-between bg-card border p-4 rounded-lg">
                  <div>
                    <p className="font-semibold">{invitation.workspace.name}</p>
                    <p className="text-sm text-muted-foreground">Invited by {invitation.invitedBy.name} as {invitation.role.toLowerCase()}</p>
                  </div>
                  <div className="flex gap-2">
                    <Button variant="outline" size="sm" onClick={() => handleDeclineInvitation(invitation._id)}>Decline</Button>
                    <Button size="sm" onClick={() => handleAcceptInvitation(invitation._id)}>Accept</Button>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-7">
        <Card className="col-span-1 lg:col-span-4">
          <CardHeader>
            <CardTitle>My Priorities</CardTitle>
            <CardDescription>Tasks assigned to you across all projects.</CardDescription>
          </CardHeader>
          <CardContent>
            {data.myTasks.length === 0 ? (
              <div className="text-center py-8 text-sm text-muted-foreground border-2 border-dashed rounded-md">
                No tasks assigned to you right now.
              </div>
            ) : (
              <div className="space-y-4">
                {data.myTasks.slice(0, 5).map((task: any) => (
                  <Link 
                    key={task._id} 
                    href={`/workspace/${task.workspace._id}/board?task=${task._id}`}
                    className="flex items-center justify-between p-3 rounded-lg border hover:bg-slate-50 transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-2 h-2 rounded-full bg-status-warning" />
                      <div>
                        <p className="font-medium text-sm">{task.title}</p>
                        <p className="text-xs text-muted-foreground">{task.workspace.name}</p>
                      </div>
                    </div>
                    <ArrowRight className="h-4 w-4 text-muted-foreground" />
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="col-span-1 lg:col-span-3">
          <CardHeader>
            <CardTitle>Recent Projects</CardTitle>
            <CardDescription>Projects you recently accessed.</CardDescription>
          </CardHeader>
          <CardContent>
             {data.workspaces.length === 0 ? (
                <div className="text-center py-8 text-sm text-muted-foreground border-2 border-dashed rounded-md">
                  You don't belong to any projects.
                </div>
              ) : (
                <div className="space-y-4">
                  {data.workspaces.map((workspace: any) => (
                    <Link 
                      key={workspace._id} 
                      href={`/workspace/${workspace._id}`}
                      className="flex items-center justify-between p-3 rounded-lg border hover:bg-slate-50 transition-colors"
                    >
                      <div className="flex flex-col">
                        <span className="font-medium text-sm">{workspace.name}</span>
                        <span className="text-xs text-muted-foreground">{workspace.members?.length || 1} members</span>
                      </div>
                      <Button variant="ghost" size="sm">Open</Button>
                    </Link>
                  ))}
                </div>
              )}
          </CardContent>
        </Card>
      </div>

    </div>
  );
}
