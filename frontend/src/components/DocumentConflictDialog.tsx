'use client';

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { AlertTriangle } from 'lucide-react';

interface DocumentConflictDialogProps {
  open: boolean;
  serverVersion: number;
  onKeepMine: () => void;
  onUseServer: () => void;
}

export function DocumentConflictDialog({
  open,
  serverVersion,
  onKeepMine,
  onUseServer,
}: DocumentConflictDialogProps) {
  return (
    <Dialog open={open} onOpenChange={() => {}}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-amber-500" />
            Edit conflict detected
          </DialogTitle>
          <DialogDescription>
            Another teammate saved changes while you were editing (server version {serverVersion}).
            Choose which version to keep — Redis-backed optimistic locking prevented data loss.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter className="flex-col sm:flex-row gap-2">
          <Button variant="outline" onClick={onUseServer} className="w-full sm:w-auto">
            Use their version
          </Button>
          <Button onClick={onKeepMine} className="w-full sm:w-auto">
            Keep my version
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
