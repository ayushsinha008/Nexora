'use client';

import React from 'react';
import { AuthProvider } from '@/contexts/AuthContext';
import { WorkspaceProvider } from '@/contexts/WorkspaceContext';
import { SocketProvider } from '@/contexts/SocketContext';
import { Toaster } from '@/components/ui/sonner';

export const Providers = ({ children }: { children: React.ReactNode }) => {
  return (
    <AuthProvider>
      <WorkspaceProvider>
        <SocketProvider>
          {children}
          <Toaster />
        </SocketProvider>
      </WorkspaceProvider>
    </AuthProvider>
  );
};
