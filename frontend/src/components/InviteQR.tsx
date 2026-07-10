'use client';

import { QRCodeSVG } from 'qrcode.react';
import { Copy, QrCode } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';

interface InviteQRProps {
  inviteCode: string;
  workspaceName: string;
}

export function InviteQR({ inviteCode, workspaceName }: InviteQRProps) {
  const [open, setOpen] = useState(false);
  const joinPayload = `NEXORA:${inviteCode}`;

  const handleCopy = () => {
    navigator.clipboard.writeText(inviteCode);
    toast.success('Invite code copied!');
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger className="inline-flex items-center gap-2 px-3 py-2 rounded-xl border border-border bg-card text-sm font-medium text-foreground hover:bg-muted transition-colors">
        <QrCode className="w-4 h-4 text-accent" />
        <span className="hidden sm:inline">QR Join</span>
      </DialogTrigger>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>Join {workspaceName}</DialogTitle>
        </DialogHeader>
        <div className="flex flex-col items-center gap-4 py-4">
          <div className="p-4 bg-white rounded-2xl border border-border shadow-sm">
            <QRCodeSVG value={joinPayload} size={180} level="M" includeMargin />
          </div>
          <p className="text-xs text-muted-foreground text-center max-w-[240px]">
            Scan to get the invite code, then paste it on the dashboard to request access.
          </p>
          <div className="flex items-center gap-2 w-full">
            <code className="flex-1 text-center font-mono font-bold text-lg tracking-widest bg-muted px-3 py-2 rounded-xl">
              {inviteCode}
            </code>
            <button
              type="button"
              onClick={handleCopy}
              className="p-2.5 rounded-xl border border-border hover:bg-muted transition-colors"
              aria-label="Copy invite code"
            >
              <Copy className="w-4 h-4" />
            </button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
