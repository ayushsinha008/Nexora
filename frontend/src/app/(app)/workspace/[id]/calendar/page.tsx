'use client';

import { useEffect, useState, use } from 'react';
import { useWorkspace } from '@/contexts/WorkspaceContext';
import api from '@/lib/axios';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, Plus } from 'lucide-react';

interface Event {
  _id: string;
  title: string;
  description?: string;
  startTime: string;
  endTime: string;
}

export default function CalendarPage({ params }: { params: Promise<{ id: string }> }) {
  const { activeWorkspace } = useWorkspace();
  const { id } = use(params);
  const [events, setEvents] = useState<Event[]>([]);
  const [currentDate, setCurrentDate] = useState(new Date());
  
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [newEvent, setNewEvent] = useState({ title: '', date: '' });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchEvents();
  }, [id]);

  const fetchEvents = async () => {
    try {
      const res = await api.get(`/events/workspace/${id}`);
      setEvents(res.data);
    } catch (error) {
      toast.error('Failed to load events');
    }
  };

  const handleCreateEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEvent.title.trim() || !newEvent.date) return;

    const [year, month, day] = newEvent.date.split('-');
    const startTime = new Date(parseInt(year), parseInt(month) - 1, parseInt(day), 10, 0);
    const endTime = new Date(parseInt(year), parseInt(month) - 1, parseInt(day), 11, 0);

    setLoading(true);
    try {
      const res = await api.post('/events', {
        workspaceId: id,
        title: newEvent.title,
        startTime,
        endTime
      });
      setEvents([...events, res.data]);
      setIsCreateOpen(false);
      setNewEvent({ title: '', date: '' });
      toast.success('Event created');
    } catch (error) {
      toast.error('Failed to create event');
    } finally {
      setLoading(false);
    }
  };

  // Generate calendar grid
  const daysInMonth = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0).getDate();
  const firstDayOfMonth = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1).getDay();
  
  const days = [];
  for (let i = 0; i < firstDayOfMonth; i++) {
    days.push(null);
  }
  for (let i = 1; i <= daysInMonth; i++) {
    days.push(new Date(currentDate.getFullYear(), currentDate.getMonth(), i));
  }

  const prevMonth = () => setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1));
  const nextMonth = () => setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1));
  const today = () => setCurrentDate(new Date());

  const isToday = (date: Date) => {
    const todayDate = new Date();
    return date.getDate() === todayDate.getDate() &&
           date.getMonth() === todayDate.getMonth() &&
           date.getFullYear() === todayDate.getFullYear();
  };

  const getEventsForDate = (date: Date) => {
    return events.filter(e => {
      const eventDate = new Date(e.startTime);
      return eventDate.getDate() === date.getDate() &&
             eventDate.getMonth() === date.getMonth() &&
             eventDate.getFullYear() === date.getFullYear();
    });
  };

  if (!activeWorkspace) return <div className="p-8">Loading calendar...</div>;

  return (
    <div className="p-6 md:p-8 max-w-6xl mx-auto h-full flex flex-col space-y-6 animate-in fade-in duration-500">
      <div className="flex items-center justify-between shrink-0">
        <div>
          <h1 className="text-3xl font-bold tracking-tight flex items-center gap-2">
             <CalendarIcon className="h-8 w-8 text-primary" /> Calendar
          </h1>
          <p className="text-gray-500 mt-2">Manage deadlines, meetings, and events.</p>
        </div>
        
        <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
           {/* @ts-expect-error asChild missing */}
           <DialogTrigger asChild>
              <Button><Plus className="h-4 w-4 mr-2" /> New Event</Button>
           </DialogTrigger>
           <DialogContent>
              <DialogHeader><DialogTitle>Create Event</DialogTitle></DialogHeader>
              <form onSubmit={handleCreateEvent} className="space-y-4">
                 <div className="space-y-2">
                    <Label>Event Title</Label>
                    <Input value={newEvent.title} onChange={e => setNewEvent({...newEvent, title: e.target.value})} required />
                 </div>
                 <div className="space-y-2">
                    <Label>Date</Label>
                    <Input type="date" value={newEvent.date} onChange={e => setNewEvent({...newEvent, date: e.target.value})} required />
                 </div>
                 <div className="flex justify-end gap-2">
                    <Button type="button" variant="outline" onClick={() => setIsCreateOpen(false)}>Cancel</Button>
                    <Button type="submit" disabled={loading}>{loading ? 'Creating...' : 'Create'}</Button>
                 </div>
              </form>
           </DialogContent>
        </Dialog>
      </div>

      <Card className="flex-1 flex flex-col bg-card">
         <CardHeader className="flex flex-row items-center justify-between border-b shrink-0 py-4">
            <h2 className="text-xl font-bold">
               {currentDate.toLocaleString('default', { month: 'long', year: 'numeric' })}
            </h2>
            <div className="flex items-center gap-2">
               <Button variant="outline" size="sm" onClick={today}>Today</Button>
               <Button variant="outline" size="icon" onClick={prevMonth}><ChevronLeft className="h-4 w-4" /></Button>
               <Button variant="outline" size="icon" onClick={nextMonth}><ChevronRight className="h-4 w-4" /></Button>
            </div>
         </CardHeader>
         <CardContent className="p-0 flex-1 flex flex-col">
            <div className="grid grid-cols-7 border-b bg-slate-50 shrink-0">
               {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
                  <div key={day} className="py-2 text-center text-sm font-medium text-gray-500">{day}</div>
               ))}
            </div>
            <div className="flex-1 grid grid-cols-7 grid-rows-5 lg:grid-rows-auto">
               {days.map((date, i) => (
                  <div key={i} className={`min-h-[100px] border-r border-b p-2 transition-colors hover:bg-slate-50 ${!date ? 'bg-slate-50/50' : ''}`}>
                     {date && (
                        <>
                           <div className={`text-sm font-medium w-7 h-7 flex items-center justify-center rounded-full mb-1 ${isToday(date) ? 'bg-primary text-white' : 'text-gray-700'}`}>
                              {date.getDate()}
                           </div>
                           <div className="space-y-1 overflow-y-auto max-h-[80px]">
                              {getEventsForDate(date).map(e => (
                                 <div key={e._id} className="text-xs truncate bg-blue-100 text-blue-800 px-1.5 py-0.5 rounded cursor-pointer hover:bg-blue-200 transition-colors" title={e.title}>
                                    {e.title}
                                 </div>
                              ))}
                           </div>
                        </>
                     )}
                  </div>
               ))}
            </div>
         </CardContent>
      </Card>
    </div>
  );
}
