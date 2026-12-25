import React, { useState, useEffect, useMemo } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  Compass,
  MessagesSquare,
  Calendar,
  MessageSquare,
  GraduationCap,
  Bell,
  Settings,
  User,
  Search,
  PanelLeftClose,
  PanelLeftOpen,
  Menu,
  X,
  LogOut,
  CheckCheck,
  ChevronDown,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useCall } from '../../context/CallContext';
import { demoStore } from '../../services/demoStore';
import { CommandPalette } from '../common/CommandPalette';
import { ThemeToggle } from '../common/ThemeToggle';

interface NavItem {
  id: string;
  label: string;
  shortLabel: string;
  path: string;
  icon: React.ElementType;
  badge?: number;
  matchPrefixes: string[];
}

const STANDALONE_PATHS = ['/', '/landing', '/login', '/signup', '/forgot-password'];

const ROUTE_TITLES: Record<string, string> = {
  '/asip': 'ASIP Task 3 Prototype — Safeguarding Network',
  '/student/dashboard': 'Personalized Overview',
  '/mentor/dashboard': 'Mentor Overview',
  '/admin/dashboard': 'Institutional Overview',
  '/find-people': 'Find People & Smart Matches',
  '/mentorship': 'Intelligent Mentorship Hub',
  '/mentors': 'Intelligent Mentorship Hub',
  '/career': 'Career Growth Hub',
  '/community': 'Professional Community',
  '/collaboration': 'Collaboration & Events',
  '/messages': 'Communication Center',
  '/student/messages': 'Communication Center',
  '/mentor/messages': 'Communication Center',
  '/notifications': 'Notifications',
  '/settings': 'Account Settings & Privacy',
  '/student/profile': 'My Profile',
  '/mentor/profile': 'Mentor Profile',
  '/onboarding': 'Atria Growth Onboarding',
  '/analytics': 'Impact Analytics',
};

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, profile, role, authMode, signOut } = useAuth();
  const { notificationPermission, requestNotificationPermission } = useCall();
  const location = useLocation();
  const navigate = useNavigate();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isCommandOpen, setIsCommandOpen] = useState(false);
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [, setStoreTick] = useState(0);

  useEffect(() => demoStore.subscribe(() => setStoreTick((t) => t + 1)), []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsCommandOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
    setIsNotifOpen(false);
    setIsProfileOpen(false);
  }, [location.pathname, location.search]);

  const isStandalone = STANDALONE_PATHS.includes(location.pathname);
  const state = demoStore.getState();

  const unreadNotifications = state.notifications.filter(
    (n) => n.recipient_id === user?.id && !n.read_at
  );
  const pendingInvitations = user ? demoStore.getPendingInvitations(user.id) : [];

  const unreadMessagesCount = useMemo(() => {
    if (!user) return 0;
    const myConvIds = new Set(
      state.conversations
        .filter((c) => c.student_id === user.id || c.mentor_id === user.id)
        .map((c) => c.id)
    );
    return state.messages.filter(
      (m) => myConvIds.has(m.conversation_id) && m.sender_id !== user.id && !m.read_at
    ).length;
  }, [state.conversations, state.messages, user]);

  const pendingMentorshipBadge = useMemo(() => {
    if (!user || role !== 'mentor') return undefined;
    const pending = state.requests.filter(
      (r) => r.mentor_id === user.id && r.status === 'pending'
    ).length;
    return pending > 0 ? pending : undefined;
  }, [role, state.requests, user]);

  const dashboardPath =
    role === 'admin'
      ? '/admin/dashboard'
      : role === 'mentor'
      ? '/mentor/dashboard'
      : '/student/dashboard';

  const profilePath = role === 'mentor' ? '/mentor/profile' : '/student/profile';

  // Exact 6 Core Modules required by ATRIA COMMUNITY 2.0 specification
  const coreModules: NavItem[] = useMemo(
    () => [
      {
        id: 'asip',
        label: 'ASIP Prototype',
        shortLabel: 'ASIP',
        path: '/asip',
        icon: Sparkles,
        matchPrefixes: ['/asip'],
      },
      {
        id: 'overview',
        label: 'Overview',
        shortLabel: 'Home',
        path: user ? dashboardPath : '/feed',
        icon: LayoutDashboard,
        matchPrefixes: ['/student/dashboard', '/mentor/dashboard', '/admin/dashboard', '/analytics'],
      },
      {
        id: 'find-people',
        label: 'Find People',
        shortLabel: 'People',
        path: '/find-people',
        icon: Search,
        badge: pendingInvitations.length || undefined,
        matchPrefixes: ['/find-people'],
      },
      {
        id: 'mentorship',
        label: 'Mentorship',
        shortLabel: 'Mentors',
        path: '/mentorship',
        icon: Users,
        badge: pendingMentorshipBadge,
        matchPrefixes: ['/mentorship', '/mentors', '/consultation-room'],
      },
      {
        id: 'career',
        label: 'Career Growth',
        shortLabel: 'Career',
        path: '/career',
        icon: Compass,
        matchPrefixes: [
          '/career',
          '/roadmap',
          '/opportunities',
          '/jobs',
          '/referrals',
          '/companies',
          '/resume-review',
          '/interview-prep',
          '/tasks',
          '/goals',
          '/focus',
          '/vault',
          '/calendar',
          '/onboarding',
        ],
      },
      {
        id: 'community',
        label: 'Community',
        shortLabel: 'Community',
        path: '/community',
        icon: MessagesSquare,
        badge: pendingInvitations.length || undefined,
        matchPrefixes: ['/community', '/feed', '/doubts', '/rooms', '/stories', '/network'],
      },
      {
        id: 'collaboration',
        label: 'Collaboration',
        shortLabel: 'Collab',
        path: '/collaboration',
        icon: Calendar,
        matchPrefixes: ['/collaboration', '/projects', '/startups', '/skill-exchange', '/events', '/drives', '/squads'],
      },
      {
        id: 'messages',
        label: 'Messages',
        shortLabel: 'Inbox',
        path: '/messages',
        icon: MessageSquare,
        badge: unreadMessagesCount + unreadNotifications.length || undefined,
        matchPrefixes: ['/messages', '/student/messages', '/mentor/messages', '/notifications'],
      },
    ],
    [dashboardPath, pendingMentorshipBadge, pendingInvitations.length, unreadMessagesCount, unreadNotifications.length, user]
  );

  if (isStandalone) {
    return <>{children}</>;
  }

  const pageTitle =
    ROUTE_TITLES[location.pathname] ||
    coreModules.find((m) => m.matchPrefixes.some((p) => location.pathname.startsWith(p)))?.label ||
    'DreamConnect';

  const roleBadgeLabel =
    role === 'admin' ? 'Administrator' : role === 'mentor' ? 'Verified Mentor' : user ? 'Student' : 'Guest';

  const isModuleActive = (mod: NavItem) =>
    mod.matchPrefixes.some((p) => location.pathname === p || location.pathname.startsWith(p + '/'));

  const renderSidebarContent = (isMobile = false) => (
    <div className="flex flex-col h-full glass-panel border-y-0 border-l-0 border-r border-[var(--border-hairline)]">
      {/* Brand Header */}
      <div className="h-14 px-3.5 flex items-center justify-between border-b border-white/[0.08] shrink-0">
        <Link to={user ? dashboardPath : '/'} className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-[#C7FF4A] flex items-center justify-center shrink-0 shadow-[0_1px_10px_rgba(199,255,74,0.22)]">
            <GraduationCap className="w-4 h-4 text-[#09090B]" />
          </div>
          {(!collapsed || isMobile) && (
            <div className="min-w-0">
              <div className="text-[13px] font-bold tracking-tight truncate font-display">DreamConnect</div>
              <div className="text-[10px] font-mono text-zinc-400 truncate">Where Connections Grow</div>
            </div>
          )}
        </Link>
        {isMobile ? (
          <button
            onClick={() => setMobileOpen(false)}
            className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-white/[0.06] cursor-pointer"
            aria-label="Close navigation"
          >
            <X className="w-4 h-4" />
          </button>
        ) : (
          <button
            onClick={() => setCollapsed((c) => !c)}
            className="hidden lg:inline-flex p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-white/[0.06] transition-colors cursor-pointer"
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
          </button>
        )}
      </div>

      {/* Mode & Role Pill */}
      {(!collapsed || isMobile) && (
        <div className="px-3 pt-3 pb-1 shrink-0">
          <div className="px-2.5 py-1.5 rounded-lg surface-panel flex items-center justify-between gap-2">
            <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-400">
              {authMode === 'supabase' ? 'Cloud Sync' : 'Sandbox'}
            </span>
            <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-[#C7FF4A]/15 text-[#C7FF4A] border border-[#C7FF4A]/25">
              {roleBadgeLabel}
            </span>
          </div>
        </div>
      )}

      {/* Primary 6 Core Modules */}
      <nav className="flex-1 overflow-y-auto px-2.5 py-3 space-y-1" aria-label="Primary Workspace Modules">
        {(!collapsed || isMobile) && (
          <div className="px-2.5 pb-1 text-[10px] font-mono uppercase tracking-wider text-zinc-500">
            Workspace Modules
          </div>
        )}
        {coreModules.map((item) => {
          const Icon = item.icon;
          const active = isModuleActive(item);
          return (
            <Link
              key={item.id}
              to={item.path}
              title={collapsed && !isMobile ? item.label : undefined}
              className={`flex items-center justify-between gap-2.5 px-3 py-2 rounded-lg text-[13px] transition-colors ${
                active
                  ? 'bg-[#C7FF4A]/15 text-white font-semibold border border-[#C7FF4A]/30'
                  : 'text-zinc-400 hover:text-white hover:bg-white/[0.05] border border-transparent'
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[#C7FF4A]' : 'text-zinc-400'}`} />
                {(!collapsed || isMobile) && <span className="truncate">{item.label}</span>}
              </div>
              {(!collapsed || isMobile) && item.badge !== undefined && item.badge > 0 && (
                <span className="px-1.5 py-0.5 rounded bg-[#C7FF4A] text-[#09090B] text-[10px] font-mono font-bold tabular-nums">
                  {item.badge}
                </span>
              )}
            </Link>
          );
        })}

        {/* Secondary Navigation */}
        <div className="pt-5 space-y-1 border-t border-white/[0.07] mt-4">
          {(!collapsed || isMobile) && (
            <div className="px-2.5 pb-1 text-[10px] font-mono uppercase tracking-wider text-zinc-500">
              Preferences &amp; Account
            </div>
          )}
          {user && (
            <Link
              to={profilePath}
              className={`flex items-center gap-2.5 px-3 py-1.5 rounded-lg text-[13px] transition-colors ${
                location.pathname.includes('/profile')
                  ? 'bg-white/[0.08] font-medium'
                  : 'text-zinc-400 hover:text-white hover:bg-white/[0.05]'
              }`}
            >
              <User className="w-4 h-4 shrink-0 text-zinc-400" />
              {(!collapsed || isMobile) && <span className="truncate">Profile</span>}
            </Link>
          )}
          <Link
            to="/settings"
            className={`flex items-center gap-2.5 px-3 py-1.5 rounded-lg text-[13px] transition-colors ${
              location.pathname === '/settings'
                ? 'bg-white/[0.08] font-medium'
                : 'text-zinc-400 hover:text-white hover:bg-white/[0.05]'
            }`}
          >
            <Settings className="w-4 h-4 shrink-0 text-zinc-400" />
            {(!collapsed || isMobile) && <span className="truncate">Settings</span>}
          </Link>
        </div>
      </nav>

      {/* AI Copilot Shortcut Footer */}
      <div className="p-2.5 border-t border-white/[0.08] shrink-0">
        <button
          type="button"
          onClick={() => window.dispatchEvent(new CustomEvent('alumniconnect:open-copilot'))}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg surface-panel hover:border-[#C7FF4A]/40 text-xs font-medium transition-colors cursor-pointer"
          title="Open AI Career Copilot (Ctrl+J)"
        >
          <Sparkles className="w-3.5 h-3.5 text-[#C7FF4A] shrink-0" />
          {(!collapsed || isMobile) && (
            <>
              <span className="truncate">AI Assistant</span>
              <kbd className="ml-auto text-[10px] font-mono px-1.5 py-0.5 rounded surface-inset text-zinc-400">
                Ctrl+J
              </kbd>
            </>
          )}
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-dvh flex app-canvas overflow-x-clip">
      <CommandPalette isOpen={isCommandOpen} onClose={() => setIsCommandOpen(false)} />

      {/* Desktop Collapsible Sidebar (fixed to viewport so it never moves on page scroll) */}
      <aside
        className={`hidden lg:block fixed inset-y-0 left-0 z-30 h-screen transition-all duration-200 ${
          collapsed ? 'w-[68px]' : 'w-60'
        }`}
      >
        {renderSidebarContent(false)}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div className="fixed inset-0 bg-black/70 backdrop-blur-xs" onClick={() => setMobileOpen(false)} />
          <aside className="relative w-72 max-w-[85vw] h-full z-10">{renderSidebarContent(true)}</aside>
        </div>
      )}

      {/* Main Content Area */}
      <div
        className={`flex-1 flex flex-col min-w-0 transition-[padding] duration-200 ${
          collapsed ? 'lg:pl-[68px]' : 'lg:pl-60'
        }`}
      >
        {/* Top Command Header */}
        <header className="sticky top-0 z-30 h-14 glass-panel border-x-0 border-t-0 px-4 sm:px-6 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-lg surface-panel text-zinc-400 hover:text-white cursor-pointer"
              aria-label="Open navigation menu"
            >
              <Menu className="w-4 h-4" />
            </button>
            <h2 className="text-sm font-semibold tracking-tight truncate font-display">{pageTitle}</h2>
            <span className="hidden sm:inline-flex px-2 py-0.5 rounded-md text-[10px] font-mono font-medium surface-inset">
              {roleBadgeLabel}
            </span>
          </div>

          {/* Global Search Trigger */}
          <button
            type="button"
            onClick={() => setIsCommandOpen(true)}
            className="hidden md:flex items-center justify-between gap-4 w-72 lg:w-80 px-3 py-1.5 rounded-lg surface-panel hover:border-[#C7FF4A]/40 text-xs text-zinc-400 transition-colors cursor-pointer"
            aria-label="Search platform (Ctrl+K)"
          >
            <span className="flex items-center gap-2 truncate">
              <Search className="w-3.5 h-3.5" />
              <span>Search mentors, jobs, modules...</span>
            </span>
            <kbd className="text-[10px] font-mono px-1.5 py-0.5 rounded surface-inset">Ctrl+K</kbd>
          </button>

          {/* Secondary Utility Controls */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setIsCommandOpen(true)}
              className="md:hidden p-2 rounded-lg surface-panel text-zinc-400 hover:text-white cursor-pointer"
              aria-label="Search (Ctrl+K)"
            >
              <Search className="w-4 h-4" />
            </button>

            <ThemeToggle variant="segmented" />

            {user && notificationPermission === 'default' && (
              <button
                type="button"
                onClick={() => void requestNotificationPermission()}
                className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-emerald-500/15 border border-emerald-500/35 text-[11px] font-semibold text-[#a5f3a8] hover:bg-emerald-500/25 cursor-pointer"
                title="Allow browser notifications so calls ring even when browsing other tabs"
              >
                <Bell className="w-3.5 h-3.5" />
                <span>Enable Call Alerts</span>
              </button>
            )}

            {user ? (
              <>
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setIsNotifOpen(!isNotifOpen)}
                    className="relative p-2 text-zinc-400 hover:text-white rounded-lg surface-panel transition-colors cursor-pointer"
                    aria-label="Notifications"
                  >
                    <Bell className="w-4 h-4" />
                    {(unreadNotifications.length + pendingInvitations.length) > 0 && (
                      <span className="absolute -top-1 -right-1 w-4 h-4 bg-[#C7FF4A] text-[#09090B] text-[10px] font-bold rounded-full flex items-center justify-center">
                        {unreadNotifications.length + pendingInvitations.length}
                      </span>
                    )}
                  </button>
                  {isNotifOpen && (
                    <>
                      <div className="fixed inset-0 z-40" onClick={() => setIsNotifOpen(false)} />
                      <div className="absolute right-0 mt-2 w-80 surface-panel rounded-xl shadow-2xl py-2 z-50">
                        <div className="flex items-center justify-between px-4 py-2 border-b border-white/[0.08]">
                          <span className="text-xs font-semibold">Notifications &amp; Requests</span>
                          {unreadNotifications.length > 0 && (
                            <button
                              onClick={() => demoStore.markAllNotificationsAsRead(user.id)}
                              className="text-[11px] text-[#C7FF4A] hover:underline flex items-center gap-1 font-mono cursor-pointer"
                            >
                              <CheckCheck className="w-3.5 h-3.5" /> Mark read
                            </button>
                          )}
                        </div>
                        <div className="max-h-72 overflow-y-auto divide-y divide-white/[0.06]">
                          {pendingInvitations.map((inv) => {
                            const requester = state.profiles.find((p) => p.id === inv.requester_id);
                            return (
                              <div key={inv.id} className="p-3 text-xs bg-emerald-500/10 border-l-2 border-[#22c55e] space-y-2">
                                <div>
                                  <div className="font-bold text-white">
                                    Connection Request from {requester?.full_name || 'DreamConnect Member'}
                                  </div>
                                  <p className="text-[11px] text-zinc-400">
                                    Accept to unlock Chat &amp; Audio/Video Calls
                                  </p>
                                </div>
                                <div className="flex items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() => demoStore.acceptConnection(inv.id)}
                                    className="px-2.5 py-1 rounded-md bg-[#22c55e] text-[#07110b] font-bold text-[11px] cursor-pointer"
                                  >
                                    Accept
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => demoStore.ignoreConnection(inv.id)}
                                    className="px-2.5 py-1 rounded-md surface-inset text-zinc-300 text-[11px] cursor-pointer"
                                  >
                                    Ignore
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                          {state.notifications.filter((n) => n.recipient_id === user.id).length === 0 && pendingInvitations.length === 0 ? (
                            <div className="p-4 text-center text-xs text-zinc-400">No notifications yet.</div>
                          ) : (
                            state.notifications
                              .filter((n) => n.recipient_id === user.id)
                              .slice(0, 6)
                              .map((n) => (
                                <button
                                  type="button"
                                  key={n.id}
                                  onClick={() => {
                                    demoStore.markNotificationAsRead(n.id);
                                    setIsNotifOpen(false);
                                    navigate('/messages?tab=notifications');
                                  }}
                                  className={`w-full text-left p-3 text-xs hover:bg-white/[0.04] cursor-pointer ${
                                    !n.read_at ? 'bg-[#C7FF4A]/[0.04] border-l-2 border-[#C7FF4A]' : ''
                                  }`}
                                >
                                  <div className="font-semibold mb-0.5">{n.title}</div>
                                  <p className="text-zinc-400 line-clamp-2">{n.body}</p>
                                </button>
                              ))
                          )}
                        </div>
                      </div>
                    </>
                  )}
                </div>

                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setIsProfileOpen(!isProfileOpen)}
                    className="flex items-center gap-2 p-1 pr-2.5 rounded-lg surface-panel transition-colors cursor-pointer"
                    aria-label="Account menu"
                  >
                    <img
                      src={
                        profile?.avatar_path ||
                        `https://ui-avatars.com/api/?name=${encodeURIComponent(profile?.full_name || 'A')}&background=18181c&color=c7ff4a`
                      }
                      alt={profile?.full_name || 'User'}
                      className="w-6 h-6 rounded-md object-cover border border-white/[0.1]"
                    />
                    <span className="hidden sm:block text-xs font-medium max-w-[110px] truncate">
                      {profile?.full_name?.split(' ')[0] || 'Account'}
                    </span>
                    <ChevronDown className="w-3.5 h-3.5 text-zinc-400" />
                  </button>
                  {isProfileOpen && (
                    <>
                      <div className="fixed inset-0 z-40" onClick={() => setIsProfileOpen(false)} />
                      <div className="absolute right-0 mt-2 w-60 surface-panel rounded-xl shadow-2xl py-2 z-50">
                        <div className="px-4 py-2.5 border-b border-white/[0.08]">
                          <p className="text-xs font-semibold truncate">{profile?.full_name}</p>
                          <p className="text-[11px] text-zinc-400 truncate font-mono">{profile?.email}</p>
                        </div>
                        <div className="py-1 text-xs">
                          <Link
                            to={dashboardPath}
                            onClick={() => setIsProfileOpen(false)}
                            className="block px-4 py-2 hover:bg-white/[0.05]"
                          >
                            My Overview
                          </Link>
                          <Link
                            to={`/in/${user.id}`}
                            onClick={() => setIsProfileOpen(false)}
                            className="block px-4 py-2 text-[#C7FF4A] hover:bg-white/[0.05] font-semibold"
                          >
                            Public Profile
                          </Link>
                          <Link
                            to={profilePath}
                            onClick={() => setIsProfileOpen(false)}
                            className="block px-4 py-2 text-zinc-300 hover:bg-white/[0.05]"
                          >
                            Edit Profile
                          </Link>
                          <Link
                            to="/settings"
                            onClick={() => setIsProfileOpen(false)}
                            className="block px-4 py-2 text-zinc-300 hover:bg-white/[0.05]"
                          >
                            Settings &amp; Privacy
                          </Link>
                        </div>
                        <div className="border-t border-white/[0.08] pt-1">
                          <button
                            onClick={() => {
                              setIsProfileOpen(false);
                              void signOut();
                              navigate('/');
                            }}
                            className="w-full text-left px-4 py-2 text-xs text-rose-400 hover:bg-rose-500/10 flex items-center gap-2 cursor-pointer"
                          >
                            <LogOut className="w-3.5 h-3.5" /> Sign Out
                          </button>
                        </div>
                      </div>
                    </>
                  )}
                </div>
              </>
            ) : (
              <div className="flex items-center gap-2">
                <Link to="/login" className="px-3 py-1.5 text-xs font-semibold text-zinc-400 hover:text-white">
                  Sign In
                </Link>
                <Link
                  to="/signup"
                  className="px-3 py-1.5 text-xs font-semibold bg-[#C7FF4A] text-[#09090B] rounded-lg"
                >
                  Join
                </Link>
              </div>
            )}
          </div>
        </header>

        {/* Page Body */}
        <div className="flex-1 min-w-0 flex flex-col">{children}</div>

        {/* Mobile Bottom Navigation Bar */}
        <nav
          className="lg:hidden fixed bottom-0 left-0 right-0 z-40 glass-panel border-x-0 border-b-0 px-2 py-1.5 flex items-center justify-around"
          aria-label="Mobile Bottom Navigation"
        >
          {coreModules
            .filter((m) => m.id !== 'collaboration')
            .map((item) => {
              const Icon = item.icon;
              const active = isModuleActive(item);
              return (
                <Link
                  key={item.id}
                  to={item.path}
                  className={`flex flex-col items-center gap-0.5 px-2.5 py-1 rounded-lg text-[10px] font-medium relative ${
                    active ? 'text-[#C7FF4A]' : 'text-zinc-400'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{item.shortLabel}</span>
                  {item.badge !== undefined && item.badge > 0 && (
                    <span className="absolute top-0.5 right-1 w-2 h-2 rounded-full bg-[#C7FF4A]" />
                  )}
                </Link>
              );
            })}
        </nav>
      </div>
    </div>
  );
};
