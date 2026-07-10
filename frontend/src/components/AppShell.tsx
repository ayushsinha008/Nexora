'use client';

import { useEffect, useState, useRef } from 'react';
import { GlobalSearch } from './GlobalSearch';
import { QuickCreate } from './QuickCreate';
import { usePathname, useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/contexts/AuthContext';
import { useWorkspace } from '@/contexts/WorkspaceContext';
import { useSocket } from '@/contexts/SocketContext';
import {
  FileText, LayoutDashboard, Activity, Users, Settings, LogOut, Layout,
  Home, FolderKanban, CheckSquare, MessageSquare, Calendar, Plus, Search, Menu, X,
  ClipboardList, ChevronUp
} from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { ScrollArea } from '@/components/ui/scroll-area';
import { NotificationBell } from '@/components/NotificationBell';
import { ProfileModal } from '@/components/ProfileModal';

export function AppShell({ children }: { children: React.ReactNode }) {
  const { user, loading: authLoading, logout, updateUser } = useAuth();
  const { workspaces, activeWorkspace, setActiveWorkspaceId, fetchWorkspaces } = useWorkspace();
  const { socket, connected } = useSocket();
  const pathname = usePathname();
  const router = useRouter();

  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const avatarInputRef = useRef<HTMLInputElement>(null);

  // Fetch workspaces when authenticated
  useEffect(() => {
    if (user && workspaces.length === 0) {
      fetchWorkspaces();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  // Derive workspace ID from pathname if inside a workspace
  useEffect(() => {
    const match = pathname.match(/\/workspace\/([^\/]+)/);
    if (match && match[1]) {
      if (match[1] === 'undefined' || match[1] === 'null') {
        router.push('/dashboard');
        return;
      }
      setActiveWorkspaceId(match[1]);
    }
  }, [pathname, setActiveWorkspaceId, router]);

  useEffect(() => {
    if (socket && connected) {
      socket.on('workspace:removed', ({ workspaceId }) => {
        // If the user was removed from the active workspace, redirect to dashboard
        if (activeWorkspace?._id === workspaceId) {
          router.push('/dashboard');
          fetchWorkspaces();
        } else {
          // Just refresh the workspaces list in the background
          fetchWorkspaces();
        }
      });

      return () => {
        socket.off('workspace:removed');
      };
    }
  }, [socket, connected, activeWorkspace?._id, router, fetchWorkspaces]);

  // Handle Socket Join Room
  useEffect(() => {
    if (connected && socket && activeWorkspace?._id) {
      socket.emit('workspace:join', activeWorkspace._id);

      const handleNewMessage = (data: any) => {
        if (!pathname.includes('/messenger')) {
          setUnreadCount(prev => prev + 1);
        }
      };

      socket.on('messenger:message_received', handleNewMessage);

      return () => {
        socket.emit('workspace:leave', activeWorkspace._id);
        socket.off('messenger:message_received', handleNewMessage);
      };
    }
  }, [connected, socket, activeWorkspace?._id, pathname]);

  // Clear unread count when visiting messenger
  useEffect(() => {
    if (pathname.includes('/messenger')) {
      setUnreadCount(0);
    }
  }, [pathname]);

  useEffect(() => {
    if (!authLoading && !user) {
      router.push('/login');
    }
  }, [authLoading, user, router]);

  if (authLoading || !user) return <div className="flex h-screen items-center justify-center bg-[#F4F7F9]">Loading...</div>;

  const globalNav = [
    { name: 'Home', href: '/dashboard', icon: Home },
    { name: 'Projects', href: '/dashboard', icon: FolderKanban },
    { name: 'My Tasks', href: '/my-tasks', icon: CheckSquare },
    { name: 'Documents', href: '/global-documents', icon: FileText },
    { name: 'Messenger', href: '/messenger', icon: MessageSquare },
    { name: 'Calendar', href: '/calendar', icon: Calendar },
  ];

  const targetWorkspaceId = activeWorkspace?._id || (workspaces.length > 0 ? workspaces[0]._id : null);

  const workspaceNav = targetWorkspaceId ? [
    { name: 'Overview', href: `/workspace/${targetWorkspaceId}`, icon: LayoutDashboard },
    { name: 'Board', href: `/workspace/${targetWorkspaceId}/board`, icon: Layout },
    { name: 'Messenger', href: `/workspace/${targetWorkspaceId}/messenger`, icon: MessageSquare },
    { name: 'Calendar', href: `/workspace/${targetWorkspaceId}/calendar`, icon: Calendar },
    { name: 'Activity', href: `/workspace/${targetWorkspaceId}/activity`, icon: Activity },
    { name: 'Members', href: `/workspace/${targetWorkspaceId}/members`, icon: Users },
  ] : [];

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[#FCFBF7] text-[#5D5B56]">
      {/* Header */}
      <div className="mb-6 mt-8 px-8 flex items-center shrink-0">
        <h1 className="text-[32px] font-extrabold text-black tracking-tight">Nexora</h1>
      </div>

      <ScrollArea className="flex-1 min-h-0 py-2">
        <div className="px-5 space-y-1">
          


          {/* Projects */}
          <Link
            href={targetWorkspaceId ? `/workspace/${targetWorkspaceId}` : "/dashboard"}
            onClick={() => setIsMobileMenuOpen(false)}
            className={`flex items-center gap-4 rounded-2xl px-4 py-3 text-[15px] font-semibold transition-all mt-1 ${pathname.includes('/workspace/') && !pathname.includes('messenger') && !pathname.includes('calendar') ? 'bg-[#363532] text-white shadow-sm' : 'hover:bg-black/5'}`}
          >
            <ClipboardList className="w-5 h-5 stroke-[2.5]" />
            Projects
          </Link>

          {/* Messenger */}
          <Link
            href={targetWorkspaceId ? `/workspace/${targetWorkspaceId}/messenger` : "/messenger"}
            onClick={() => setIsMobileMenuOpen(false)}
            className={`flex items-center justify-between rounded-2xl px-4 py-3 text-[15px] font-semibold transition-all mt-4 ${pathname.includes('/messenger') ? 'bg-[#363532] text-white shadow-sm' : 'hover:bg-black/5'}`}
          >
            <div className="flex items-center gap-4">
              <MessageSquare className="w-5 h-5 stroke-[2.5]" />
              Messenger
            </div>
            {unreadCount > 0 && (
              <div className="bg-[#FF6B4A] text-white text-[11px] font-bold px-2 py-0.5 rounded-md">
                {unreadCount}
              </div>
            )}
          </Link>

          {/* Calendar */}
          <Link
            href={targetWorkspaceId ? `/workspace/${targetWorkspaceId}/calendar` : "/calendar"}
            onClick={() => setIsMobileMenuOpen(false)}
            className={`flex items-center rounded-2xl px-4 py-3 text-[15px] font-semibold transition-all mt-1 ${pathname.includes('/calendar') ? 'bg-[#363532] text-white shadow-sm' : 'hover:bg-black/5'}`}
          >
            <div className="flex items-center gap-4">
              <Calendar className="w-5 h-5 stroke-[2.5]" />
              Calendar
            </div>
          </Link>

          {/* Existing Sections (Workspace Nav) */}
          {workspaceNav.length > 0 && (
            <div className="mt-8">
               <div className="px-4 mb-3 text-xs font-bold text-[#A3A099] uppercase tracking-wider">
                 Workspace Features
               </div>
               <div className="space-y-1">
                 {workspaceNav.map(item => {
                   if (item.name === 'Messenger' || item.name === 'Calendar') return null; // Already above
                   const isActive = pathname === item.href;
                   return (
                     <Link
                        key={item.name}
                        href={item.href}
                        onClick={() => setIsMobileMenuOpen(false)}
                        className={`flex items-center gap-4 rounded-2xl px-4 py-3 text-[15px] font-semibold transition-all ${isActive ? 'bg-[#363532] text-white shadow-sm' : 'hover:bg-black/5'}`}
                     >
                        <item.icon className="w-5 h-5 stroke-[2.5]" />
                        {item.name}
                     </Link>
                   )
                 })}
               </div>
            </div>
          )}

        </div>
      </ScrollArea>

      {/* User Profile */}
      <div 
        className="p-6 shrink-0 mt-auto border-t border-[#EBE8E0] cursor-pointer hover:bg-black/5 transition-colors"
        onClick={() => setIsProfileModalOpen(true)}
      >
        <div className="flex items-center gap-3">
          <div className="relative group">
            <Avatar className={`h-10 w-10 shadow-sm transition-opacity group-hover:opacity-80`}>
              {user.avatar && <AvatarImage src={user.avatar} alt={user.name} className="object-cover" />}
              <AvatarFallback className="bg-[#EBE8E0] text-black font-bold">{user.name.charAt(0)}</AvatarFallback>
            </Avatar>
          </div>
          <div className="flex flex-col flex-1 overflow-hidden">
            <span className="text-sm font-bold text-black truncate">{user.name}</span>
            <span className="text-xs text-[#A3A099] truncate">{user.email}</span>
          </div>
          <button 
            className="text-[#A3A099] hover:text-[#FF6B4A] hover:bg-[#FF6B4A]/10 p-2 rounded-xl transition-colors" 
            onClick={(e) => { 
              e.stopPropagation();
              logout(); 
              router.push('/'); 
            }}
          >
            <span className="material-symbols-outlined text-[20px]">logout</span>
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex h-screen overflow-hidden bg-[#F4F7F9] font-body-md antialiased text-on-surface">
      <style dangerouslySetInnerHTML={{
        __html: `
        .soft-shadow { box-shadow: 0px 4px 20px rgba(0, 0, 0, 0.04); }
      `}} />

      {/* Desktop Sidebar */}
      <aside className="w-[280px] bg-[#FCFBF7] hidden lg:flex flex-col shrink-0 border-r border-[#EBE8E0] z-20">
        {sidebarContent}
      </aside>

      {/* Mobile Sidebar (Drawer) */}
      {isMobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setIsMobileMenuOpen(false)} />
          <aside className="w-[280px] bg-[#FCFBF7] h-full flex flex-col relative z-50 animate-in slide-in-from-left">
            {sidebarContent}
            <button
              className="absolute top-4 right-4 text-on-surface-variant p-2 bg-[#F4F7F9] rounded-full"
              onClick={() => setIsMobileMenuOpen(false)}
            >
              <X className="h-5 w-5" />
            </button>
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex flex-1 min-w-0 flex-col overflow-hidden w-full relative">
        <header className="h-[72px] bg-[#F4F7F9] flex items-center justify-between px-6 shrink-0 z-10 w-full sticky top-0">
          <div className="flex items-center">
            <button
              className="lg:hidden mr-4 p-2 bg-white rounded-lg shadow-sm text-primary"
              onClick={() => setIsMobileMenuOpen(true)}
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="hidden lg:flex items-center bg-white rounded-full px-4 py-2 border border-transparent focus-within:border-secondary-container focus-within:ring-2 focus-within:ring-secondary-container/20 transition-all soft-shadow w-96">
              <span className="material-symbols-outlined text-outline-variant mr-2 text-[20px]">search</span>
              <input className="bg-transparent border-none focus:ring-0 w-full text-sm placeholder:text-outline-variant outline-none" placeholder="Search..." type="text" />
            </div>
          </div>

          <div className="flex items-center gap-3 ml-auto">
            <NotificationBell />

            <div className="hidden md:flex items-center gap-2 mr-2 border-l pl-4 border-[#c4c7c9] h-8 ml-2">
              <div className={`h-2 w-2 rounded-full ${connected ? 'bg-[#137333]' : 'bg-[#c5221f]'}`} />
              <span className="text-xs text-outline-variant font-medium">{connected ? 'Online' : 'Offline'}</span>
            </div>
          </div>
        </header>

        <main className="flex-1 min-h-0 overflow-y-auto bg-[#F4F7F9] flex flex-col">
          {children}
        </main>
      </div>

      <ProfileModal 
        isOpen={isProfileModalOpen} 
        onClose={() => setIsProfileModalOpen(false)} 
      />
    </div>
  );
}
