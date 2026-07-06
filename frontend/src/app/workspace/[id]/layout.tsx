'use client';

import { useEffect, use } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/contexts/AuthContext';
import { useWorkspace } from '@/contexts/WorkspaceContext';
import { useSocket } from '@/contexts/SocketContext';
import { FileText, LayoutDashboard, Activity, Users, Settings, LogOut, Layout } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Button } from '@/components/ui/button';
import { NotificationBell } from '@/components/NotificationBell';

export default function WorkspaceLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ id: string }>;
}) {
  const { user, loading: authLoading, logout } = useAuth();
  const { activeWorkspace, setActiveWorkspaceId } = useWorkspace();
  const { socket, connected } = useSocket();
  const pathname = usePathname();
  const router = useRouter();
  const resolvedParams = use(params);
  const id = resolvedParams.id;

  // Handle Auth and setting active workspace
  useEffect(() => {
    if (!authLoading && !user) {
      router.push('/login');
    }
  }, [user, authLoading, router]);

  useEffect(() => {
    if (user && id) {
      setActiveWorkspaceId(id);
    }
  }, [user, id, setActiveWorkspaceId]);

  // Handle Socket Join Room
  useEffect(() => {
    if (connected && socket && id) {
      socket.emit('workspace:join', id);
      
      return () => {
        socket.emit('workspace:leave', id);
      };
    }
  }, [connected, socket, id]);

  if (authLoading || !user) return <div className="flex h-screen items-center justify-center">Loading...</div>;

  const navItems = [
    { name: 'Overview', href: `/workspace/${id}`, icon: LayoutDashboard },
    { name: 'Documents', href: `/workspace/${id}/documents`, icon: FileText },
    { name: 'Board', href: `/workspace/${id}/board`, icon: Layout },
    { name: 'Activity', href: `/workspace/${id}/activity`, icon: Activity },
    { name: 'Members', href: `/workspace/${id}/members`, icon: Users },
  ];

  return (
    <div className="flex h-screen overflow-hidden bg-slate-50">
      {/* Sidebar */}
      <aside className="w-64 border-r bg-white flex flex-col hidden md:flex">
        <div className="h-16 flex items-center px-6 border-b">
          <Link href="/dashboard" className="font-bold text-xl tracking-tight text-primary">
            Nexora
          </Link>
        </div>
        
        <div className="p-4 border-b">
          <h2 className="font-semibold truncate" title={activeWorkspace?.name}>
            {activeWorkspace ? activeWorkspace.name : 'Loading...'}
          </h2>
          <p className="text-xs text-gray-500">Workspace</p>
        </div>

        <ScrollArea className="flex-1 py-4">
          <nav className="space-y-1 px-2">
            {navItems.map((item) => {
              const isActive = pathname === item.href;
              return (
                <Link
                  key={item.name}
                  href={item.href}
                  className={`flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium ${
                    isActive ? 'bg-primary/10 text-primary' : 'text-gray-600 hover:bg-gray-100'
                  }`}
                >
                  <item.icon className="h-4 w-4" />
                  {item.name}
                </Link>
              );
            })}
          </nav>
        </ScrollArea>
        
        <div className="p-4 border-t">
          <div className="flex items-center gap-3">
            <Avatar className="h-9 w-9">
              <AvatarFallback>{user.name.charAt(0)}</AvatarFallback>
            </Avatar>
            <div className="flex flex-col flex-1 overflow-hidden">
              <span className="text-sm font-medium truncate">{user.name}</span>
            </div>
            <Button variant="ghost" size="icon" onClick={() => { logout(); router.push('/'); }}>
              <LogOut className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex flex-1 flex-col overflow-hidden">
        <header className="h-16 border-b bg-white flex items-center justify-between px-6 shrink-0">
          <div className="md:hidden font-bold">Nexora</div>
          
          <div className="flex items-center gap-4 ml-auto">
            <div className="flex items-center gap-2 mr-2">
              <div className={`h-2 w-2 rounded-full ${connected ? 'bg-green-500' : 'bg-red-500'}`} />
              <span className="text-xs text-gray-500">{connected ? 'Connected' : 'Disconnected'}</span>
            </div>
            <NotificationBell />
          </div>
        </header>
        
        <main className="flex-1 overflow-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
