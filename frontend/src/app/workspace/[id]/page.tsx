'use client';

import { useWorkspace } from '@/contexts/WorkspaceContext';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { FileText, Layout, Users, Activity } from 'lucide-react';
import Link from 'next/link';
import { use } from 'react';

export default function WorkspaceOverview({ params }: { params: Promise<{ id: string }> }) {
  const { activeWorkspace } = useWorkspace();
  const { id } = use(params);

  if (!activeWorkspace) return <div className="p-8">Loading workspace details...</div>;

  const quickLinks = [
    { title: 'Documents', desc: 'Collaborative notes', icon: FileText, href: `/workspace/${id}/documents`, color: 'text-blue-500' },
    { title: 'Board', desc: 'Task tracking', icon: Layout, href: `/workspace/${id}/board`, color: 'text-purple-500' },
    { title: 'Members', desc: 'Manage access', icon: Users, href: `/workspace/${id}/members`, color: 'text-orange-500' },
    { title: 'Activity', desc: 'Recent events', icon: Activity, href: `/workspace/${id}/activity`, color: 'text-green-500' },
  ];

  return (
    <div className="p-6 md:p-8 max-w-6xl mx-auto space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Welcome to {activeWorkspace.name}</h1>
        <p className="text-gray-500 mt-2">Get an overview of what's happening in your workspace.</p>
      </div>

      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {quickLinks.map((link) => (
          <Link key={link.title} href={link.href}>
            <Card className="hover:shadow-md transition-shadow cursor-pointer h-full">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium">{link.title}</CardTitle>
                <link.icon className={`h-4 w-4 ${link.color}`} />
              </CardHeader>
              <CardContent>
                <div className="text-xs text-gray-500">{link.desc}</div>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Recent Activity</CardTitle>
            <CardDescription>Latest actions in this workspace</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-gray-500">Go to the Activity tab to see full history.</p>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader>
            <CardTitle>Workspace Stats</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
             <div className="flex justify-between items-center border-b pb-2">
                <span className="text-sm font-medium">Total Members</span>
                <span className="font-bold">{activeWorkspace.members.length}</span>
             </div>
             <div className="flex justify-between items-center border-b pb-2">
                <span className="text-sm font-medium">Owner</span>
                <span className="text-sm">{activeWorkspace.owner.name}</span>
             </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
