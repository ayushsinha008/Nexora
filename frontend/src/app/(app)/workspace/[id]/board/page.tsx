'use client';

import { useEffect, useState } from 'react';
import api from '@/lib/axios';
import { useSocket } from '@/contexts/SocketContext';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Plus, GripVertical } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';
import { use } from 'react';
import { TaskDetailDialog } from '@/components/TaskDetailDialog';

const COLUMNS = ['TODO', 'IN_PROGRESS', 'REVIEW', 'DONE'];
const PRIORITIES = ['LOW', 'MEDIUM', 'HIGH', 'URGENT'];

export default function BoardPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [tasks, setTasks] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const { socket, connected } = useSocket();
  const { user } = useAuth();
  
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [newTask, setNewTask] = useState({ title: '', description: '', priority: 'MEDIUM', status: 'TODO' });
  const [isCreating, setIsCreating] = useState(false);
  const [selectedTask, setSelectedTask] = useState<any | null>(null);

  const fetchTasks = async () => {
    try {
      const res = await api.get(`/tasks/workspace/${id}`);
      setTasks(res.data);
    } catch (error) {
      toast.error('Failed to load tasks');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTasks();
  }, [id]);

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

      return () => {
        socket.off('task:moved');
        socket.off('task:created');
        socket.off('task:updated');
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
    } catch (error) {
      toast.error('Failed to create task');
    } finally {
      setIsCreating(false);
    }
  };

  const onDragStart = (e: React.DragEvent, taskId: string) => {
    e.dataTransfer.setData('taskId', taskId);
  };

  const onDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const onDrop = async (e: React.DragEvent, status: string) => {
    const taskId = e.dataTransfer.getData('taskId');
    const task = tasks.find(t => t._id === taskId);
    if (!task || task.status === status) return;

    // Optimistic UI update
    setTasks((prev) => prev.map(t => t._id === taskId ? { ...t, status } : t));
    
    if (socket && connected) {
        socket.emit('task:move', { workspaceId: id, taskId, newStatus: status });
    }

    try {
      await api.put(`/tasks/${taskId}`, { status });
    } catch (error) {
      // Revert on failure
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
      } catch(e) {
          toast.error('Failed to export tasks');
      }
  };

  if (loading) return <div className="p-8">Loading board...</div>;

  return (
    <div className="p-6 md:p-8 h-full flex flex-col space-y-6">
      <div className="flex items-center justify-between shrink-0">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Kanban Board</h1>
          <p className="text-gray-500 mt-2">Track progress and organize work.</p>
        </div>
        <div className="flex items-center gap-4">
            <Button variant="outline" onClick={handleExport}>Export CSV</Button>
            <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
              {/* @ts-expect-error asChild is valid but missing in some versions */}
              <DialogTrigger asChild>
                <Button><Plus className="mr-2 h-4 w-4" /> Add Task</Button>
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

      <div className="flex-1 flex gap-6 overflow-x-auto pb-4">
        {COLUMNS.map(col => (
          <div 
            key={col} 
            className="flex-shrink-0 w-80 bg-gray-100/50 rounded-lg flex flex-col"
            onDragOver={onDragOver}
            onDrop={(e) => onDrop(e, col)}
          >
            <div className="p-4 border-b font-semibold flex justify-between items-center bg-gray-100 rounded-t-lg">
                <span>{col.replace('_', ' ')}</span>
                <span className="bg-gray-200 text-gray-700 text-xs px-2 py-1 rounded-full">
                    {tasks.filter(t => t.status === col).length}
                </span>
            </div>
            <div className="p-3 flex-1 overflow-y-auto space-y-3">
              {tasks.filter(t => t.status === col).map(task => (
                <Card 
                  key={task._id} 
                  draggable 
                  onDragStart={(e) => onDragStart(e, task._id)}
                  onClick={() => setSelectedTask(task)}
                  className="cursor-pointer active:cursor-grabbing hover:border-primary/50"
                >
                  <CardHeader className="p-4 pb-2">
                    <CardTitle className="text-sm font-medium">{task.title}</CardTitle>
                  </CardHeader>
                  <CardContent className="p-4 pt-0">
                    {task.description && (
                        <p className="text-xs text-gray-500 line-clamp-2 mb-2">{task.description}</p>
                    )}
                    <div className="flex justify-between items-center text-[10px] uppercase font-bold text-gray-500">
                        <span className={`px-2 py-1 rounded-sm ${
                            task.priority === 'URGENT' ? 'bg-red-100 text-red-700' : 
                            task.priority === 'HIGH' ? 'bg-orange-100 text-orange-700' :
                            task.priority === 'MEDIUM' ? 'bg-blue-100 text-blue-700' : 'bg-gray-100'
                        }`}>
                            {task.priority}
                        </span>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        ))}
      </div>

      <TaskDetailDialog
        task={selectedTask}
        isOpen={!!selectedTask}
        onClose={() => setSelectedTask(null)}
        workspaceId={id}
      />
    </div>
  );
}
