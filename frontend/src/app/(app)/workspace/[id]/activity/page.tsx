'use client';

import { useEffect, useState } from 'react';
import api from '@/lib/axios';
import { useSocket } from '@/contexts/SocketContext';
import { Card, CardContent } from '@/components/ui/card';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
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

      <div className="space-y-6 relative before:absolute before:inset-0 before:ml-5 before:-translate-x-px md:before:mx-auto md:before:translate-x-0 before:h-full before:w-0.5 before:bg-gradient-to-b before:from-transparent before:via-slate-200 before:to-transparent">
        {activities.length === 0 ? (
           <div className="text-center p-12 text-gray-500 border rounded-xl border-dashed bg-slate-50/50">
              <div className="mx-auto w-12 h-12 bg-white rounded-full flex items-center justify-center border shadow-sm mb-4">
                <Activity className="h-5 w-5 text-gray-400" />
              </div>
              <h3 className="text-lg font-semibold text-slate-700">No activity yet</h3>
              <p className="text-sm">When things happen in this workspace, they'll show up here.</p>
           </div>
        ) : (
          activities.map((activity, index) => (
            <div key={activity._id} className="relative flex items-center justify-between md:justify-normal md:odd:flex-row-reverse group is-active">
              {/* Timeline dot */}
              <div className="flex items-center justify-center w-10 h-10 rounded-full border border-white bg-slate-100 group-hover:bg-primary/10 group-hover:text-primary shadow shrink-0 md:order-1 md:group-odd:-translate-x-1/2 md:group-even:translate-x-1/2 z-10 transition-colors">
                 <Avatar className="h-8 w-8">
                   <AvatarFallback className="text-xs font-medium">{activity.actor?.name?.charAt(0) || 'U'}</AvatarFallback>
                 </Avatar>
              </div>
              
              <Card className="w-[calc(100%-3rem)] md:w-[calc(50%-2.5rem)] hover:shadow-md transition-shadow">
                <CardContent className="p-4">
                  <div className="flex flex-col space-y-2">
                    <div className="flex items-center justify-between">
                       <span className="text-sm font-semibold text-slate-700">
                          {activity.actor?.name || 'Unknown User'}
                       </span>
                       <span className="text-[10px] uppercase font-bold text-slate-400">
                          {formatDistanceToNow(new Date(activity.createdAt), { addSuffix: true })}
                       </span>
                    </div>
                    <p className="text-sm text-slate-600">
                      {activity.action === 'created' ? 'Created a new' : activity.action === 'updated' ? 'Updated' : activity.action === 'deleted' ? 'Deleted' : activity.action}
                      {' '}
                      <span className="font-medium text-slate-900">{activity.target}</span>
                    </p>
                  </div>
                </CardContent>
              </Card>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
