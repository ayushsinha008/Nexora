'use client';

import { useState, useEffect, useRef } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { useAuth } from '@/contexts/AuthContext';
import { useSocket } from '@/contexts/SocketContext';
import { toast } from 'sonner';
import api from '@/lib/axios';
import { Trash2, Plus, Paperclip, CheckSquare, MessageSquare, FileText } from 'lucide-react';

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
  workspaceId
}: { 
  task: any | null; 
  isOpen: boolean; 
  onClose: () => void;
  workspaceId: string;
}) {
  const [comments, setComments] = useState<Comment[]>([]);
  const [subtasks, setSubtasks] = useState<Subtask[]>([]);
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  
  const [newComment, setNewComment] = useState('');
  const [newSubtask, setNewSubtask] = useState('');
  const [loading, setLoading] = useState(false);
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { user } = useAuth();
  const { socket, connected } = useSocket();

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
    if (!newSubtask.trim()) return;
    try {
      const res = await api.post('/subtasks', {
        taskId: task._id,
        title: newSubtask
      });
      setSubtasks([...subtasks, res.data]);
      setNewSubtask('');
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
      const res = await api.post('/attachments/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      setAttachments([res.data, ...attachments]);
      toast.success('Upload complete!', { id: 'upload' });
    } catch (error) {
      toast.error('Upload failed', { id: 'upload' });
    } finally {
      setLoading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const deleteAttachment = async (id: string) => {
    try {
      await api.delete(`/attachments/${id}`);
      setAttachments(attachments.filter(a => a._id !== id));
      toast.success('Attachment deleted');
    } catch (error) {
      toast.error('Failed to delete attachment');
    }
  };

  if (!task) return null;

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      {/* Modify the DialogContent to act as a side panel */}
      <DialogContent className="sm:max-w-[700px] h-full sm:h-[95vh] flex flex-col p-0 gap-0 right-0 left-auto translate-x-0 rounded-l-xl rounded-r-none translate-y-[-50%] top-[50%]">
        <div className="px-6 py-4 border-b shrink-0 flex items-center justify-between bg-slate-50/50 rounded-tl-xl">
          <div>
             <DialogTitle className="text-xl">{task.title}</DialogTitle>
             <div className="flex items-center gap-2 mt-2">
               <span className="text-xs bg-white border px-2 py-1 rounded uppercase font-bold text-gray-600 shadow-sm">
                 {task.status.replace('_', ' ')}
               </span>
               <span className={`text-xs px-2 py-1 rounded uppercase font-bold shadow-sm ${
                 task.priority === 'URGENT' ? 'bg-red-100 text-red-700' : 
                 task.priority === 'HIGH' ? 'bg-orange-100 text-orange-700' :
                 task.priority === 'MEDIUM' ? 'bg-blue-100 text-blue-700' : 'bg-gray-100 text-gray-700'
               }`}>
                 {task.priority}
               </span>
             </div>
          </div>
        </div>

        <ScrollArea className="flex-1">
          <div className="p-6 space-y-8">
            {/* Description */}
            <section>
              <h4 className="text-sm font-semibold mb-2 text-gray-700 flex items-center gap-2">
                 <FileText className="h-4 w-4" /> Description
              </h4>
              <p className="text-sm text-gray-600 whitespace-pre-wrap bg-slate-50 p-3 rounded-lg border">
                {task.description || 'No description provided.'}
              </p>
            </section>

            {/* Subtasks */}
            <section>
              <h4 className="text-sm font-semibold mb-3 text-gray-700 flex items-center gap-2">
                 <CheckSquare className="h-4 w-4" /> Subtasks
              </h4>
              <div className="space-y-2 mb-3">
                 {subtasks.map(subtask => (
                    <div key={subtask._id} className="flex items-center justify-between group p-2 hover:bg-slate-50 rounded border border-transparent hover:border-slate-200 transition-all">
                       <div className="flex items-center gap-3">
                          <input 
                             type="checkbox" 
                             checked={subtask.completed} 
                             onChange={() => toggleSubtask(subtask)}
                             className="w-4 h-4 rounded border-gray-300 text-primary focus:ring-primary"
                          />
                          <span className={`text-sm ${subtask.completed ? 'line-through text-gray-400' : 'text-gray-700'}`}>
                             {subtask.title}
                          </span>
                       </div>
                       <Button variant="ghost" size="icon" className="opacity-0 group-hover:opacity-100 h-6 w-6 text-red-500" onClick={() => deleteSubtask(subtask._id)}>
                          <Trash2 className="h-3 w-3" />
                       </Button>
                    </div>
                 ))}
              </div>
              <form onSubmit={handleAddSubtask} className="flex gap-2">
                 <Input 
                   placeholder="Add new subtask..." 
                   value={newSubtask} 
                   onChange={e => setNewSubtask(e.target.value)}
                   className="h-8 text-sm"
                 />
                 <Button type="submit" size="sm" variant="secondary" className="h-8">Add</Button>
              </form>
            </section>

            {/* Attachments */}
            <section>
              <h4 className="text-sm font-semibold mb-3 text-gray-700 flex items-center justify-between">
                 <div className="flex items-center gap-2"><Paperclip className="h-4 w-4" /> Attachments</div>
                 <Button variant="outline" size="sm" className="h-7 text-xs" onClick={() => fileInputRef.current?.click()} disabled={loading}>
                    <Plus className="h-3 w-3 mr-1" /> Add File
                 </Button>
                 <input type="file" className="hidden" ref={fileInputRef} onChange={handleFileUpload} />
              </h4>
              <div className="grid grid-cols-2 gap-3">
                 {attachments.map(att => (
                    <div key={att._id} className="border rounded-md p-2 flex items-center justify-between bg-slate-50">
                       <div className="flex items-center gap-2 overflow-hidden">
                          <div className="h-8 w-8 bg-blue-100 text-blue-700 rounded flex items-center justify-center shrink-0 text-xs font-bold uppercase">
                             {att.fileType.substring(0,3)}
                          </div>
                          <a href={att.secureUrl} target="_blank" rel="noreferrer" className="text-sm font-medium truncate hover:underline text-gray-700">
                             {att.originalName}
                          </a>
                       </div>
                       <Button variant="ghost" size="icon" className="h-6 w-6 text-red-500 shrink-0" onClick={() => deleteAttachment(att._id)}>
                          <Trash2 className="h-3 w-3" />
                       </Button>
                    </div>
                 ))}
                 {attachments.length === 0 && (
                    <div className="col-span-2 text-sm text-gray-500 italic">No attachments yet.</div>
                 )}
              </div>
            </section>

            {/* Comments */}
            <section>
              <h4 className="text-sm font-semibold mb-4 text-gray-700 flex items-center gap-2">
                 <MessageSquare className="h-4 w-4" /> Comments
              </h4>
              <div className="space-y-4 mb-4">
                  {comments.length === 0 ? (
                    <div className="text-sm text-gray-500 italic">No comments yet. Be the first to comment!</div>
                  ) : (
                    comments.map((comment) => (
                      <div key={comment._id} className="flex gap-3">
                        <Avatar className="h-8 w-8 shrink-0">
                          <AvatarFallback className="text-xs">{comment.createdBy.name.charAt(0)}</AvatarFallback>
                        </Avatar>
                        <div className="flex flex-col flex-1 bg-white p-3 rounded-lg border shadow-sm">
                          <div className="flex justify-between items-center mb-1">
                            <span className="text-sm font-medium">{comment.createdBy.name}</span>
                            <span className="text-xs text-gray-400">
                              {new Date(comment.createdAt).toLocaleString()}
                            </span>
                          </div>
                          <p className="text-sm text-gray-700 whitespace-pre-wrap">{comment.content}</p>
                        </div>
                      </div>
                    ))
                  )}
              </div>
              <div className="flex flex-col gap-2 shrink-0 bg-slate-50 p-3 rounded-lg border">
                <Textarea 
                  placeholder="Write a comment..." 
                  value={newComment}
                  onChange={(e) => setNewComment(e.target.value)}
                  className="resize-none h-20 bg-white"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      handleAddComment();
                    }
                  }}
                />
                <div className="flex justify-end">
                  <Button onClick={handleAddComment} disabled={!newComment.trim()} size="sm">
                    Post Comment
                  </Button>
                </div>
              </div>
            </section>
          </div>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}
