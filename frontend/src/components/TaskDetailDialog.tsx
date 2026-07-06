'use client';

import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { useAuth } from '@/contexts/AuthContext';
import { useSocket } from '@/contexts/SocketContext';
import { toast } from 'sonner';
import api from '@/lib/axios';

interface Comment {
  _id: string;
  content: string;
  createdBy: { _id: string; name: string; email: string };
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
  const [newComment, setNewComment] = useState('');
  const [loading, setLoading] = useState(false);
  const { user } = useAuth();
  const { socket, connected } = useSocket();

  useEffect(() => {
    if (isOpen && task) {
      fetchComments();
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
      setLoading(true);
      const res = await api.get(`/comments/task/${task._id}`);
      setComments(res.data);
    } catch (error: any) {
      toast.error('Failed to load comments');
    } finally {
      setLoading(false);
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

  if (!task) return null;

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-[600px] h-[80vh] flex flex-col">
        <DialogHeader>
          <DialogTitle className="text-xl">{task.title}</DialogTitle>
          <div className="flex items-center gap-2 mt-2">
            <span className="text-xs bg-gray-100 px-2 py-1 rounded uppercase font-bold text-gray-600">
              {task.status.replace('_', ' ')}
            </span>
            <span className={`text-xs px-2 py-1 rounded uppercase font-bold ${
              task.priority === 'URGENT' ? 'bg-red-100 text-red-700' : 
              task.priority === 'HIGH' ? 'bg-orange-100 text-orange-700' :
              task.priority === 'MEDIUM' ? 'bg-blue-100 text-blue-700' : 'bg-gray-100 text-gray-700'
            }`}>
              {task.priority}
            </span>
          </div>
        </DialogHeader>

        <div className="flex-1 overflow-hidden flex flex-col">
          <div className="mb-6">
            <h4 className="text-sm font-semibold mb-2 text-gray-700">Description</h4>
            <p className="text-sm text-gray-600 whitespace-pre-wrap">
              {task.description || 'No description provided.'}
            </p>
          </div>

          <div className="flex-1 flex flex-col min-h-0 border-t pt-4">
            <h4 className="text-sm font-semibold mb-4 text-gray-700">Comments</h4>
            <ScrollArea className="flex-1 pr-4 mb-4">
              {loading ? (
                <div className="text-sm text-gray-500">Loading comments...</div>
              ) : comments.length === 0 ? (
                <div className="text-sm text-gray-500">No comments yet.</div>
              ) : (
                <div className="space-y-4">
                  {comments.map((comment) => (
                    <div key={comment._id} className="flex gap-3">
                      <Avatar className="h-8 w-8">
                        <AvatarFallback className="text-xs">{comment.createdBy.name.charAt(0)}</AvatarFallback>
                      </Avatar>
                      <div className="flex flex-col flex-1 bg-gray-50 p-3 rounded-lg border">
                        <div className="flex justify-between items-center mb-1">
                          <span className="text-sm font-medium">{comment.createdBy.name}</span>
                          <span className="text-xs text-gray-400">
                            {new Date(comment.createdAt).toLocaleString()}
                          </span>
                        </div>
                        <p className="text-sm text-gray-700 whitespace-pre-wrap">{comment.content}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </ScrollArea>
            <div className="flex flex-col gap-2 shrink-0">
              <Textarea 
                placeholder="Write a comment..." 
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
                className="resize-none h-20"
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleAddComment();
                  }
                }}
              />
              <div className="flex justify-end">
                <Button onClick={handleAddComment} disabled={!newComment.trim()}>
                  Comment
                </Button>
              </div>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
