'use client';

import { Activity, CheckCircle2, AlertTriangle, Users, UserPlus } from 'lucide-react';

interface TeamPulseProps {
  pulse: {
    completedToday: number;
    overdue: number;
    activeTasks: number;
    memberCount: number;
    pendingJoinRequests: number;
  };
  onlineCount?: number;
}

export function TeamPulse({ pulse, onlineCount = 0 }: TeamPulseProps) {
  const items = [
    { label: 'Done today', value: pulse.completedToday, icon: CheckCircle2, color: 'text-accent', bg: 'bg-accent/10' },
    { label: 'Overdue', value: pulse.overdue, icon: AlertTriangle, color: 'text-destructive', bg: 'bg-destructive/10' },
    { label: 'Active tasks', value: pulse.activeTasks, icon: Activity, color: 'text-blue-500', bg: 'bg-blue-500/10' },
    { label: 'Members', value: pulse.memberCount, icon: Users, color: 'text-purple-500', bg: 'bg-purple-500/10' },
    { label: 'Join requests', value: pulse.pendingJoinRequests, icon: UserPlus, color: 'text-amber-500', bg: 'bg-amber-500/10' },
    ...(onlineCount > 0 ? [{ label: 'Online now', value: onlineCount, icon: Users, color: 'text-accent', bg: 'bg-accent/10' }] : []),
  ];

  return (
    <div className="nexora-card p-4 sm:p-5">
      <div className="flex items-center gap-2 mb-4">
        <div className="w-2 h-2 rounded-full bg-accent animate-pulse" />
        <h2 className="font-semibold text-foreground text-sm sm:text-base">Team Pulse</h2>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {items.map((item) => (
          <div key={item.label} className="flex items-center gap-3 p-3 rounded-xl bg-muted/30 border border-border/50">
            <div className={`w-9 h-9 rounded-lg ${item.bg} flex items-center justify-center shrink-0`}>
              <item.icon className={`w-4 h-4 ${item.color}`} />
            </div>
            <div className="min-w-0">
              <p className="text-lg font-bold text-foreground leading-none">{item.value}</p>
              <p className="text-[10px] sm:text-xs text-muted-foreground truncate mt-0.5">{item.label}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
