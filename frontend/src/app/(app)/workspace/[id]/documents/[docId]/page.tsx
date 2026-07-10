'use client';

import { useEffect, useState, useRef, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import api from '@/lib/axios';
import { useSocket } from '@/contexts/SocketContext';
import { useAuth } from '@/contexts/AuthContext';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Placeholder from '@tiptap/extension-placeholder';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { ScrollArea } from '@/components/ui/scroll-area';
import { LiveCursors, RemoteCursor } from '@/components/LiveCursors';
import { DocumentConflictDialog } from '@/components/DocumentConflictDialog';
import {
  ArrowLeft, Save, Download, History, RotateCcw,
  Bold, Italic, List, ListOrdered, Heading1, Heading2, Quote, Users
} from 'lucide-react';
import { toast } from 'sonner';
import debounce from 'lodash/debounce';
import { use } from 'react';
import { cn } from '@/lib/utils';
import { AxiosError } from 'axios';

export default function DocumentEditorPage({ params }: { params: Promise<{ id: string; docId: string }> }) {
  const { id, docId } = use(params);
  const [title, setTitle] = useState('');
  const [loading, setLoading] = useState(true);
  const [saveStatus, setSaveStatus] = useState<'Saved' | 'Saving...' | 'Unsaved' | 'Conflict'>('Saved');
  const [versions, setVersions] = useState<any[]>([]);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [docVersion, setDocVersion] = useState(1);
  const [remoteCursors, setRemoteCursors] = useState<RemoteCursor[]>([]);
  const [conflict, setConflict] = useState<{ serverContent: string; serverVersion: number; localContent: string } | null>(null);
  const router = useRouter();
  const { socket, connected } = useSocket();
  const { user } = useAuth();
  const isApplyingRemote = useRef(false);
  const titleSaveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const docVersionRef = useRef(1);
  const pendingLocalContent = useRef('');

  const saveContent = useCallback(
    async (content: string, force = false) => {
      setSaveStatus('Saving...');
      try {
        const payload: { content: string; expectedVersion?: number } = { content };
        if (!force) payload.expectedVersion = docVersionRef.current;

        const res = await api.put(`/documents/${docId}`, payload);
        docVersionRef.current = res.data.version;
        setDocVersion(res.data.version);
        setSaveStatus('Saved');
        return res.data;
      } catch (err) {
        const axiosErr = err as AxiosError<{ conflict?: boolean; serverContent?: string; serverVersion?: number }>;
        if (axiosErr.response?.status === 409 && axiosErr.response.data?.conflict) {
          setConflict({
            serverContent: axiosErr.response.data.serverContent || '',
            serverVersion: axiosErr.response.data.serverVersion || docVersionRef.current,
            localContent: content,
          });
          setSaveStatus('Conflict');
          return null;
        }
        setSaveStatus('Unsaved');
        toast.error('Failed to save document');
        return null;
      }
    },
    [docId]
  );

  const debouncedSave = useCallback(
    debounce((content: string) => {
      pendingLocalContent.current = content;
      saveContent(content);
    }, 1000),
    [saveContent]
  );

  const debouncedCursor = useCallback(
    debounce((from: number, to: number) => {
      if (socket && connected) {
        socket.emit('document:cursor', { documentId: docId, from, to });
      }
    }, 80),
    [socket, connected, docId]
  );

  const editor = useEditor({
    extensions: [
      StarterKit,
      Placeholder.configure({
        placeholder: 'Start writing your document...',
      }),
    ],
    content: '',
    immediatelyRender: false,
    editorProps: {
      attributes: {
        class: 'focus:outline-none min-h-[50vh]',
        'data-placeholder': 'Start writing your document...',
      },
    },
    onUpdate: ({ editor: ed }) => {
      if (isApplyingRemote.current) return;
      const html = ed.getHTML();
      setSaveStatus('Unsaved');
      pendingLocalContent.current = html;
      debouncedSave(html);
      if (socket && connected) {
        socket.emit('document:update', {
          documentId: docId,
          content: html,
          version: docVersionRef.current,
        });
      }
    },
    onSelectionUpdate: ({ editor: ed }) => {
      const { from, to } = ed.state.selection;
      debouncedCursor(from, to);
    },
  });

  const fetchVersions = async () => {
    try {
      const res = await api.get(`/documents/${docId}/snapshots`);
      setVersions(res.data);
    } catch {
      toast.error('Failed to load version history');
    }
  };

  const handleRestore = (content: string) => {
    if (!editor) return;
    isApplyingRemote.current = true;
    editor.commands.setContent(content || '<p></p>');
    isApplyingRemote.current = false;
    setIsHistoryOpen(false);
    setSaveStatus('Unsaved');
    debouncedSave(content || '<p></p>');
    toast.success('Version restored');
  };

  const handleKeepMine = async () => {
    if (!conflict) return;
    const saved = await saveContent(conflict.localContent, true);
    setConflict(null);
    if (saved && socket && connected) {
      socket.emit('document:update', {
        documentId: docId,
        content: conflict.localContent,
        version: saved.version,
      });
    }
    toast.success('Your version was saved');
  };

  const handleUseServer = () => {
    if (!conflict || !editor) return;
    isApplyingRemote.current = true;
    editor.commands.setContent(conflict.serverContent || '<p></p>');
    isApplyingRemote.current = false;
    docVersionRef.current = conflict.serverVersion;
    setDocVersion(conflict.serverVersion);
    setConflict(null);
    setSaveStatus('Saved');
    debouncedSave.cancel();
    toast.info('Loaded server version');
  };

  useEffect(() => {
    const fetchDoc = async () => {
      try {
        const res = await api.get(`/documents/${docId}`);
        setTitle(res.data.title);
        docVersionRef.current = res.data.version || 1;
        setDocVersion(res.data.version || 1);
        if (editor) {
          isApplyingRemote.current = true;
          editor.commands.setContent(res.data.content || '<p></p>');
          isApplyingRemote.current = false;
        }
      } catch {
        toast.error('Failed to load document');
        router.push(`/workspace/${id}/documents`);
      } finally {
        setLoading(false);
      }
    };
    if (editor) fetchDoc();
  }, [docId, editor, id, router]);

  useEffect(() => {
    if (!socket || !connected || !editor) return;

    socket.emit('document:join', docId);

    const handleRemoteUpdate = (data: {
      documentId: string;
      content: string;
      version: number;
      userId: string;
      userName?: string;
    }) => {
      if (data.documentId !== docId || data.userId === user?._id) return;
      isApplyingRemote.current = true;
      const { from, to } = editor.state.selection;
      editor.commands.setContent(data.content || '<p></p>');
      try {
        editor.commands.setTextSelection({ from, to });
      } catch {
        /* best-effort cursor restore */
      }
      isApplyingRemote.current = false;
      debouncedSave.cancel();
      toast.message(`${data.userName || 'Teammate'} is editing`, { duration: 1500 });
    };

    const handleCursors = (data: { documentId: string; cursors: RemoteCursor[] }) => {
      if (data.documentId !== docId) return;
      setRemoteCursors(data.cursors);
    };

    socket.on('document:updated', handleRemoteUpdate);
    socket.on('document:cursors', handleCursors);

    return () => {
      socket.emit('document:leave', docId);
      socket.off('document:updated', handleRemoteUpdate);
      socket.off('document:cursors', handleCursors);
      setRemoteCursors([]);
    };
  }, [socket, connected, docId, editor, user?._id, debouncedSave]);

  useEffect(() => {
    return () => {
      debouncedSave.cancel();
      debouncedCursor.cancel();
      if (titleSaveTimer.current) clearTimeout(titleSaveTimer.current);
    };
  }, [debouncedSave, debouncedCursor]);

  const handleTitleChange = (newTitle: string) => {
    setTitle(newTitle);
    if (titleSaveTimer.current) clearTimeout(titleSaveTimer.current);
    titleSaveTimer.current = setTimeout(async () => {
      try {
        await api.put(`/documents/${docId}`, { title: newTitle });
      } catch {
        toast.error('Failed to update title');
      }
    }, 600);
  };

  const handleExport = async () => {
    try {
      const res = await api.get(`/export/document/${docId}`, { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `${title.replace(/\s+/g, '_') || 'document'}.md`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch {
      toast.error('Failed to export document');
    }
  };

  const toolbarBtn = (active: boolean, onClick: () => void, icon: React.ReactNode, label: string) => (
    <button
      type="button"
      onClick={onClick}
      title={label}
      className={cn(
        'p-2 rounded-lg transition-colors shrink-0',
        active ? 'bg-accent/15 text-accent' : 'text-muted-foreground hover:bg-muted hover:text-foreground'
      )}
    >
      {icon}
    </button>
  );

  if (loading || !editor) {
    return (
      <div className="flex flex-1 items-center justify-center min-h-0">
        <div className="w-8 h-8 border-2 border-accent border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const otherEditors = remoteCursors.filter((c) => c.userId !== user?._id).length;

  return (
    <div className="flex flex-col flex-1 min-h-0 w-full bg-background">
      <DocumentConflictDialog
        open={!!conflict}
        serverVersion={conflict?.serverVersion ?? 0}
        onKeepMine={handleKeepMine}
        onUseServer={handleUseServer}
      />

      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 sm:p-4 border-b border-border bg-card shrink-0">
        <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
          <Button variant="ghost" size="icon" className="shrink-0" onClick={() => router.push(`/workspace/${id}/documents`)}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <input
            className="text-lg sm:text-xl font-bold border-none outline-none focus:ring-0 w-full min-w-0 bg-transparent text-foreground placeholder:text-muted-foreground"
            value={title}
            placeholder="Untitled document"
            onChange={(e) => handleTitleChange(e.target.value)}
          />
        </div>
        <div className="flex items-center gap-2 sm:gap-3 shrink-0 self-end sm:self-auto">
          {otherEditors > 0 && (
            <span className="text-xs text-muted-foreground flex items-center gap-1 bg-muted px-2 py-1 rounded-lg">
              <Users className="h-3 w-3 text-accent" />
              {otherEditors} editing
            </span>
          )}
          <span className="text-xs text-muted-foreground hidden sm:inline">v{docVersion}</span>
          <span className={cn(
            'text-xs flex items-center gap-1',
            saveStatus === 'Conflict' ? 'text-amber-600 dark:text-amber-400' : 'text-muted-foreground'
          )}>
            {saveStatus === 'Saving...' && <Save className="h-3 w-3 animate-pulse" />}
            {saveStatus}
          </span>
          <Dialog
            open={isHistoryOpen}
            onOpenChange={(open) => {
              setIsHistoryOpen(open);
              if (open) fetchVersions();
            }}
          >
            <DialogTrigger className="inline-flex items-center justify-center gap-2 h-8 px-3 rounded-lg border border-border bg-background text-sm font-medium hover:bg-muted transition-colors">
              <History className="h-4 w-4" />
              <span className="hidden sm:inline">History</span>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px]">
              <DialogHeader>
                <DialogTitle>Version History</DialogTitle>
                <DialogDescription>View and restore previous versions of this document.</DialogDescription>
              </DialogHeader>
              <ScrollArea className="h-72">
                {versions.length === 0 ? (
                  <p className="text-sm text-muted-foreground p-4 text-center">No snapshots saved yet.</p>
                ) : (
                  <div className="flex flex-col gap-2">
                    {versions.map((v) => (
                      <div key={v._id} className="flex justify-between items-center p-3 border border-border rounded-lg">
                        <div className="flex flex-col">
                          <span className="text-sm font-medium">Version {v.version}</span>
                          <span className="text-xs text-muted-foreground">{new Date(v.createdAt).toLocaleString()}</span>
                        </div>
                        <Button variant="ghost" size="sm" onClick={() => handleRestore(v.content)}>
                          <RotateCcw className="h-4 w-4" />
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </ScrollArea>
            </DialogContent>
          </Dialog>
          <Button variant="outline" size="sm" onClick={handleExport}>
            <Download className="h-4 w-4 sm:mr-2" />
            <span className="hidden sm:inline">Export</span>
          </Button>
        </div>
      </header>

      <div className="flex items-center gap-0.5 px-3 sm:px-4 py-2 border-b border-border bg-muted/30 overflow-x-auto shrink-0">
        {toolbarBtn(editor.isActive('bold'), () => editor.chain().focus().toggleBold().run(), <Bold className="h-4 w-4" />, 'Bold')}
        {toolbarBtn(editor.isActive('italic'), () => editor.chain().focus().toggleItalic().run(), <Italic className="h-4 w-4" />, 'Italic')}
        {toolbarBtn(editor.isActive('heading', { level: 1 }), () => editor.chain().focus().toggleHeading({ level: 1 }).run(), <Heading1 className="h-4 w-4" />, 'Heading 1')}
        {toolbarBtn(editor.isActive('heading', { level: 2 }), () => editor.chain().focus().toggleHeading({ level: 2 }).run(), <Heading2 className="h-4 w-4" />, 'Heading 2')}
        {toolbarBtn(editor.isActive('bulletList'), () => editor.chain().focus().toggleBulletList().run(), <List className="h-4 w-4" />, 'Bullet list')}
        {toolbarBtn(editor.isActive('orderedList'), () => editor.chain().focus().toggleOrderedList().run(), <ListOrdered className="h-4 w-4" />, 'Numbered list')}
        {toolbarBtn(editor.isActive('blockquote'), () => editor.chain().focus().toggleBlockquote().run(), <Quote className="h-4 w-4" />, 'Quote')}
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto w-full">
        <div className="w-full max-w-4xl mx-auto px-4 sm:px-8 py-6 sm:py-8">
          <div className="document-editor-wrapper relative">
            <LiveCursors editor={editor} cursors={remoteCursors} currentUserId={user?._id} />
            <EditorContent editor={editor} className="document-editor w-full relative z-0" />
          </div>
        </div>
      </div>
    </div>
  );
}
