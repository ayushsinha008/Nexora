'use client';

import { use, useEffect, useState, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import api from '@/lib/axios';
import { useSocket } from '@/contexts/SocketContext';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';
import { TaskDetailDialog } from '@/components/TaskDetailDialog';
import { useWorkspace } from '@/contexts/WorkspaceContext';

const COLUMNS = ['TODO', 'IN_PROGRESS', 'REVIEW', 'DONE'];
const PRIORITIES = ['LOW', 'MEDIUM', 'HIGH', 'URGENT'];

function BoardPageContent({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const searchParams = useSearchParams();
  const router = useRouter();
  const taskIdFromUrl = searchParams.get('task');
  const [tasks, setTasks] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const { socket, connected } = useSocket();
  const { activeWorkspace } = useWorkspace();
  const { user } = useAuth();
  
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [newTask, setNewTask] = useState({ title: '', description: '', priority: 'MEDIUM', status: 'TODO' });
  const [isCreating, setIsCreating] = useState(false);
  const [selectedTask, setSelectedTask] = useState<any | null>(null);

  const fetchTasks = async () => {
    try {
      const res = await api.get(`/tasks/workspace/${id}`);
      setTasks(res.data);
    } catch {
      toast.error('Failed to load tasks');
    } finally {
      setLoading(false);
    }
  };

  const openTaskById = async (taskId: string) => {
    const fromList = tasks.find((t) => String(t._id) === taskId);
    if (fromList) {
      setSelectedTask(fromList);
      return;
    }
    try {
      const res = await api.get(`/tasks/${taskId}`);
      setSelectedTask(res.data);
    } catch {
      toast.error('Task not found');
      router.replace(`/workspace/${id}/board`);
    }
  };

  useEffect(() => {
    fetchTasks();
  }, [id]);

  useEffect(() => {
    if (!taskIdFromUrl || loading) return;
    openTaskById(taskIdFromUrl);
  }, [taskIdFromUrl, loading, tasks]);

  useEffect(() => {
    if (selectedTask) {
      const updatedTask = tasks.find((t) => String(t._id) === String(selectedTask._id));
      if (updatedTask) {
        setSelectedTask(updatedTask);
      }
    }
  }, [tasks]);

  useEffect(() => {
    if (socket && connected) {
      socket.on('task:moved', (data) => {
        setTasks((prev) => prev.map(t => t._id === data.taskId ? { ...t, status: data.newStatus } : t));
      });
      socket.on('task:created', (data) => {
        setTasks((prev) => [...prev, data.task]);
      });
      socket.on('task:updated', (data) => {
        setTasks((prev) => prev.map(t => t._id === data.task._id ? data.task : t));
      });
      socket.on('task:deleted', (data) => {
        setTasks((prev) => prev.filter(t => t._id !== data.taskId));
        setSelectedTask((current: any) => (current?._id === data.taskId ? null : current));
      });

      return () => {
        socket.off('task:moved');
        socket.off('task:created');
        socket.off('task:updated');
        socket.off('task:deleted');
      };
    }
  }, [socket, connected]);

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTask.title.trim()) return;
    setIsCreating(true);
    try {
      const res = await api.post('/tasks', { ...newTask, workspaceId: id });
      setTasks([...tasks, res.data]);
      if (socket && connected) socket.emit('task:create', { workspaceId: id, task: res.data });
      toast.success('Task created');
      setIsCreateOpen(false);
      setNewTask({ title: '', description: '', priority: 'MEDIUM', status: 'TODO' });
    } catch {
      toast.error('Failed to create task');
    } finally {
      setIsCreating(false);
    }
  };

  const handleDragStart = (e: React.DragEvent, taskId: string) => {
    e.dataTransfer.setData('taskId', taskId);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = async (e: React.DragEvent, status: string) => {
    e.preventDefault();
    const taskId = e.dataTransfer.getData('taskId');
    const task = tasks.find(t => t._id === taskId);
    if (!task || task.status === status) return;

    setTasks((prev) => prev.map(t => t._id === taskId ? { ...t, status } : t));
    
    if (socket && connected) {
        socket.emit('task:move', { workspaceId: id, taskId, newStatus: status });
    }

    try {
      await api.put(`/tasks/${taskId}`, { status });
    } catch {
      fetchTasks();
      toast.error('Failed to move task');
    }
  };

  const handleExport = async () => {
      try {
          const res = await api.get(`/export/workspace/${id}/tasks?format=csv`, { responseType: 'blob' });
          const url = window.URL.createObjectURL(new Blob([res.data]));
          const link = document.createElement('a');
          link.href = url;
          link.setAttribute('download', `tasks-${id}.csv`);
          document.body.appendChild(link);
          link.click();
          link.remove();
      } catch {
          toast.error('Failed to export tasks');
      }
  };

  const handleCloseTask = () => {
    setSelectedTask(null);
    if (taskIdFromUrl) {
      router.replace(`/workspace/${id}/board`);
    }
  };

  const getPriorityColors = (priority: string) => {
    switch (priority) {
      case "URGENT": return "bg-[#ffdad6] text-[#ba1a1a]";
      case "HIGH": return "bg-orange-100 text-orange-700";
      case "LOW": return "bg-gray-100 text-gray-800";
      case "MEDIUM":
      default: return "bg-blue-50 text-blue-600";
    }
  };

  const getColumnTitle = (col: string) => {
    switch (col) {
      case 'TODO': return 'To Do';
      case 'IN_PROGRESS': return 'In Progress';
      case 'REVIEW': return 'Review';
      case 'DONE': return 'Completed';
      default: return col;
    }
  };

  const getColumnDotColor = (col: string) => {
    switch (col) {
      case 'TODO': return 'bg-gray-400';
      case 'IN_PROGRESS': return 'bg-blue-500';
      case 'REVIEW': return 'bg-yellow-500';
      case 'DONE': return 'bg-green-500';
      default: return 'bg-gray-400';
    }
  };

  const renderColumn = (columnId: string, isCompleted = false) => {
    const columnTasks = tasks.filter(t => t.status === columnId);
    
    return (
      <div 
        key={columnId}
        className={`flex flex-col gap-4 min-w-0 ${isCompleted ? 'opacity-80' : ''}`}
        onDrop={(e) => handleDrop(e, columnId)}
        onDragOver={handleDragOver}
      >
        <div className="flex items-center justify-between mb-2">
          <h3 className="font-bold text-foreground flex items-center gap-2 text-base">
            <span className={`w-2.5 h-2.5 rounded-full ${getColumnDotColor(columnId)}`}></span>
            {getColumnTitle(columnId)}
            <span className="text-muted-foreground font-medium text-sm ml-1">({columnTasks.length})</span>
          </h3>
        </div>
        
        {columnTasks.map(task => (
          <div 
            key={task._id}
            draggable
            onDragStart={(e) => handleDragStart(e, task._id)}
            onClick={() => setSelectedTask(task)}
            className="nexora-card p-5 cursor-grab active:cursor-grabbing group"
          >
            <div className="flex justify-between items-start mb-3">
              <div className="flex -space-x-2">
                <div className="w-7 h-7 rounded-full border-2 border-card bg-accent text-accent-foreground flex items-center justify-center text-[11px] font-bold z-30 shadow-sm">
                  {user?.name.charAt(0).toUpperCase()}
                </div>
              </div>
              <button className="text-muted-foreground hover:text-foreground opacity-0 group-hover:opacity-100 transition-opacity"><span className="material-symbols-outlined text-[18px]">more_horiz</span></button>
            </div>
            
            <h4 className={`font-bold text-[15px] text-foreground mb-3 line-clamp-2 ${isCompleted ? 'line-through text-muted-foreground' : ''}`}>
              {task.title} 
            </h4>
            
            <div className="flex items-center justify-between text-muted-foreground mt-4">
              <div className="flex items-center gap-2">
                <span className={`${getPriorityColors(task.priority)} px-2 py-0.5 rounded-md text-[10px] font-bold no-underline inline-block`}>
                  {task.priority}
                </span>
              </div>
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-1 text-[12px] font-medium hover:text-accent transition-colors">
                  <span className="material-symbols-outlined text-[14px]">chat_bubble</span>
                  0
                </div>
                <div className="flex items-center gap-1 text-[12px] font-medium text-accent">
                  <span className="material-symbols-outlined text-[14px]">schedule</span>
                  Active
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    );
  };

  if (loading) return <div className="p-8">Loading board...</div>;

  return (
    <div className="font-sans flex flex-col h-full bg-gradient-to-br from-nexora-green-light to-background dark:from-background dark:to-card w-full">
      <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-6 md:p-8 w-full">
        <div className="max-w-[1440px] mx-auto">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-end mb-6 md:mb-8 gap-4">
            <div>
              <h2 className="text-2xl sm:text-[32px] md:text-[40px] font-bold text-foreground leading-tight tracking-tight mb-2">Project Board</h2>
              <p className="text-muted-foreground text-[15px] font-medium max-w-2xl">Manage tasks for <strong className="text-foreground">{activeWorkspace?.name || 'this project'}</strong>. Drag and drop to update status.</p>
            </div>
            <div className="flex items-center gap-3 sm:gap-4">
              <button onClick={handleExport} className="w-11 h-11 rounded-xl bg-card border border-border flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted transition-colors shadow-sm" title="Export Tasks">
                <span className="material-symbols-outlined text-[20px]">download</span>
              </button>
              <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
                <DialogTrigger className="bg-accent text-accent-foreground px-5 py-2.5 rounded-xl text-[14px] font-bold flex items-center gap-2 hover:opacity-90 transition-colors shadow-sm">
                  <span className="material-symbols-outlined text-[18px]">add</span>
                  Add Task
                </DialogTrigger>
              <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                  <DialogTitle>Add New Task</DialogTitle>
                </DialogHeader>
                <form onSubmit={handleCreateTask}>
                  <div className="grid gap-4 py-4">
                    <div className="grid gap-2">
                      <Label htmlFor="title">Title</Label>
                      <Input
                        id="title"
                        value={newTask.title}
                        onChange={(e) => setNewTask({ ...newTask, title: e.target.value })}
                        required
                      />
                    </div>
                    <div className="grid gap-2">
                      <Label htmlFor="desc">Description</Label>
                      <Textarea
                        id="desc"
                        value={newTask.description}
                        onChange={(e) => setNewTask({ ...newTask, description: e.target.value })}
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                        <div className="grid gap-2">
                          <Label>Priority</Label>
                          <Select value={newTask.priority} onValueChange={(val) => setNewTask({...newTask, priority: val as string})}>
                            <SelectTrigger>
                                <SelectValue placeholder="Priority" />
                            </SelectTrigger>
                            <SelectContent>
                                {PRIORITIES.map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="grid gap-2">
                          <Label>Status</Label>
                          <Select value={newTask.status} onValueChange={(val) => setNewTask({...newTask, status: val as string})}>
                            <SelectTrigger>
                                <SelectValue placeholder="Status" />
                            </SelectTrigger>
                            <SelectContent>
                                {COLUMNS.map(c => <SelectItem key={c} value={c}>{c.replace('_', ' ')}</SelectItem>)}
                            </SelectContent>
                          </Select>
                        </div>
                    </div>
                  </div>
                  <DialogFooter>
                    <Button type="submit" disabled={isCreating}>
                      {isCreating ? 'Adding...' : 'Add Task'}
                    </Button>
                  </DialogFooter>
                </form>
              </DialogContent>
            </Dialog>
          </div>
        </div>
        
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 md:gap-6 pb-8">
            {COLUMNS.map(col => renderColumn(col, col === 'DONE'))}
          </div>
        </div>
      </div>

      <TaskDetailDialog
        task={selectedTask}
        isOpen={!!selectedTask}
        onClose={handleCloseTask}
        workspaceId={id}
        onUpdateTask={(updatedTask) => {
          setTasks((prev) => prev.map(t => t._id === updatedTask._id ? updatedTask : t));
        }}
        onDeleteTask={(taskId) => {
          setTasks((prev) => prev.filter(t => t._id !== taskId));
          handleCloseTask();
        }}
      />
    </div>
  );
}

export default function BoardPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<div className="p-8">Loading board...</div>}>
      <BoardPageContent params={params} />
    </Suspense>
  );
}
