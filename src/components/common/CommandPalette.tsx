import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search,
  Users,
  Briefcase,
  Calendar,
  Compass,
  LayoutDashboard,
  ArrowRight,
  MessageSquare,
  Sparkles,
  MessagesSquare,
  Timer,
} from 'lucide-react';
import { demoStore } from '../../services/demoStore';
import { useAuth } from '../../context/AuthContext';

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({ isOpen, onClose }) => {
  const [query, setQuery] = useState('');
  const navigate = useNavigate();
  const { role } = useAuth();
  const state = demoStore.getState();

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const q = query.toLowerCase();

  const mentors = state.mentorProfiles
    .filter((m) => m.verification_status === 'approved')
    .map((mp) => {
      const p = state.profiles.find((prof) => prof.id === mp.profile_id);
      return {
        id: mp.profile_id,
        name: p?.full_name || '',
        company: mp.current_company,
        designation: mp.designation,
        skills: mp.skills,
      };
    })
    .filter(
      (m) =>
        q === '' ||
        m.name.toLowerCase().includes(q) ||
        m.company.toLowerCase().includes(q) ||
        m.skills.some((s) => s.toLowerCase().includes(q))
    )
    .slice(0, 4);

  const jobs = state.opportunities
    .filter((o) => o.moderation_status === 'approved')
    .filter(
      (o) =>
        q === '' ||
        o.title.toLowerCase().includes(q) ||
        o.company.toLowerCase().includes(q) ||
        o.required_skills.some((s) => s.toLowerCase().includes(q))
    )
    .slice(0, 3);

  const overviewPath =
    role === 'admin' ? '/admin/dashboard' : role === 'mentor' ? '/mentor/dashboard' : '/student/dashboard';

  const coreModules = [
    { label: 'ASIP Task 3 Prototype — Monthly Digest, Moderation & Resources', path: '/asip', icon: Sparkles, roles: ['student', 'mentor', 'admin'] },
    { label: 'Overview — Personalized Dashboard', path: overviewPath, icon: LayoutDashboard, roles: ['student', 'mentor', 'admin'] },
    { label: 'Find People — Peers, Mentors & Matches', path: '/find-people', icon: Users, roles: ['student', 'mentor', 'admin'] },
    { label: 'Mentorship Hub — Discovery, Booking & Sessions', path: '/mentorship', icon: Users, roles: ['student', 'mentor', 'admin'] },
    { label: 'Career Growth Hub — Growth Intelligence, Roadmap & Jobs', path: '/career', icon: Compass, roles: ['student', 'mentor', 'admin'] },
    { label: 'Professional Community — Discussions, Q&A & Stories', path: '/community', icon: MessagesSquare, roles: ['student', 'mentor', 'admin'] },
    { label: 'Collaboration & Events — Projects, Skill Exchange & Drives', path: '/collaboration', icon: Calendar, roles: ['student', 'mentor', 'admin'] },
    { label: 'Messages & Notifications — Communication Center', path: '/messages', icon: MessageSquare, roles: ['student', 'mentor', 'admin'] },
  ];

  const handleSelect = (path: string) => {
    navigate(path);
    onClose();
  };

  const instantActions = [
    {
      label: 'Open Atria Growth Intelligence Timeline',
      badge: 'Flagship',
      action: () => handleSelect('/career?tab=intelligence'),
      roles: ['student', 'admin'],
    },
    {
      label: 'Ask AI Career Copilot (Ctrl+J)',
      badge: 'Copilot',
      action: () => {
        onClose();
        window.dispatchEvent(new CustomEvent('alumniconnect:open-copilot'));
      },
      roles: ['student', 'mentor', 'admin'],
    },
    {
      label: 'Open Execution Studio (Tasks & Focus Sprint)',
      badge: 'Focus',
      action: () => handleSelect('/career?tab=execution'),
      roles: ['student'],
    },
    {
      label: 'Open DSA & System Design Placement Prep',
      badge: 'Prep',
      action: () => handleSelect('/career?tab=prep'),
      roles: ['student', 'mentor', 'admin'],
    },
    {
      label: 'Edit My Profile & Upload Avatar Photo',
      badge: 'Profile',
      action: () => handleSelect(role === 'mentor' ? '/mentor/profile' : '/student/profile'),
      roles: ['student', 'mentor', 'admin'],
    },
    {
      label: 'Connected Services & Account Settings',
      badge: 'Settings',
      action: () => handleSelect('/settings'),
      roles: ['student', 'mentor', 'admin'],
    },
  ].filter((a) => a.roles.includes(role) && (q === '' || a.label.toLowerCase().includes(q)));

  const pages = coreModules
    .filter((p) => p.roles.includes(role))
    .filter((p) => q === '' || p.label.toLowerCase().includes(q));

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-20 p-4" role="dialog" aria-modal="true" aria-label="Global Search">
      <div className="fixed inset-0 bg-black/75 backdrop-blur-sm" onClick={onClose} />

      <div className="relative w-full max-w-xl surface-panel rounded-2xl shadow-2xl overflow-hidden z-10 animate-fade-scale">
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-white/[0.08] surface-inset">
          <Search className="w-5 h-5 text-[#C7FF4A] shrink-0" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search DreamConnect modules, ASIP phases, mentors, opportunities..."
            className="w-full text-sm bg-transparent focus:outline-none placeholder-[#71717A]"
          />
          <kbd className="hidden sm:inline-block text-[10px] font-mono font-semibold text-[#A1A1AA] surface-panel rounded px-1.5 py-0.5">
            ESC
          </kbd>
        </div>

        <div className="max-h-96 overflow-y-auto p-2 space-y-3 divide-y divide-white/[0.06] text-xs">
          {instantActions.length > 0 && (
            <div className="space-y-1">
              <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-zinc-400 px-3 py-1 block">
                Quick Actions
              </span>
              {instantActions.map((act) => (
                <button
                  key={act.label}
                  onClick={act.action}
                  className="w-full flex items-center justify-between px-3 py-2 rounded-xl hover:bg-white/[0.05] transition-colors text-left cursor-pointer"
                >
                  <span className="font-semibold flex items-center gap-2">
                    <Sparkles className="w-3.5 h-3.5 text-[#C7FF4A]" />
                    <span>{act.label}</span>
                  </span>
                  <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-[#C7FF4A]/15 text-[#C7FF4A] border border-[#C7FF4A]/30">
                    {act.badge}
                  </span>
                </button>
              ))}
            </div>
          )}

          {pages.length > 0 && (
            <div className="pt-2 space-y-1">
              <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-zinc-400 px-3 py-1 block">
                Core Modules
              </span>
              {pages.map((page) => {
                const Icon = page.icon;
                return (
                  <button
                    key={page.path}
                    onClick={() => handleSelect(page.path)}
                    className="w-full flex items-center justify-between px-3 py-2 rounded-xl hover:bg-white/[0.05] transition-colors text-left cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5">
                      <Icon className="w-4 h-4 text-[#A1A1AA]" />
                      <span className="font-medium">{page.label}</span>
                    </div>
                    <ArrowRight className="w-3.5 h-3.5 text-[#71717A]" />
                  </button>
                );
              })}
            </div>
          )}

          {mentors.length > 0 && (
            <div className="pt-2 space-y-1">
              <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-zinc-400 px-3 py-1 block">
                Verified Alumni Mentors
              </span>
              {mentors.map((m) => (
                <button
                  key={m.id}
                  onClick={() => handleSelect(`/mentors/${m.id}`)}
                  className="w-full flex items-center justify-between px-3 py-2 rounded-xl hover:bg-white/[0.05] text-left transition-colors cursor-pointer"
                >
                  <div>
                    <span className="font-semibold">{m.name}</span>
                    <span className="text-[#A1A1AA] ml-1.5">
                      ({m.designation} @ {m.company})
                    </span>
                  </div>
                  <span className="text-[10px] text-[#C7FF4A] font-mono font-semibold bg-[#C7FF4A]/10 border border-[#C7FF4A]/30 px-2 py-0.5 rounded">
                    View →
                  </span>
                </button>
              ))}
            </div>
          )}

          {jobs.length > 0 && (
            <div className="pt-2 space-y-1">
              <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-zinc-400 px-3 py-1 block">
                Opportunities
              </span>
              {jobs.map((j) => (
                <button
                  key={j.id}
                  onClick={() => handleSelect('/career?tab=opportunities')}
                  className="w-full flex items-center justify-between px-3 py-2 rounded-xl hover:bg-white/[0.05] text-left transition-colors cursor-pointer"
                >
                  <span className="font-semibold flex items-center gap-2">
                    <Briefcase className="w-3.5 h-3.5 text-zinc-400" />
                    <span>{j.title} • {j.company}</span>
                  </span>
                  <span className="text-[10px] font-mono text-[#A1A1AA]">{j.opportunity_type}</span>
                </button>
              ))}
            </div>
          )}

          {pages.length === 0 && mentors.length === 0 && jobs.length === 0 && instantActions.length === 0 && (
            <div className="py-6 text-center text-[#A1A1AA] flex flex-col items-center gap-2">
              <Timer className="w-5 h-5 text-zinc-500" />
              <span>No matching results for "{query}". Try searching a skill, mentor, or module name.</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
