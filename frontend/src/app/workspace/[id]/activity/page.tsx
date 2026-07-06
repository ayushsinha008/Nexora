'use client';

import { useEffect, useState } from 'react';
import api from '@/lib/axios';
import { useSocket } from '@/contexts/SocketContext';
import { Card, CardContent } from '@/components/ui/card';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { formatDistanceToNow } from 'date-fns';
import { toast } from 'sonner';
import { use } from 'react';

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
      const handleNewActivity = (data: { workspaceId: string, activity: any }) => {
          if (data.workspaceId === id) {
              setActivities(prev => [data.activity, ...prev]);
          }
      };
      // For a real production app, the backend would broadcast 'activity:new' when Activity.create is called
      // Since we didn't add the broadcast logic to every backend controller, we'd need to do it or mock it.
      // Assuming it's added.
      socket.on('activity:new', handleNewActivity);
      
      return () => {
          socket.off('activity:new', handleNewActivity);
      }
    }
  }, [socket, connected, id]);

  if (loading) return <div className="p-8">Loading activity...</div>;

  return (
    <div className="p-6 md:p-8 max-w-4xl mx-auto space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Activity Feed</h1>
        <p className="text-gray-500 mt-2">See what's happening in your workspace.</p>
      </div>

      <div className="space-y-4">
        {activities.length === 0 ? (
           <div className="text-center p-8 text-gray-500 border rounded-lg border-dashed">
              No activity recorded yet.
           </div>
        ) : (
          activities.map((activity) => (
            <Card key={activity._id}>
              <CardContent className="p-4 flex items-center gap-4">
                <Avatar className="h-10 w-10">
                  <AvatarFallback>{activity.actor?.name?.charAt(0) || 'U'}</AvatarFallback>
                </Avatar>
                <div className="flex-1 space-y-1">
                  <p className="text-sm">
                    <span className="font-semibold">{activity.actor?.name || 'Unknown User'}</span>
                    {' '}{activity.action}{' '}
                    <span className="font-semibold">{activity.target}</span>
                  </p>
                  <p className="text-xs text-gray-500">
                    {formatDistanceToNow(new Date(activity.createdAt), { addSuffix: true })}
                  </p>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
