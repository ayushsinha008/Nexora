'use client';

import { useEffect, use } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useWorkspace } from '@/contexts/WorkspaceContext';
import { useSocket } from '@/contexts/SocketContext';
import { useRouter } from 'next/navigation';

export default function WorkspaceLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ id: string }>;
}) {
  const { user, loading: authLoading } = useAuth();
  const { setActiveWorkspaceId } = useWorkspace();
  const { socket, connected } = useSocket();
  const router = useRouter();
  const resolvedParams = use(params);
  const id = resolvedParams.id;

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

  useEffect(() => {
    if (connected && socket && id) {
      socket.emit('workspace:join', id);
      
      return () => {
        socket.emit('workspace:leave', id);
      };
    }
  }, [connected, socket, id]);

  if (authLoading || !user) return null;

  return <>{children}</>;
}
