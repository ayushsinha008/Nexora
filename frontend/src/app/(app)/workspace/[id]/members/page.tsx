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
import { Users } from 'lucide-react';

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

        <Card>
          <CardHeader className="border-b bg-slate-50/50">
            <CardTitle className="text-lg flex items-center gap-2">
               <Users className="h-5 w-5 text-primary" /> Workspace Members
            </CardTitle>
          </CardHeader>
          <div className="divide-y">
            {activeWorkspace.members.map((member) => (
              <div key={member.user._id} className="p-4 flex items-center justify-between hover:bg-slate-50 transition-colors">
                <div className="flex items-center gap-4">
                  <Avatar className="h-10 w-10 border shadow-sm">
                    <AvatarFallback className="bg-primary/10 text-primary font-semibold">{member.user.name.charAt(0)}</AvatarFallback>
                  </Avatar>
                  <div>
                    <p className="font-semibold text-slate-800 text-sm">{member.user.name}</p>
                    <p className="text-xs text-slate-500">{member.user.email}</p>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <span className={`text-xs font-bold uppercase px-2.5 py-1 rounded-full border ${
                    member.role === 'OWNER' ? 'bg-purple-100 text-purple-700 border-purple-200' :
                    member.role === 'ADMIN' ? 'bg-blue-100 text-blue-700 border-blue-200' :
                    'bg-slate-100 text-slate-700 border-slate-200'
                  }`}>
                    {member.role}
                  </span>
                  {canManage && member.user._id !== user._id && member.role !== 'OWNER' && (
                    <Button variant="ghost" size="sm" className="h-8 text-xs text-red-500 hover:text-red-600 hover:bg-red-50" onClick={() => handleRemove(member.user._id)}>
                      Remove
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </Card>
    </div>
  );
}
