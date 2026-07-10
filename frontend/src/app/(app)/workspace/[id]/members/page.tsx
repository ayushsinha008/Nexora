'use client';

import { useState, use, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import api from '@/lib/axios';
import { useWorkspace } from '@/contexts/WorkspaceContext';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';
import { Users, Shield, Mail, Check, X, Search, Trash2, Building2, Key, Copy } from 'lucide-react';

export default function MembersPage({ params }: { params: Promise<{ id: string }> }) {
  const router = useRouter();
  const { id } = use(params);
  const { activeWorkspace, workspaces, fetchWorkspaces, setActiveWorkspaceId } = useWorkspace();
  const { user } = useAuth();
  const [email, setEmail] = useState('');
  const [isInviting, setIsInviting] = useState(false);
  const [joinRequests, setJoinRequests] = useState<any[]>([]);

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

  const handleRemove = async (userId: string) => {
    try {
      await api.delete(`/workspaces/${id}/members/${userId}`);
      toast.success('Member removed');
      await api.get(`/workspaces/${id}`).then(res => setActiveWorkspaceId(res.data._id));
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to remove member');
    }
  };

  const handleRoleChange = async (userId: string, newRole: string) => {
    try {
      await api.patch(`/workspaces/${id}/members/${userId}`, { role: newRole });
      toast.success('Role updated successfully');
      await api.get(`/workspaces/${id}`).then(res => setActiveWorkspaceId(res.data._id));
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to update role');
    }
  };

  const fetchJoinRequests = async () => {
    try {
      const res = await api.get(`/workspaces/${id}/join-requests`);
      setJoinRequests(res.data);
    } catch (e) {
      console.error('Failed to fetch join requests', e);
    }
  };

  const handleAcceptRequest = async (requestId: string) => {
    try {
      await api.post(`/workspaces/join-requests/${requestId}/accept`);
      toast.success('Join request accepted');
      fetchJoinRequests();
      await api.get(`/workspaces/${id}`).then(res => setActiveWorkspaceId(res.data._id));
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

  if (!activeWorkspace || !user) return <div className="p-8">Loading members...</div>;

  const currentUserRole = activeWorkspace.members.find(m => m.user._id === user._id)?.role;
  const canManage = currentUserRole === 'OWNER' || currentUserRole === 'ADMIN';
  const members = activeWorkspace.members;

  return (
    <div className="flex-1 flex flex-col bg-gradient-to-br from-[#EAF2FE] to-[#DCE8FC] w-full h-full overflow-y-auto px-6 py-12 md:px-12 md:py-16 font-sans">
      <div className="max-w-[1200px] mx-auto w-full">
        {/* Page Header */}
        <div className="flex flex-col xl:flex-row justify-between items-start xl:items-end mb-12 gap-6">
            <div className="flex-1">
                <h2 className="text-[32px] md:text-[40px] font-bold text-[#0F172A] leading-tight tracking-tight mb-2 flex items-center gap-3">
                   Team Management 
                </h2>
                <p className="text-[#64748B] text-[15px] font-medium max-w-xl">
                  Manage members and roles for <strong>{activeWorkspace.name}</strong>. Invite new people to collaborate.
                </p>
            </div>
            
            <div className="flex flex-col sm:flex-row items-center gap-4 w-full xl:w-auto">
              {canManage && (
                <form onSubmit={handleInvite} className="flex flex-col sm:flex-row items-center gap-2 w-full xl:w-auto bg-white rounded-2xl p-2 shadow-[0_4px_20px_rgb(0,0,0,0.04)]">
                    <div className="flex items-center pl-3 text-[#94A3B8]">
                       <Mail className="w-5 h-5" />
                    </div>
                    <input 
                      type="email"
                      placeholder="User email address" 
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                      className="bg-transparent border-none px-2 py-2 text-[14px] font-medium text-[#0F172A] focus:ring-0 outline-none w-full sm:w-56 placeholder:text-[#94A3B8]"
                    />
                    <button type="submit" disabled={isInviting} className="flex-none bg-[#0256D5] text-white px-6 py-2.5 rounded-xl text-[14px] font-bold hover:bg-[#024CBF] transition-colors flex items-center justify-center disabled:opacity-50 w-full sm:w-auto shadow-sm">
                        {isInviting ? 'Inviting...' : 'Invite Member'}
                    </button>
                </form>
              )}
            </div>
        </div>

        {/* Dashboard Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            <div className="bg-white rounded-[24px] p-6 shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-white flex items-center gap-5 hover:-translate-y-1 transition-transform">
                <div className="w-14 h-14 rounded-2xl bg-[#EAF2FE] flex items-center justify-center shrink-0">
                    <Users className="w-6 h-6 text-[#0256D5]" />
                </div>
                <div>
                    <p className="text-sm font-semibold text-[#64748B] mb-1">Total Members</p>
                    <p className="text-2xl font-bold text-[#0F172A]">{members.length}</p>
                </div>
            </div>
            <div className="bg-white rounded-[24px] p-6 shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-white flex items-center gap-5 hover:-translate-y-1 transition-transform">
                <div className="w-14 h-14 rounded-2xl bg-[#FEE2E2] flex items-center justify-center shrink-0">
                    <Shield className="w-6 h-6 text-[#EF4444]" />
                </div>
                <div>
                    <p className="text-sm font-semibold text-[#64748B] mb-1">Admins & Owners</p>
                    <p className="text-2xl font-bold text-[#0F172A]">{members.filter(m => m.role === 'ADMIN' || m.role === 'OWNER').length}</p>
                </div>
            </div>
            
            {/* Team Code Box */}
            <div className="bg-white rounded-[24px] p-6 shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-white flex items-center justify-between hover:-translate-y-1 transition-transform">
                <div className="flex items-center gap-5">
                    <div className="w-14 h-14 rounded-2xl bg-[#F3E8FF] flex items-center justify-center shrink-0">
                        <Key className="w-6 h-6 text-[#9333EA]" />
                    </div>
                    <div>
                        <p className="text-sm font-semibold text-[#64748B] mb-1">Team Code</p>
                        <p className="text-2xl font-bold text-[#0F172A] tracking-wider">{activeWorkspace?.inviteCode || 'N/A'}</p>
                    </div>
                </div>
                {canManage && activeWorkspace?.inviteCode && (
                    <button 
                        onClick={() => {
                            navigator.clipboard.writeText(activeWorkspace.inviteCode!);
                            toast.success('Team code copied to clipboard!');
                        }}
                        className="w-10 h-10 rounded-xl bg-[#F8FAFC] border border-gray-100 flex items-center justify-center text-[#64748B] hover:text-[#0F172A] hover:bg-gray-50 transition-colors shadow-sm shrink-0"
                        title="Copy code"
                    >
                        <Copy className="w-4 h-4" />
                    </button>
                )}
            </div>
        </div>

        {/* Join Requests */}
        {canManage && joinRequests.length > 0 && (
          <div className="mb-8 bg-white rounded-[32px] p-8 shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-red-50">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 rounded-full bg-red-50 flex items-center justify-center shrink-0">
                <div className="w-2.5 h-2.5 rounded-full bg-red-500 animate-pulse" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-[#0F172A]">Pending Join Requests</h3>
                <p className="text-sm font-medium text-[#64748B]">Users waiting to join via invite code.</p>
              </div>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {joinRequests.map(req => (
                <div key={req._id} className="flex items-center justify-between bg-[#F8FAFC] border border-gray-100 p-4 rounded-2xl">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-xl bg-[#1E293B] flex items-center justify-center font-bold text-lg text-white shrink-0">
                      {req.user.name.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <p className="font-bold text-[#0F172A] text-[15px]">{req.user.name}</p>
                      <p className="text-[13px] font-medium text-[#64748B]">{req.user.email}</p>
                    </div>
                  </div>
                  <div className="flex gap-2 shrink-0 ml-4">
                    <button onClick={() => handleDeclineRequest(req._id)} className="w-10 h-10 bg-white border border-gray-200 text-[#64748B] rounded-xl hover:bg-gray-50 flex items-center justify-center transition-colors shadow-sm"><X className="w-4 h-4" /></button>
                    <button onClick={() => handleAcceptRequest(req._id)} className="w-10 h-10 bg-[#0256D5] text-white rounded-xl hover:bg-[#024CBF] flex items-center justify-center transition-colors shadow-sm"><Check className="w-4 h-4" /></button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Team List Table */}
        <div className="bg-white rounded-[32px] shadow-[0_8px_30px_rgb(0,0,0,0.04)] overflow-hidden border border-white">
            <div className="flex flex-col sm:flex-row justify-between items-center p-8 border-b border-gray-100 gap-4">
                <h3 className="text-[19px] font-bold text-[#0F172A] flex items-center gap-2">
                  <Users className="w-5 h-5 text-blue-600" />
                  Team Members
                </h3>
                <div className="relative w-full sm:w-auto">
                    <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#94A3B8]" />
                    <input className="w-full sm:w-64 bg-[#F8FAFC] border-none rounded-xl pl-10 pr-4 py-2.5 text-[14px] font-medium focus:ring-2 focus:ring-blue-500/20 transition-all outline-none text-[#0F172A] placeholder:text-[#94A3B8]" placeholder="Search members..." type="text"/>
                </div>
            </div>
            <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                    <thead>
                        <tr className="bg-[#FCFBFA] border-b border-gray-100">
                            <th className="text-[13px] text-[#64748B] px-8 py-4 font-bold uppercase tracking-wider">Member</th>
                            <th className="text-[13px] text-[#64748B] px-8 py-4 font-bold uppercase tracking-wider">Role</th>
                            <th className="text-[13px] text-[#64748B] px-8 py-4 font-bold uppercase tracking-wider">Status</th>
                            {canManage && (
                                <th className="text-[13px] text-[#64748B] px-8 py-4 font-bold uppercase tracking-wider text-right">Actions</th>
                            )}
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                        {members.map(member => (
                            <tr key={member.user._id} className="hover:bg-blue-50/30 transition-colors group">
                                <td className="px-8 py-5">
                                    <div className="flex items-center gap-4">
                                        {member.user.avatar ? (
                                          <img src={member.user.avatar} className="w-12 h-12 rounded-xl object-cover shadow-sm border border-gray-100 shrink-0" />
                                        ) : (
                                          <div className="w-12 h-12 rounded-xl bg-[#1E293B] flex items-center justify-center font-bold text-lg text-white shadow-sm shrink-0">
                                              {member.user.name.charAt(0).toUpperCase()}
                                          </div>
                                        )}
                                        <div>
                                            <p className="font-bold text-[#0F172A] text-[15px] mb-0.5">{member.user.name}</p>
                                            <p className="font-medium text-[#64748B] text-[13px]">{member.user.email}</p>
                                        </div>
                                    </div>
                                </td>
                                <td className="px-8 py-5">
                                    {canManage && member.user._id !== user._id && member.role !== 'OWNER' ? (
                                      <select 
                                        value={member.role}
                                        onChange={(e) => handleRoleChange(member.user._id, e.target.value)}
                                        className="font-bold text-[13px] border border-gray-200 rounded-lg px-3 py-1.5 bg-white focus:ring-2 focus:ring-blue-500/20 outline-none text-[#334155] cursor-pointer"
                                      >
                                        <option value="ADMIN">Admin</option>
                                        <option value="MEMBER">Member</option>
                                        <option value="VIEWER">Viewer</option>
                                      </select>
                                    ) : (
                                      <span className="font-bold text-[13px] text-[#334155] bg-gray-100 px-3 py-1.5 rounded-lg">{member.role}</span>
                                    )}
                                </td>
                                <td className="px-8 py-5">
                                    <span className="inline-flex items-center px-3 py-1 rounded-full font-bold text-[12px] bg-[#DCFCE7] text-[#166534]">
                                        Active
                                    </span>
                                </td>
                                {canManage && (
                                    <td className="px-8 py-5 text-right">
                                        {member.user._id !== user._id && member.role !== 'OWNER' && (
                                            <button 
                                                onClick={() => handleRemove(member.user._id)} 
                                                className="text-[#94A3B8] hover:text-red-500 hover:bg-red-50 transition-colors p-2 rounded-xl"
                                                title="Remove member"
                                            >
                                                <Trash2 className="w-5 h-5" />
                                            </button>
                                        )}
                                    </td>
                                )}
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
      </div>
    </div>
  );
}
