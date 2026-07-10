'use client';

import { useEffect, useState, use, useMemo } from 'react';
import { useWorkspace } from '@/contexts/WorkspaceContext';
import api from '@/lib/axios';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { useRouter } from 'next/navigation';
import { Search, Plus, Circle, Clock, MessageSquare, Trash2, ChevronLeft, ChevronRight, PanelLeft } from 'lucide-react';
import { cn } from '@/lib/utils';

interface Event {
  _id: string;
  title: string;
  description?: string;
  startTime: string;
  endTime: string;
  createdBy?: { name: string; avatar?: string };
}

interface Task {
  _id: string;
  title: string;
  status: string;
  dueDate?: string;
}

const EVENT_STYLES = [
  { bg: 'bg-[#EAF3E6] dark:bg-emerald-950/40', line: 'bg-accent', border: 'border-emerald-200/60 dark:border-emerald-800/50' },
  { bg: 'bg-[#FFF2E0] dark:bg-amber-950/40', line: 'bg-amber-500', border: 'border-amber-200/60 dark:border-amber-800/50' },
  { bg: 'bg-[#EAE8F4] dark:bg-violet-950/40', line: 'bg-violet-500', border: 'border-violet-200/60 dark:border-violet-800/50' },
];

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
  const [showMobilePanel, setShowMobilePanel] = useState(false);
  const router = useRouter();

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [newEvent, setNewEvent] = useState({ title: '', date: '', startTime: '10:00', endTime: '11:00' });
  const [loading, setLoading] = useState(false);
  const [eventSearch, setEventSearch] = useState('');

  useEffect(() => {
    fetchData();
  }, [id]);

  const fetchData = async () => {
    try {
      const [eventsRes, tasksRes] = await Promise.all([
        api.get(`/events/workspace/${id}`),
        api.get(`/tasks/workspace/${id}`),
      ]);
      setEvents(eventsRes.data);
      setTasks(tasksRes.data.filter((t: Task) => t.status !== 'DONE').slice(0, 5));
    } catch {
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
        endTime,
      });
      setEvents([...events, res.data]);
      setIsCreateOpen(false);
      setNewEvent({ title: '', date: '', startTime: '10:00', endTime: '11:00' });
      toast.success('Event created');
    } catch {
      toast.error('Failed to create event');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteEvent = async (eventId: string, title: string) => {
    if (!confirm(`Delete "${title}"?`)) return;
    try {
      await api.delete(`/events/${eventId}`);
      setEvents((prev) => prev.filter((e) => e._id !== eventId));
      toast.success('Event deleted');
    } catch {
      toast.error('Failed to delete event');
    }
  };

  const goPrevMonth = () => setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1));
  const goNextMonth = () => setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1));

  const daysInMonth = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0).getDate();
  const firstDayOfMonth = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1).getDay();

  const days: (Date | null)[] = [];
  for (let i = 0; i < firstDayOfMonth; i++) days.push(null);
  for (let i = 1; i <= daysInMonth; i++) days.push(new Date(currentDate.getFullYear(), currentDate.getMonth(), i));

  const isToday = (date: Date) => {
    const todayDate = new Date();
    return (
      date.getDate() === todayDate.getDate() &&
      date.getMonth() === todayDate.getMonth() &&
      date.getFullYear() === todayDate.getFullYear()
    );
  };

  const hasEvent = (date: Date) =>
    events.some((e) => {
      const ed = new Date(e.startTime);
      return ed.getDate() === date.getDate() && ed.getMonth() === date.getMonth() && ed.getFullYear() === date.getFullYear();
    });

  const eventsByDate = useMemo(() => {
    const grouped: Record<string, Event[]> = {};
    events.forEach((e) => {
      const d = new Date(e.startTime);
      if (d.getMonth() === currentDate.getMonth() && d.getFullYear() === currentDate.getFullYear()) {
        const dateKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
        if (!grouped[dateKey]) grouped[dateKey] = [];
        grouped[dateKey].push(e);
      }
    });

    return Object.keys(grouped)
      .sort()
      .map((dateKey) => ({
        dateString: dateKey,
        date: new Date(
          parseInt(dateKey.split('-')[0]),
          parseInt(dateKey.split('-')[1]) - 1,
          parseInt(dateKey.split('-')[2])
        ),
        events: grouped[dateKey].sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime()),
      }));
  }, [events, currentDate]);

  const todayEvents = useMemo(() => {
    const todayStr = `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}-${String(new Date().getDate()).padStart(2, '0')}`;
    const todayGroup = eventsByDate.find((g) => g.dateString === todayStr);
    return todayGroup ? todayGroup.events : [];
  }, [eventsByDate]);

  const filteredEventsByDate = useMemo(() => {
    const q = eventSearch.trim().toLowerCase();
    if (!q) return eventsByDate;
    return eventsByDate
      .map((g) => ({
        ...g,
        events: g.events.filter(
          (e) =>
            e.title.toLowerCase().includes(q) ||
            (e.description && e.description.toLowerCase().includes(q))
        ),
      }))
      .filter((g) => g.events.length > 0);
  }, [eventsByDate, eventSearch]);

  const filteredTodayEvents = useMemo(() => {
    const q = eventSearch.trim().toLowerCase();
    if (!q) return todayEvents;
    return todayEvents.filter(
      (e) =>
        e.title.toLowerCase().includes(q) ||
        (e.description && e.description.toLowerCase().includes(q))
    );
  }, [todayEvents, eventSearch]);

  const formatMonthYear = (date: Date) => date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

  const sidebarContent = (compact = false) => (
    <>
      <div className={cn('flex justify-between items-center gap-2', compact ? 'p-4 pb-2' : 'p-6 lg:p-8 pb-4')}>
        <h2 className="text-xl lg:text-2xl font-bold tracking-tight text-foreground">Calendar</h2>
      </div>

      <div className={cn('px-4 sm:px-6 lg:px-8 pb-3', compact ? 'px-4' : '')}>
        <div className="relative">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
            value={eventSearch}
            onChange={(e) => setEventSearch(e.target.value)}
            placeholder="Search events..."
            className="w-full bg-muted/50 border border-border rounded-xl pl-9 pr-4 py-2.5 text-sm focus:ring-2 focus:ring-accent/20 outline-none text-foreground placeholder:text-muted-foreground"
          />
        </div>
      </div>

      <div className={cn('flex-1 overflow-y-auto overflow-x-hidden scrollbar-hide', compact ? 'px-4 pb-4' : 'px-6 lg:px-8 pb-8')}>
        <div className="mb-8">
          <div className="flex justify-between items-center mb-4">
            <span className="font-bold text-sm text-foreground">{formatMonthYear(currentDate)}</span>
            <div className="flex gap-2">
              <button type="button" onClick={goPrevMonth} className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors">
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button type="button" onClick={goNextMonth} className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors">
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-y-2 text-center text-[11px] mb-1">
            {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => (
              <div key={i} className="text-muted-foreground font-bold">
                {d}
              </div>
            ))}
            {days.map((d, i) => (
              <div key={i} className="flex flex-col items-center justify-start h-8">
                {d && (
                  <>
                    <div
                      className={cn(
                        'w-7 h-7 flex items-center justify-center rounded-full text-sm',
                        isToday(d) ? 'bg-destructive text-white font-bold' : 'text-foreground font-medium hover:bg-muted'
                      )}
                    >
                      {d.getDate()}
                    </div>
                    {hasEvent(d) && !isToday(d) && <div className="w-1 h-1 bg-accent rounded-full mt-0.5" />}
                  </>
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="mb-8">
          <h3 className="text-[13px] font-bold mb-3 text-foreground flex items-center gap-2">
            Events
            <span className="bg-muted text-muted-foreground px-2 py-0.5 rounded-full text-[10px] font-bold">{filteredTodayEvents.length}</span>
          </h3>
          <div className="space-y-3">
            {filteredTodayEvents.length === 0 && <p className="text-sm text-muted-foreground font-medium">No events today.</p>}
            {filteredTodayEvents.map((ev, i) => (
              <div key={ev._id} className="flex items-center gap-3 group">
                <div className="w-9 h-9 rounded-full bg-muted flex-shrink-0 overflow-hidden border border-border">
                  <img
                    src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${ev.createdBy?.name || i}`}
                    alt=""
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <h4 className="text-[13px] font-bold text-foreground truncate">{ev.title}</h4>
                  <p className="text-[11px] font-medium text-muted-foreground truncate">
                    {formatTime(ev.startTime)} - {formatTime(ev.endTime)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleDeleteEvent(ev._id, ev.title)}
                  className="p-1.5 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10 shrink-0"
                  aria-label="Delete event"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>

        <div>
          <h3 className="text-[13px] font-bold mb-3 text-foreground flex items-center gap-2">
            Tasks
            <span className="bg-muted text-muted-foreground px-2 py-0.5 rounded-full text-[10px] font-bold">{tasks.length}</span>
          </h3>
          <div className="space-y-3">
            {tasks.length === 0 && <p className="text-sm text-muted-foreground font-medium">No active tasks.</p>}
            {tasks.map((t) => (
              <button
                key={t._id}
                type="button"
                onClick={() => router.push(`/workspace/${id}/board?task=${t._id}`)}
                className="flex items-start gap-3 group w-full text-left"
              >
                <Circle className="w-[18px] h-[18px] stroke-[2.5] mt-0.5 text-muted-foreground group-hover:text-accent shrink-0" />
                <div className="min-w-0">
                  <h4 className="text-[13px] font-bold text-foreground leading-tight truncate">{t.title}</h4>
                  {t.dueDate && (
                    <p className="text-[11px] font-medium text-muted-foreground mt-1 flex items-center gap-1">
                      <Clock className="w-3 h-3" /> {new Date(t.dueDate).toLocaleDateString()}
                    </p>
                  )}
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>
    </>
  );

  if (!activeWorkspace) {
    return (
      <div className="flex flex-1 items-center justify-center p-8">
        <div className="w-8 h-8 border-2 border-accent border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="flex flex-col lg:flex-row flex-1 min-h-0 w-full bg-background overflow-hidden text-foreground font-sans">
      {/* Desktop sidebar */}
      <aside className="hidden lg:flex w-[260px] xl:w-[280px] bg-card h-full border-r border-border flex-col flex-shrink-0 relative z-20">
        {sidebarContent(false)}
        <div className="absolute bottom-6 right-6 z-30">
          <CreateEventFab isOpen={isCreateOpen} setIsOpen={setIsCreateOpen} loading={loading} newEvent={newEvent} setNewEvent={setNewEvent} onSubmit={handleCreateEvent} />
        </div>
      </aside>

      {/* Mobile collapsible panel */}
      {showMobilePanel && (
        <div className="lg:hidden border-b border-border bg-card max-h-[55vh] flex flex-col shrink-0 animate-fade-in">
          {sidebarContent(true)}
        </div>
      )}

      {/* Main agenda */}
      <div className="flex-1 flex flex-col min-h-0 bg-muted/30 dark:bg-background">
        {/* Mobile header */}
        <div className="lg:hidden flex items-center gap-2 px-3 py-3 border-b border-border bg-card shrink-0">
          <button type="button" onClick={goPrevMonth} className="p-2 rounded-xl hover:bg-muted text-muted-foreground">
            <ChevronLeft className="w-5 h-5" />
          </button>
          <h1 className="flex-1 text-center font-bold text-foreground text-base truncate">{formatMonthYear(currentDate)}</h1>
          <button type="button" onClick={goNextMonth} className="p-2 rounded-xl hover:bg-muted text-muted-foreground">
            <ChevronRight className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={() => setShowMobilePanel(!showMobilePanel)}
            className={cn('p-2 rounded-xl transition-colors', showMobilePanel ? 'bg-accent/15 text-accent' : 'hover:bg-muted text-muted-foreground')}
            aria-label="Toggle calendar panel"
          >
            <PanelLeft className="w-5 h-5" />
          </button>
        </div>

        {/* Desktop header */}
        <div className="hidden lg:flex px-8 xl:px-12 pt-8 xl:pt-12 pb-6 justify-between items-center sticky top-0 bg-muted/30 dark:bg-background/95 backdrop-blur-sm z-10 shrink-0">
          <h1 className="text-3xl xl:text-[44px] font-extrabold tracking-tight text-foreground leading-none">
            {formatMonthYear(currentDate)}
          </h1>
          <button
            type="button"
            onClick={() => {
              navigator.clipboard.writeText(window.location.href);
              toast.success('Calendar link copied!');
            }}
            className="px-6 py-2.5 bg-primary text-primary-foreground rounded-full font-bold text-sm hover:opacity-90 transition-opacity"
          >
            Share
          </button>
        </div>

        {/* Agenda list */}
        <div className="flex-1 overflow-y-auto px-3 sm:px-6 lg:px-12 pb-24 lg:pb-16 pt-2 space-y-8 lg:space-y-12">
          {filteredEventsByDate.length === 0 && (
            <div className="text-center py-20 lg:py-32 text-muted-foreground font-medium">
              {eventSearch.trim() ? 'No events match your search.' : `No events scheduled for ${formatMonthYear(currentDate)}.`}
            </div>
          )}

          {filteredEventsByDate.map((dayGroup, i) => (
            <div key={dayGroup.dateString} className="flex gap-4 sm:gap-8 lg:gap-10">
              <div className="w-12 sm:w-16 flex-shrink-0 flex flex-col items-center pt-3 sm:pt-4">
                <span className="text-2xl sm:text-[32px] font-extrabold text-foreground leading-none mb-1">
                  {String(dayGroup.date.getDate()).padStart(2, '0')}
                </span>
                <span className={cn('text-xs sm:text-[13px] font-bold', isToday(dayGroup.date) ? 'text-destructive' : 'text-muted-foreground')}>
                  {dayGroup.date.toLocaleDateString('en-US', { weekday: 'short' }).substring(0, 2)}
                </span>
              </div>

              <div className="flex-1 min-w-0 space-y-3 sm:space-y-4">
                {dayGroup.events.map((ev, j) => {
                  const style = EVENT_STYLES[(i + j) % EVENT_STYLES.length];
                  const isMeet = j % 2 === 0;

                  return (
                    <div
                      key={ev._id}
                      className={cn(
                        style.bg,
                        style.border,
                        'rounded-2xl sm:rounded-[28px] lg:rounded-[32px] p-4 sm:p-6 lg:p-7 relative overflow-hidden flex flex-col gap-4 border shadow-sm transition-all hover:shadow-md'
                      )}
                    >
                      <div className={cn('absolute left-0 top-0 bottom-0 w-1.5 sm:w-2.5', style.line)} />

                      <div className="pl-2 sm:pl-3 min-w-0">
                        <p className="text-xs sm:text-[13px] font-bold text-muted-foreground mb-1">
                          {formatTime(ev.startTime)} - {formatTime(ev.endTime)}
                        </p>
                        <h3 className="text-lg sm:text-xl font-extrabold text-foreground mb-0.5 truncate">{ev.title}</h3>
                        {ev.description && (
                          <p className="text-sm font-medium text-muted-foreground line-clamp-2">{ev.description}</p>
                        )}
                      </div>

                      <div className="flex items-center gap-2 sm:gap-3 pl-2 sm:pl-3 flex-wrap">
                        <button
                          type="button"
                          onClick={() => handleDeleteEvent(ev._id, ev.title)}
                          className="flex items-center justify-center w-10 h-10 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl bg-card/80 border border-border hover:bg-destructive/10 hover:border-destructive/30 hover:text-destructive text-muted-foreground transition-colors"
                          aria-label="Delete event"
                        >
                          <Trash2 className="w-5 h-5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => router.push(`/workspace/${id}/messenger`)}
                          className="flex items-center justify-center w-10 h-10 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl bg-card/80 border border-border hover:bg-card transition-colors"
                          aria-label="Open messenger"
                        >
                          <MessageSquare className={cn('w-5 h-5', isMeet ? 'text-blue-500' : 'text-purple-500')} />
                        </button>
                        <div className="flex -space-x-2 sm:-space-x-3 ml-auto sm:ml-0">
                          {activeWorkspace?.members?.slice(0, 3).map((member: any) =>
                            member.user.avatar ? (
                              <img
                                key={member.user._id}
                                src={member.user.avatar}
                                className="w-9 h-9 sm:w-12 sm:h-12 rounded-full border-2 sm:border-[3px] border-card bg-muted object-cover shadow-sm"
                                alt={member.user.name}
                                title={member.user.name}
                              />
                            ) : (
                              <div
                                key={member.user._id}
                                className="w-9 h-9 sm:w-12 sm:h-12 rounded-full border-2 sm:border-[3px] border-card bg-muted text-foreground flex items-center justify-center font-bold text-xs sm:text-sm shadow-sm"
                                title={member.user.name}
                              >
                                {member.user.name.charAt(0)}
                              </div>
                            )
                          )}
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

      {/* Mobile FAB */}
      <div className="lg:hidden fixed bottom-[calc(4.5rem+env(safe-area-inset-bottom))] right-4 z-30">
        <CreateEventFab isOpen={isCreateOpen} setIsOpen={setIsCreateOpen} loading={loading} newEvent={newEvent} setNewEvent={setNewEvent} onSubmit={handleCreateEvent} />
      </div>
    </div>
  );
}

function CreateEventFab({
  isOpen,
  setIsOpen,
  loading,
  newEvent,
  setNewEvent,
  onSubmit,
}: {
  isOpen: boolean;
  setIsOpen: (v: boolean) => void;
  loading: boolean;
  newEvent: { title: string; date: string; startTime: string; endTime: string };
  setNewEvent: (v: { title: string; date: string; startTime: string; endTime: string }) => void;
  onSubmit: (e: React.FormEvent) => void;
}) {
  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger className="w-12 h-12 sm:w-14 sm:h-14 bg-primary text-primary-foreground rounded-full flex items-center justify-center shadow-xl hover:opacity-90 hover:scale-105 transition-all active:scale-95">
        <Plus className="w-6 h-6 stroke-[3]" />
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Create Event</DialogTitle>
        </DialogHeader>
        <form onSubmit={onSubmit} className="space-y-4 py-2">
          <div className="space-y-2">
            <Label>Event Title</Label>
            <Input value={newEvent.title} onChange={(e) => setNewEvent({ ...newEvent, title: e.target.value })} required />
          </div>
          <div className="space-y-2">
            <Label>Date</Label>
            <Input type="date" value={newEvent.date} onChange={(e) => setNewEvent({ ...newEvent, date: e.target.value })} required />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Start</Label>
              <Input type="time" value={newEvent.startTime} onChange={(e) => setNewEvent({ ...newEvent, startTime: e.target.value })} required />
            </div>
            <div className="space-y-2">
              <Label>End</Label>
              <Input type="time" value={newEvent.endTime} onChange={(e) => setNewEvent({ ...newEvent, endTime: e.target.value })} required />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setIsOpen(false)} className="px-4 py-2 text-muted-foreground hover:bg-muted rounded-lg text-sm font-medium">
              Cancel
            </button>
            <button type="submit" disabled={loading} className="px-5 py-2 bg-primary text-primary-foreground rounded-lg text-sm font-bold disabled:opacity-50">
              {loading ? 'Creating...' : 'Create'}
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
