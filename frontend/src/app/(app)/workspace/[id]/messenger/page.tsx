'use client';

import { useEffect, useState, useRef } from 'react';
import { useWorkspace } from '@/contexts/WorkspaceContext';
import { useSocket } from '@/contexts/SocketContext';
import { useAuth } from '@/contexts/AuthContext';
import api from '@/lib/axios';
import { toast } from 'sonner';

import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { isImageAttachment, getAttachmentLabel } from '@/lib/attachments';
import { FileText, Download, ArrowLeft } from 'lucide-react';
import { cn } from '@/lib/utils';

const EMOJIS = ['😀', '😃', '😄', '😁', '😅', '😂', '🤣', '😊', '😇', '🙂', '🙃', '😉', '😌', '😍', '🥰', '😘', '😗', '😙', '😚', '😋', '😛', '😝', '😜', '🤪', '🤨', '🧐', '🤓', '😎', '🤩', '🥳', '😏', '😒', '😞', '😔', '😟', '😕', '🙁', '☹️', '😣', '😖', '😫', '😩', '🥺', '😢', '😭', '😤', '😠', '😡', '🤬', '🤯', '😳', '🥵', '🥶', '😱', '😨', '😰', '😥', '😓', '🤗', '🤔', '🤭', '🤫', '🤥', '😶', '😐', '😑', '😬', '🙄', '😯', '😦', '😧', '😮', '😲', '🥱', '😴', '🤤', '😪', '😵', '🤐', '🥴', '🤢', '🤮', '🤧', '😷', '🤒', '🤕', '🤑', '🤠', '😈', '👿', '👹', '👺', '🤡', '💩', '👻', '💀', '👽', '👾', '🤖', '🎃', '😺', '😸', '😹', '😻', '😼', '😽', '🙀', '😿', '😾', '👍', '👎', '👏', '🙌', '👐', '🤲', '🤝', '🙏', '✍️', '💅', '🤳', '💪', '🦵', '🦶', '👂', '👃', '🧠', '🦷', '🦴', '👀', '👁️', '👅', '👄'];

interface Conversation {
  _id: string;
  type: string;
  name?: string;
  participants: any[];
  lastMessageAt?: string;
}

interface Attachment {
  url: string;
  resource_type: string;
  name: string;
}

interface Message {
  _id: string;
  content?: string;
  attachments?: Attachment[];
  sender: { _id: string; name: string; email: string; avatar?: string };
  createdAt: string;
}

function renderAttachment(att: Attachment, key: number | string, isMe: boolean, compact = false) {
  if (isImageAttachment(att)) {
    return (
      <img
        key={key}
        src={att.url}
        alt={att.name || 'Image'}
        className={compact
          ? 'w-16 h-16 object-cover rounded-lg border border-border'
          : 'max-w-[240px] max-h-[240px] rounded-xl object-cover border border-border shadow-sm'}
      />
    );
  }

  return (
    <a
      key={key}
      href={att.url}
      target="_blank"
      rel="noopener noreferrer"
      download={att.name}
      className={`flex items-center gap-3 p-3 rounded-xl border border-border shadow-sm transition-opacity hover:opacity-90 ${
        compact ? 'max-w-[200px]' : 'max-w-[280px]'
      } ${isMe ? 'bg-accent text-accent-foreground' : 'bg-card text-foreground'}`}
    >
      <div className={`shrink-0 w-10 h-10 rounded-lg flex items-center justify-center ${isMe ? 'bg-white/20' : 'bg-muted'}`}>
        <FileText className="w-5 h-5" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold truncate">{att.name || 'Attachment'}</p>
        <p className={`text-xs ${isMe ? 'text-accent-foreground/80' : 'text-muted-foreground'}`}>
          {getAttachmentLabel(att.name)} · Tap to open
        </p>
      </div>
      <Download className="w-4 h-4 shrink-0 opacity-70" />
    </a>
  );
}

