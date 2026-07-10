'use client';

import { useWorkspace } from '@/contexts/WorkspaceContext';
import {
  FileText, Layout, Users, Activity, ArrowRight, Copy, Key,
  MessageSquare, Calendar, Plus, CheckSquare
} from 'lucide-react';
import Link from 'next/link';
import { use, useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';
import api from '@/lib/axios';
import { TeamPulse } from '@/components/TeamPulse';
import { InviteQR } from '@/components/InviteQR';
import { TaskDetailDialog } from '@/components/TaskDetailDialog';
import { useRouter } from 'next/navigation';

interface WorkspaceDashboardData {
  stats: {
    totalTasks: number;
    todo: number;
    inProgress: number;
    inReview: number;
    done: number;
  };
  pulse?: {
    completedToday: number;
    overdue: number;
    activeTasks: number;
    memberCount: number;
    pendingJoinRequests: number;
  };
  recentTasks: any[];
  recentDocuments: any[];
  recentActivity?: any[];
}

const STATUS_COLORS: Record<string, string> = {
  TODO: 'bg-muted-foreground',
  IN_PROGRESS: 'bg-blue-500',
  REVIEW: 'bg-amber-500',
  DONE: 'bg-accent',
};

const STATUS_LABELS: Record<string, string> = {
  TODO: 'To Do',
  IN_PROGRESS: 'In Progress',
  REVIEW: 'In Review',
  DONE: 'Done',
};

export default function WorkspaceOverview({ params }: { params: Promise<{ id: string }> }) {
  const { activeWorkspace } = useWorkspace();
  const { id } = use(params);

  const [data, setData] = useState<WorkspaceDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();
  const [isGeneratingCode, setIsGeneratingCode] = useState(false);
  const [localWorkspace, setLocalWorkspace] = useState<any>(null);
  const [selectedTask, setSelectedTask] = useState<any | null>(null);
  const router = useRouter();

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
      setLocalWorkspace((prev: any) => (prev ? { ...prev, inviteCode: res.data.inviteCode } : null));
      toast.success('Invite code regenerated');
    } catch {
      toast.error('Failed to regenerate invite code');
    } finally {
      setIsGeneratingCode(false);
    }
  };

  const handleCopyCode = () => {
    if (localWorkspace?.inviteCode) {
      navigator.clipboard.writeText(localWorkspace.inviteCode);
      toast.success('Invite code copied!');
    }
  };

  useEffect(() => {
    const fetchDashboard = async () => {
      try {
        setLoading(true);
        const res = await api.get(`/workspaces/${id}/dashboard`);
        setData(res.data);
      } catch {
        toast.error('Failed to load project overview');
      } finally {
        setLoading(false);
      }
    };
    if (id) fetchDashboard();
  }, [id]);

  if (!activeWorkspace || loading) {
    return (
      <div className="flex h-full items-center justify-center p-8">
        <div className="w-8 h-8 border-2 border-accent border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const quickLinks = [
    { title: 'Documents', desc: 'Collaborative notes', icon: FileText, href: `/workspace/${id}/documents`, color: 'text-blue-500', bg: 'bg-blue-500/10' },
    { title: 'Board', desc: 'Task tracking', icon: Layout, href: `/workspace/${id}/board`, color: 'text-accent', bg: 'bg-accent/10' },
    { title: 'Messenger', desc: 'Team chat', icon: MessageSquare, href: `/workspace/${id}/messenger`, color: 'text-purple-500', bg: 'bg-purple-500/10' },
    { title: 'Calendar', desc: 'Events & deadlines', icon: Calendar, href: `/workspace/${id}/calendar`, color: 'text-orange-500', bg: 'bg-orange-500/10' },
    { title: 'Members', desc: 'Manage access', icon: Users, href: `/workspace/${id}/members`, color: 'text-amber-500', bg: 'bg-amber-500/10' },
    { title: 'Activity', desc: 'Recent events', icon: Activity, href: `/workspace/${id}/activity`, color: 'text-emerald-500', bg: 'bg-emerald-500/10' },
  ];

  const statCards = data
    ? [
        { label: 'To Do', value: data.stats.todo, status: 'TODO' },
        { label: 'In Progress', value: data.stats.inProgress, status: 'IN_PROGRESS' },
        { label: 'In Review', value: data.stats.inReview, status: 'REVIEW' },
        { label: 'Done', value: data.stats.done, status: 'DONE' },
      ]
    : [];

  return (
    <div className="flex-1 w-full max-w-6xl mx-auto p-3 sm:p-4 md:p-6 lg:p-8 space-y-5 sm:space-y-6 md:space-y-8 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">Project Overview</h1>
          <p className="text-muted-foreground mt-1.5 text-sm sm:text-base">
            Welcome to <span className="font-semibold text-foreground">{localWorkspace?.name}</span>. Here&apos;s what&apos;s happening.
          </p>
        </div>

        <div className="shrink-0">
          {localWorkspace?.inviteCode ? (
            <div className="flex items-center gap-2 nexora-card px-4 py-3">
              <div className="w-9 h-9 rounded-lg bg-accent/15 flex items-center justify-center shrink-0">
                <Key className="w-4 h-4 text-accent" />
              </div>
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Invite Code</p>
                <p className="font-mono text-sm font-bold tracking-widest text-foreground">{localWorkspace.inviteCode}</p>
              </div>
              <button
                onClick={handleCopyCode}
                className="p-2 rounded-lg hover:bg-muted transition-colors text-muted-foreground hover:text-foreground"
                title="Copy code"
              >
                <Copy className="w-4 h-4" />
              </button>
              {canManage && (
                <button
                  onClick={handleRegenerateCode}
                  disabled={isGeneratingCode}
                  className="text-xs font-medium text-accent hover:underline disabled:opacity-50 px-1"
                >
                  {isGeneratingCode ? '...' : 'New'}
                </button>
              )}
              <InviteQR inviteCode={localWorkspace.inviteCode} workspaceName={localWorkspace.name} />
            </div>
          ) : canManage ? (
            <button
              onClick={handleRegenerateCode}
              disabled={isGeneratingCode}
              className="flex items-center gap-2 nexora-card px-4 py-3 text-sm font-medium text-accent hover:border-accent/40 transition-colors"
            >
              <Key className="w-4 h-4" />
              {isGeneratingCode ? 'Generating...' : 'Generate Invite Code'}
            </button>
          ) : null}
        </div>
      </div>

      {/* Quick links */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
        {quickLinks.map((link) => (
          <Link
            key={link.title}
            href={link.href}
            className="nexora-card p-4 flex flex-col gap-3 group min-h-[110px]"
          >
            <div className={`w-10 h-10 rounded-xl ${link.bg} flex items-center justify-center`}>
              <link.icon className={`w-5 h-5 ${link.color}`} />
            </div>
            <div>
              <p className="font-semibold text-sm text-foreground group-hover:text-accent transition-colors">{link.title}</p>
              <p className="text-xs text-muted-foreground mt-0.5 line-clamp-1">{link.desc}</p>
            </div>
          </Link>
        ))}
      </div>

      {data?.pulse && <TeamPulse pulse={data.pulse} />}

      {/* Task stats */}
      {data && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {statCards.map((stat) => (
            <Link
              key={stat.status}
              href={`/workspace/${id}/board`}
              className="nexora-card p-4 sm:p-5 block group"
            >
              <p className="text-xs sm:text-sm font-medium text-muted-foreground">{stat.label}</p>
              <p className="text-2xl sm:text-3xl font-bold text-foreground mt-1 group-hover:text-accent transition-colors">
                {stat.value}
              </p>
            </Link>
          ))}
        </div>
      )}

      {/* Recent items */}
      <div className="grid gap-4 md:grid-cols-2">
        {/* Recent Tasks */}
        <div className="nexora-card overflow-hidden">
          <div className="flex items-center justify-between px-5 pt-5 pb-3 border-b border-border">
            <div>
              <h2 className="font-semibold text-foreground">Recent Tasks</h2>
              <p className="text-xs text-muted-foreground mt-0.5">Latest updated tasks</p>
            </div>
            <button
              type="button"
              onClick={() => router.push(`/workspace/${id}/board`)}
              className="text-xs font-medium text-accent hover:underline flex items-center gap-1"
            >
              View board <ArrowRight className="w-3 h-3" />
            </button>
          </div>
          <div className="p-3 sm:p-4">
            {data?.recentTasks && data.recentTasks.length > 0 ? (
              <div className="space-y-2">
                {data.recentTasks.map((task) => (
                  <button
                    key={task._id}
                    type="button"
                    onClick={() => setSelectedTask(task)}
                    className="w-full flex items-center justify-between gap-3 p-3 rounded-xl border border-border hover:bg-muted/50 hover:border-accent/30 transition-all group text-left"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className={`w-2.5 h-2.5 rounded-full shrink-0 ${STATUS_COLORS[task.status] || 'bg-muted-foreground'}`} />
                      <div className="min-w-0">
                        <p className="font-medium text-sm text-foreground truncate">{task.title}</p>
                        <p className="text-xs text-muted-foreground">{STATUS_LABELS[task.status] || task.status}</p>
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-muted-foreground group-hover:text-accent shrink-0 transition-colors" />
                  </button>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 px-4">
                <CheckSquare className="w-10 h-10 text-muted-foreground/40 mx-auto mb-3" />
                <p className="text-sm text-muted-foreground mb-3">No tasks yet</p>
                <Link
                  href={`/workspace/${id}/board`}
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-accent hover:underline"
                >
                  <Plus className="w-4 h-4" /> Create first task
                </Link>
              </div>
            )}
          </div>
        </div>

        {/* Recent Documents */}
        <div className="nexora-card overflow-hidden">
          <div className="flex items-center justify-between px-5 pt-5 pb-3 border-b border-border">
            <div>
              <h2 className="font-semibold text-foreground">Recent Documents</h2>
              <p className="text-xs text-muted-foreground mt-0.5">Latest updated documents</p>
            </div>
            <Link
              href={`/workspace/${id}/documents`}
              className="text-xs font-medium text-accent hover:underline flex items-center gap-1"
            >
              View all <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
          <div className="p-3 sm:p-4">
            {data?.recentDocuments && data.recentDocuments.length > 0 ? (
              <div className="space-y-2">
                {data.recentDocuments.map((doc) => (
                  <Link
                    key={doc._id}
                    href={`/workspace/${id}/documents/${doc._id}`}
                    className="flex items-center justify-between gap-3 p-3 rounded-xl border border-border hover:bg-muted/50 hover:border-accent/30 transition-all group"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-lg bg-accent/10 flex items-center justify-center shrink-0">
                        <FileText className="w-4 h-4 text-accent" />
                      </div>
                      <p className="font-medium text-sm text-foreground truncate">{doc.title}</p>
                    </div>
                    <ArrowRight className="w-4 h-4 text-muted-foreground group-hover:text-accent shrink-0 transition-colors" />
                  </Link>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 px-4">
                <FileText className="w-10 h-10 text-muted-foreground/40 mx-auto mb-3" />
                <p className="text-sm text-muted-foreground mb-3">No documents yet</p>
                <Link
                  href={`/workspace/${id}/documents`}
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-accent hover:underline"
                >
                  <Plus className="w-4 h-4" /> Create first document
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>

      <TaskDetailDialog
        task={selectedTask}
        isOpen={!!selectedTask}
        onClose={() => setSelectedTask(null)}
        workspaceId={id}
        onUpdateTask={(updatedTask) => {
          setData((prev) =>
            prev
              ? {
                  ...prev,
                  recentTasks: prev.recentTasks.map((t) =>
                    String(t._id) === String(updatedTask._id) ? updatedTask : t
                  ),
                }
              : prev
          );
          setSelectedTask(updatedTask);
        }}
        onDeleteTask={(taskId) => {
          setData((prev) =>
            prev
              ? {
                  ...prev,
                  recentTasks: prev.recentTasks.filter((t) => String(t._id) !== String(taskId)),
                }
              : prev
          );
          setSelectedTask(null);
        }}
      />
    </div>
  );
}
