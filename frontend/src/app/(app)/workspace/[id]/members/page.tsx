'use client';

import { useState, use, useEffect, useMemo } from 'react';
import api from '@/lib/axios';
import { useWorkspace } from '@/contexts/WorkspaceContext';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';
import { InviteQR } from '@/components/InviteQR';
import { Users, Shield, Mail, Check, X, Search, Trash2, Key, Copy } from 'lucide-react';
import { cn } from '@/lib/utils';

const ROLE_STYLES: Record<string, string> = {
  OWNER: 'bg-amber-500/15 text-amber-700 dark:text-amber-400',
  ADMIN: 'bg-blue-500/15 text-blue-700 dark:text-blue-400',
  MEMBER: 'bg-muted text-foreground',
  VIEWER: 'bg-muted text-muted-foreground',
};

export default function MembersPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { activeWorkspace, refreshActiveWorkspace } = useWorkspace();
  const { user } = useAuth();
  const [email, setEmail] = useState('');
  const [isInviting, setIsInviting] = useState(false);
  const [joinRequests, setJoinRequests] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState('');

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setIsInviting(true);
    try {
      await api.post(`/invitations/workspaces/${id}`, { email, role: 'MEMBER' });
      toast.success('Invitation sent successfully');
      setEmail('');
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to send invitation');
    } finally {
      setIsInviting(false);
    }
  };

  const handleRemove = async (userId: string, name: string) => {
    if (!confirm(`Remove ${name} from this team?`)) return;
    try {
      await api.delete(`/workspaces/${id}/members/${userId}`);
      toast.success('Member removed');
      await refreshActiveWorkspace(id);
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to remove member');
    }
  };

  const handleRoleChange = async (userId: string, newRole: string) => {
    try {
      await api.patch(`/workspaces/${id}/members/${userId}`, { role: newRole });
      toast.success('Role updated successfully');
      await refreshActiveWorkspace(id);
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to update role');
    }
  };

  const fetchJoinRequests = async () => {
    try {
      const res = await api.get(`/workspaces/${id}/join-requests`);
      setJoinRequests(res.data);
    } catch {
      console.error('Failed to fetch join requests');
    }
  };

  const handleAcceptRequest = async (requestId: string) => {
    try {
      await api.post(`/workspaces/join-requests/${requestId}/accept`);
      toast.success('Join request accepted');
      fetchJoinRequests();
      await refreshActiveWorkspace(id);
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to accept request');
    }
  };

  const handleDeclineRequest = async (requestId: string) => {
    try {
      await api.post(`/workspaces/join-requests/${requestId}/reject`);
      toast.success('Join request declined');
      fetchJoinRequests();
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to decline request');
    }
  };

  useEffect(() => {
    const currentUserRole = activeWorkspace?.members.find((m: any) => m.user._id === user?._id)?.role;
    if (currentUserRole === 'OWNER' || currentUserRole === 'ADMIN') {
      fetchJoinRequests();
    }
  }, [activeWorkspace?._id, user?._id]);

  const filteredMembers = useMemo(() => {
    if (!activeWorkspace) return [];
    const q = searchQuery.trim().toLowerCase();
    if (!q) return activeWorkspace.members;
    return activeWorkspace.members.filter(
      (m) => m.user.name.toLowerCase().includes(q) || m.user.email.toLowerCase().includes(q)
    );
  }, [activeWorkspace, searchQuery]);

  if (!activeWorkspace || !user) {
    return (
      <div className="flex flex-1 items-center justify-center p-8">
        <div className="w-8 h-8 border-2 border-accent border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const currentUserRole = activeWorkspace.members.find((m) => m.user._id === user._id)?.role;
  const canManage = currentUserRole === 'OWNER' || currentUserRole === 'ADMIN';
  const members = activeWorkspace.members;

  const MemberAvatar = ({ member }: { member: (typeof members)[0] }) =>
    member.user.avatar ? (
      <img src={member.user.avatar} alt={member.user.name} className="w-11 h-11 sm:w-12 sm:h-12 rounded-xl object-cover border border-border shrink-0" />
    ) : (
      <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-xl bg-primary text-primary-foreground flex items-center justify-center font-bold text-lg shrink-0">
        {member.user.name.charAt(0).toUpperCase()}
      </div>
    );

  const MemberActions = ({ member }: { member: (typeof members)[0] }) => {
    if (!canManage) return null;
    if (member.user._id === user._id) {
      return <span className="text-xs text-muted-foreground">You</span>;
    }
    if (member.role === 'OWNER') {
      return <span className="text-xs text-muted-foreground">Owner</span>;
    }
    return (
      <button
        type="button"
        onClick={() => handleRemove(member.user._id, member.user.name)}
        className="text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors p-2 rounded-xl"
        title="Remove member"
      >
        <Trash2 className="w-5 h-5" />
      </button>
    );
  };

  return (
    <div className="flex-1 w-full overflow-y-auto px-3 sm:px-6 py-6 sm:py-8 md:px-10 md:py-12 font-sans animate-fade-in">
      <div className="max-w-[1200px] mx-auto w-full">
        {/* Header */}
        <div className="flex flex-col xl:flex-row justify-between items-start xl:items-end mb-6 sm:mb-8 gap-4 sm:gap-6">
          <div className="flex-1 min-w-0">
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-foreground leading-tight tracking-tight mb-2">
              Team Management
            </h2>
            <p className="text-muted-foreground text-sm sm:text-[15px] font-medium max-w-xl">
              Manage members and roles for <strong className="text-foreground">{activeWorkspace.name}</strong>. Invite new people to collaborate.
            </p>
          </div>

          {canManage && (
            <form onSubmit={handleInvite} className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full xl:w-auto nexora-card p-2">
              <div className="flex items-center flex-1 min-w-0">
                <Mail className="w-5 h-5 text-muted-foreground shrink-0 ml-2" />
                <input
                  type="email"
                  placeholder="User email address"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="bg-transparent border-none px-2 py-2.5 text-sm font-medium text-foreground focus:ring-0 outline-none w-full min-w-0 placeholder:text-muted-foreground"
                />
              </div>
              <button
                type="submit"
                disabled={isInviting}
                className="bg-accent text-accent-foreground px-5 py-2.5 rounded-xl text-sm font-bold hover:opacity-90 transition-opacity disabled:opacity-50 shrink-0"
              >
                {isInviting ? 'Inviting...' : 'Invite Member'}
              </button>
            </form>
          )}
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-6 mb-6 sm:mb-8">
          <div className="nexora-card p-5 sm:p-6 flex items-center gap-4">
            <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-accent/15 flex items-center justify-center shrink-0">
              <Users className="w-6 h-6 text-accent" />
            </div>
            <div>
              <p className="text-sm font-semibold text-muted-foreground mb-0.5">Total Members</p>
              <p className="text-2xl font-bold text-foreground">{members.length}</p>
            </div>
          </div>
          <div className="nexora-card p-5 sm:p-6 flex items-center gap-4">
            <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-destructive/15 flex items-center justify-center shrink-0">
              <Shield className="w-6 h-6 text-destructive" />
            </div>
            <div>
              <p className="text-sm font-semibold text-muted-foreground mb-0.5">Admins & Owners</p>
              <p className="text-2xl font-bold text-foreground">{members.filter((m) => m.role === 'ADMIN' || m.role === 'OWNER').length}</p>
            </div>
          </div>
          <div className="nexora-card p-5 sm:p-6 flex items-center justify-between gap-3">
            <div className="flex items-center gap-4 min-w-0">
              <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-accent/10 flex items-center justify-center shrink-0">
                <Key className="w-6 h-6 text-accent" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-muted-foreground mb-0.5">Team Code</p>
                <p className="text-lg sm:text-2xl font-bold text-foreground tracking-wider truncate">{activeWorkspace.inviteCode || 'N/A'}</p>
              </div>
            </div>
            {canManage && activeWorkspace.inviteCode && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(activeWorkspace.inviteCode!);
                    toast.success('Team code copied!');
                  }}
                  className="w-10 h-10 rounded-xl bg-muted border border-border flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-accent/10 transition-colors shrink-0"
                  title="Copy code"
                >
                  <Copy className="w-4 h-4" />
                </button>
                <InviteQR inviteCode={activeWorkspace.inviteCode} workspaceName={activeWorkspace.name} />
              </>
            )}
          </div>
        </div>

        {/* Join requests */}
        {canManage && joinRequests.length > 0 && (
          <div className="mb-6 sm:mb-8 nexora-card p-5 sm:p-8 border-destructive/20">
            <div className="flex items-center gap-3 mb-5">
              <div className="w-10 h-10 rounded-full bg-destructive/10 flex items-center justify-center shrink-0">
                <div className="w-2.5 h-2.5 rounded-full bg-destructive animate-pulse" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-foreground">Pending Join Requests</h3>
                <p className="text-sm text-muted-foreground">Users waiting to join via invite code.</p>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {joinRequests.map((req) => (
                <div key={req._id} className="flex items-center justify-between gap-3 bg-muted/50 border border-border p-4 rounded-2xl">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-11 h-11 rounded-xl bg-primary text-primary-foreground flex items-center justify-center font-bold shrink-0">
                      {req.user.name.charAt(0).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <p className="font-bold text-foreground text-sm truncate">{req.user.name}</p>
                      <p className="text-xs text-muted-foreground truncate">{req.user.email}</p>
                    </div>
                  </div>
                  <div className="flex gap-2 shrink-0">
                    <button type="button" onClick={() => handleDeclineRequest(req._id)} className="w-9 h-9 bg-card border border-border text-muted-foreground rounded-xl hover:bg-muted flex items-center justify-center">
                      <X className="w-4 h-4" />
                    </button>
                    <button type="button" onClick={() => handleAcceptRequest(req._id)} className="w-9 h-9 bg-accent text-accent-foreground rounded-xl hover:opacity-90 flex items-center justify-center">
                      <Check className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Members list */}
        <div className="nexora-card overflow-hidden">
          <div className="flex flex-col sm:flex-row justify-between items-stretch sm:items-center p-4 sm:p-6 border-b border-border gap-3">
            <h3 className="text-lg font-bold text-foreground flex items-center gap-2">
              <Users className="w-5 h-5 text-accent" />
              Team Members
            </h3>
            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <input
                className="w-full bg-muted/50 border border-border rounded-xl pl-9 pr-4 py-2.5 text-sm font-medium focus:ring-2 focus:ring-accent/20 outline-none text-foreground placeholder:text-muted-foreground"
                placeholder="Search members..."
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
          </div>

          {/* Mobile cards */}
          <div className="md:hidden divide-y divide-border">
            {filteredMembers.length === 0 ? (
              <p className="p-6 text-sm text-muted-foreground text-center">No members found.</p>
            ) : (
              filteredMembers.map((member) => (
                <div key={member.user._id} className="p-4 flex flex-col gap-3">
                  <div className="flex items-center gap-3">
                    <MemberAvatar member={member} />
                    <div className="min-w-0 flex-1">
                      <p className="font-bold text-foreground text-sm truncate">{member.user.name}</p>
                      <p className="text-xs text-muted-foreground truncate">{member.user.email}</p>
                    </div>
                    <MemberActions member={member} />
                  </div>
                  <div className="flex items-center gap-2 flex-wrap pl-14">
                    {canManage && member.user._id !== user._id && member.role !== 'OWNER' ? (
                      <select
                        value={member.role}
                        onChange={(e) => handleRoleChange(member.user._id, e.target.value)}
                        className="text-xs font-bold border border-border rounded-lg px-2 py-1.5 bg-card text-foreground outline-none focus:ring-2 focus:ring-accent/20"
                      >
                        <option value="ADMIN">Admin</option>
                        <option value="MEMBER">Member</option>
                        <option value="VIEWER">Viewer</option>
                      </select>
                    ) : (
                      <span className={cn('text-xs font-bold px-2.5 py-1 rounded-lg', ROLE_STYLES[member.role] || ROLE_STYLES.MEMBER)}>
                        {member.role}
                      </span>
                    )}
                    <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold bg-accent/15 text-accent">Active</span>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Desktop table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-muted/30 border-b border-border">
                  <th className="text-xs text-muted-foreground px-6 py-3 font-bold uppercase tracking-wider">Member</th>
                  <th className="text-xs text-muted-foreground px-6 py-3 font-bold uppercase tracking-wider">Role</th>
                  <th className="text-xs text-muted-foreground px-6 py-3 font-bold uppercase tracking-wider">Status</th>
                  {canManage && (
                    <th className="text-xs text-muted-foreground px-6 py-3 font-bold uppercase tracking-wider text-right">Actions</th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredMembers.length === 0 ? (
                  <tr>
                    <td colSpan={canManage ? 4 : 3} className="px-6 py-8 text-center text-sm text-muted-foreground">
                      No members found.
                    </td>
                  </tr>
                ) : (
                  filteredMembers.map((member) => (
                    <tr key={member.user._id} className="hover:bg-muted/20 transition-colors">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-4">
                          <MemberAvatar member={member} />
                          <div className="min-w-0">
                            <p className="font-bold text-foreground text-sm truncate">{member.user.name}</p>
                            <p className="text-xs text-muted-foreground truncate">{member.user.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        {canManage && member.user._id !== user._id && member.role !== 'OWNER' ? (
                          <select
                            value={member.role}
                            onChange={(e) => handleRoleChange(member.user._id, e.target.value)}
                            className="text-xs font-bold border border-border rounded-lg px-3 py-1.5 bg-card text-foreground outline-none focus:ring-2 focus:ring-accent/20 cursor-pointer"
                          >
                            <option value="ADMIN">Admin</option>
                            <option value="MEMBER">Member</option>
                            <option value="VIEWER">Viewer</option>
                          </select>
                        ) : (
                          <span className={cn('text-xs font-bold px-3 py-1.5 rounded-lg inline-block', ROLE_STYLES[member.role] || ROLE_STYLES.MEMBER)}>
                            {member.role}
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold bg-accent/15 text-accent">Active</span>
                      </td>
                      {canManage && (
                        <td className="px-6 py-4 text-right">
                          <MemberActions member={member} />
                        </td>
                      )}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