export default function MessengerPage({ params }: { params: Promise<{ id: string }> }) {
  const { activeWorkspace } = useWorkspace();
  const { user } = useAuth();
  const { socket, connected } = useSocket();

  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConversation, setActiveConversation] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');

  const [activeTab, setActiveTab] = useState<'project' | 'direct'>('project');
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [newGroupName, setNewGroupName] = useState('');

  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [showMobileChat, setShowMobileChat] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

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
        if (activeConversation && data.conversation === activeConversation._id) {
          setMessages(prev => [...prev, data]);
        }
        fetchConversations();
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
        // Find first conversation matching active tab, or just first one
        const firstMatch = res.data.find((c: Conversation) => c.type === activeTab);
        if (firstMatch) setActiveConversation(firstMatch);
      }
    } catch (error) {
      toast.error('Failed to load conversations');
    }
  };

  const fetchMessages = async (convId: string) => {
    try {
      const res = await api.get(`/messenger/conversations/${convId}/messages`);
      setMessages(res.data);
      if (socket && connected) {
        socket.emit('messenger:join', { conversationId: convId });
      }
    } catch (error) {
      toast.error('Failed to load messages');
    }
  };

  const handleSelectConversation = (conv: Conversation) => {
    setActiveConversation(conv);
    setShowMobileChat(true);
  };

  const handleCreateChannel = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newGroupName.trim()) return;
    try {
      const res = await api.post('/messenger/conversations', {
        workspaceId: activeWorkspace?._id,
        type: 'project',
        name: newGroupName,
        participants: activeWorkspace?.members.map(m => m.user._id)
      });
      setConversations([res.data, ...conversations]);
      handleSelectConversation(res.data);
      setIsCreateOpen(false);
      setNewGroupName('');
      toast.success('Group created successfully');
    } catch (err) {
      toast.error('Failed to create channel');
    }
  };

  const startDirectMessage = async (targetUserId: string) => {
    // Check if conversation already exists
    const existingConv = conversations.find(c =>
      c.type === 'direct' && c.participants.some(p => p._id === targetUserId)
    );

    if (existingConv) {
      handleSelectConversation(existingConv);
      return;
    }

    try {
      const res = await api.post('/messenger/conversations', {
        workspaceId: activeWorkspace?._id,
        type: 'direct',
        participants: [targetUserId]
      });
      setConversations([res.data, ...conversations]);
      handleSelectConversation(res.data);
    } catch (err) {
      toast.error('Failed to start conversation');
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    const formData = new FormData();
    formData.append('file', file);

    try {
      const res = await api.post('/upload/file', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      setAttachments([...attachments, res.data]);
    } catch (err) {
      toast.error('Failed to upload file');
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleSendMessage = async () => {
    if ((!newMessage.trim() && attachments.length === 0) || !activeConversation) return;

    try {
      const res = await api.post('/messenger/messages', {
        conversationId: activeConversation._id,
        content: newMessage,
        attachments: attachments
      });

      setMessages([...messages, res.data]);
      setNewMessage('');
      setAttachments([]);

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

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  if (!activeWorkspace) return <div className="p-8 flex items-center justify-center h-full"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div></div>;

  const filteredConversations = conversations.filter(c => c.type === activeTab);

  // For direct tab, show workspace members who aren't in active conversations yet
  const availableMembers = (activeWorkspace.members || []).filter(m =>
    m.user?._id !== user?._id &&
    !conversations.some(c => c.type === 'direct' && c.participants.some(p => (p._id || p) === m.user?._id))
  );

  return (
    <div className="flex-1 flex overflow-hidden p-2 sm:p-4 md:p-6 gap-2 sm:gap-4 md:gap-6 min-h-0 max-w-[1440px] mx-auto w-full bg-background">
      <style dangerouslySetInnerHTML={{
        __html: `
        ::-webkit-scrollbar { width: 6px; height: 6px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: #e5e2e1; border-radius: 4px; }
        ::-webkit-scrollbar-thumb:hover { background: #c4c7c9; }
      `}} />

      {/* Conversation list — full screen on mobile, sidebar on desktop */}
      <div
        className={cn(
          'flex flex-col bg-card rounded-2xl md:rounded-[24px] shadow-sm overflow-hidden shrink-0 min-h-0 border border-border',
          'w-full md:w-[280px] lg:w-[300px]',
          showMobileChat ? 'hidden md:flex' : 'flex'
        )}
      >
        <div className="p-4 sm:p-5 pb-0 shrink-0">
          <div className="flex items-center justify-between mb-4 sm:mb-5">
            <h2 className="text-lg sm:text-xl font-bold text-foreground">Messenger</h2>
          </div>

          <div className="flex p-1 bg-muted rounded-xl mb-4 sm:mb-5 shadow-inner relative">
            <div
              className={`absolute top-1 bottom-1 w-[calc(50%-4px)] bg-card rounded-lg shadow-sm transition-transform duration-300 ease-in-out ${activeTab === 'project' ? 'translate-x-0' : 'translate-x-[calc(100%+8px)]'}`}
            />
            <button
              onClick={() => { setActiveTab('project'); setShowMobileChat(false); }}
              className={`flex-1 py-2 text-center text-sm relative z-10 transition-colors ${activeTab === 'project' ? 'text-accent font-bold' : 'text-muted-foreground hover:text-foreground'}`}
            >
              Project
            </button>
            <button
              onClick={() => { setActiveTab('direct'); setShowMobileChat(false); }}
              className={`flex-1 py-2 text-center text-sm relative z-10 transition-colors ${activeTab === 'direct' ? 'text-accent font-bold' : 'text-muted-foreground hover:text-foreground'}`}
            >
              Direct
            </button>
          </div>
        </div>

        {/* Chat List */}
        <div className="flex-1 min-h-0 overflow-y-auto px-3 sm:px-4 pb-3 space-y-1.5">
          {filteredConversations.map(conv => (
            <div
              key={conv._id}
              onClick={() => handleSelectConversation(conv)}
              className={`flex gap-3 p-3 rounded-xl cursor-pointer relative group transition-all duration-200 ${activeConversation?._id === conv._id ? 'bg-accent/15 shadow-sm ring-1 ring-accent/30' : 'hover:bg-muted border border-transparent'}`}
            >
              <div className="relative">
                {conv.type === 'project' ? (
                  <div className={`w-11 h-11 rounded-full flex items-center justify-center font-bold text-lg shadow-sm transition-transform ${activeConversation?._id === conv._id ? 'scale-105 bg-accent text-accent-foreground' : 'bg-card text-muted-foreground border border-border'}`}>
                    #
                  </div>
                ) : (
                  (() => {
                    const otherUser = conv.participants.find(p => (p._id || p) !== user?._id);
                    if (otherUser?.avatar) {
                      return <img src={otherUser.avatar} className={`w-11 h-11 rounded-full object-cover shadow-sm transition-transform ${activeConversation?._id === conv._id ? 'scale-105 ring-2 ring-primary' : 'border border-[#E8ECEF]'}`} alt={otherUser.name} />;
                    }
                    return (
                      <div className={`w-11 h-11 rounded-full flex items-center justify-center font-bold text-lg shadow-sm transition-transform ${activeConversation?._id === conv._id ? 'scale-105 bg-accent text-accent-foreground' : 'bg-card text-muted-foreground border border-border'}`}>
                        {otherUser?.name?.charAt(0) || '?'}
                      </div>
                    );
                  })()
                )}
              </div>
              <div className="flex-1 min-w-0 flex flex-col justify-center">
                <div className="flex justify-between items-baseline mb-0.5">
                  <h4 className="font-label-sm text-on-surface truncate font-bold">
                    {conv.type === 'project' ? conv.name : (conv.participants.find(p => (p._id || p) !== user?._id)?.name || 'Direct Message')}
                  </h4>
                  {conv.lastMessageAt && (
                    <span className="text-[10px] text-outline-variant shrink-0 font-medium">
                      {new Date(conv.lastMessageAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  )}
                </div>
                <p className={`text-xs truncate ${activeConversation?._id === conv._id ? 'text-primary font-medium' : 'text-on-surface-variant'}`}>
                  {conv.type === 'project' ? 'Project channel' : 'Direct conversation'}
                </p>
              </div>
            </div>
          ))}

          {filteredConversations.length === 0 && (
            <div className="text-center text-xs text-muted-foreground mt-4 p-4 bg-muted rounded-xl border border-dashed border-border">
              No {activeTab} conversations yet.
            </div>
          )}

          {activeTab === 'direct' && availableMembers.length > 0 && (
            <div className="mt-6">
              <div className="px-2 mb-2 text-[10px] font-bold text-outline-variant uppercase tracking-wider">Start new chat</div>
              {availableMembers.map(member => (
                <div
                  key={member.user._id}
                  onClick={() => startDirectMessage(member.user._id)}
                  className="flex gap-3 p-3 rounded-xl cursor-pointer hover:bg-muted transition-colors"
                >
                  {member.user.avatar ? (
                    <img src={member.user.avatar} className="w-10 h-10 rounded-full object-cover border border-[#E8ECEF] shrink-0" alt={member.user.name} />
                  ) : (
                    <div className="w-10 h-10 rounded-full bg-[#E8ECEF] text-on-surface-variant flex items-center justify-center font-bold shrink-0">
                      {member.user.name.charAt(0)}
                    </div>
                  )}
                  <div className="flex-1 min-w-0 flex flex-col justify-center">
                    <h4 className="font-label-sm text-on-surface truncate">{member.user.name}</h4>
                    <p className="text-xs text-on-surface-variant truncate">{member.user.email}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Bottom Search */}
        <div className="p-3 sm:p-4 border-t border-border bg-muted/30 shrink-0">
          <div className="relative">
            <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-[18px]">search</span>
            <input className="w-full bg-card border border-border rounded-full py-2 pl-9 pr-4 text-sm focus:border-accent focus:ring-1 focus:ring-accent/30 transition-all placeholder:text-muted-foreground outline-none shadow-sm text-foreground" placeholder="Search conversations..." type="text" />
          </div>
        </div>
      </div>

      {/* Chat Canvas */}
      <div
        className={cn(
          'flex-1 flex flex-col bg-card rounded-2xl md:rounded-[24px] shadow-sm min-h-0 overflow-hidden border border-border relative',
          !showMobileChat ? 'hidden md:flex' : 'flex'
        )}
      >
        {activeConversation ? (
          <>
            {/* Chat Header */}
            <div className="flex justify-between items-center px-3 sm:px-6 py-3 sm:py-4 border-b border-border bg-card/80 backdrop-blur-sm z-10 shrink-0">
              <div className="flex items-center gap-2 sm:gap-3 min-w-0">
                <button
                  type="button"
                  onClick={() => setShowMobileChat(false)}
                  className="md:hidden p-2 -ml-1 rounded-xl hover:bg-muted text-muted-foreground hover:text-foreground transition-colors shrink-0"
                  aria-label="Back to conversations"
                >
                  <ArrowLeft className="w-5 h-5" />
                </button>
                {activeConversation.type === 'project' ? (
                  <div className="w-10 h-10 rounded-full bg-primary-container text-on-primary-container flex items-center justify-center font-bold shrink-0">
                    #
                  </div>
                ) : (
                  (() => {
                    const otherUser = activeConversation.participants.find(p => (p._id || p) !== user?._id);
                    if (otherUser?.avatar) {
                      return <img src={otherUser.avatar} className="w-10 h-10 rounded-full object-cover shrink-0" alt={otherUser.name} />;
                    }
                    return (
                      <div className="w-10 h-10 rounded-full bg-primary-container text-on-primary-container flex items-center justify-center font-bold shrink-0">
                        {otherUser?.name?.charAt(0) || '?'}
                      </div>
                    );
                  })()
                )}
                <div className="min-w-0">
                  <h3 className="text-sm font-semibold text-foreground truncate">
                    {activeConversation.type === 'project' ? activeConversation.name : (activeConversation.participants.find(p => (p._id || p) !== user?._id)?.name || 'Direct Message')}
                  </h3>
                  <p className="text-xs text-muted-foreground">{activeConversation.type === 'project' ? 'Project Channel' : 'Direct Message'}</p>
                </div>
              </div>
              <div className="flex gap-2">
                <button className="p-2 text-outline hover:text-primary hover:bg-[#F4F7F9] rounded-full transition-colors">
                  <span className="material-symbols-outlined text-[20px]">more_vert</span>
                </button>
              </div>
            </div>

            {/* Chat Messages Area */}
            <div className="flex-1 min-h-0 overflow-y-auto p-4 md:p-6 space-y-6 bg-muted/20">
              {messages.length === 0 ? (
                <div className="flex justify-center mt-10">
                  <span className="text-label-xs text-outline-variant bg-[#F4F7F9] px-4 py-2 rounded-full">This is the start of your conversation.</span>
                </div>
              ) : (
                messages.map((msg, index) => {
                  const isMe = msg.sender._id === user?._id;
                  const showDate = index === 0 || new Date(msg.createdAt).toDateString() !== new Date(messages[index - 1].createdAt).toDateString();
                  return (
                    <div key={msg._id}>
                      {showDate && (
                        <div className="flex justify-center mb-6 mt-4">
                          <span className="text-label-xs text-outline-variant bg-[#F4F7F9] px-3 py-1 rounded-full">
                            {new Date(msg.createdAt).toLocaleDateString()}
                          </span>
                        </div>
                      )}
                      <div className={`flex gap-3 max-w-[85%] ${isMe ? "ml-auto justify-end" : ""}`}>
                        {!isMe && (
                          msg.sender.avatar ? (
                            <img src={msg.sender.avatar} className="w-8 h-8 rounded-full object-cover shrink-0 mt-1 border border-[#E8ECEF]" alt={msg.sender.name} />
                          ) : (
                            <div className="w-8 h-8 rounded-full bg-primary-container text-on-primary-container flex items-center justify-center text-xs font-bold shrink-0 mt-1">
                              {msg.sender.name.charAt(0)}
                            </div>
                          )
                        )}

                        <div className={`space-y-1 ${isMe ? "text-right" : ""}`}>
                          {msg.content && (
                            <div className={`p-3 px-4 shadow-sm inline-block ${isMe
                                ? "bg-accent text-accent-foreground rounded-[20px] rounded-tr-sm text-left"
                                : "bg-card border border-border text-foreground rounded-[20px] rounded-tl-sm"
                              }`}>
                              <p className="text-sm whitespace-pre-wrap">{msg.content}</p>
                            </div>
                          )}
                          {msg.attachments && msg.attachments.length > 0 && (
                            <div className={`flex flex-col gap-2 ${isMe ? 'items-end' : 'items-start'}`}>
                              {msg.attachments.map((att, i) => renderAttachment(att, i, isMe))}
                            </div>
                          )}

                          <div className={`flex items-center gap-1 ${isMe ? "justify-end pr-1" : "pl-1"}`}>
                            {!isMe && <span className="text-label-xs text-outline-variant block font-medium mr-1">{msg.sender.name}</span>}
                            <span className="text-label-xs text-outline-variant block">{new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                            {isMe && (
                              <span className="material-symbols-outlined text-[14px] text-secondary">done_all</span>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={scrollRef} />
            </div>

            {/* Input Area */}
            <div className="p-2 sm:p-4 bg-card border-t border-border shrink-0">
              {attachments.length > 0 && (
                <div className="flex gap-2 mb-3 overflow-x-auto">
                  {attachments.map((att, i) => (
                    <div key={i} className="relative inline-block">
                      {renderAttachment(att, i, true, true)}
                      <button onClick={() => setAttachments(attachments.filter((_, idx) => idx !== i))} className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-0.5 shadow-sm">
                        <span className="material-symbols-outlined text-[14px]">close</span>
                      </button>
                    </div>
                  ))}
                </div>
              )}
              <div className="flex items-end gap-2 bg-muted rounded-2xl p-2 pr-2.5">
                <input type="file" ref={fileInputRef} onChange={handleFileUpload} className="hidden" />
                <button onClick={() => fileInputRef.current?.click()} className="p-2 text-outline-variant hover:text-primary transition-colors shrink-0">
                  <span className="material-symbols-outlined text-[22px]">add_circle</span>
                </button>
                <button onClick={() => fileInputRef.current?.click()} className="hidden sm:block p-2 text-outline-variant hover:text-primary transition-colors shrink-0">
                  <span className="material-symbols-outlined text-[22px]">image</span>
                </button>
                <textarea
                  className="w-full bg-transparent border-none focus:ring-0 text-sm resize-none py-2.5 max-h-[120px] overflow-y-auto outline-none placeholder:text-muted-foreground text-foreground"
                  placeholder={isUploading ? "Uploading..." : "Type a message..."}
                  rows={1}
                  value={newMessage}
                  disabled={isUploading}
                  onChange={(e) => setNewMessage(e.target.value)}
                  onKeyDown={handleKeyDown}
                ></textarea>
                <Popover>
                  <PopoverTrigger className="hidden sm:block p-2 text-outline-variant hover:text-primary transition-colors shrink-0 border-0 bg-transparent">
                      <span className="material-symbols-outlined text-[22px]">mood</span>
                  </PopoverTrigger>
                  <PopoverContent className="w-64 p-2 bg-card border border-border shadow-lg rounded-xl" side="top" align="end" sideOffset={10}>
                    <div className="grid grid-cols-8 gap-1 h-48 overflow-y-auto p-1 custom-scrollbar">
                      {EMOJIS.map(emoji => (
                        <button
                          key={emoji}
                          onClick={() => setNewMessage(prev => prev + emoji)}
                          className="hover:bg-muted rounded text-lg p-1 transition-colors flex items-center justify-center cursor-pointer"
                        >
                          {emoji}
                        </button>
                      ))}
                    </div>
                  </PopoverContent>
                </Popover>
                <button
                  onClick={handleSendMessage}
                  disabled={(!newMessage.trim() && attachments.length === 0) || isUploading}
                  className="w-10 h-10 bg-accent text-accent-foreground rounded-xl flex items-center justify-center shrink-0 hover:opacity-90 transition-opacity ml-1 shadow-sm disabled:opacity-50"
                >
                  <span className="material-symbols-outlined text-[20px] ml-1">send</span>
                </button>
              </div>
            </div>
          </>
        ) : (
          <div className="hidden md:flex flex-1 flex-col items-center justify-center text-muted-foreground p-8 text-center bg-muted/20">
            <div className="w-20 h-20 bg-muted rounded-full flex items-center justify-center mb-4 text-accent">
              <span className="material-symbols-outlined text-[40px]">forum</span>
            </div>
            <h3 className="text-lg font-bold text-foreground mb-2">No conversation selected</h3>
            <p className="max-w-xs text-sm">Select a channel or direct message from the sidebar to start chatting.</p>
          </div>
        )}
      </div>
    </div>
  );
}
