'use client';

import { useEffect, useState } from 'react';
import { GlobalSearch } from './GlobalSearch';
import { QuickCreate } from './QuickCreate';
import { usePathname, useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/contexts/AuthContext';
import { useWorkspace } from '@/contexts/WorkspaceContext';
import { useSocket } from '@/contexts/SocketContext';
import { 
  FileText, LayoutDashboard, Activity, Users, Settings, LogOut, Layout, 
  Home, FolderKanban, CheckSquare, MessageSquare, Calendar, Plus, Search, Menu, X
} from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Button } from '@/components/ui/button';
import { NotificationBell } from '@/components/NotificationBell';

export function AppShell({ children }: { children: React.ReactNode }) {
  const { user, loading: authLoading, logout } = useAuth();
  const { workspaces, activeWorkspace, setActiveWorkspaceId } = useWorkspace();
  const { socket, connected } = useSocket();
  const pathname = usePathname();
  const router = useRouter();
  
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // Derive workspace ID from pathname if inside a workspace
  useEffect(() => {
    const match = pathname.match(/\/workspace\/([^\/]+)/);
    if (match && match[1]) {
      setActiveWorkspaceId(match[1]);
    }
  }, [pathname, setActiveWorkspaceId]);

  // Handle Socket Join Room
  useEffect(() => {
    if (connected && socket && activeWorkspace?._id) {
      socket.emit('workspace:join', activeWorkspace._id);
      
      return () => {
        socket.emit('workspace:leave', activeWorkspace._id);
      };
    }
  }, [connected, socket, activeWorkspace?._id]);

  if (authLoading || !user) return <div className="flex h-screen items-center justify-center bg-background">Loading...</div>;

  const globalNav = [
    { name: 'Home', href: '/dashboard', icon: Home },
    { name: 'Projects', href: '/dashboard', icon: FolderKanban },
    { name: 'My Tasks', href: '/my-tasks', icon: CheckSquare },
    { name: 'Documents', href: '/global-documents', icon: FileText },
    { name: 'Messenger', href: '/messenger', icon: MessageSquare },
    { name: 'Calendar', href: '/calendar', icon: Calendar },
  ];

  const workspaceNav = activeWorkspace ? [
    { name: 'Overview', href: `/workspace/${activeWorkspace._id}`, icon: LayoutDashboard },
    { name: 'Board', href: `/workspace/${activeWorkspace._id}/board`, icon: Layout },
    { name: 'Messenger', href: `/workspace/${activeWorkspace._id}/messenger`, icon: MessageSquare },
    { name: 'Calendar', href: `/workspace/${activeWorkspace._id}/calendar`, icon: Calendar },
    { name: 'Activity', href: `/workspace/${activeWorkspace._id}/activity`, icon: Activity },
    { name: 'Members', href: `/workspace/${activeWorkspace._id}/members`, icon: Users },
  ] : [];

  const SidebarContent = () => (
    <>
      <div className="h-16 flex items-center px-6 border-b shrink-0">
        <Link href="/dashboard" className="font-bold text-xl tracking-tight text-primary flex items-center gap-2">
          <div className="w-6 h-6 rounded bg-primary text-primary-foreground flex items-center justify-center text-xs">N</div>
          Nexora
        </Link>
      </div>
      
      <div className="p-4 border-b shrink-0">
        <div className="flex items-center justify-between">
           <h2 className="font-semibold truncate text-sm" title={activeWorkspace?.name || 'Select Workspace'}>
             {activeWorkspace ? activeWorkspace.name : 'Select Workspace'}
           </h2>
        </div>
      </div>

      <ScrollArea className="flex-1 py-4">
        <div className="px-3 mb-2 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
          Main Menu
        </div>
        <nav className="space-y-1 px-2 mb-6">
          <Link
            href="/dashboard"
            onClick={() => setIsMobileMenuOpen(false)}
            className={`flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors ${
              pathname === '/dashboard' ? 'bg-primary text-primary-foreground' : 'text-secondary-foreground hover:bg-secondary hover:text-foreground'
            }`}
          >
            <Home className="h-4 w-4" />
            Home
          </Link>
          
          <div className="pt-2">
            <div className="flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium text-secondary-foreground">
              <FolderKanban className="h-4 w-4" />
              Projects
            </div>
            <div className="ml-6 space-y-1 mt-1 border-l-2 pl-2 border-border/50">
              <Link
                href="/dashboard"
                onClick={() => setIsMobileMenuOpen(false)}
                className={`flex items-center gap-2 rounded-md px-2 py-1.5 text-sm transition-colors ${
                  pathname === '/dashboard' ? 'text-foreground font-semibold' : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                All Projects
              </Link>
              {workspaces.map((workspace) => {
                const isWorkspaceActive = activeWorkspace?._id === workspace._id;
                return (
                  <Link
                    key={workspace._id}
                    href={`/workspace/${workspace._id}`}
                    onClick={() => setIsMobileMenuOpen(false)}
                    className={`flex items-center gap-2 rounded-md px-2 py-1.5 text-sm transition-colors ${
                      isWorkspaceActive ? 'text-primary font-semibold bg-primary/10' : 'text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    <div className="w-1.5 h-1.5 rounded-full bg-primary/50" />
                    <span className="truncate">{workspace.name}</span>
                  </Link>
                );
              })}
            </div>
          </div>
          
          <Link
            href="/my-tasks"
            onClick={() => setIsMobileMenuOpen(false)}
            className={`flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors mt-2 ${
              pathname === '/my-tasks' ? 'bg-primary text-primary-foreground' : 'text-secondary-foreground hover:bg-secondary hover:text-foreground'
            }`}
          >
            <CheckSquare className="h-4 w-4" />
            My Tasks
          </Link>
          
          <Link
            href="/global-documents"
            onClick={() => setIsMobileMenuOpen(false)}
            className={`flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors ${
              pathname === '/global-documents' ? 'bg-primary text-primary-foreground' : 'text-secondary-foreground hover:bg-secondary hover:text-foreground'
            }`}
          >
            <FileText className="h-4 w-4" />
            Documents
          </Link>

          <Link
            href="/messenger"
            onClick={() => setIsMobileMenuOpen(false)}
            className={`flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors ${
              pathname === '/messenger' ? 'bg-primary text-primary-foreground' : 'text-secondary-foreground hover:bg-secondary hover:text-foreground'
            }`}
          >
            <MessageSquare className="h-4 w-4" />
            Messenger
          </Link>

          <Link
            href="/calendar"
            onClick={() => setIsMobileMenuOpen(false)}
            className={`flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors ${
              pathname === '/calendar' ? 'bg-primary text-primary-foreground' : 'text-secondary-foreground hover:bg-secondary hover:text-foreground'
            }`}
          >
            <Calendar className="h-4 w-4" />
            Calendar
          </Link>
          
          <Link
            href="/help"
            onClick={() => setIsMobileMenuOpen(false)}
            className={`flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors ${
              pathname === '/help' ? 'bg-primary text-primary-foreground' : 'text-secondary-foreground hover:bg-secondary hover:text-foreground'
            }`}
          >
            <div className="w-4 h-4 rounded-full border border-current flex items-center justify-center text-[10px] font-bold">?</div>
            Help & Getting Started
          </Link>
        </nav>

        {activeWorkspace && (
          <>
            <div className="px-3 mb-2 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              {activeWorkspace.name}
            </div>
            <nav className="space-y-1 px-2">
              {workspaceNav.map((item) => {
                const isActive = pathname === item.href;
                return (
                  <Link
                    key={item.name}
                    href={item.href}
                    onClick={() => setIsMobileMenuOpen(false)}
                    className={`flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                      isActive ? 'bg-secondary text-foreground font-semibold' : 'text-secondary-foreground hover:bg-secondary hover:text-foreground'
                    }`}
                  >
                    <item.icon className="h-4 w-4" />
                    {item.name}
                  </Link>
                );
              })}
            </nav>
          </>
        )}
      </ScrollArea>
      
      <div className="p-4 border-t shrink-0">
        <div className="flex items-center gap-3">
          <Avatar className="h-9 w-9">
            <AvatarFallback className="bg-primary/10 text-primary">{user.name.charAt(0)}</AvatarFallback>
          </Avatar>
          <div className="flex flex-col flex-1 overflow-hidden">
            <span className="text-sm font-medium truncate">{user.name}</span>
            <span className="text-xs text-muted-foreground truncate">{user.email}</span>
          </div>
          <Button variant="ghost" size="icon" onClick={() => { logout(); router.push('/'); }}>
            <LogOut className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </>
  );

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      {/* Desktop Sidebar */}
      <aside className="w-64 border-r bg-card flex-col hidden lg:flex shrink-0">
        <SidebarContent />
      </aside>

      {/* Mobile Sidebar (Drawer) */}
      {isMobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-black/50" onClick={() => setIsMobileMenuOpen(false)} />
          <aside className="w-64 bg-card h-full flex flex-col relative z-50 animate-in slide-in-from-left">
            <SidebarContent />
            <Button 
              variant="ghost" 
              size="icon" 
              className="absolute top-3 right-3 lg:hidden"
              onClick={() => setIsMobileMenuOpen(false)}
            >
              <X className="h-5 w-5" />
            </Button>
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex flex-1 flex-col overflow-hidden">
        <header className="h-16 border-b bg-card flex items-center px-4 md:px-6 shrink-0 shadow-sm z-10">
          <Button 
            variant="ghost" 
            size="icon" 
            className="lg:hidden mr-2"
            onClick={() => setIsMobileMenuOpen(true)}
          >
            <Menu className="h-5 w-5" />
          </Button>

          <div className="flex-1 flex items-center">
            <GlobalSearch />
          </div>
          
          <div className="flex items-center gap-2 md:gap-4 ml-auto">
            <QuickCreate />
            <Button size="icon" variant="ghost" className="md:hidden">
              <Search className="h-5 w-5" />
            </Button>
            <Button size="icon" variant="ghost" className="md:hidden">
              <Plus className="h-5 w-5" />
            </Button>

            <div className="hidden md:flex items-center gap-2 mr-2 border-l pl-4 border-border h-8">
              <div className={`h-2 w-2 rounded-full ${connected ? 'bg-status-success' : 'bg-status-danger'}`} />
              <span className="text-xs text-muted-foreground font-medium">{connected ? 'Online' : 'Offline'}</span>
            </div>
            
            <NotificationBell />
          </div>
        </header>
        
        <main className="flex-1 overflow-auto bg-background">
          {children}
        </main>
      </div>
    </div>
  );
}
