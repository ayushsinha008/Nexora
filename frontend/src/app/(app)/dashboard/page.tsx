'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { useWorkspace } from '@/contexts/WorkspaceContext';
import api from '@/lib/axios';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { LogOut, ArrowRight, Mail, PlusCircle, Building2, Link2, Check, X, Activity, CheckCircle2, AlertTriangle } from 'lucide-react';
import Link from 'next/link';

interface DashboardStats {
  workspaces: any[];
  pulse?: {
    completedToday: number;
    overdue: number;
    activeProjects: number;
  };
}

export default function DashboardPage() {
  const { user, loading: authLoading, logout } = useAuth();
  const { fetchWorkspaces, setActiveWorkspaceId } = useWorkspace();
  const router = useRouter();
  
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [newWorkspaceName, setNewWorkspaceName] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  
  const [inviteCodeInput, setInviteCodeInput] = useState('');
  const [isJoining, setIsJoining] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const joinCode = params.get('join');
    if (joinCode) setInviteCodeInput(joinCode.toUpperCase());
  }, []);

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
    } catch (error: any) {
      console.error('Failed to fetch dashboard stats', error.response?.data || error);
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

  const handleJoinWorkspace = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteCodeInput.trim()) return;

    setIsJoining(true);
    try {
      await api.post('/workspaces/join', { inviteCode: inviteCodeInput.trim().toUpperCase() });
      toast.success('Join request sent successfully!');
      setInviteCodeInput('');
      fetchDashboard();
      fetchWorkspaces();
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to send join request');
    } finally {
      setIsJoining(false);
    }
  };

  const handleSignOut = () => {
    logout();
    router.push('/login');
  };

  if (authLoading || (loadingStats && !data)) {
    return <div className="flex flex-col items-center justify-center h-screen bg-gradient-to-br from-[#EAF2FE] to-[#DCE8FC]">
       <div className="w-12 h-12 border-4 border-blue-500/30 border-t-blue-600 rounded-full animate-spin mb-4"></div>
       <p className="text-blue-900 font-medium">Loading your dashboard...</p>
    </div>;
  }

  if (!user || !data) return null;

  const firstName = user.name.split(' ')[0];
  const initials = user.name.split(' ').map(n => n[0]).join('').toUpperCase().substring(0, 2);
  const getWorkspaceInitials = (name: string) => name.split(' ').map(n => n[0]).join('').toLowerCase().substring(0, 2);

  return (
    <div className="flex-1 flex flex-col bg-gradient-to-br from-nexora-green-light to-background dark:from-background dark:to-card w-full h-full overflow-y-auto px-4 sm:px-6 py-8 sm:py-12 md:px-12 md:py-20 font-sans animate-fade-in">
      <div className="max-w-[1000px] w-full mx-auto">
        
        {/* Header Section */}
        <div className="flex flex-col sm:flex-row justify-between items-start gap-4 mb-8 sm:mb-12 animate-slide-up">
          <div className="flex items-center gap-6">
            <div className="relative">
              {user.avatar ? (
                <img src={user.avatar} alt="Profile" className="w-[84px] h-[84px] rounded-full object-cover border-4 border-white shadow-sm" />
              ) : (
                <div className="w-[84px] h-[84px] rounded-full bg-[#1E293B] text-white flex items-center justify-center text-3xl font-medium border-4 border-white shadow-sm">
                  {initials}
                </div>
              )}
              {/* Online Indicator */}
              <div className="absolute bottom-1 right-1 w-5 h-5 bg-[#22C55E] rounded-full border-4 border-white shadow-sm"></div>
            </div>
            
            <div>
              <h1 className="text-[32px] md:text-[40px] font-bold text-[#0F172A] leading-tight tracking-tight">
                Welcome back, {firstName}
              </h1>
              <p className="text-[#64748B] text-[15px] font-medium mt-1">
                Select a workspace to continue or create a new one.
              </p>
            </div>
          </div>

          <button 
            onClick={handleSignOut}
            className="flex items-center gap-2 px-5 py-2.5 bg-transparent hover:bg-black/5 border border-black/10 rounded-full text-[14px] font-semibold text-[#334155] transition-colors shadow-sm"
          >
            <LogOut className="w-4 h-4" />
            Sign Out
          </button>
        </div>

        {data.pulse && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8 nexora-card p-5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-accent/10 flex items-center justify-center">
                <CheckCircle2 className="w-5 h-5 text-accent" />
              </div>
              <div>
                <p className="text-2xl font-bold text-foreground">{data.pulse.completedToday}</p>
                <p className="text-xs text-muted-foreground">Tasks done today</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-destructive/10 flex items-center justify-center">
                <AlertTriangle className="w-5 h-5 text-destructive" />
              </div>
              <div>
                <p className="text-2xl font-bold text-foreground">{data.pulse.overdue}</p>
                <p className="text-xs text-muted-foreground">Overdue tasks</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-blue-500/10 flex items-center justify-center">
                <Activity className="w-5 h-5 text-blue-500" />
              </div>
              <div>
                <p className="text-2xl font-bold text-foreground">{data.pulse.activeProjects}</p>
                <p className="text-xs text-muted-foreground">Active projects</p>
              </div>
            </div>
          </div>
        )}

        {/* Main Grid */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
          
          {/* Your Teams (Left Column - takes 7 columns) */}
          <div className="md:col-span-7 nexora-card p-6 sm:p-8 relative overflow-hidden">
            {/* Decorative background shape */}
            <div className="absolute top-0 right-0 w-64 h-64 bg-blue-50/50 rounded-full -translate-y-1/2 translate-x-1/3"></div>

            <div className="relative z-10 flex justify-between items-start mb-8">
              <div>
                <h2 className="text-xl font-bold text-[#0F172A] flex items-center gap-2 mb-1">
                  <Building2 className="w-5 h-5 text-blue-600" />
                  Your Teams
                </h2>
                <p className="text-sm font-medium text-[#64748B]">Select to enter workspace</p>
              </div>
              <div className="px-3 py-1 bg-[#E0E7FF] text-[#4338CA] text-xs font-bold rounded-full">
                {data.workspaces.length} Active
              </div>
            </div>

            <div className="relative z-10 space-y-4 max-h-[300px] overflow-y-auto pr-2 custom-scrollbar">
              {data.workspaces.length === 0 ? (
                <p className="text-sm text-gray-500 font-medium py-4">You are not part of any workspaces yet.</p>
              ) : (
                data.workspaces.map(ws => (
                  <Link 
                    key={ws._id}
                    href={`/workspace/${ws._id}`}
                    className="flex items-center justify-between p-4 sm:p-5 bg-card rounded-2xl border border-border hover:border-accent/40 transition-all duration-300 group cursor-pointer animate-slide-up"
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-xl bg-[#1E293B] text-white flex items-center justify-center font-bold text-lg">
                        {getWorkspaceInitials(ws.name)}
                      </div>
                      <div>
                        <h3 className="font-bold text-[#0F172A] text-[17px] mb-0.5 group-hover:text-blue-600 transition-colors">{ws.name}</h3>
                        <p className="text-[13px] font-semibold text-[#94A3B8]">
                          Free Plan • {ws.members?.length || 1} Member{(ws.members?.length || 1) > 1 ? 's' : ''}
                        </p>
                      </div>
                    </div>
                    <ArrowRight className="w-5 h-5 text-[#94A3B8] group-hover:text-[#0F172A] transition-colors" />
                  </Link>
                ))
              )}
            </div>
          </div>

          {/* Pending Invites (Right Column - takes 5 columns) */}
          <div className="md:col-span-5 nexora-card p-6 sm:p-8 flex flex-col">
            <h2 className="text-[19px] font-bold text-[#475569] flex items-center gap-2 mb-8">
              <Mail className="w-5 h-5" />
              Pending Invites
            </h2>

            <div className="flex-1 flex flex-col items-center justify-center pt-4">
              {invitations.length === 0 ? (
                <div className="flex flex-col items-center">
                  <div className="w-16 h-16 bg-[#E2E8F0] rounded-full flex items-center justify-center mb-4 shadow-inner">
                     <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#94A3B8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect><line x1="9" y1="9" x2="15" y2="15"></line><line x1="15" y1="9" x2="9" y2="15"></line></svg>
                  </div>
                  <p className="text-sm font-semibold text-[#64748B]">No pending invitations</p>
                </div>
              ) : (
                <div className="w-full space-y-3 overflow-y-auto max-h-[250px]">
                  {invitations.map(invitation => (
                    <div key={invitation._id} className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm">
                      <p className="font-bold text-[#0F172A] text-[15px] mb-1 truncate">{invitation.workspace.name}</p>
                      <p className="text-[12px] font-medium text-[#64748B] mb-3">from {invitation.invitedBy.name}</p>
                      <div className="flex gap-2">
                        <button onClick={() => handleAcceptInvitation(invitation._id)} className="flex-1 py-1.5 bg-[#E0E7FF] text-[#4338CA] font-bold text-xs rounded-lg hover:bg-[#C7D2FE] transition-colors flex items-center justify-center gap-1">
                          <Check className="w-3.5 h-3.5" /> Accept
                        </button>
                        <button onClick={() => handleDeclineInvitation(invitation._id)} className="flex-1 py-1.5 bg-[#F1F5F9] text-[#64748B] font-bold text-xs rounded-lg hover:bg-[#E2E8F0] transition-colors flex items-center justify-center gap-1">
                          <X className="w-3.5 h-3.5" /> Decline
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Join via Invite Code (Left Column - takes 7 columns) */}
          <div className="md:col-span-7 bg-white rounded-[32px] p-8 shadow-[0_8px_30px_rgb(0,0,0,0.04)] mt-2">
            <h2 className="text-[19px] font-bold text-[#0F172A] flex items-center gap-2 mb-1">
              <Link2 className="w-5 h-5 text-blue-600" />
              Join via Invite Code
            </h2>
            <p className="text-[14px] font-medium text-[#64748B] mb-6">Got a code from a colleague? Enter it below.</p>
            
            <form onSubmit={handleJoinWorkspace} className="flex gap-3">
              <input
                type="text"
                placeholder="e.g. NXR-1234-ABCD"
                value={inviteCodeInput}
                onChange={e => setInviteCodeInput(e.target.value)}
                required
                className="flex-1 bg-[#F8FAFC] border-none text-[#0F172A] px-5 py-3.5 rounded-2xl font-mono text-[14px] font-medium focus:outline-none focus:ring-2 focus:ring-blue-500/50"
              />
              <button 
                type="submit" 
                disabled={isJoining}
                className="px-6 py-3.5 bg-[#1E293B] text-white font-bold text-[14px] rounded-2xl hover:bg-[#0F172A] transition-colors disabled:opacity-50"
              >
                {isJoining ? 'Joining...' : 'Join Team'}
              </button>
            </form>
          </div>

          {/* Create a New Team (Right Column - takes 5 columns) */}
          <div className="md:col-span-5 bg-white rounded-[32px] p-8 shadow-[0_8px_30px_rgb(0,0,0,0.04)] mt-2 flex flex-col justify-between">
            <div>
              <h2 className="text-[19px] font-bold text-[#0F172A] flex items-center gap-2 mb-1">
                <PlusCircle className="w-5 h-5 text-blue-600" />
                Create a New Team
              </h2>
              <p className="text-[14px] font-medium text-[#64748B] mb-8 pr-4">Start fresh with a new workspace and invite your team.</p>
            </div>
            
            <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
              <button onClick={() => setIsCreateOpen(true)} className="w-full py-4 bg-[#0256D5] text-white font-bold text-[15px] rounded-2xl hover:bg-[#024CBF] transition-colors flex items-center justify-center gap-2 shadow-sm">
                <PlusCircle className="w-5 h-5" />
                Create Workspace
              </button>
              
              <DialogContent className="sm:max-w-[425px] rounded-3xl bg-white border border-[#E8ECEF] font-sans">
                <DialogHeader className="pt-2">
                  <DialogTitle className="text-2xl font-bold text-[#0F172A]">Create project</DialogTitle>
                  <DialogDescription className="text-[#64748B] font-medium">
                    Create a new space for your team to collaborate.
                  </DialogDescription>
                </DialogHeader>
                <form onSubmit={handleCreateWorkspace}>
                  <div className="py-6">
                    <div className="grid gap-2 mb-2">
                      <Label htmlFor="name" className="text-sm font-bold text-[#0F172A]">Project Name</Label>
                      <Input
                        id="name"
                        placeholder="e.g. Q3 Marketing Launch"
                        value={newWorkspaceName}
                        onChange={(e) => setNewWorkspaceName(e.target.value)}
                        required
                        className="bg-[#F8FAFC] border-none py-6 rounded-xl focus-visible:ring-2 focus-visible:ring-blue-500 font-medium"
                      />
                    </div>
                  </div>
                  <DialogFooter className="pb-2">
                    <button type="submit" disabled={isCreating} className="bg-[#0256D5] text-white px-6 py-3 rounded-xl font-bold hover:bg-[#024CBF] transition-colors w-full disabled:opacity-50">
                      {isCreating ? 'Creating...' : 'Create Project'}
                    </button>
                  </DialogFooter>
                </form>
              </DialogContent>
            </Dialog>
          </div>
          
        </div>
      </div>
      
      <style dangerouslySetInnerHTML={{__html: `
        .custom-scrollbar::-webkit-scrollbar {
          width: 6px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background-color: #CBD5E1;
          border-radius: 20px;
        }
      `}} />
    </div>
  );
}
