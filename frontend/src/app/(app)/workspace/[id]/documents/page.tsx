'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import api from '@/lib/axios';
import { useWorkspace } from '@/contexts/WorkspaceContext';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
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
    } catch (error) {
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
      setDocuments(documents.filter(d => d._id !== docId));
      toast.success('Document deleted');
    } catch (error) {
      toast.error('Failed to delete document');
    }
  };

  return (
    <div className="p-6 md:p-8 max-w-6xl mx-auto space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Documents</h1>
          <p className="text-gray-500 mt-2">Collaborative notes and documentation.</p>
        </div>
        
        <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
          {/* @ts-expect-error asChild is valid but missing in some versions */}
          <DialogTrigger asChild>
            <Button><Plus className="mr-2 h-4 w-4" /> New Document</Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[425px]">
            <DialogHeader>
              <DialogTitle>Create Document</DialogTitle>
              <DialogDescription>
                Start a new collaborative document in this workspace.
              </DialogDescription>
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
        <div className="text-center text-slate-500 py-12">Loading documents...</div>
      ) : documents.length === 0 ? (
        <div className="flex flex-col items-center justify-center p-16 text-center border rounded-xl bg-slate-50/50 border-dashed">
          <div className="w-16 h-16 bg-white shadow-sm border rounded-2xl flex items-center justify-center mb-6">
             <FileText className="h-8 w-8 text-primary" />
          </div>
          <h3 className="text-xl font-bold text-slate-800">No documents yet</h3>
          <p className="text-slate-500 mt-2 mb-6 max-w-sm mx-auto">
            Create your first document to start collaborating in real-time with your team.
          </p>
          <Button onClick={() => setIsCreateOpen(true)} className="rounded-full shadow-sm"><Plus className="mr-2 h-4 w-4" /> Create Document</Button>
        </div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {documents.map((doc) => (
            <Card 
              key={doc._id} 
              className="cursor-pointer hover:shadow-lg hover:border-primary/50 transition-all flex flex-col group"
              onClick={() => router.push(`/workspace/${id}/documents/${doc._id}`)}
            >
              <CardHeader className="pb-4">
                <CardTitle className="text-lg flex items-start gap-3 leading-snug">
                  <div className="p-2 bg-primary/10 rounded-lg text-primary shrink-0 group-hover:bg-primary group-hover:text-white transition-colors">
                     <FileText className="h-5 w-5" />
                  </div>
                  <span className="mt-1 line-clamp-2">{doc.title}</span>
                </CardTitle>
              </CardHeader>
              <CardFooter className="mt-auto pt-4 text-xs text-slate-500 border-t bg-slate-50/50 flex justify-between items-center rounded-b-xl">
                <div className="flex flex-col gap-1">
                  <span className="font-medium text-slate-700">v{doc.version}</span>
                  <span>Updated {new Date(doc.updatedAt).toLocaleDateString()}</span>
                </div>
                <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-400 hover:text-red-600 hover:bg-red-50 opacity-0 group-hover:opacity-100 transition-all" onClick={(e) => handleDeleteDocument(e, doc._id)}>
                  <Trash2 className="h-4 w-4" />
                </Button>
              </CardFooter>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
