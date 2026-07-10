'use client';

import { useEffect, useState, use, useMemo } from 'react';
import { useWorkspace } from '@/contexts/WorkspaceContext';
import api from '@/lib/axios';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { useRouter } from 'next/navigation';
import { Search, Plus, Circle, Clock, MessageSquare } from 'lucide-react';

interface Event {
   _id: string;
   title: string;
   description?: string;
   startTime: string;
   endTime: string;
   createdBy?: { name: string, avatar?: string };
}

interface Task {
   _id: string;
   title: string;
   status: string;
   dueDate?: string;
}

const formatTime = (dateString: string) => {
    const d = new Date(dateString);
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
};

export default function CalendarPage({ params }: { params: Promise<{ id: string }> }) {
   const { activeWorkspace } = useWorkspace();
   const { id } = use(params);
   const [events, setEvents] = useState<Event[]>([]);
   const [tasks, setTasks] = useState<Task[]>([]);
   const [currentDate, setCurrentDate] = useState(new Date());
   const router = useRouter();

   const [isCreateOpen, setIsCreateOpen] = useState(false);
   const [newEvent, setNewEvent] = useState({ title: '', date: '', startTime: '10:00', endTime: '11:00' });
   const [loading, setLoading] = useState(false);

   useEffect(() => {
      fetchData();
   }, [id]);

   const fetchData = async () => {
      try {
         const [eventsRes, tasksRes] = await Promise.all([
            api.get(`/events/workspace/${id}`),
            api.get(`/tasks/workspace/${id}`)
         ]);
         setEvents(eventsRes.data);
         setTasks(tasksRes.data.filter((t: Task) => t.status !== 'DONE').slice(0, 5));
      } catch (error) {
         toast.error('Failed to load calendar data');
      }
   };

   const handleCreateEvent = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!newEvent.title.trim() || !newEvent.date) return;

      const [year, month, day] = newEvent.date.split('-');
      const [sh, sm] = newEvent.startTime.split(':');
      const [eh, em] = newEvent.endTime.split(':');
      
      const startTime = new Date(parseInt(year), parseInt(month) - 1, parseInt(day), parseInt(sh), parseInt(sm));
      const endTime = new Date(parseInt(year), parseInt(month) - 1, parseInt(day), parseInt(eh), parseInt(em));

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
         setNewEvent({ title: '', date: '', startTime: '10:00', endTime: '11:00' });
         toast.success('Event created');
      } catch (error) {
         toast.error('Failed to create event');
      } finally {
         setLoading(false);
      }
   };

   const daysInMonth = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0).getDate();
   const firstDayOfMonth = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1).getDay();
   
   const days = [];
   for (let i = 0; i < firstDayOfMonth; i++) days.push(null);
   for (let i = 1; i <= daysInMonth; i++) days.push(new Date(currentDate.getFullYear(), currentDate.getMonth(), i));

   const isToday = (date: Date) => {
      const todayDate = new Date();
      return date.getDate() === todayDate.getDate() && date.getMonth() === todayDate.getMonth() && date.getFullYear() === todayDate.getFullYear();
   };

   const hasEvent = (date: Date) => {
       return events.some(e => {
          const ed = new Date(e.startTime);
          return ed.getDate() === date.getDate() && ed.getMonth() === date.getMonth() && ed.getFullYear() === date.getFullYear();
       });
   };

   const eventsByDate = useMemo(() => {
       const grouped: Record<string, Event[]> = {};
       events.forEach(e => {
           const d = new Date(e.startTime);
           if (d.getMonth() === currentDate.getMonth() && d.getFullYear() === currentDate.getFullYear()) {
               const dateKey = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
               if (!grouped[dateKey]) grouped[dateKey] = [];
               grouped[dateKey].push(e);
           }
       });
       
       return Object.keys(grouped).sort().map(dateKey => ({
           dateString: dateKey,
           date: new Date(parseInt(dateKey.split('-')[0]), parseInt(dateKey.split('-')[1])-1, parseInt(dateKey.split('-')[2])),
           events: grouped[dateKey].sort((a,b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime())
       }));
   }, [events, currentDate]);

   const todayEvents = useMemo(() => {
       const todayStr = `${new Date().getFullYear()}-${String(new Date().getMonth()+1).padStart(2,'0')}-${String(new Date().getDate()).padStart(2,'0')}`;
       const todayGroup = eventsByDate.find(g => g.dateString === todayStr);
       return todayGroup ? todayGroup.events : [];
   }, [eventsByDate]);

   const formatMonthYear = (date: Date) => {
       return date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
   };

   if (!activeWorkspace) return <div className="p-8">Loading calendar...</div>;

   return (
       <div className="flex flex-1 min-h-0 h-full w-full bg-[#F5F5F0] overflow-hidden text-gray-900 font-sans">
           <style dangerouslySetInnerHTML={{__html: `.scrollbar-hide::-webkit-scrollbar { display: none; } .scrollbar-hide { -ms-overflow-style: none; scrollbar-width: none; }`}} />
           
           {/* LEFT SIDEBAR */}
           <div className="w-[320px] bg-white h-full border-r border-gray-200 flex flex-col flex-shrink-0 relative shadow-sm z-20">
               
               <div className="p-8 pb-4 flex justify-between items-center">
                   <h2 className="text-2xl font-bold tracking-tight">Calendar</h2>
                   <button className="w-10 h-10 flex items-center justify-center rounded-full hover:bg-gray-100 transition-colors">
                       <Search className="w-5 h-5 text-gray-600" />
                   </button>
               </div>

               <div className="flex-1 overflow-y-auto overflow-x-hidden scrollbar-hide px-8 pb-32">
                   {/* Mini Calendar */}
                   <div className="mb-10">
                       <div className="flex justify-between items-center mb-6">
                           <span className="font-bold text-sm">{formatMonthYear(currentDate)}</span>
                           <div className="flex gap-4">
                               <button onClick={() => setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1))} className="text-gray-400 hover:text-black font-bold text-lg leading-none">&lt;</button>
                               <button onClick={() => setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1))} className="text-gray-400 hover:text-black font-bold text-lg leading-none">&gt;</button>
                           </div>
                       </div>
                       
                       <div className="grid grid-cols-7 gap-y-3 text-center text-[11px] mb-2">
                           {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => (
                               <div key={i} className="text-gray-400 font-bold">{d}</div>
                           ))}
                           {days.map((d, i) => (
                               <div key={i} className="flex flex-col items-center justify-start h-8">
                                   {d && (
                                       <>
                                           <div className={`w-7 h-7 flex items-center justify-center rounded-full ${isToday(d) ? 'bg-[#FF3B30] text-white font-bold' : 'text-gray-800 font-medium'}`}>
                                               {d.getDate()}
                                           </div>
                                           {hasEvent(d) && !isToday(d) && <div className="w-1 h-1 bg-green-500 rounded-full mt-0.5"></div>}
                                       </>
                                   )}
                               </div>
                           ))}
                       </div>
                   </div>

                   {/* Today's Events */}
                   <div className="mb-10">
                       <h3 className="text-[13px] font-bold mb-4 text-gray-900 flex items-center gap-2">
                           Events <span className="bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full text-[10px] font-bold">{todayEvents.length}</span>
                       </h3>
                       <div className="space-y-4">
                           {todayEvents.length === 0 && <p className="text-sm text-gray-400 font-medium">No events today.</p>}
                           {todayEvents.map((ev, i) => (
                               <div key={ev._id} className="flex items-center gap-4 group cursor-pointer">
                                   <div className="w-10 h-10 rounded-full bg-gray-200 flex-shrink-0 overflow-hidden border border-gray-100 shadow-sm">
                                       <img src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${ev.createdBy?.name || i}`} alt="Avatar" className="w-full h-full object-cover" />
                                   </div>
                                   <div className="flex-1 min-w-0">
                                       <h4 className="text-[13px] font-bold text-gray-900 truncate group-hover:text-primary transition-colors">{ev.title}</h4>
                                       <p className="text-[11px] font-bold text-gray-400 truncate">{formatTime(ev.startTime)} - {formatTime(ev.endTime)}</p>
                                   </div>
                               </div>
                           ))}
                       </div>
                   </div>

                   {/* Tasks */}
                   <div>
                       <h3 className="text-[13px] font-bold mb-4 text-gray-900 flex items-center gap-2">
                           Tasks <span className="bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full text-[10px] font-bold">{tasks.length}</span>
                       </h3>
                       <div className="space-y-4">
                           {tasks.length === 0 && <p className="text-sm text-gray-400 font-medium">No active tasks.</p>}
                           {tasks.map(t => (
                               <div key={t._id} className="flex items-start gap-3 group cursor-pointer">
                                   <button className="mt-0.5 text-gray-300 group-hover:text-green-500 transition-colors">
                                       <Circle className="w-[18px] h-[18px] stroke-[2.5]" />
                                   </button>
                                   <div>
                                       <h4 className="text-[13px] font-bold text-gray-800 leading-tight group-hover:text-primary transition-colors">{t.title}</h4>
                                       {t.dueDate && <p className="text-[11px] font-bold text-gray-400 mt-1 flex items-center gap-1"><Clock className="w-3 h-3" /> {new Date(t.dueDate).toLocaleDateString()}</p>}
                                   </div>
                               </div>
                           ))}
                       </div>
                   </div>
               </div>

               {/* FAB */}
               <div className="absolute bottom-8 right-8 z-30">
                   <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
                     <DialogTrigger className="w-14 h-14 bg-black text-white rounded-full flex items-center justify-center shadow-xl hover:bg-gray-800 hover:scale-105 transition-all active:scale-95">
                         <Plus className="w-6 h-6 stroke-[3]" />
                     </DialogTrigger>
                     <DialogContent className="sm:max-w-[425px] font-sans">
                        <DialogHeader><DialogTitle>Create Event</DialogTitle></DialogHeader>
                        <form onSubmit={handleCreateEvent} className="space-y-4 py-4">
                           <div className="space-y-2">
                              <Label className="font-bold text-xs uppercase text-gray-500">Event Title</Label>
                              <Input value={newEvent.title} onChange={e => setNewEvent({ ...newEvent, title: e.target.value })} required className="bg-gray-50/50 border-gray-200" />
                           </div>
                           <div className="space-y-2">
                              <Label className="font-bold text-xs uppercase text-gray-500">Date</Label>
                              <Input type="date" value={newEvent.date} onChange={e => setNewEvent({ ...newEvent, date: e.target.value })} required className="bg-gray-50/50 border-gray-200" />
                           </div>
                           <div className="grid grid-cols-2 gap-4">
                               <div className="space-y-2">
                                  <Label className="font-bold text-xs uppercase text-gray-500">Start Time</Label>
                                  <Input type="time" value={newEvent.startTime} onChange={e => setNewEvent({ ...newEvent, startTime: e.target.value })} required className="bg-gray-50/50 border-gray-200" />
                               </div>
                               <div className="space-y-2">
                                  <Label className="font-bold text-xs uppercase text-gray-500">End Time</Label>
                                  <Input type="time" value={newEvent.endTime} onChange={e => setNewEvent({ ...newEvent, endTime: e.target.value })} required className="bg-gray-50/50 border-gray-200" />
                               </div>
                           </div>
                           <div className="flex justify-end gap-2 pt-4">
                              <button type="button" onClick={() => setIsCreateOpen(false)} className="px-5 py-2.5 text-gray-600 hover:bg-gray-100 rounded-full transition-colors font-bold text-sm">Cancel</button>
                              <button type="submit" disabled={loading} className="px-6 py-2.5 bg-black text-white rounded-full font-bold text-sm disabled:opacity-50 transition-opacity">
                                 {loading ? 'Creating...' : 'Create Event'}
                              </button>
                           </div>
                        </form>
                     </DialogContent>
                   </Dialog>
               </div>
           </div>

           {/* MAIN AGENDA VIEW */}
           <div className="flex-1 flex flex-col h-full bg-[#F5F5F0]">
               {/* Main Header */}
               <div className="px-12 pt-12 pb-8 flex justify-between items-center sticky top-0 bg-[#F5F5F0]/95 backdrop-blur-sm z-10">
                   <h1 className="text-[44px] font-extrabold tracking-tight text-gray-900 leading-none">
                       {formatMonthYear(currentDate)}
                   </h1>
                   <button onClick={() => { navigator.clipboard.writeText(window.location.href); toast.success('Calendar link copied to clipboard!'); }} className="px-8 py-3 bg-black text-white rounded-full font-bold text-sm hover:bg-gray-800 transition-colors shadow-sm">
                       Share
                   </button>
               </div>

               {/* Agenda List */}
               <div className="flex-1 overflow-y-auto px-12 pb-16 pt-2 space-y-12">
                   {eventsByDate.length === 0 && (
                       <div className="text-center py-32 text-gray-400 font-bold">
                           No events scheduled for {formatMonthYear(currentDate)}.
                       </div>
                   )}
                   
                   {eventsByDate.map((dayGroup, i) => (
                       <div key={dayGroup.dateString} className="flex gap-10 relative">
                           {/* Date Column */}
                           <div className="w-16 flex-shrink-0 flex flex-col items-center pt-4">
                               <span className="text-[32px] font-extrabold text-gray-900 leading-none mb-1">
                                   {String(dayGroup.date.getDate()).padStart(2, '0')}
                               </span>
                               <span className={`text-[13px] font-bold ${isToday(dayGroup.date) ? 'text-[#FF3B30]' : 'text-gray-400'}`}>
                                   {dayGroup.date.toLocaleDateString('en-US', { weekday: 'short' }).substring(0, 2)}
                               </span>
                           </div>

                           {/* Events Column */}
                           <div className="flex-1 space-y-4">
                               {dayGroup.events.map((ev, j) => {
                                   const isMeet = j % 2 === 0;
                                   const bgColors = ['bg-[#EAF3E6]', 'bg-[#FFF2E0]', 'bg-[#EAE8F4]', 'bg-white'];
                                   const lineColors = ['bg-[#68A168]', 'bg-[#FFB067]', 'bg-[#8979FF]', 'bg-gray-300'];
                                   const colorIdx = (i + j) % 3;
                                   
                                   return (
                                       <div key={ev._id} className={`${bgColors[colorIdx]} rounded-[32px] p-7 relative overflow-hidden flex flex-col sm:flex-row gap-6 justify-between items-start sm:items-center border border-gray-200/50 shadow-[0_2px_10px_rgba(0,0,0,0.02)] transition-transform hover:-translate-y-0.5 hover:shadow-md cursor-pointer`}>
                                           {/* Colored Line */}
                                           <div className={`absolute left-0 top-0 bottom-0 w-2.5 ${lineColors[colorIdx]}`}></div>
                                           
                                           <div className="flex-1 pl-2">
                                               <p className="text-[13px] font-bold text-gray-500 mb-2">{formatTime(ev.startTime)} - {formatTime(ev.endTime)}</p>
                                               <h3 className="text-xl font-extrabold text-gray-900 mb-1">{ev.title}</h3>
                                               {ev.description && <p className="text-sm font-medium text-gray-600 line-clamp-1">{ev.description}</p>}
                                           </div>

                                           <div className="flex items-center gap-6">
                                               {/* Messenger button */}
                                               <button onClick={(e) => { e.stopPropagation(); router.push(`/workspace/${id}/messenger`); }} className="flex items-center justify-center w-[52px] h-[52px] rounded-2xl bg-white/60 shadow-sm border border-white/50 hover:bg-white transition-colors cursor-pointer z-10 relative">
                                                   <MessageSquare className={`w-6 h-6 ${isMeet ? 'text-blue-500' : 'text-purple-500'}`} />
                                               </button>

                                               {/* Attendees (real workspace members) */}
                                               <div className="flex -space-x-3">
                                                   {activeWorkspace?.members?.slice(0, 3).map((member: any) => (
                                                       member.user.avatar ? (
                                                          <img key={member.user._id} src={member.user.avatar} className="w-12 h-12 rounded-full border-[3px] border-white bg-gray-100 shadow-sm object-cover" alt={member.user.name} title={member.user.name} />
                                                       ) : (
                                                          <div key={member.user._id} className="w-12 h-12 rounded-full border-[3px] border-white bg-gray-200 text-gray-600 flex items-center justify-center font-bold text-sm shadow-sm" title={member.user.name}>{member.user.name.charAt(0)}</div>
                                                       )
                                                   ))}
                                               </div>
                                           </div>
                                       </div>
                                   );
                               })}
                           </div>
                       </div>
                   ))}
               </div>
           </div>
       </div>
   );
}
