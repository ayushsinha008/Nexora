'use client';

import React, { createContext, useContext, useState, useEffect, useMemo } from 'react';
import api from '@/lib/axios';
import { useAuth } from './AuthContext';

interface WorkspaceMember {
  user: { _id: string; name: string; email: string; avatar?: string };
  role: string;
}

interface Workspace {
  _id: string;
  name: string;
  owner: { _id: string; name: string; email: string };
  members: WorkspaceMember[];
  inviteCode?: string;
}

interface WorkspaceContextType {
  workspaces: Workspace[];
  activeWorkspace: Workspace | null;
  currentRole: string | null;
  loading: boolean;
  setActiveWorkspaceId: (id: string) => void;
  fetchWorkspaces: () => Promise<void>;
  refreshActiveWorkspace: (id: string) => Promise<void>;
}

const WorkspaceContext = createContext<WorkspaceContextType | undefined>(undefined);

export const WorkspaceProvider = ({ children }: { children: React.ReactNode }) => {
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [activeWorkspace, setActiveWorkspace] = useState<Workspace | null>(null);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();

  const currentRole = useMemo(() => {
    if (!activeWorkspace || !user) return null;
    const member = activeWorkspace.members.find((m) => m.user._id === user._id);
    return member?.role || null;
  }, [activeWorkspace, user]);

  const fetchWorkspaces = async () => {
    setLoading(true);
    try {
      const res = await api.get('/workspaces');
      setWorkspaces(res.data);
      if (res.data.length > 0 && !activeWorkspace) {
        // Optionally set the first one as active, but better left to UI to handle routing
      }
    } catch (error) {
      console.error('Failed to fetch workspaces', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // We shouldn't fetch immediately here if we don't know auth state, 
    // but the UI component will call fetchWorkspaces once authenticated.
  }, []);

  const setActiveWorkspaceId = (id: string) => {
    if (!id) {
      setActiveWorkspace(null);
      return;
    }

    const ws = workspaces.find(w => w._id === id);
    if (ws) {
      setActiveWorkspace(ws);
    } else {
      api.get(`/workspaces/${id}`).then(res => {
        setActiveWorkspace(res.data);
      }).catch(err => {
        console.error('Failed to fetch active workspace', err);
      });
    }
  };

  const refreshActiveWorkspace = async (workspaceId: string) => {
    const res = await api.get(`/workspaces/${workspaceId}`);
    setActiveWorkspace(res.data);
    setWorkspaces((prev) => prev.map((w) => (w._id === workspaceId ? res.data : w)));
  };

  return (
    <WorkspaceContext.Provider value={{ workspaces, activeWorkspace, currentRole, loading, setActiveWorkspaceId, fetchWorkspaces, refreshActiveWorkspace }}>
      {children}
    </WorkspaceContext.Provider>
  );
};

export const useWorkspace = () => {
  const context = useContext(WorkspaceContext);
  if (context === undefined) {
    throw new Error('useWorkspace must be used within a WorkspaceProvider');
  }
  return context;
};
