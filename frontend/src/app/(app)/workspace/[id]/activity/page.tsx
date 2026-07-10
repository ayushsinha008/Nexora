'use client';

import { useEffect, useState } from 'react';
import api from '@/lib/axios';
import { useSocket } from '@/contexts/SocketContext';
import { formatDistanceToNow } from 'date-fns';
import { toast } from 'sonner';
import { use } from 'react';
import { Activity } from 'lucide-react';

export default function ActivityPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [activities, setActivities] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const { socket, connected } = useSocket();

  useEffect(() => {
    const fetchActivity = async () => {
      try {
        const res = await api.get(`/activity/workspace/${id}`);
        setActivities(res.data);
      } catch (error) {
        toast.error('Failed to load activity');
      } finally {
        setLoading(false);
      }
    };
    fetchActivity();
  }, [id]);

  useEffect(() => {
    if (socket && connected) {
      const handleNewActivity = (data: { workspaceId: string; activity: any }) => {
        if (data.workspaceId === id) {
          setActivities((prev) => [data.activity, ...prev]);
        }
      };
      socket.on('activity:new', handleNewActivity);
      return () => {
        socket.off('activity:new', handleNewActivity);
      };
    }
  }, [socket, connected, id]);

  if (loading) {
    return (
      <div className="p-8 flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-accent border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="p-6 md:p-12 max-w-[900px] mx-auto w-full animate-fade-in">
      <div className="mb-10">
        <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-foreground">Activity Feed</h1>
        <p className="text-muted-foreground font-medium mt-2 text-[15px]">See what&apos;s happening in your workspace in real-time.</p>
      </div>

      <div className="relative before:absolute before:inset-0 before:ml-5 before:-translate-x-px before:h-full before:w-0.5 before:bg-gradient-to-b before:from-accent/40 before:via-accent/20 before:to-transparent space-y-8 pb-12">
        {activities.length === 0 ? (
          <div className="relative z-10 flex flex-col items-center justify-center p-12 text-muted-foreground nexora-card ml-12">
            <div className="w-16 h-16 bg-accent/15 rounded-2xl flex items-center justify-center mb-4 text-accent">
              <Activity className="h-8 w-8" />
            </div>
            <h3 className="text-[17px] font-bold text-foreground mb-1">No activity yet</h3>
            <p className="text-[14px] font-medium text-center">When things happen in this workspace, they&apos;ll show up here.</p>
          </div>
        ) : (
          activities.map((activity) => (
            <div key={activity._id} className="relative flex items-start gap-6 group">
              <div className="relative z-10 flex items-center justify-center w-10 h-10 rounded-full border-4 border-background bg-card group-hover:border-accent/30 group-hover:bg-accent/10 transition-all duration-300 shadow-sm mt-1 shrink-0 overflow-hidden">
                {activity.actor?.avatar ? (
                  <img src={activity.actor.avatar} className="w-full h-full rounded-full object-cover" alt={activity.actor?.name} />
                ) : (
                  <span className="text-[14px] font-extrabold text-accent">{activity.actor?.name?.charAt(0).toUpperCase() || 'U'}</span>
                )}
              </div>

              <div className="flex-1 nexora-card p-5 relative group-hover:border-accent/30">
                <div className="absolute top-5 -left-2 w-4 h-4 bg-card border-l border-b border-border group-hover:border-accent/30 rotate-45 transition-colors" />

                <div className="relative z-10">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2">
                    <span className="text-[15px] font-extrabold text-foreground">
                      {activity.actor?.name || 'Unknown User'}
                    </span>
                    <span className="text-[11px] uppercase font-bold text-muted-foreground bg-muted px-2.5 py-1 rounded-md shrink-0 border border-border">
                      {formatDistanceToNow(new Date(activity.createdAt), { addSuffix: true })}
                    </span>
                  </div>
                  <p className="text-[14px] text-muted-foreground font-medium">
                    {activity.action}{' '}
                    <span className="font-bold text-foreground px-1.5 py-0.5 bg-accent/15 text-accent rounded-md ml-1">{activity.target}</span>
                  </p>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
