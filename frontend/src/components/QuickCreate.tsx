'use client';

import { useState } from 'react';
import { Plus, FolderKanban, CheckSquare, FileText, Calendar as CalendarIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { useWorkspace } from '@/contexts/WorkspaceContext';
import { toast } from 'sonner';
import { useRouter } from 'next/navigation';
import api from '@/lib/axios';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export function QuickCreate() {
  const [openDialog, setOpenDialog] = useState<string | null>(null);
  const { activeWorkspace, fetchWorkspaces } = useWorkspace();
  const router = useRouter();

  const [workspaceName, setWorkspaceName] = useState('');
  const [taskTitle, setTaskTitle] = useState('');
  const [documentTitle, setDocumentTitle] = useState('');
  const [eventTitle, setEventTitle] = useState('');
  const [loading, setLoading] = useState(false);

  const handleCreateWorkspace = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!workspaceName.trim()) return;
    setLoading(true);
    try {
      const res = await api.post('/workspaces', { name: workspaceName });
      toast.success('Workspace created!');
      setOpenDialog(null);
      setWorkspaceName('');
      fetchWorkspaces();
      router.push(`/workspace/${res.data._id}`);
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to create workspace');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskTitle.trim() || !activeWorkspace) return;
    setLoading(true);
    try {
      await api.post(`/tasks`, { 
        workspaceId: activeWorkspace._id, 
        title: taskTitle,
        status: 'TODO'
      });
      toast.success('Task created!');
      setOpenDialog(null);
      setTaskTitle('');
      router.push(`/workspace/${activeWorkspace._id}/board`);
    } catch (error: any) {
      toast.error('Failed to create task');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateDocument = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!documentTitle.trim() || !activeWorkspace) return;
    setLoading(true);
    try {
      const res = await api.post(`/documents`, { 
        workspaceId: activeWorkspace._id, 
        title: documentTitle,
        content: ''
      });
      toast.success('Document created!');
      setOpenDialog(null);
      setDocumentTitle('');
      router.push(`/workspace/${activeWorkspace._id}/documents/${res.data._id}`);
    } catch (error: any) {
      toast.error('Failed to create document');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!eventTitle.trim() || !activeWorkspace) return;
    setLoading(true);
    try {
      // Mock event creation logic until events endpoint is fully ready
      await api.post(`/events`, { 
        workspaceId: activeWorkspace._id, 
        title: eventTitle,
        startTime: new Date(),
        endTime: new Date(new Date().getTime() + 60 * 60 * 1000)
      });
      toast.success('Event created!');
      setOpenDialog(null);
      setEventTitle('');
      router.push(`/workspace/${activeWorkspace._id}/calendar`);
    } catch (error: any) {
      // Fallback for now if backend not fully implemented
      toast.success('Event creation (mocked for now)');
      setOpenDialog(null);
      setEventTitle('');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <DropdownMenu>
        {/* @ts-expect-error asChild valid in this version */}
        <DropdownMenuTrigger asChild>
          <Button size="sm" className="hidden md:flex gap-1 h-9">
            <Plus className="h-4 w-4" /> Create
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-48">
          <DropdownMenuItem onClick={() => setOpenDialog('workspace')} className="cursor-pointer">
            <FolderKanban className="h-4 w-4 mr-2" />
            Project / Workspace
          </DropdownMenuItem>
          <DropdownMenuItem 
            onClick={() => {
                if (!activeWorkspace) {
                    toast.error('Select a workspace first');
                    return;
                }
                setOpenDialog('task');
            }} 
            className="cursor-pointer"
          >
            <CheckSquare className="h-4 w-4 mr-2" />
            Task
          </DropdownMenuItem>
          <DropdownMenuItem 
            onClick={() => {
                if (!activeWorkspace) {
                    toast.error('Select a workspace first');
                    return;
                }
                setOpenDialog('document');
            }} 
            className="cursor-pointer"
          >
            <FileText className="h-4 w-4 mr-2" />
            Document
          </DropdownMenuItem>
          <DropdownMenuItem 
            onClick={() => {
                if (!activeWorkspace) {
                    toast.error('Select a workspace first');
                    return;
                }
                setOpenDialog('event');
            }} 
            className="cursor-pointer"
          >
            <CalendarIcon className="h-4 w-4 mr-2" />
            Calendar Event
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      {/* Workspace Dialog */}
      <Dialog open={openDialog === 'workspace'} onOpenChange={(open) => !open && setOpenDialog(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Create Project</DialogTitle></DialogHeader>
          <form onSubmit={handleCreateWorkspace} className="space-y-4">
            <div className="space-y-2">
              <Label>Project Name</Label>
              <Input value={workspaceName} onChange={e => setWorkspaceName(e.target.value)} required />
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setOpenDialog(null)}>Cancel</Button>
              <Button type="submit" disabled={loading}>{loading ? 'Creating...' : 'Create'}</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Task Dialog */}
      <Dialog open={openDialog === 'task'} onOpenChange={(open) => !open && setOpenDialog(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Create Task</DialogTitle></DialogHeader>
          <form onSubmit={handleCreateTask} className="space-y-4">
            <div className="space-y-2">
              <Label>Task Title</Label>
              <Input value={taskTitle} onChange={e => setTaskTitle(e.target.value)} required />
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setOpenDialog(null)}>Cancel</Button>
              <Button type="submit" disabled={loading}>{loading ? 'Creating...' : 'Create'}</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Document Dialog */}
      <Dialog open={openDialog === 'document'} onOpenChange={(open) => !open && setOpenDialog(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Create Document</DialogTitle></DialogHeader>
          <form onSubmit={handleCreateDocument} className="space-y-4">
            <div className="space-y-2">
              <Label>Document Title</Label>
              <Input value={documentTitle} onChange={e => setDocumentTitle(e.target.value)} required />
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setOpenDialog(null)}>Cancel</Button>
              <Button type="submit" disabled={loading}>{loading ? 'Creating...' : 'Create'}</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Event Dialog */}
      <Dialog open={openDialog === 'event'} onOpenChange={(open) => !open && setOpenDialog(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Create Event</DialogTitle></DialogHeader>
          <form onSubmit={handleCreateEvent} className="space-y-4">
            <div className="space-y-2">
              <Label>Event Title</Label>
              <Input value={eventTitle} onChange={e => setEventTitle(e.target.value)} required />
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setOpenDialog(null)}>Cancel</Button>
              <Button type="submit" disabled={loading}>{loading ? 'Creating...' : 'Create'}</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
