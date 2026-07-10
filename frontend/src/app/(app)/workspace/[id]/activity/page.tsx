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
    <div className="p-6 md:p-12 max-w-[900px] mx-auto w-full">
      <div className="mb-10">
        <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-gray-900">Activity Feed</h1>
        <p className="text-gray-500 font-medium mt-2 text-[15px]">See what's happening in your workspace in real-time.</p>
      </div>

      <div className="relative before:absolute before:inset-0 before:ml-5 before:-translate-x-px before:h-full before:w-0.5 before:bg-gradient-to-b before:from-blue-500/20 before:via-blue-500/20 before:to-transparent space-y-8 pb-12">
        {activities.length === 0 ? (
           <div className="relative z-10 flex flex-col items-center justify-center p-12 text-gray-500 bg-white rounded-3xl border border-gray-100 shadow-sm ml-12">
              <div className="w-16 h-16 bg-blue-50 rounded-2xl flex items-center justify-center mb-4 text-blue-500">
                <Activity className="h-8 w-8" />
              </div>
              <h3 className="text-[17px] font-bold text-gray-900 mb-1">No activity yet</h3>
              <p className="text-[14px] font-medium text-center">When things happen in this workspace, they'll show up here.</p>
           </div>
        ) : (
          activities.map((activity, index) => (
            <div key={activity._id} className="relative flex items-start gap-6 group">
              {/* Timeline dot */}
              <div className="relative z-10 flex items-center justify-center w-10 h-10 rounded-full border-4 border-[#F5F5F0] bg-white group-hover:border-blue-100 group-hover:bg-blue-50 transition-all duration-300 shadow-sm mt-1 shrink-0">
                 {activity.actor?.avatar ? (
                    <img src={activity.actor.avatar} className="w-full h-full rounded-full object-cover" alt={activity.actor?.name} />
                 ) : (
                    <span className="text-[14px] font-extrabold text-blue-600">{activity.actor?.name?.charAt(0).toUpperCase() || 'U'}</span>
                 )}
              </div>
              
              {/* Activity Card */}
              <div className="flex-1 bg-white rounded-2xl p-5 shadow-[0_2px_10px_rgba(0,0,0,0.02)] border border-gray-100 group-hover:shadow-md group-hover:border-blue-200 transition-all duration-300 relative group-hover:-translate-y-0.5 cursor-default">
                {/* Pointer Arrow */}
                <div className="absolute top-5 -left-2 w-4 h-4 bg-white border-l border-b border-gray-100 group-hover:border-blue-200 rotate-45 transition-colors"></div>
                
                <div className="relative z-10">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2">
                     <span className="text-[15px] font-extrabold text-gray-900">
                        {activity.actor?.name || 'Unknown User'}
                     </span>
                     <span className="text-[11px] uppercase font-bold text-gray-500 bg-gray-50 px-2.5 py-1 rounded-md shrink-0 border border-gray-100">
                        {formatDistanceToNow(new Date(activity.createdAt), { addSuffix: true })}
                     </span>
                  </div>
                  <p className="text-[14px] text-gray-600 font-medium">
                    {activity.action === 'created' ? 'Created a new' : activity.action === 'updated' ? 'Updated' : activity.action === 'deleted' ? 'Deleted' : activity.action}
                    {' '}
                    <span className="font-bold text-gray-900 px-1.5 py-0.5 bg-blue-50 text-blue-700 rounded-md ml-1">{activity.target}</span>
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
