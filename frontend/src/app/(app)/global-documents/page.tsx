'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useWorkspace } from '@/contexts/WorkspaceContext';
import { FileText } from 'lucide-react';
import Link from 'next/link';

export default function GlobalDocumentsPage() {
  const router = useRouter();
  const { activeWorkspace, workspaces } = useWorkspace();
  const targetId = activeWorkspace?._id || workspaces[0]?._id;

  useEffect(() => {
    if (targetId) {
      router.replace(`/workspace/${targetId}/documents`);
    }
  }, [targetId, router]);

  if (targetId) {
    return (
      <div className="flex flex-1 items-center justify-center p-8">
        <div className="w-8 h-8 border-2 border-accent border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center flex-1 text-center p-8">
      <div className="w-16 h-16 bg-accent/10 rounded-full flex items-center justify-center mb-4">
        <FileText className="w-8 h-8 text-accent" />
      </div>
      <h2 className="text-xl sm:text-2xl font-bold text-foreground mb-2">Documents are project-specific</h2>
      <p className="text-muted-foreground max-w-md text-sm mb-6">
        Select or create a project first, then open Documents from the project workspace.
      </p>
      <Link href="/dashboard" className="text-sm font-medium text-accent hover:underline">
        Go to Dashboard
      </Link>
    </div>
  );
}
