'use client';

import { useEffect, useState, useRef } from 'react';
import { useWorkspace } from '@/contexts/WorkspaceContext';
import { useSocket } from '@/contexts/SocketContext';
import { useAuth } from '@/contexts/AuthContext';
import api from '@/lib/axios';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Hash, Send, User, Plus } from 'lucide-react';
import { toast } from 'sonner';

interface Conversation {
  _id: string;
  type: string;
  name?: string;
  participants: any[];
  lastMessageAt?: string;
}

interface Message {
  _id: string;
  content: string;
  sender: { _id: string; name: string; email: string };
  createdAt: string;
}

export default function MessengerPage({ params }: { params: Promise<{ id: string }> }) {
  const { activeWorkspace } = useWorkspace();
  const { user } = useAuth();
  const { socket, connected } = useSocket();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConversation, setActiveConversation] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (activeWorkspace) {
      fetchConversations();
    }
  }, [activeWorkspace]);

  useEffect(() => {
    if (activeConversation) {
      fetchMessages(activeConversation._id);
    }
  }, [activeConversation]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages]);

  useEffect(() => {
    if (connected && socket) {
      const handleNewMessage = (data: any) => {
        if (activeConversation && data.message.conversation === activeConversation._id) {
          setMessages(prev => [...prev, data.message]);
        }
        fetchConversations(); // Update sorting and last message
      };
      
      socket.on('messenger:message_received', handleNewMessage);
      
      return () => {
        socket.off('messenger:message_received', handleNewMessage);
      };
    }
  }, [connected, socket, activeConversation]);

  const fetchConversations = async () => {
    try {
      const res = await api.get(`/messenger/workspace/${activeWorkspace?._id}`);
      setConversations(res.data);
      if (res.data.length > 0 && !activeConversation) {
        setActiveConversation(res.data[0]);
      }
    } catch (error) {
      toast.error('Failed to load conversations');
    }
  };

  const fetchMessages = async (convId: string) => {
    try {
      const res = await api.get(`/messenger/conversations/${convId}/messages`);
      setMessages(res.data);
      // Join room for this conversation
      if (socket && connected) {
         socket.emit('messenger:join', { conversationId: convId });
      }
    } catch (error) {
      toast.error('Failed to load messages');
    }
  };

  const handleCreateChannel = async () => {
     try {
        const res = await api.post('/messenger/conversations', {
           workspaceId: activeWorkspace?._id,
           type: 'project',
           name: 'General',
           participants: activeWorkspace?.members.map(m => m.user._id)
        });
        setConversations([res.data, ...conversations]);
        setActiveConversation(res.data);
     } catch (err) {
        toast.error('Failed to create channel');
     }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !activeConversation) return;

    try {
      const res = await api.post('/messenger/messages', {
        conversationId: activeConversation._id,
        content: newMessage
      });
      
      setMessages([...messages, res.data]);
      setNewMessage('');
      
      if (socket && connected) {
         socket.emit('messenger:send_message', { 
            workspaceId: activeWorkspace?._id, 
            message: res.data 
         });
      }
    } catch (error) {
      toast.error('Failed to send message');
    }
  };

  if (!activeWorkspace) return <div className="p-8">Loading...</div>;

  return (
    <div className="h-[calc(100vh-65px)] flex animate-in fade-in duration-500">
      {/* Sidebar */}
      <div className="w-64 border-r bg-slate-50 flex flex-col h-full shrink-0">
        <div className="p-4 border-b flex justify-between items-center bg-white shrink-0">
          <h2 className="font-semibold">Channels</h2>
          <Button variant="ghost" size="icon" className="h-6 w-6" onClick={handleCreateChannel}>
             <Plus className="h-4 w-4" />
          </Button>
        </div>
        <ScrollArea className="flex-1 p-3">
           <div className="space-y-1">
              {conversations.map(conv => (
                 <button
                    key={conv._id}
                    onClick={() => setActiveConversation(conv)}
                    className={`w-full flex items-center gap-2 p-2 rounded-md text-sm transition-colors ${activeConversation?._id === conv._id ? 'bg-primary/10 text-primary font-medium' : 'hover:bg-slate-200/50 text-gray-700'}`}
                 >
                    {conv.type === 'project' ? <Hash className="h-4 w-4" /> : <User className="h-4 w-4" />}
                    {conv.type === 'project' ? conv.name : conv.participants.find(p => p._id !== user?._id)?.name || 'Direct Message'}
                 </button>
              ))}
              {conversations.length === 0 && (
                 <div className="text-center text-xs text-gray-400 mt-4">No channels yet.</div>
              )}
           </div>
        </ScrollArea>
      </div>

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col bg-white h-full">
         {activeConversation ? (
            <>
               <div className="p-4 border-b shrink-0 flex items-center gap-2 shadow-sm z-10">
                  {activeConversation.type === 'project' ? <Hash className="h-5 w-5 text-gray-500" /> : <User className="h-5 w-5 text-gray-500" />}
                  <h3 className="font-semibold">
                     {activeConversation.type === 'project' ? activeConversation.name : activeConversation.participants.find(p => p._id !== user?._id)?.name}
                  </h3>
               </div>
               
               <ScrollArea className="flex-1 p-4 bg-slate-50/50">
                  <div className="space-y-4">
                     {messages.length === 0 ? (
                        <div className="text-center text-sm text-gray-400 mt-10">This is the start of your conversation.</div>
                     ) : (
                        messages.map(msg => {
                           const isMe = msg.sender._id === user?._id;
                           return (
                              <div key={msg._id} className={`flex gap-3 ${isMe ? 'flex-row-reverse' : ''}`}>
                                 <Avatar className="h-8 w-8 shrink-0">
                                    <AvatarFallback className="text-xs">{msg.sender.name.charAt(0)}</AvatarFallback>
                                 </Avatar>
                                 <div className={`flex flex-col max-w-[70%] ${isMe ? 'items-end' : 'items-start'}`}>
                                    <div className="flex items-baseline gap-2 mb-1">
                                       <span className="text-xs font-semibold">{isMe ? 'You' : msg.sender.name}</span>
                                       <span className="text-[10px] text-gray-400">{new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                                    </div>
                                    <div className={`p-3 rounded-2xl text-sm ${isMe ? 'bg-primary text-white rounded-tr-sm' : 'bg-white border rounded-tl-sm shadow-sm'}`}>
                                       {msg.content}
                                    </div>
                                 </div>
                              </div>
                           );
                        })
                     )}
                     <div ref={scrollRef} />
                  </div>
               </ScrollArea>

               <div className="p-4 border-t bg-white shrink-0">
                  <form onSubmit={handleSendMessage} className="flex gap-2 items-center">
                     <Input 
                        placeholder="Type a message..." 
                        value={newMessage}
                        onChange={e => setNewMessage(e.target.value)}
                        className="flex-1 bg-slate-50 border-transparent focus-visible:ring-1 focus-visible:bg-white transition-colors"
                     />
                     <Button type="submit" size="icon" disabled={!newMessage.trim()} className="shrink-0 h-10 w-10 rounded-full">
                        <Send className="h-4 w-4" />
                     </Button>
                  </form>
               </div>
            </>
         ) : (
            <div className="flex-1 flex items-center justify-center text-gray-400">
               Select or create a channel to start messaging.
            </div>
         )}
      </div>
    </div>
  );
}
