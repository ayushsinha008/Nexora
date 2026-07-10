'use client';

import { useState, useEffect, useRef } from 'react';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { useAuth } from '@/contexts/AuthContext';
import { useSocket } from '@/contexts/SocketContext';
import { useWorkspace } from '@/contexts/WorkspaceContext';
import { toast } from 'sonner';
import api from '@/lib/axios';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Trash2, Plus, Paperclip, CheckSquare, MessageSquare, FileText, Check, RefreshCw, Heart, Smile, X } from 'lucide-react';

interface Comment {
  _id: string;
  content: string;
  createdBy: { _id: string; name: string; email: string };
  createdAt: string;
}

interface Subtask {
  _id: string;
  title: string;
  completed: boolean;
  createdAt: string;
}

interface Attachment {
  _id: string;
  originalName: string;
  secureUrl: string;
  fileType: string;
  createdAt: string;
}

export function TaskDetailDialog({ 
  task, 
  isOpen, 
  onClose,
  workspaceId,
  onUpdateTask,
  onDeleteTask,
}: { 
  task: any | null; 
  isOpen: boolean; 
  onClose: () => void;
  workspaceId: string;
  onUpdateTask?: (task: any) => void;
  onDeleteTask?: (taskId: string) => void;
}) {
  const [comments, setComments] = useState<Comment[]>([]);
  const [subtasks, setSubtasks] = useState<Subtask[]>([]);
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  
  const [newComment, setNewComment] = useState('');
  const [newSubtask, setNewSubtask] = useState('');
  const [isAddingSubtask, setIsAddingSubtask] = useState(false);
  const [loading, setLoading] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { user } = useAuth();
  const { socket, connected } = useSocket();
  const { activeWorkspace, currentRole } = useWorkspace();
  const members = activeWorkspace?.members || [];

  useEffect(() => {
    if (isOpen && task) {
      fetchComments();
      fetchSubtasks();
      fetchAttachments();
    }
  }, [isOpen, task]);

  useEffect(() => {
    if (connected && socket) {
      const handleNewComment = (data: any) => {
        if (data.comment.task === task?._id) {
          setComments(prev => [...prev, data.comment]);
        }
      };
      socket.on('comment:created', handleNewComment);
      return () => {
        socket.off('comment:created', handleNewComment);
      };
    }
  }, [connected, socket, task]);

  const fetchComments = async () => {
    try {
      const res = await api.get(`/comments/task/${task._id}`);
      setComments(res.data);
    } catch (error: any) {
      toast.error('Failed to load comments');
    }
  };

  const fetchSubtasks = async () => {
    try {
      const res = await api.get(`/subtasks/task/${task._id}`);
      setSubtasks(res.data);
    } catch (error) {
      toast.error('Failed to load subtasks');
    }
  };

  const fetchAttachments = async () => {
    try {
      const res = await api.get(`/attachments/task/${task._id}`);
      setAttachments(res.data);
    } catch (error) {
      toast.error('Failed to load attachments');
    }
  };

  const handleAddComment = async () => {
    if (!newComment.trim()) return;
    try {
      const res = await api.post('/comments', {
        taskId: task._id,
        content: newComment
      });
      setComments(prev => [...prev, res.data]);
      setNewComment('');
      
      if (socket && connected) {
        socket.emit('comment:create', { workspaceId, comment: res.data });
      }
    } catch (error: any) {
      toast.error('Failed to add comment');
    }
  };

  const handleAddSubtask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSubtask.trim()) {
       setIsAddingSubtask(false);
       return;
    }
    try {
      const res = await api.post('/subtasks', {
        taskId: task._id,
        title: newSubtask
      });
      setSubtasks([...subtasks, res.data]);
      setNewSubtask('');
      setIsAddingSubtask(false);
    } catch (error) {
      toast.error('Failed to create subtask');
    }
  };

  const toggleSubtask = async (subtask: Subtask) => {
    try {
      const res = await api.put(`/subtasks/${subtask._id}`, { completed: !subtask.completed });
      setSubtasks(subtasks.map(s => s._id === subtask._id ? res.data : s));
    } catch (error) {
      toast.error('Failed to update subtask');
    }
  };

  const deleteSubtask = async (id: string) => {
    try {
      await api.delete(`/subtasks/${id}`);
      setSubtasks(subtasks.filter(s => s._id !== id));
    } catch (error) {
      toast.error('Failed to delete subtask');
    }
  };

  const deleteAttachment = async (id: string) => {
    try {
      await api.delete(`/attachments/${id}`);
      setAttachments(attachments.filter(a => a._id !== id));
      toast.success('File removed');
    } catch (error) {
      toast.error('Failed to remove file');
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('file', file);
    formData.append('workspaceId', workspaceId);
    formData.append('taskId', task._id);

    try {
      setLoading(true);
      toast.loading('Uploading file...', { id: 'upload' });
      const res = await api.post('/attachments/upload', formData);
      setAttachments([res.data, ...attachments]);
      toast.success('Upload complete!', { id: 'upload' });
    } catch (error) {
      toast.error('Upload failed', { id: 'upload' });
    } finally {
      setLoading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleDeleteTask = async () => {
    if (isDeleting) return;
    if (!window.confirm('Are you sure you want to delete this task?')) return;

    const taskId = task._id;
    setIsDeleting(true);

    try {
      await api.delete(`/tasks/${taskId}`);
      if (socket && connected) {
        socket.emit('task:delete', { workspaceId, taskId });
      }
      onDeleteTask?.(taskId);
      onClose();
      toast.success('Task deleted successfully');
    } catch (error: any) {
      const message = error?.response?.data?.message;
      if (message === 'Entity not found' || message === 'Task not found') {
        // Task was already removed — sync UI instead of showing a false error
        onDeleteTask?.(taskId);
        onClose();
        toast.success('Task deleted successfully');
      } else {
        toast.error(message || 'Failed to delete task. Make sure you have permission.');
      }
    } finally {
      setIsDeleting(false);
    }
  };

  const handleUpdateTask = async (updates: any) => {
    try {
      const res = await api.put(`/tasks/${task._id}`, updates);
      if (socket && connected) {
        socket.emit('task:update', { workspaceId, task: res.data });
      }
      if (onUpdateTask) onUpdateTask(res.data);
      toast.success('Task updated');
    } catch (error) {
      toast.error('Failed to update task');
    }
  };

  if (!task) return null;

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      {/* Centered wide modal */}
      <DialogContent className="sm:max-w-[850px] w-full h-[90vh] flex flex-col p-0 gap-0 rounded-3xl bg-[#FCFAF6] border border-[#F2EFEB] shadow-2xl overflow-hidden">
        
        {/* We add DialogTitle for accessibility, but can visually hide it or place it nicely */}
        <div className="sr-only">
          <DialogTitle>Task Details: {task.title}</DialogTitle>
          <DialogDescription>View and manage task details, subtasks, and comments.</DialogDescription>
        </div>

        <div className="px-10 pt-10 pb-6 shrink-0 bg-[#FCFAF6] z-10 flex items-start justify-between">
          <h1 className="text-3xl md:text-4xl font-extrabold text-[#2C2B29] tracking-tight">Task Details</h1>
          <div className="flex items-center gap-3">
            {currentRole !== 'VIEWER' && (
              <button 
                onClick={handleDeleteTask}
                disabled={isDeleting}
                className="w-10 h-10 rounded-full bg-white border border-red-100 flex items-center justify-center text-red-500 hover:text-white hover:bg-red-500 transition-colors shadow-sm disabled:opacity-50"
                aria-label="Delete task"
              >
                <Trash2 className="w-5 h-5" />
              </button>
            )}
            <button 
              onClick={onClose}
              className="w-10 h-10 rounded-full bg-white border border-[#F2EFEB] flex items-center justify-center text-[#A3A099] hover:text-[#2C2B29] hover:bg-[#F8FAFC] transition-colors shadow-sm"
              aria-label="Close dialog"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <ScrollArea className="flex-1 px-10 pb-10">
          <div className="space-y-10 pr-4">
            
            {/* Task Overview Box */}
            <div className="bg-white rounded-3xl p-8 shadow-sm border border-[#F2EFEB]">
              <div className="flex items-start justify-between mb-2">
                 <h2 className="text-[22px] font-extrabold text-[#2C2B29]">{task.title}</h2>
                 <button className="text-[#8F8D88] hover:text-[#2C2B29] transition-colors">
                    <span className="material-symbols-outlined text-[20px]">edit</span>
                 </button>
              </div>
              <p className="text-[14px] font-medium text-[#8F8D88] mb-8 leading-relaxed">
                {task.description || 'No description provided.'}
              </p>
              
              <div className="space-y-6">
                {/* Status Row */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between py-2 border-b border-[#F2EFEB] pb-4 gap-3">
                   <span className="text-[15px] font-bold text-[#A3A099]">Status</span>
                   <div className="flex items-center gap-3 flex-wrap sm:justify-end">
                      <Select 
                        value={task.assignee?._id || "unassigned"} 
                        onValueChange={(val) => {
                          const newAssignee = val === "unassigned" ? null : val;
                          handleUpdateTask({ assignee: newAssignee });
                        }}
                      >
                         <SelectTrigger className="w-auto min-w-[140px] border-none bg-transparent shadow-none focus:ring-0 p-0 h-auto gap-2 flex items-center justify-start [&>svg]:opacity-0 hover:[&>svg]:opacity-50">
                           <SelectValue>
                              {task.assignee ? (
                                 <div className="flex items-center gap-2">
                                     <Avatar className="w-8 h-8 border-[2px] border-white shadow-sm">
                                       {task.assignee.avatar ? (
                                          <AvatarImage src={task.assignee.avatar} />
                                       ) : (
                                          <AvatarFallback className="bg-[#0256D5] text-white text-[12px] font-bold">
                                            {task.assignee.name.charAt(0).toUpperCase()}
                                          </AvatarFallback>
                                       )}
                                     </Avatar>
                                     <span className="text-[13px] font-bold text-[#5D5B56] max-w-[120px] truncate">{task.assignee.name}</span>
                                 </div>
                              ) : (
                                 <span className="text-[13px] font-medium text-[#A3A099]">Unassigned</span>
                              )}
                           </SelectValue>
                         </SelectTrigger>
                         <SelectContent>
                            <SelectItem value="unassigned">Unassigned</SelectItem>
                            {members.map((m: any) => (
                               <SelectItem key={m.user._id} value={m.user._id}>
                                  <div className="flex items-center gap-2">
                                    <Avatar className="w-6 h-6">
                                      {m.user.avatar ? (
                                        <AvatarImage src={m.user.avatar} />
                                      ) : (
                                        <AvatarFallback className="bg-[#0256D5] text-white text-[10px] font-bold">
                                          {m.user.name.charAt(0).toUpperCase()}
                                        </AvatarFallback>
                                      )}
                                    </Avatar>
                                    <span className="max-w-[120px] truncate">{m.user.name}</span>
                                  </div>
                               </SelectItem>
                            ))}
                         </SelectContent>
                      </Select>
                      <span className={`px-4 py-1.5 text-[13px] font-extrabold rounded-lg tracking-wide shrink-0 ${
                         task.status === 'DONE' ? 'bg-[#D3F5C7] text-[#3D8F2A]' :
                         task.status === 'IN_PROGRESS' ? 'bg-[#DDF4FF] text-[#0089D1]' : 
                         'bg-[#F2EFEB] text-[#8F8D88]'
                      }`}>
                         {task.status === 'DONE' ? 'Completed' : task.status.replace('_', ' ')}
                      </span>
                   </div>
                </div>

                {/* Priority Row */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between py-2 border-b border-[#F2EFEB] pb-4 gap-3">
                   <span className="text-[15px] font-bold text-[#A3A099]">Priority</span>
                   <Select value={task.priority} onValueChange={(val) => handleUpdateTask({ priority: val })}>
                     <SelectTrigger className="w-auto min-w-[140px] h-8 bg-transparent border-none focus:ring-0 shadow-none sm:text-right justify-start sm:justify-end font-extrabold text-[13px] gap-2 p-0">
                       <span className={`px-4 py-1.5 rounded-lg tracking-wide shrink-0 ${
                         task.priority === 'URGENT' ? 'bg-[#ffdad6] text-[#ba1a1a]' :
                         task.priority === 'HIGH' ? 'bg-orange-100 text-orange-700' :
                         task.priority === 'LOW' ? 'bg-gray-100 text-gray-800' :
                         'bg-blue-50 text-blue-600'
                       }`}>
                         {task.priority || 'MEDIUM'}
                       </span>
                     </SelectTrigger>
                     <SelectContent>
                       <SelectItem value="LOW">LOW</SelectItem>
                       <SelectItem value="MEDIUM">MEDIUM</SelectItem>
                       <SelectItem value="HIGH">HIGH</SelectItem>
                       <SelectItem value="URGENT">URGENT</SelectItem>
                     </SelectContent>
                   </Select>
                </div>
                
                {/* Due Date Row */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between py-2 border-b border-[#F2EFEB] pb-4 gap-3">
                   <span className="text-[15px] font-bold text-[#A3A099]">Due Date</span>
                   <Input 
                     type="date" 
                     className="w-auto min-w-[150px] h-8 bg-transparent border-none focus-visible:ring-0 sm:text-right font-extrabold text-[14px] text-[#2C2B29] shadow-none p-0"
                     value={task.dueDate ? new Date(task.dueDate).toISOString().split('T')[0] : ''}
                     onChange={(e) => handleUpdateTask({ dueDate: e.target.value })}
                   />
                </div>
                
                 {/* Files Row */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between py-2 pb-2 gap-3">
                   <span className="text-[15px] font-bold text-[#A3A099] shrink-0">Files</span>
                   <div className="flex gap-3 flex-wrap sm:justify-end">
                      {attachments.length > 0 ? attachments.map(att => (
                         <div key={att._id} className="flex items-center gap-2 px-4 py-2 bg-[#FBF9F6] border border-[#F2EFEB] rounded-xl text-[13px] font-bold text-[#5D5B56] shadow-sm">
                            <FileText className="w-4 h-4 text-[#A3A099]" />
                            <a href={att.secureUrl} target="_blank" rel="noopener noreferrer" className="hover:underline text-[#0256D5]">
                               {att.originalName.length > 15 ? att.originalName.substring(0, 15) + '...' : att.originalName}
                            </a>
                            <button onClick={() => deleteAttachment(att._id)} className="ml-2 hover:text-red-500 transition-colors" title="Remove file"><Trash2 className="w-3.5 h-3.5" /></button>
                         </div>
                      )) : <span className="text-[13px] font-medium text-[#8F8D88]">No files</span>}
                      
                      {/* Upload Button */}
                      <button onClick={() => fileInputRef.current?.click()} disabled={loading} className="flex items-center gap-2 px-4 py-2 bg-[#FBF9F6] border border-[#F2EFEB] rounded-xl text-[13px] font-bold text-[#A3A099] shadow-sm hover:text-[#5D5B56] transition-colors">
                        <Plus className="w-4 h-4" /> Add
                      </button>
                      <input type="file" className="hidden" ref={fileInputRef} onChange={handleFileUpload} />
                   </div>
                </div>
              </div>
            </div>

            {/* Sub-Tasks Section */}
            <section>
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-xl font-extrabold text-[#2C2B29]">Sub-Tasks</h3>
                <button 
                  onClick={() => setIsAddingSubtask(true)}
                  className="bg-[#2C2B29] text-white px-5 py-2.5 rounded-xl text-[13px] font-bold hover:bg-[#1A1918] transition-colors shadow-sm"
                >
                  Add Sub Task
                </button>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                 {subtasks.map(st => (
                    <div key={st._id} className="flex gap-4 bg-white border border-[#E3DFC2] rounded-2xl p-5 shadow-sm group">
                       <button onClick={() => toggleSubtask(st)} className="mt-0.5 shrink-0">
                          {st.completed ? (
                             <div className="w-6 h-6 rounded-lg bg-[#93D778] flex items-center justify-center text-white"><Check className="w-4 h-4 stroke-[3]" /></div>
                          ) : (
                             <div className="w-6 h-6 rounded-lg border-2 border-[#E3E0DB] hover:border-[#93D778] transition-colors"></div>
                          )}
                       </button>
                       <div className="flex-1">
                          <p className={`text-[15px] font-extrabold mb-1 ${st.completed ? 'text-[#A3A099] line-through' : 'text-[#5D5B56]'}`}>{st.title}</p>
                          <p className="text-[12px] text-[#A3A099] font-bold">
                             {new Date(st.createdAt).toLocaleDateString() === new Date().toLocaleDateString() 
                               ? `Today - ${new Date(st.createdAt).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}` 
                               : new Date(st.createdAt).toLocaleDateString([], {month: 'short', day: 'numeric'})}
                          </p>
                       </div>
                       <button onClick={() => deleteSubtask(st._id)} className="opacity-0 group-hover:opacity-100 text-[#A3A099] hover:text-red-500 transition-opacity">
                         <Trash2 className="w-4 h-4" />
                       </button>
                    </div>
                 ))}

                 {isAddingSubtask && (
                    <form onSubmit={handleAddSubtask} className="flex flex-col gap-3 bg-white border border-dashed border-[#A3A099] rounded-2xl p-4 shadow-sm">
                       <Input 
                         autoFocus
                         placeholder="New subtask title..." 
                         value={newSubtask} 
                         onChange={e => setNewSubtask(e.target.value)}
                         className="h-10 text-[14px] font-bold text-[#2C2B29] bg-transparent border-none focus-visible:ring-0 px-0"
                       />
                       <div className="flex justify-end gap-2">
                          <button type="button" onClick={() => setIsAddingSubtask(false)} className="px-3 py-1.5 text-[12px] font-bold text-[#A3A099] hover:text-[#2C2B29]">Cancel</button>
                          <button type="submit" className="px-3 py-1.5 text-[12px] font-bold bg-[#2C2B29] text-white rounded-lg hover:bg-[#1A1918]">Save</button>
                       </div>
                    </form>
                 )}
              </div>
            </section>

            {/* Comments Section */}
            <section className="pb-6">
              <h3 className="text-xl font-extrabold text-[#2C2B29] mb-8">Comments</h3>
              
              <div className="space-y-8">
                 {comments.map((comment, index) => {
                    const avatarColor = index % 2 === 0 ? 'bg-[#93D778]' : 'bg-[#F2A25B]'; // Mock colors for variety
                    return (
                      <div key={comment._id} className="flex gap-4">
                         <Avatar className="w-12 h-12 border-2 border-white shadow-sm shrink-0">
                            <AvatarFallback className={`${avatarColor} text-white font-bold text-lg`}>{comment.createdBy.name.charAt(0)}</AvatarFallback>
                         </Avatar>
                         <div className="flex-1 min-w-0">
                            <div className="flex justify-between items-start mb-2">
                               <div>
                                  <p className="text-[15px] font-extrabold text-[#2C2B29]">{comment.createdBy.name}</p>
                                  <p className="text-[13px] text-[#A3A099] font-bold">Product Manager</p>
                               </div>
                               <span className="text-[12px] text-[#A3A099] font-bold mt-1">
                                  {new Date(comment.createdAt).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                               </span>
                            </div>
                            <p className="text-[15px] font-semibold text-[#2C2B29] leading-relaxed mb-4">
                              {comment.content}
                            </p>
                            <div className="flex items-center gap-5">
                               <button className="text-[#A3A099] hover:text-[#2C2B29] transition-colors"><RefreshCw className="w-4 h-4 stroke-[2.5]" /></button>
                               <button className="text-[#A3A099] hover:text-[#F2A25B] transition-colors"><Heart className="w-4 h-4 stroke-[2.5]" /></button>
                               <button className="text-[#A3A099] hover:text-[#2C2B29] transition-colors"><Smile className="w-4 h-4 stroke-[2.5]" /></button>
                            </div>
                         </div>
                      </div>
                    )
                 })}
              </div>

              {/* Comment Input */}
              <div className="mt-10 flex items-start gap-4">
                <Avatar className="w-12 h-12 border-2 border-white shadow-sm shrink-0">
                   {user?.avatar ? <AvatarImage src={user.avatar} /> : <AvatarFallback className="bg-[#3C82F6] text-white font-bold text-lg">{user?.name?.charAt(0)}</AvatarFallback>}
                </Avatar>
                <div className="flex-1 bg-white border border-[#F2EFEB] rounded-2xl shadow-sm overflow-hidden flex flex-col">
                  <textarea 
                    className="w-full bg-transparent border-none focus:ring-0 text-[15px] font-semibold text-[#2C2B29] resize-none p-4 min-h-[100px] outline-none placeholder:text-[#A3A099]" 
                    placeholder="Write a comment..." 
                    value={newComment}
                    onChange={(e) => setNewComment(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        handleAddComment();
                      }
                    }}
                  ></textarea>
                  <div className="bg-[#FBF9F6] border-t border-[#F2EFEB] p-3 flex justify-end">
                    <button 
                      onClick={handleAddComment}
                      disabled={!newComment.trim()}
                      className="px-6 py-2 bg-[#2C2B29] text-white font-bold text-[13px] rounded-xl hover:bg-[#1A1918] transition-colors disabled:opacity-50"
                    >
                      Post Comment
                    </button>
                  </div>
                </div>
              </div>
            </section>

          </div>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}
