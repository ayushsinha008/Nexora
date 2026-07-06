'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import api from '@/lib/axios';

interface WorkspaceMember {
  user: { _id: string; name: string; email: string };
  role: string;
}

interface Workspace {
  _id: string;
  name: string;
  owner: { _id: string; name: string; email: string };
  members: WorkspaceMember[];
}

interface WorkspaceContextType {
  workspaces: Workspace[];
  activeWorkspace: Workspace | null;
  loading: boolean;
  setActiveWorkspaceId: (id: string) => void;
  fetchWorkspaces: () => Promise<void>;
}

const WorkspaceContext = createContext<WorkspaceContextType | undefined>(undefined);

export const WorkspaceProvider = ({ children }: { children: React.ReactNode }) => {
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [activeWorkspace, setActiveWorkspace] = useState<Workspace | null>(null);
  const [loading, setLoading] = useState(true);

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
    const ws = workspaces.find(w => w._id === id);
    if (ws) {
      setActiveWorkspace(ws);
    } else {
        // Fetch it specifically if not in list
        api.get(`/workspaces/${id}`).then(res => {
            setActiveWorkspace(res.data);
        }).catch(err => {
            console.error('Failed to fetch active workspace', err);
        });
    }
  };

  return (
    <WorkspaceContext.Provider value={{ workspaces, activeWorkspace, loading, setActiveWorkspaceId, fetchWorkspaces }}>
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
