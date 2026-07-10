'use client';

import { useWorkspace } from '@/contexts/WorkspaceContext';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { FileText, Layout, Users, Activity, CheckSquare, Clock, ArrowRight, Copy } from 'lucide-react';
import Link from 'next/link';
import { use, useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';
import api from '@/lib/axios';

interface WorkspaceDashboardData {
  stats: {
    totalTasks: number;
    todo: number;
    inProgress: number;
    inReview: number;
    done: number;
  };
  recentTasks: any[];
  recentDocuments: any[];
}

export default function WorkspaceOverview({ params }: { params: Promise<{ id: string }> }) {
  const { activeWorkspace } = useWorkspace();
  const { id } = use(params);

  const [data, setData] = useState<WorkspaceDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();
  const [isGeneratingCode, setIsGeneratingCode] = useState(false);

  // We need to keep a local copy of workspace to update invite code without full reload
  const [localWorkspace, setLocalWorkspace] = useState<any>(null);

  useEffect(() => {
    if (activeWorkspace) {
      setLocalWorkspace(activeWorkspace);
    }
  }, [activeWorkspace]);

  const canManage = localWorkspace?.members?.some(
    (m: any) => m.user._id === user?._id && (m.role === 'OWNER' || m.role === 'ADMIN')
  );

  const handleRegenerateCode = async () => {
    if (!canManage) return;
    setIsGeneratingCode(true);
    try {
      const res = await api.post(`/workspaces/${id}/invite-code`);
      setLocalWorkspace(prev => prev ? { ...prev, inviteCode: res.data.inviteCode } : null);
      toast.success('Invite code regenerated');
    } catch (error) {
      toast.error('Failed to regenerate invite code');
    } finally {
      setIsGeneratingCode(false);
    }
  };

  const handleCopyCode = () => {
    if (localWorkspace?.inviteCode) {
      navigator.clipboard.writeText(localWorkspace.inviteCode);
      toast.success('Invite code copied to clipboard!');
    }
  };

  useEffect(() => {
    const fetchDashboard = async () => {
      try {
        setLoading(true);
        const res = await api.get(`/workspaces/${id}/dashboard`);
        setData(res.data);
      } catch (err) {
        console.error('Failed to load workspace dashboard', err);
      } finally {
        setLoading(false);
      }
    };

    if (id) {
      fetchDashboard();
    }
  }, [id]);

  if (!activeWorkspace || loading) return <div className="p-8 flex items-center justify-center">Loading workspace details...</div>;

  const quickLinks = [
    { title: 'Documents', desc: 'Collaborative notes', icon: FileText, href: `/workspace/${id}/documents`, color: 'text-status-info' },
    { title: 'Board', desc: 'Task tracking', icon: Layout, href: `/workspace/${id}/board`, color: 'text-status-review' },
    { title: 'Members', desc: 'Manage access', icon: Users, href: `/workspace/${id}/members`, color: 'text-status-warning' },
    { title: 'Activity', desc: 'Recent events', icon: Activity, href: `/workspace/${id}/activity`, color: 'text-status-success' },
  ];

  return (
    <div className="p-6 md:p-8 max-w-6xl mx-auto space-y-8 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Project Overview</h1>
          <p className="text-muted-foreground mt-2">Welcome to {localWorkspace?.name}. Here's what's happening.</p>
        </div>

        <div className="flex items-center gap-2">
          {localWorkspace?.inviteCode ? (
            <div className="flex items-center gap-3 bg-[#e8f0fe] text-[#1967d2] px-4 py-2.5 rounded-xl border border-[#cce0ff]">
              <span className="material-symbols-outlined text-[20px]">vpn_key</span>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider opacity-80 leading-tight">Project Invite Code</p>
                <p className="font-mono text-base font-bold tracking-widest leading-tight">{localWorkspace.inviteCode}</p>
              </div>
              <button 
                onClick={handleCopyCode} 
                className="ml-2 p-1.5 hover:bg-[#d2e3fc] rounded-lg transition-colors"
                title="Copy Invite Code"
              >
                <Copy className="w-4 h-4" />
              </button>
            </div>
          ) : canManage ? (
            <button onClick={handleRegenerateCode} disabled={isGeneratingCode} className="flex items-center gap-2 bg-[#e8f0fe] text-[#1967d2] px-4 py-2.5 rounded-xl border border-[#cce0ff] font-medium hover:bg-[#d2e3fc] transition-colors text-sm">
              <span className="material-symbols-outlined text-[18px]">vpn_key</span>
              {isGeneratingCode ? 'Generating...' : 'Generate Invite Code'}
            </button>
          ) : (
            <div className="flex items-center gap-2 bg-slate-100 text-slate-500 px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-medium">
              <span className="material-symbols-outlined text-[18px]">vpn_key</span>
              Invite Code Not Generated
            </div>
          )}
        </div>
      </div>

      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {quickLinks.map((link) => (
          <Link key={link.title} href={link.href}>
            <Card className="hover:shadow-md transition-all hover:-translate-y-1 cursor-pointer h-full bg-card">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">{link.title}</CardTitle>
                <link.icon className={`h-4 w-4 ${link.color}`} />
              </CardHeader>
              <CardContent>
                <div className="text-xs text-muted-foreground">{link.desc}</div>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>

      {data && (
        <div className="grid gap-4 md:grid-cols-4">
          <Card className="bg-card">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">To Do</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{data.stats.todo}</div>
            </CardContent>
          </Card>
          <Card className="bg-card">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">In Progress</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{data.stats.inProgress}</div>
            </CardContent>
          </Card>
          <Card className="bg-card">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">In Review</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{data.stats.inReview}</div>
            </CardContent>
          </Card>
          <Card className="bg-card">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Done</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{data.stats.done}</div>
            </CardContent>
          </Card>
        </div>
      )}

      <div className="grid gap-6 md:grid-cols-2">
        <Card className="bg-card">
          <CardHeader>
            <CardTitle>Recent Tasks</CardTitle>
            <CardDescription>Latest updated tasks in this project</CardDescription>
          </CardHeader>
          <CardContent>
            {data?.recentTasks && data.recentTasks.length > 0 ? (
              <div className="space-y-4">
                {data.recentTasks.map(task => (
                  <Link
                    key={task._id}
                    href={`/workspace/${id}/board?task=${task._id}`}
                    className="flex items-center justify-between p-3 rounded-lg border hover:bg-slate-50 transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <div className={`w-2 h-2 rounded-full ${task.status === 'DONE' ? 'bg-status-success' :
                        task.status === 'IN_PROGRESS' ? 'bg-primary' :
                          task.status === 'IN_REVIEW' ? 'bg-status-review' : 'bg-status-warning'
                        }`} />
                      <span className="font-medium text-sm">{task.title}</span>
                    </div>
                    <ArrowRight className="h-4 w-4 text-muted-foreground" />
                  </Link>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground text-center py-4 border border-dashed rounded-md">No tasks created yet.</p>
            )}
          </CardContent>
        </Card>

        <Card className="bg-card">
          <CardHeader>
            <CardTitle>Recent Documents</CardTitle>
            <CardDescription>Latest updated documents</CardDescription>
          </CardHeader>
          <CardContent>
            {data?.recentDocuments && data.recentDocuments.length > 0 ? (
              <div className="space-y-4">
                {data.recentDocuments.map(doc => (
                  <Link
                    key={doc._id}
                    href={`/workspace/${id}/documents/${doc._id}`}
                    className="flex items-center justify-between p-3 rounded-lg border hover:bg-slate-50 transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <FileText className="h-4 w-4 text-muted-foreground" />
                      <span className="font-medium text-sm">{doc.title}</span>
                    </div>
                    <ArrowRight className="h-4 w-4 text-muted-foreground" />
                  </Link>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground text-center py-4 border border-dashed rounded-md">No documents created yet.</p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
