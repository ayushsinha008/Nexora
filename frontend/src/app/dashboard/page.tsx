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

export default function DashboardPage() {
  const { user, loading: authLoading, logout } = useAuth();
  const { workspaces, fetchWorkspaces, loading: wsLoading } = useWorkspace();
  const router = useRouter();
  
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [newWorkspaceName, setNewWorkspaceName] = useState('');
  const [isCreating, setIsCreating] = useState(false);

  useEffect(() => {
    if (!authLoading && !user) {
      router.push('/login');
    } else if (user) {
      fetchWorkspaces();
    }
  }, [user, authLoading, router]);

  const handleCreateWorkspace = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newWorkspaceName.trim()) return;

    setIsCreating(true);
    try {
      const res = await api.post('/workspaces', { name: newWorkspaceName });
      toast.success('Workspace created!');
      setIsCreateOpen(false);
      setNewWorkspaceName('');
      fetchWorkspaces(); // Refresh list
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to create workspace');
    } finally {
      setIsCreating(false);
    }
  };

  if (authLoading || wsLoading) {
    return <div className="flex items-center justify-center h-screen">Loading...</div>;
  }

  if (!user) return null;

  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <header className="flex h-16 items-center px-6 border-b bg-white">
        <h1 className="font-bold text-xl tracking-tight text-primary">Nexora</h1>
        <div className="ml-auto flex items-center gap-4">
          <span className="text-sm font-medium">{user.name}</span>
          <Button variant="outline" size="sm" onClick={() => { logout(); router.push('/'); }}>
            Log out
          </Button>
        </div>
      </header>
      
      <main className="flex-1 p-6 md:p-12">
        <div className="max-w-5xl mx-auto space-y-8">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-3xl font-bold tracking-tight">Workspaces</h2>
              <p className="text-gray-500">Select a workspace or create a new one.</p>
            </div>
            
            <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
              {/* @ts-expect-error asChild is valid but missing in some versions */}
              <DialogTrigger asChild>
                <Button>Create Workspace</Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                  <DialogTitle>Create workspace</DialogTitle>
                  <DialogDescription>
                    Create a new space for your team to collaborate.
                  </DialogDescription>
                </DialogHeader>
                <form onSubmit={handleCreateWorkspace}>
                  <div className="grid gap-4 py-4">
                    <div className="grid gap-2">
                      <Label htmlFor="name">Workspace Name</Label>
                      <Input
                        id="name"
                        placeholder="e.g. Engineering Team"
                        value={newWorkspaceName}
                        onChange={(e) => setNewWorkspaceName(e.target.value)}
                        required
                      />
                    </div>
                  </div>
                  <DialogFooter>
                    <Button type="submit" disabled={isCreating}>
                      {isCreating ? 'Creating...' : 'Create'}
                    </Button>
                  </DialogFooter>
                </form>
              </DialogContent>
            </Dialog>
          </div>

          {workspaces.length === 0 ? (
            <div className="flex flex-col items-center justify-center p-12 text-center border rounded-lg bg-white border-dashed">
              <h3 className="text-lg font-semibold">No workspaces found</h3>
              <p className="text-sm text-gray-500 mt-2 mb-4">
                You don't belong to any workspaces yet. Create one to get started.
              </p>
              <Button onClick={() => setIsCreateOpen(true)}>Create your first workspace</Button>
            </div>
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {workspaces.map((workspace) => (
                <Card 
                  key={workspace._id} 
                  className="cursor-pointer hover:shadow-md transition-shadow"
                  onClick={() => router.push(`/workspace/${workspace._id}`)}
                >
                  <CardHeader>
                    <CardTitle>{workspace.name}</CardTitle>
                    <CardDescription>{workspace.members.length} members</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="text-sm text-gray-500">
                      Owner: {workspace.owner.name}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
