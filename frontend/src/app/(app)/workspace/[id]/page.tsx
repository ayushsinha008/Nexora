'use client';

import { useWorkspace } from '@/contexts/WorkspaceContext';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { FileText, Layout, Users, Activity, CheckSquare, Clock, ArrowRight } from 'lucide-react';
import Link from 'next/link';
import { use, useEffect, useState } from 'react';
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
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Project Overview</h1>
        <p className="text-muted-foreground mt-2">Welcome to {activeWorkspace.name}. Here's what's happening.</p>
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
                      <div className={`w-2 h-2 rounded-full ${
                        task.status === 'DONE' ? 'bg-status-success' : 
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
