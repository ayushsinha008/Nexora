'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import api from '@/lib/axios';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { FileText, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { use } from 'react';

export default function DocumentsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [documents, setDocuments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  const router = useRouter();

  const fetchDocuments = async () => {
    try {
      const res = await api.get(`/documents/workspace/${id}`);
      setDocuments(res.data);
    } catch {
      toast.error('Failed to load documents');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDocuments();
  }, [id]);

  const handleCreateDocument = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;

    setIsCreating(true);
    try {
      const res = await api.post('/documents', { title: newTitle, workspaceId: id });
      toast.success('Document created');
      setIsCreateOpen(false);
      setNewTitle('');
      router.push(`/workspace/${id}/documents/${res.data._id}`);
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to create document');
    } finally {
      setIsCreating(false);
    }
  };

  const handleDeleteDocument = async (e: React.MouseEvent, docId: string) => {
    e.stopPropagation();
    if (!confirm('Are you sure you want to delete this document?')) return;
    try {
      await api.delete(`/documents/${docId}`);
      setDocuments(documents.filter((d) => d._id !== docId));
      toast.success('Document deleted');
    } catch {
      toast.error('Failed to delete document');
    }
  };

  return (
    <div className="p-4 sm:p-6 md:p-8 max-w-6xl mx-auto space-y-6 sm:space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">Documents</h1>
          <p className="text-muted-foreground mt-1.5">Collaborative notes and documentation.</p>
        </div>

        <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
          <DialogTrigger className="inline-flex items-center justify-center gap-2 h-9 px-4 rounded-lg bg-primary text-primary-foreground text-sm font-medium hover:opacity-90 transition-opacity">
            <Plus className="h-4 w-4" /> New Document
          </DialogTrigger>
          <DialogContent className="sm:max-w-[425px]">
            <DialogHeader>
              <DialogTitle>Create Document</DialogTitle>
              <DialogDescription>Start a new collaborative document in this workspace.</DialogDescription>
            </DialogHeader>
            <form onSubmit={handleCreateDocument}>
              <div className="grid gap-4 py-4">
                <div className="grid gap-2">
                  <Label htmlFor="title">Title</Label>
                  <Input
                    id="title"
                    placeholder="e.g. Q3 Roadmap"
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    required
                  />
                </div>
              </div>
              <DialogFooter>
                <Button type="submit" disabled={isCreating}>
                  {isCreating ? 'Creating...' : 'Create'}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {loading ? (
        <div className="text-center text-muted-foreground py-12">Loading documents...</div>
      ) : documents.length === 0 ? (
        <div className="flex flex-col items-center justify-center p-10 sm:p-16 text-center nexora-card border-dashed">
          <div className="w-14 h-14 sm:w-16 sm:h-16 bg-accent/10 rounded-2xl flex items-center justify-center mb-5">
            <FileText className="h-7 w-7 sm:h-8 sm:w-8 text-accent" />
          </div>
          <h3 className="text-lg sm:text-xl font-bold text-foreground">No documents yet</h3>
          <p className="text-muted-foreground mt-2 mb-6 max-w-sm mx-auto text-sm">
            Create your first document to start collaborating in real-time with your team.
          </p>
          <Button onClick={() => setIsCreateOpen(true)}>
            <Plus className="mr-2 h-4 w-4" /> Create Document
          </Button>
        </div>
      ) : (
        <div className="grid gap-4 sm:gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {documents.map((doc) => (
            <div
              key={doc._id}
              className="nexora-card p-0 cursor-pointer hover:border-accent/40 transition-all flex flex-col group overflow-hidden"
              onClick={() => router.push(`/workspace/${id}/documents/${doc._id}`)}
            >
              <div className="p-4 sm:p-5 pb-3">
                <div className="flex items-start gap-3">
                  <div className="p-2.5 bg-accent/10 rounded-xl text-accent shrink-0 group-hover:bg-accent group-hover:text-accent-foreground transition-colors">
                    <FileText className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-semibold text-foreground line-clamp-2 leading-snug">{doc.title}</h3>
                    <p className="text-xs text-muted-foreground mt-1">v{doc.version}</p>
                  </div>
                </div>
              </div>
              <div className="mt-auto px-4 sm:px-5 py-3 border-t border-border flex justify-between items-center text-xs text-muted-foreground">
                <span>Updated {new Date(doc.updatedAt).toLocaleDateString()}</span>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 text-muted-foreground hover:text-destructive hover:bg-destructive/10 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-all"
                  onClick={(e) => handleDeleteDocument(e, doc._id)}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
