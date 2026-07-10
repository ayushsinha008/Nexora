'use client';

import { useEffect, useState, useRef, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import api from '@/lib/axios';
import { useSocket } from '@/contexts/SocketContext';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { ScrollArea } from '@/components/ui/scroll-area';
import { ArrowLeft, Save, Download, History, RotateCcw } from 'lucide-react';
import { toast } from 'sonner';
import debounce from 'lodash/debounce';
import { use } from 'react';

export default function DocumentEditorPage({ params }: { params: Promise<{ id: string, docId: string }> }) {
  const resolvedParams = use(params);
  const { id, docId } = resolvedParams;
  const [title, setTitle] = useState('');
  const [loading, setLoading] = useState(true);
  const [saveStatus, setSaveStatus] = useState<'Saved' | 'Saving...' | 'Unsaved'>('Saved');
  const [versions, setVersions] = useState<any[]>([]);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const router = useRouter();
  const { socket, connected } = useSocket();
  const isLocalUpdate = useRef(false);

  const fetchVersions = async () => {
    try {
      const res = await api.get(`/documents/${docId}/snapshots`);
      setVersions(res.data);
    } catch (e) {
      toast.error('Failed to load version history');
    }
  };

  const handleRestore = async (content: string) => {
    isLocalUpdate.current = true;
    editor?.commands.setContent(content);
    setIsHistoryOpen(false);
    toast.success('Version restored in editor. Save to finalize.');
  };

  // Initialize Editor
  const editor = useEditor({
    extensions: [StarterKit],
    content: '',
    onUpdate: ({ editor }) => {
      // If the change came from the user typing
      const html = editor.getHTML();
      if (!isLocalUpdate.current) return;
      setSaveStatus('Unsaved');
      debouncedSave(html);
      
      if (socket && connected) {
        socket.emit('document:update', {
          documentId: docId,
          content: html,
        });
      }
    },
  });

  const debouncedSave = useCallback(
    debounce(async (content: string) => {
      setSaveStatus('Saving...');
      try {
        await api.put(`/documents/${docId}`, { content });
        setSaveStatus('Saved');
      } catch (error) {
        setSaveStatus('Unsaved');
        toast.error('Failed to save document');
      }
    }, 1000),
    [docId]
  );

  useEffect(() => {
    // Fetch initial document
    const fetchDoc = async () => {
      try {
        const res = await api.get(`/documents/${docId}`);
        setTitle(res.data.title);
        if (editor && res.data.content) {
          isLocalUpdate.current = false;
          editor.commands.setContent(res.data.content);
        }
      } catch (error) {
        toast.error('Failed to load document');
      } finally {
        setLoading(false);
      }
    };
    if (editor) {
      fetchDoc();
    }
  }, [docId, editor]);

  // Handle Socket events
  useEffect(() => {
    if (socket && connected && editor) {
      socket.emit('document:join', docId);

      const handleRemoteUpdate = (data: { documentId: string, content: string }) => {
        if (data.documentId === docId) {
          // Temporarily disable local update flag to avoid feedback loop
          isLocalUpdate.current = false;
          const { from, to } = editor.state.selection;
          editor.commands.setContent(data.content);
          // Try to restore cursor (imperfect in plain tiptap without Yjs, but okay for basic requirement)
          try {
             editor.commands.setTextSelection({ from, to });
          } catch(e) {}
        }
      };

      socket.on('document:updated', handleRemoteUpdate);

      return () => {
        socket.emit('document:leave', docId);
        socket.off('document:updated', handleRemoteUpdate);
      };
    }
  }, [socket, connected, docId, editor]);

  // Handle manual title update
  const handleTitleUpdate = async (newTitle: string) => {
    setTitle(newTitle);
    try {
      await api.put(`/documents/${docId}`, { title: newTitle });
    } catch (e) {
      toast.error('Failed to update title');
    }
  };

  const handleExport = async () => {
    try {
        const res = await api.get(`/export/document/${docId}`, { responseType: 'blob' });
        const url = window.URL.createObjectURL(new Blob([res.data]));
        const link = document.createElement('a');
        link.href = url;
        link.setAttribute('download', `${title.replace(/\s+/g, '_')}.md`);
        document.body.appendChild(link);
        link.click();
        link.remove();
    } catch(e) {
        toast.error('Failed to export document');
    }
  };

  if (loading) return <div className="p-8">Loading document...</div>;

  return (
    <div className="flex flex-col h-full bg-white">
      <header className="flex items-center justify-between p-4 border-b">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => router.push(`/workspace/${id}/documents`)}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <input
            className="text-xl font-bold border-none outline-none focus:ring-0 w-64 bg-transparent"
            value={title}
            onChange={(e) => handleTitleUpdate(e.target.value)}
          />
        </div>
        <div className="flex items-center gap-4">
          <span className="text-xs text-gray-500 flex items-center gap-1">
            {saveStatus === 'Saving...' && <Save className="h-3 w-3 animate-pulse" />}
            {saveStatus}
          </span>
          <Dialog open={isHistoryOpen} onOpenChange={(open) => {
            setIsHistoryOpen(open);
            if (open) fetchVersions();
          }}>
            {/* @ts-expect-error asChild is valid but missing in some versions */}
            <DialogTrigger asChild>
              <Button variant="outline" size="sm">
                <History className="mr-2 h-4 w-4" /> History
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px]">
              <DialogHeader>
                <DialogTitle>Version History</DialogTitle>
                <DialogDescription>
                  View and restore previous versions of this document.
                </DialogDescription>
              </DialogHeader>
              <ScrollArea className="h-72">
                {versions.length === 0 ? (
                  <p className="text-sm text-gray-500 p-4 text-center">No snapshots saved yet.</p>
                ) : (
                  <div className="flex flex-col gap-2">
                    {versions.map(v => (
                      <div key={v._id} className="flex justify-between items-center p-3 border rounded-md">
                        <div className="flex flex-col">
                          <span className="text-sm font-medium">Version {v.version}</span>
                          <span className="text-xs text-gray-500">{new Date(v.createdAt).toLocaleString()}</span>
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
            <Download className="mr-2 h-4 w-4" /> Export
          </Button>
        </div>
      </header>
      
      <div 
        className="flex-1 min-h-0 overflow-auto p-8 prose prose-slate max-w-4xl mx-auto focus:outline-none"
        onFocus={() => { isLocalUpdate.current = true; }}
        onClick={() => { isLocalUpdate.current = true; }}
        onInput={() => { isLocalUpdate.current = true; }}
      >
        <EditorContent editor={editor} className="min-h-[500px]" />
      </div>
    </div>
  );
}
