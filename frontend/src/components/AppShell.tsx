'use client';

import { useEffect, useState } from 'react';
import { GlobalSearch } from './GlobalSearch';
import { usePathname, useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/contexts/AuthContext';
import { useWorkspace } from '@/contexts/WorkspaceContext';
import { useSocket } from '@/contexts/SocketContext';
import {
  Layout, Activity, Users,
  MessageSquare, Calendar, Menu, X,
  ClipboardList
} from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { NotificationBell } from '@/components/NotificationBell';
import { ProfileModal } from '@/components/ProfileModal';
import { ThemeToggle } from '@/components/ThemeToggle';

export function AppShell({ children }: { children: React.ReactNode }) {
  const { user, loading: authLoading, logout } = useAuth();
  const { workspaces, activeWorkspace, setActiveWorkspaceId, fetchWorkspaces } = useWorkspace();
  const { socket, connected } = useSocket();
  const pathname = usePathname();
  const router = useRouter();

  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [onlineUsers, setOnlineUsers] = useState<string[]>([]);

  useEffect(() => {
    if (user && workspaces.length === 0) {
      fetchWorkspaces();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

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
        if (activeWorkspace?._id === workspaceId) {
          router.push('/dashboard');
          fetchWorkspaces();
        } else {
          fetchWorkspaces();
        }
      });

      return () => {
        socket.off('workspace:removed');
      };
    }
  }, [socket, connected, activeWorkspace?._id, router, fetchWorkspaces]);

  useEffect(() => {
    if (connected && socket && activeWorkspace?._id) {
      socket.emit('workspace:join', activeWorkspace._id);

      const handleNewMessage = () => {
        if (!pathname.includes('/messenger')) {
          setUnreadCount((prev) => prev + 1);
        }
      };

      const handlePresence = (users: string[]) => {
        setOnlineUsers(users);
      };

      socket.on('messenger:message_received', handleNewMessage);
      socket.on('presence:update', handlePresence);

      return () => {
        socket.emit('workspace:leave', activeWorkspace._id);
        socket.off('messenger:message_received', handleNewMessage);
        socket.off('presence:update', handlePresence);
      };
    }
  }, [connected, socket, activeWorkspace?._id, pathname]);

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

  useEffect(() => {
    setIsMobileMenuOpen(false);
  }, [pathname]);

  if (authLoading || !user) {
    return (
      <div className="flex h-dvh items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-3 animate-fade-in">
          <div className="w-10 h-10 rounded-full border-2 border-accent border-t-transparent animate-spin" />
          <p className="text-sm text-muted-foreground font-medium">Loading Nexora...</p>
        </div>
      </div>
    );
  }

  const targetWorkspaceId = activeWorkspace?._id || (workspaces.length > 0 ? workspaces[0]._id : null);

  const workspaceNav = targetWorkspaceId ? [
    { name: 'Board', href: `/workspace/${targetWorkspaceId}/board`, icon: Layout },
    { name: 'Messenger', href: `/workspace/${targetWorkspaceId}/messenger`, icon: MessageSquare },
    { name: 'Calendar', href: `/workspace/${targetWorkspaceId}/calendar`, icon: Calendar },
    { name: 'Activity', href: `/workspace/${targetWorkspaceId}/activity`, icon: Activity },
    { name: 'Members', href: `/workspace/${targetWorkspaceId}/members`, icon: Users },
  ] : [];

  const projectsHref = targetWorkspaceId ? `/workspace/${targetWorkspaceId}` : '/dashboard';
  const messengerHref = targetWorkspaceId ? `/workspace/${targetWorkspaceId}/messenger` : '/messenger';
  const calendarHref = targetWorkspaceId ? `/workspace/${targetWorkspaceId}/calendar` : '/calendar';

  const navLinkClass = (active: boolean, compact = false) =>
    `flex items-center gap-3 rounded-xl font-semibold transition-all duration-200 ${
      compact ? 'px-3 py-2.5 text-sm' : 'px-4 py-3 text-[15px]'
    } ${
      active
        ? 'bg-sidebar-primary text-sidebar-primary-foreground shadow-sm'
        : 'text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground'
    }`;

  const sidebarContent = (compact = false) => (
    <div className="flex flex-col h-full bg-sidebar text-sidebar-foreground">
      <div className={`${compact ? 'mb-3 mt-4 px-4' : 'mb-6 mt-8 px-8'} flex items-center shrink-0 animate-fade-in`}>
        <h1 className={`${compact ? 'text-xl' : 'text-[28px]'} font-extrabold text-foreground tracking-tight`}>
          Nex<span className="text-accent">ora</span>
        </h1>
      </div>

      <div className="flex-1 min-h-0 py-1 overflow-y-auto overflow-x-hidden scrollbar-hide">
        <div className={`${compact ? 'px-3' : 'px-5'} space-y-0.5 pb-3`}>
          <Link
            href={projectsHref}
            onClick={() => setIsMobileMenuOpen(false)}
            className={`${navLinkClass(pathname.includes('/workspace/') && !pathname.includes('messenger') && !pathname.includes('calendar'), compact)} mt-1`}
          >
            <ClipboardList className="w-5 h-5 stroke-[2.5] shrink-0" />
            Projects
          </Link>

          <Link
            href={messengerHref}
            onClick={() => setIsMobileMenuOpen(false)}
            className={`${navLinkClass(pathname.includes('/messenger'), compact)} mt-2 justify-between`}
          >
            <div className="flex items-center gap-3 min-w-0">
              <MessageSquare className="w-5 h-5 stroke-[2.5] shrink-0" />
              Messenger
            </div>
            {unreadCount > 0 && (
              <span className="bg-destructive text-white text-[10px] font-bold px-1.5 py-0.5 rounded-md animate-scale-in shrink-0">
                {unreadCount}
              </span>
            )}
          </Link>

          <Link
            href={calendarHref}
            onClick={() => setIsMobileMenuOpen(false)}
            className={`${navLinkClass(pathname.includes('/calendar'), compact)} mt-1`}
          >
            <Calendar className="w-5 h-5 stroke-[2.5] shrink-0" />
            Calendar
          </Link>

          {workspaceNav.length > 0 && (
            <div className={`${compact ? 'mt-4' : 'mt-8'} animate-slide-up`}>
              <div className={`${compact ? 'px-2 mb-2' : 'px-4 mb-3'} text-[10px] font-bold text-muted-foreground uppercase tracking-wider`}>
                Workspace
              </div>
              <div className="space-y-0.5">
                {workspaceNav.map((item) => {
                  if (item.name === 'Messenger' || item.name === 'Calendar') return null;
                  const isActive = pathname === item.href;
                  return (
                    <Link
                      key={item.name}
                      href={item.href}
                      onClick={() => setIsMobileMenuOpen(false)}
                      className={navLinkClass(isActive, compact)}
                    >
                      <item.icon className="w-5 h-5 stroke-[2.5] shrink-0" />
                      {item.name}
                    </Link>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      <div
        className={`${compact ? 'p-3' : 'p-6'} shrink-0 mt-auto border-t border-sidebar-border cursor-pointer hover:bg-sidebar-accent transition-colors duration-200`}
        onClick={() => setIsProfileModalOpen(true)}
      >
        <div className="flex items-center gap-2.5">
          <Avatar className={`${compact ? 'h-9 w-9' : 'h-10 w-10'} shadow-sm shrink-0`}>
            {user.avatar && <AvatarImage src={user.avatar} alt={user.name} className="object-cover" />}
            <AvatarFallback className="bg-accent text-accent-foreground font-bold text-sm">{user.name.charAt(0)}</AvatarFallback>
          </Avatar>
          <div className="flex flex-col flex-1 overflow-hidden min-w-0">
            <span className="text-sm font-bold text-foreground truncate">{user.name}</span>
            <span className="text-[11px] text-muted-foreground truncate">{user.email}</span>
          </div>
          <button
            className="text-muted-foreground hover:text-destructive hover:bg-destructive/10 p-1.5 rounded-lg transition-colors shrink-0"
            onClick={(e) => {
              e.stopPropagation();
              logout();
              router.push('/login');
            }}
          >
            <span className="material-symbols-outlined text-[18px]">logout</span>
          </button>
        </div>
      </div>
    </div>
  );

  const isFullHeightPage = pathname.includes('/messenger') || pathname.includes('/board') || pathname.includes('/documents/') || pathname.includes('/calendar');

  const bottomNavItem = (href: string, label: string, icon: React.ReactNode, active: boolean, badge?: number) => (
    <Link
      href={href}
      className={`flex flex-col items-center justify-center gap-0.5 flex-1 py-1 min-w-0 transition-colors ${
        active ? 'text-accent' : 'text-muted-foreground'
      }`}
    >
      <div className="relative">
        {icon}
        {badge && badge > 0 ? (
          <span className="absolute -top-1.5 -right-2 bg-destructive text-white text-[9px] font-bold min-w-[16px] h-4 px-1 rounded-full flex items-center justify-center">
            {badge > 9 ? '9+' : badge}
          </span>
        ) : null}
      </div>
      <span className="text-[10px] font-semibold truncate max-w-full px-1">{label}</span>
    </Link>
  );

  return (
    <div className="flex h-dvh overflow-hidden bg-background text-foreground">
      <aside className="w-[260px] bg-sidebar hidden lg:flex flex-col shrink-0 border-r border-sidebar-border z-20">
        {sidebarContent(false)}
      </aside>

      {isMobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden animate-fade-in">
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setIsMobileMenuOpen(false)} />
          <aside className="w-[min(240px,78vw)] bg-sidebar h-full flex flex-col relative z-50 animate-slide-up shadow-2xl">
            {sidebarContent(true)}
            <button
              className="absolute top-3 right-3 text-muted-foreground p-1.5 bg-muted rounded-full hover:bg-accent/20 transition-colors"
              onClick={() => setIsMobileMenuOpen(false)}
              aria-label="Close menu"
            >
              <X className="h-4 w-4" />
            </button>
          </aside>
        </div>
      )}

      <div className="flex flex-1 min-w-0 flex-col overflow-hidden w-full relative">
        <header className="h-14 sm:h-16 bg-background flex items-center justify-between px-3 sm:px-6 shrink-0 z-10 w-full sticky top-0 border-b border-border/50">
          <div className="flex items-center gap-2 min-w-0 flex-1">
            <button
              className="lg:hidden p-2 bg-card rounded-xl shadow-sm border border-border text-foreground hover:bg-muted transition-colors shrink-0"
              onClick={() => setIsMobileMenuOpen(true)}
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <GlobalSearch />
          </div>

          <div className="flex items-center gap-1 sm:gap-2 ml-2 shrink-0">
            {activeWorkspace && onlineUsers.length > 0 && (
              <div className="hidden md:flex items-center gap-1.5 px-2.5 py-1 bg-card rounded-full border border-border text-[11px] font-medium text-muted-foreground">
                <span className="w-1.5 h-1.5 rounded-full bg-accent animate-pulse" />
                {onlineUsers.length}
              </div>
            )}
            <ThemeToggle />
            <NotificationBell />
            <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 bg-card rounded-full border border-border">
              <div className={`h-1.5 w-1.5 rounded-full ${connected ? 'bg-accent' : 'bg-destructive'}`} />
              <span className="text-[11px] text-muted-foreground font-medium">{connected ? 'Live' : 'Off'}</span>
            </div>
          </div>
        </header>

        <main className={`flex-1 min-h-0 bg-background flex flex-col animate-fade-in pb-[calc(3.5rem+env(safe-area-inset-bottom))] lg:pb-0 ${isFullHeightPage ? 'overflow-hidden' : 'overflow-y-auto overflow-x-hidden'}`}>
          {children}
        </main>

        <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-card/95 backdrop-blur-md border-t border-border px-1 pt-1 pb-[calc(0.25rem+env(safe-area-inset-bottom))]">
          <div className="flex items-stretch h-14 max-w-lg mx-auto">
            {bottomNavItem(
              projectsHref,
              'Projects',
              <ClipboardList className="w-5 h-5" />,
              pathname.includes('/workspace/') && !pathname.includes('messenger') && !pathname.includes('calendar')
            )}
            {bottomNavItem(
              messengerHref,
              'Messages',
              <MessageSquare className="w-5 h-5" />,
              pathname.includes('/messenger'),
              unreadCount
            )}
            {bottomNavItem(
              calendarHref,
              'Calendar',
              <Calendar className="w-5 h-5" />,
              pathname.includes('/calendar')
            )}
            <button
              type="button"
              onClick={() => setIsMobileMenuOpen(true)}
              className={`flex flex-col items-center justify-center gap-0.5 flex-1 py-1 min-w-0 transition-colors ${
                isMobileMenuOpen ? 'text-accent' : 'text-muted-foreground'
              }`}
            >
              <Menu className="w-5 h-5" />
              <span className="text-[10px] font-semibold">More</span>
            </button>
          </div>
        </nav>
      </div>

      <ProfileModal isOpen={isProfileModalOpen} onClose={() => setIsProfileModalOpen(false)} />
    </div>
  );
}
