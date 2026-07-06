'use client';

import { useState } from 'react';
import api from '@/lib/axios';
import { useWorkspace } from '@/contexts/WorkspaceContext';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';
import { use } from 'react';

export default function MembersPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { activeWorkspace, fetchWorkspaces, setActiveWorkspaceId } = useWorkspace();
  const { user } = useAuth();
  const [email, setEmail] = useState('');
  const [isInviting, setIsInviting] = useState(false);

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setIsInviting(true);
    try {
      await api.post(`/workspaces/${id}/members`, { email, role: 'MEMBER' });
      toast.success('Member added successfully');
      setEmail('');
      // refresh workspace
      await api.get(`/workspaces/${id}`).then(res => setActiveWorkspaceId(res.data._id));
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to add member');
    } finally {
      setIsInviting(false);
    }
  };

  const handleRemove = async (userId: string) => {
    try {
      await api.delete(`/workspaces/${id}/members/${userId}`);
      toast.success('Member removed');
      await api.get(`/workspaces/${id}`).then(res => setActiveWorkspaceId(res.data._id));
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to remove member');
    }
  };

  if (!activeWorkspace || !user) return <div className="p-8">Loading members...</div>;

  const currentUserRole = activeWorkspace.members.find(m => m.user._id === user._id)?.role;
  const canManage = currentUserRole === 'OWNER' || currentUserRole === 'ADMIN';

  return (
    <div className="p-6 md:p-8 max-w-4xl mx-auto space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Members</h1>
        <p className="text-gray-500 mt-2">Manage people in {activeWorkspace.name}.</p>
      </div>

      {canManage && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Add Member</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleInvite} className="flex gap-4">
              <Input 
                placeholder="User email address" 
                type="email" 
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="max-w-sm"
              />
              <Button type="submit" disabled={isInviting}>
                {isInviting ? 'Adding...' : 'Add to Workspace'}
              </Button>
            </form>
          </CardContent>
        </Card>
      )}

      <div className="space-y-4">
        {activeWorkspace.members.map((member) => (
          <Card key={member.user._id}>
            <CardContent className="p-4 flex items-center justify-between">
              <div className="flex items-center gap-4">
                <Avatar>
                  <AvatarFallback>{member.user.name.charAt(0)}</AvatarFallback>
                </Avatar>
                <div>
                  <p className="font-semibold">{member.user.name}</p>
                  <p className="text-sm text-gray-500">{member.user.email}</p>
                </div>
              </div>
              <div className="flex items-center gap-4">
                <span className="text-sm font-medium bg-gray-100 px-2 py-1 rounded">
                  {member.role}
                </span>
                {canManage && member.user._id !== user._id && member.role !== 'OWNER' && (
                  <Button variant="destructive" size="sm" onClick={() => handleRemove(member.user._id)}>
                    Remove
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
