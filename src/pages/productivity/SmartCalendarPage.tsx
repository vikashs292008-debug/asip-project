import React, { useState, useEffect } from 'react';
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Download,
  Clock,
  MapPin,
  Users,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { demoStore } from '../../services/demoStore';
import { Button } from '../../components/common/Button';
import { Badge } from '../../components/common/Badge';
import { useToast } from '../../context/ToastContext';

interface CalendarEventItem {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD
  time: string;
  type: 'mentorship' | 'task' | 'event' | 'deadline';
  location?: string;
}

export const SmartCalendarPage: React.FC = () => {
  const { user } = useAuth();
  const toast = useToast();
  const currentUid = user?.id || '20000000-0000-0000-0000-000000000001';

  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDayStr, setSelectedDayStr] = useState(
    new Date().toISOString().split('T')[0]
  );
  const [eventsList, setEventsList] = useState<CalendarEventItem[]>([]);

  useEffect(() => {
    // Gather events from tasks, events, and mentorship sessions
    const tasks = demoStore.getTasks(currentUid);
    const collegeEvents = (demoStore as any).getEvents ? (demoStore as any).getEvents() : [];
    const sessions = (demoStore as any).getMentorshipSessions
      ? (demoStore as any).getMentorshipSessions(currentUid)
      : [];

    const items: CalendarEventItem[] = [];

    // Tasks with due dates
    tasks.forEach((t) => {
      if (t.due_date) {
        items.push({
          id: 'task-' + t.id,
          title: `Due: ${t.title}`,
          date: t.due_date,
          time: '11:59 PM',
          type: 'task',
          location: 'Atria Portal / GitHub',
        });
      }
    });

    // College events (using real starts_at timestamp)
    collegeEvents.forEach((e: any) => {
      const iso = e.starts_at || e.date;
      const d = iso ? iso.split('T')[0] : selectedDayStr;
      items.push({
        id: 'event-' + e.id,
        title: e.title,
        date: d,
        time: e.starts_at
          ? new Date(e.starts_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
          : e.time || '10:00 AM',
        type: 'event',
        location: e.location || 'Atria Campus / Virtual',
      });
    });

    // Confirmed Mentorship Sessions
    sessions.forEach((s: any) => {
      const d = s.start_at ? s.start_at.split('T')[0] : selectedDayStr;
      items.push({
        id: 'session-' + s.id,
        title: `Session: ${s.title}`,
        date: d,
        time: s.start_at ? new Date(s.start_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'TBD',
        type: 'mentorship',
        location: s.meeting_url || s.meeting_method || '1:1 Room',
      });
    });

    setEventsList(items);
  }, [currentUid]);

  // Calendar matrix math
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
  ];

  const firstDayIndex = new Date(year, month, 1).getDay();
  const totalDaysInMonth = new Date(year, month + 1, 0).getDate();

  const handlePrevMonth = () => {
    setCurrentDate(new Date(year, month - 1, 1));
  };

  const handleNextMonth = () => {
    setCurrentDate(new Date(year, month + 1, 1));
  };

  // Export iCalendar (.ics)
  const handleExportICS = () => {
    let icsContent = "BEGIN:VCALENDAR\nVERSION:2.0\nPRODID:-//Atria Institute of Technology//DreamConnect//EN\n";
    eventsList.forEach((ev) => {
      const dateClean = ev.date.replace(/-/g, '');
      icsContent += `BEGIN:VEVENT\nSUMMARY:${ev.title}\nDTSTART:${dateClean}T090000Z\nDTEND:${dateClean}T100000Z\nLOCATION:${ev.location || 'Atria Institute'}\nEND:VEVENT\n`;
    });
    icsContent += "END:VCALENDAR";

    const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `atria-career-calendar-${year}-${month + 1}.ics`;
    link.click();
    URL.revokeObjectURL(url);
    toast.success('Calendar exported! You can import this into Google Calendar or Apple iCal.');
  };

  const selectedDayEvents = eventsList.filter((ev) => ev.date === selectedDayStr);

  return (
    <div className="min-h-screen bg-[#050505] text-[#F5F5F5] py-8 selection:bg-[#C7FF4A] selection:text-[#050505]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header Banner */}
        <div className="bg-[#0C0C0C] rounded-2xl p-6 sm:p-8 text-white border border-[#262626] shadow-2xl mb-8 relative overflow-hidden font-mono">
          <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-[#C7FF4A]/30 to-transparent" />
          <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <span className="px-2.5 py-0.5 rounded-full text-xs font-mono font-bold bg-[#141414] text-[#C7FF4A] border border-[#262626]">
                  TECH VORTEX Scheduling Desk
                </span>
                <span className="text-xs text-[#A1A1AA] font-mono">Atria Institute of Technology</span>
              </div>
              <h1 className="text-3xl font-extrabold tracking-tight text-white flex items-center gap-3">
                <CalendarIcon className="w-7 h-7 text-[#C7FF4A]" />
                Career &amp; Mentorship Calendar
              </h1>
              <p className="mt-1 text-[#A1A1AA] text-sm max-w-xl font-sans">
                Unified schedule across alumni mock interviews, assignment deadlines, hackathons, and placement drives.
              </p>
            </div>

            <button
              onClick={handleExportICS}
              className="flex items-center gap-2 px-5 py-3 rounded-xl bg-[#C7FF4A] text-[#050505] hover:bg-[#b5f530] font-bold text-xs font-mono shadow-md transition-all transform hover:scale-[1.02] active:scale-[0.98] w-fit"
            >
              <Download className="w-4 h-4" />
              Export to Google / Apple iCal
            </button>
          </div>
        </div>

        {/* Main Grid: Monthly Calendar + Day agenda */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Calendar Grid (8 cols) */}
          <div className="lg:col-span-8 bg-[#0C0C0C] border border-[#262626] rounded-2xl p-6 shadow-2xl font-mono">
            {/* Month Navigation */}
            <div className="flex items-center justify-between mb-6 pb-4 border-b border-[#262626]">
              <h2 className="text-xl font-bold text-white tracking-tight">
                {monthNames[month]} {year}
              </h2>
              <div className="flex items-center gap-2">
                <button
                  onClick={handlePrevMonth}
                  className="p-2 rounded-xl border border-[#262626] bg-[#141414] hover:bg-[#1f1f1f] text-[#A1A1AA] hover:text-white transition-colors"
                >
                  <ChevronLeft className="w-5 h-5 text-[#C7FF4A]" />
                </button>
                <button
                  onClick={handleNextMonth}
                  className="p-2 rounded-xl border border-[#262626] bg-[#141414] hover:bg-[#1f1f1f] text-[#A1A1AA] hover:text-white transition-colors"
                >
                  <ChevronRight className="w-5 h-5 text-[#C7FF4A]" />
                </button>
              </div>
            </div>

            {/* Days of week */}
            <div className="grid grid-cols-7 gap-2 mb-3 text-center text-xs font-bold text-[#71717A] uppercase">
              <span>Sun</span>
              <span>Mon</span>
              <span>Tue</span>
              <span>Wed</span>
              <span>Thu</span>
              <span>Fri</span>
              <span>Sat</span>
            </div>

            {/* Days matrix */}
            <div className="grid grid-cols-7 gap-2">
              {/* Blank padding cells */}
              {Array.from({ length: firstDayIndex }).map((_, i) => (
                <div key={`empty-${i}`} className="h-20 sm:h-24 rounded-xl bg-[#080808]/50 border border-[#1a1a1a]" />
              ))}

              {/* Day cells */}
              {Array.from({ length: totalDaysInMonth }).map((_, i) => {
                const dayNum = i + 1;
                const formattedDay = dayNum < 10 ? `0${dayNum}` : `${dayNum}`;
                const formattedMonth = month + 1 < 10 ? `0${month + 1}` : `${month + 1}`;
                const dayStr = `${year}-${formattedMonth}-${formattedDay}`;

                const dayEvents = eventsList.filter((e) => e.date === dayStr);
                const isSelected = selectedDayStr === dayStr;
                const isToday = new Date().toISOString().split('T')[0] === dayStr;

                return (
                  <div
                    key={dayStr}
                    onClick={() => setSelectedDayStr(dayStr)}
                    className={`h-20 sm:h-24 p-2 rounded-xl border transition-all cursor-pointer flex flex-col justify-between ${
                      isSelected
                        ? 'border-[#C7FF4A] bg-[#141414] shadow-md ring-1 ring-[#C7FF4A]/50'
                        : isToday
                        ? 'border-[#262626] bg-[#141414]'
                        : 'border-[#1f1f1f] bg-[#0A0A0A] hover:border-[#262626] hover:bg-[#141414]/50'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span
                        className={`text-xs font-bold ${
                          isToday
                            ? 'w-6 h-6 rounded-full bg-[#C7FF4A] text-[#050505] flex items-center justify-center font-bold'
                            : 'text-[#A1A1AA]'
                        }`}
                      >
                        {dayNum}
                      </span>
                      {dayEvents.length > 0 && (
                        <span className="text-[10px] font-semibold text-[#C7FF4A]">
                          {dayEvents.length}
                        </span>
                      )}
                    </div>

                    {/* Tiny Event Pills */}
                    <div className="space-y-1 overflow-hidden">
                      {dayEvents.slice(0, 2).map((ev) => (
                        <div
                          key={ev.id}
                          className="text-[9px] truncate px-1.5 py-0.5 rounded bg-[#141414] border border-[#262626] text-[#C7FF4A] font-medium"
                        >
                          {ev.title}
                        </div>
                      ))}
                      {dayEvents.length > 2 && (
                        <div className="text-[9px] text-[#71717A]">+{dayEvents.length - 2} more</div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Selected Day Agenda (4 cols) */}
          <div className="lg:col-span-4 bg-[#0C0C0C] border border-[#262626] rounded-2xl p-6 shadow-2xl flex flex-col justify-between font-mono">
            <div>
              <div className="border-b border-[#262626] pb-3 mb-4">
                <span className="text-xs font-semibold text-[#C7FF4A]">Selected Date</span>
                <h3 className="text-lg font-bold text-white mt-0.5">
                  {selectedDayStr}
                </h3>
              </div>

              <div className="space-y-3">
                {selectedDayEvents.length === 0 ? (
                  <div className="text-center py-12 text-[#71717A]">
                    <CheckCircle2 className="w-10 h-10 mx-auto mb-2 text-[#262626]" />
                    <p className="text-xs text-[#A1A1AA] font-sans">No scheduled sessions or task deadlines on this day.</p>
                  </div>
                ) : (
                  selectedDayEvents.map((ev) => (
                    <div
                      key={ev.id}
                      className="p-3.5 rounded-xl border border-[#262626] bg-[#141414]"
                    >
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="text-xs font-semibold text-[#C7FF4A] flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5" />
                          {ev.time}
                        </span>
                        <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded bg-[#0C0C0C] border border-[#262626] text-[#A1A1AA]">
                          {ev.type}
                        </span>
                      </div>
                      <h4 className="text-sm font-bold text-white font-sans">{ev.title}</h4>
                      {ev.location && (
                        <div className="flex items-center gap-1 text-xs text-[#A1A1AA] mt-1.5">
                          <MapPin className="w-3.5 h-3.5 text-[#C7FF4A]" />
                          <span>{ev.location}</span>
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-[#262626] text-xs text-[#A1A1AA] flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#C7FF4A] flex-shrink-0" />
              <span>Synced with Atria Institute Mentorship Desk</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
