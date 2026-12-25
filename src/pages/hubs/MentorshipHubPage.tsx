import React, { useMemo, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import {
  Users,
  Sparkles,
  Calendar,
  Video,
  ArrowLeftRight,
  CheckCircle2,
  Plus,
  Clock,
  SlidersHorizontal,
  ShieldCheck,
} from 'lucide-react';
import { MentorDirectoryPage } from '../MentorDirectoryPage';
import { ConsultationRoomPage } from '../ConsultationRoomPage';
import { SkillExchangePage } from '../SkillExchangePage';
import { useAuth } from '../../context/AuthContext';
import { demoStore } from '../../services/demoStore';
import { calculateMentorRecommendations } from '../../services/recommendationEngine';
import { useToast } from '../../context/ToastContext';
import { isSupabaseConfigured } from '../../lib/supabase';

type MentorshipTab = 'discover' | 'sessions' | 'consultation' | 'exchange';

export const MentorshipHubPage: React.FC<{ initialTab?: MentorshipTab }> = ({
  initialTab = 'discover',
}) => {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = (searchParams.get('tab') as MentorshipTab) || initialTab;

  const { user, profile, role, authMode } = useAuth();
  const isSafeguardedSandbox = !user || authMode !== 'supabase' || !isSupabaseConfigured;
  const toast = useToast();
  const state = demoStore.getState();

  const [newActionTitle, setNewActionTitle] = useState('');
  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [expandedBreakdownId, setExpandedBreakdownId] = useState<string | null>(null);
  const [, setTick] = useState(0);

  const setTab = (tab: MentorshipTab) => {
    setSearchParams({ tab });
  };

  // Explainable recommendations calculated from student's live profile, skills & onboarding
  const recommendations = useMemo(() => {
    if (!profile) return [];
    const onboarding = demoStore.getOnboarding(profile.id);
    const verifiedPairs = state.mentorProfiles
      .filter((m) => m.verification_status === 'approved')
      .map((mp) => {
        const p = state.profiles.find((prof) => prof.id === mp.profile_id);
        return p ? { profile: p, mentorProfile: mp } : null;
      })
      .filter((x): x is { profile: any; mentorProfile: any } => x !== null);

    return calculateMentorRecommendations(profile, verifiedPairs, {
      department: profile.department,
      targetRole: profile.target_role || onboarding?.target_role,
      skills: [...(profile.skills || []), ...(onboarding?.skills || [])],
      interests: onboarding?.interests || [],
    });
  }, [profile, state.mentorProfiles, state.profiles]);

  const mySessions = useMemo(() => {
    if (!user) return [];
    return state.sessions.filter((s) =>
      role === 'mentor' ? s.mentor_id === user.id : s.student_id === user.id
    );
  }, [role, state.sessions, user]);

  const myRequests = useMemo(() => {
    if (!user) return [];
    return state.requests.filter((r) =>
      role === 'mentor' ? r.mentor_id === user.id : r.student_id === user.id
    );
  }, [role, state.requests, user]);

  const actionItems = useMemo(() => {
    if (!user) return [];
    return demoStore.getActionItems(user.id, role);
  }, [role, state.actionItems, user]);

  const myMentees = useMemo(() => {
    if (!user || role !== 'mentor') return [];
    const ids = Array.from(
      new Set(
        state.requests
          .filter((r) => r.mentor_id === user.id && r.status === 'accepted')
          .map((r) => r.student_id)
      )
    );
    return ids
      .map((id) => state.profiles.find((p) => p.id === id))
      .filter((p): p is NonNullable<typeof p> => Boolean(p));
  }, [role, state.profiles, state.requests, user]);

  const handleAssignActionItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !newActionTitle.trim()) return;
    const studentId = selectedStudentId || myMentees[0]?.id;
    if (!studentId) {
      toast.error('Accept a student mentorship request first before assigning an action item.');
      return;
    }
    demoStore.addActionItem({
      student_id: studentId,
      mentor_id: user.id,
      title: newActionTitle.trim(),
      priority: 'high',
    });
    setNewActionTitle('');
    setTick((t) => t + 1);
    toast.success('Action item added to student Growth Plan.');
  };

  const tabs: { id: MentorshipTab; label: string; icon: React.ElementType }[] = [
    { id: 'discover', label: 'Find & Match Mentors', icon: Users },
    { id: 'sessions', label: 'Sessions & Action Plans', icon: Calendar },
    { id: 'consultation', label: '1:1 Consultation Room', icon: Video },
    { id: 'exchange', label: 'Skill Exchange', icon: ArrowLeftRight },
  ];

  return (
    <div className="min-h-screen app-canvas pb-20">
      {/* Unified Header & Tabs */}
      <div className="border-b border-white/[0.08] surface-panel border-x-0 border-t-0">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-4 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="inline-flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-wider text-[#C7FF4A] font-semibold">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Module 2 • Intelligent Mentorship Hub</span>
              </div>
              <h1 className="text-2xl font-bold tracking-tight font-display">
                Alumni Mentorship &amp; Match Intelligence
              </h1>
            </div>
            <Link
              to={role === 'mentor' ? '/mentor/dashboard' : role === 'admin' ? '/admin/dashboard' : '/student/dashboard'}
              className="px-3.5 py-2 rounded-lg surface-inset text-xs font-medium hover:border-[#C7FF4A]/40 self-start sm:self-auto"
            >
              Back to Overview
            </Link>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1" role="tablist" aria-label="Mentorship sections">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  role="tab"
                  aria-selected={active}
                  onClick={() => setTab(tab.id)}
                  className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#C7FF4A] text-[#09090B]'
                      : 'surface-inset text-zinc-400 hover:text-white'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {isSafeguardedSandbox && (
            <div className="rounded-xl border border-[#a5f3a8]/30 bg-[#103c24]/60 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2 text-[#f0fdf4]">
                <ShieldCheck className="w-4 h-4 shrink-0 text-[#a5f3a8]" />
                <span>
                  <strong>ASIP Safeguarding Mode:</strong> Direct unmoderated booking is locked in sandbox evaluation.
                  Sign in with a verified 2FA Supabase account or route via Phase 2 Moderation.
                </span>
              </div>
              <Link
                to="/asip?phase=phase2"
                className="px-3 py-1.5 rounded-lg bg-[#22c55e] hover:bg-[#16a34a] text-[#07110b] font-bold text-xs shrink-0 self-start sm:self-auto transition-colors"
              >
                Open ASIP Phase 2
              </Link>
            </div>
          )}
        </div>
      </div>

      {/* Tab Content */}
      {activeTab === 'discover' && (
        <div className="space-y-6">
          {/* Explainable Match Strip for Students */}
          {role === 'student' && recommendations.length > 0 && (
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
              <div className="surface-panel rounded-xl p-5 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <span className="text-[10px] font-mono uppercase tracking-wider text-[#C7FF4A] font-semibold">
                      Deterministic Explainable Matching
                    </span>
                    <h2 className="text-base font-bold font-display">
                      Top Recommended Mentors for Your Profile
                    </h2>
                  </div>
                  <Link to="/career?tab=intelligence" className="text-xs font-mono text-[#C7FF4A] hover:underline">
                    Edit Skills &amp; Goal →
                  </Link>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {recommendations.slice(0, 3).map((rec) => {
                    const isExpanded = expandedBreakdownId === rec.profile.id;
                    return (
                      <div key={rec.profile.id} className="surface-inset rounded-xl p-4 space-y-3 flex flex-col justify-between">
                        <div className="space-y-2.5">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <h3 className="text-sm font-bold">{rec.profile.full_name}</h3>
                              <p className="text-xs text-zinc-400">
                                {rec.mentorProfile.designation} @ {rec.mentorProfile.current_company}
                              </p>
                            </div>
                            <span className="px-2 py-0.5 rounded bg-[#C7FF4A]/15 text-[#C7FF4A] text-xs font-mono font-bold shrink-0">
                              {rec.matchScore}%
                            </span>
                          </div>

                          <ul className="space-y-1 text-[11px] text-zinc-400">
                            {rec.matchReasons.slice(0, 2).map((reason) => (
                              <li key={reason} className="flex items-start gap-1.5">
                                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                                <span>{reason}</span>
                              </li>
                            ))}
                          </ul>

                          {isExpanded && (
                            <div className="pt-2 border-t border-white/[0.08] space-y-1.5 text-[10px] font-mono">
                              <div className="flex justify-between"><span>Skills Alignment</span><span>{rec.scoreBreakdown.skillsFit}/30</span></div>
                              <div className="flex justify-between"><span>Goal &amp; Industry</span><span>{rec.scoreBreakdown.goalIndustryFit}/20</span></div>
                              <div className="flex justify-between"><span>Mentoring Topics</span><span>{rec.scoreBreakdown.topicFit}/15</span></div>
                              <div className="flex justify-between"><span>Department Match</span><span>{rec.scoreBreakdown.departmentFit}/15</span></div>
                              <div className="flex justify-between"><span>Availability &amp; Mode</span><span>{rec.scoreBreakdown.availabilityFit}/10</span></div>
                              <div className="flex justify-between"><span>Rating &amp; Seniority</span><span>{rec.scoreBreakdown.trackRecordFit}/10</span></div>
                            </div>
                          )}
                        </div>

                        <div className="flex items-center justify-between gap-2 pt-2">
                          <button
                            type="button"
                            onClick={() => setExpandedBreakdownId(isExpanded ? null : rec.profile.id)}
                            className="text-[11px] font-mono text-zinc-400 hover:text-white inline-flex items-center gap-1 cursor-pointer"
                          >
                            <SlidersHorizontal className="w-3 h-3" />
                            <span>{isExpanded ? 'Hide Score' : 'Why this match?'}</span>
                          </button>
                          <Link
                            to={`/mentors/${rec.profile.id}`}
                            className="px-3 py-1.5 rounded-lg bg-[#C7FF4A] text-[#09090B] text-xs font-semibold"
                          >
                            View &amp; Book
                          </Link>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          <MentorDirectoryPage />
        </div>
      )}

      {activeTab === 'sessions' && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Sessions & Requests */}
          <div className="lg:col-span-7 space-y-5">
            <div className="surface-panel rounded-xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold">Mentorship Sessions ({mySessions.length})</h2>
                <button
                  type="button"
                  onClick={() => setTab('discover')}
                  className="text-xs font-mono text-[#C7FF4A] hover:underline cursor-pointer"
                >
                  + Book New Session
                </button>
              </div>
              {mySessions.length === 0 ? (
                <p className="text-xs text-zinc-400 py-6 text-center">
                  No scheduled or completed sessions yet. Request a mentor from Discovery to book your first session.
                </p>
              ) : (
                <div className="space-y-3">
                  {mySessions.map((sess) => {
                    const peer = state.profiles.find((p) =>
                      p.id === (role === 'mentor' ? sess.student_id : sess.mentor_id)
                    );
                    return (
                      <div key={sess.id} className="p-4 rounded-xl surface-inset flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="px-2 py-0.5 rounded bg-[#C7FF4A]/15 text-[#C7FF4A] text-[10px] font-mono uppercase">
                              {sess.status}
                            </span>
                            <span className="text-xs font-mono text-zinc-400 flex items-center gap-1">
                              <Clock className="w-3 h-3" />
                              {new Date(sess.start_at).toLocaleString()}
                            </span>
                          </div>
                          <h3 className="text-sm font-semibold">{sess.title}</h3>
                          <p className="text-xs text-zinc-400">
                            With {peer?.full_name || 'Peer'} • {sess.meeting_method.replace('_', ' ')}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setTab('consultation')}
                            className="px-3 py-1.5 rounded-lg bg-[#C7FF4A] text-[#09090B] text-xs font-semibold cursor-pointer"
                          >
                            Open Room
                          </button>
                          {sess.status === 'scheduled' && (
                            <button
                              type="button"
                              onClick={() => {
                                demoStore.cancelSession(sess.id, 'Cancelled from Mentorship Hub');
                                setTick((t) => t + 1);
                                toast.info('Session cancelled.');
                              }}
                              className="px-3 py-1.5 rounded-lg surface-panel text-xs text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                            >
                              Cancel
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="surface-panel rounded-xl p-5 space-y-3">
              <h2 className="text-base font-bold">Mentorship Requests ({myRequests.length})</h2>
              {myRequests.length === 0 ? (
                <p className="text-xs text-zinc-400 py-4 text-center">No mentorship requests found.</p>
              ) : (
                <div className="space-y-2.5">
                  {myRequests.map((req) => {
                    const peer = state.profiles.find((p) =>
                      p.id === (role === 'mentor' ? req.student_id : req.mentor_id)
                    );
                    return (
                      <div key={req.id} className="p-3 rounded-xl surface-inset flex items-center justify-between gap-3 text-xs">
                        <div>
                          <div className="font-semibold">{req.topic}</div>
                          <div className="text-zinc-400">{peer?.full_name || 'Member'} • {new Date(req.created_at).toLocaleDateString()}</div>
                        </div>
                        <span className="px-2 py-0.5 rounded font-mono text-[10px] uppercase surface-panel">
                          {req.status}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Mentor-Assigned Action Plan */}
          <div className="lg:col-span-5">
            <div className="surface-panel rounded-xl p-5 space-y-4">
              <div>
                <span className="text-[10px] font-mono uppercase tracking-wider text-[#C7FF4A] font-semibold">
                  Action Plan
                </span>
                <h2 className="text-base font-bold">Mentorship Action Items ({actionItems.length})</h2>
                <p className="text-xs text-zinc-400">
                  Concrete post-session milestones synced directly into Atria Growth Intelligence.
                </p>
              </div>

              {role === 'mentor' && (
                <form onSubmit={handleAssignActionItem} className="space-y-2.5 p-3 rounded-xl surface-inset">
                  <select
                    value={selectedStudentId || myMentees[0]?.id || ''}
                    onChange={(e) => setSelectedStudentId(e.target.value)}
                    className="w-full px-3 py-1.5 rounded-lg surface-panel text-xs"
                  >
                    {myMentees.length === 0 ? (
                      <option value="">No active mentees yet</option>
                    ) : (
                      myMentees.map((s) => (
                        <option key={s.id} value={s.id}>
                          Assign to: {s.full_name}
                        </option>
                      ))
                    )}
                  </select>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={newActionTitle}
                      onChange={(e) => setNewActionTitle(e.target.value)}
                      placeholder="e.g. Complete 2 system design mock problems..."
                      className="flex-1 px-3 py-1.5 rounded-lg surface-panel text-xs focus:outline-none"
                    />
                    <button
                      type="submit"
                      className="px-3 py-1.5 rounded-lg bg-[#C7FF4A] text-[#09090B] text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Assign
                    </button>
                  </div>
                </form>
              )}

              {actionItems.length === 0 ? (
                <p className="text-xs text-zinc-400 py-6 text-center">
                  No mentor action items yet. Mentors assign structured follow-up items during 1:1 sessions.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {actionItems.map((item) => (
                    <div key={item.id} className="p-3 rounded-xl surface-inset flex items-start justify-between gap-3">
                      <div className="text-xs space-y-0.5">
                        <div className={`font-semibold ${item.status === 'completed' ? 'line-through text-zinc-500' : ''}`}>
                          {item.title}
                        </div>
                        <div className="text-[10px] font-mono text-zinc-400">
                          Priority: {item.priority.toUpperCase()} • {item.status.toUpperCase()}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          demoStore.updateActionItemStatus(
                            item.id,
                            item.status === 'completed' ? 'pending' : 'completed'
                          );
                          setTick((t) => t + 1);
                        }}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer ${
                          item.status === 'completed'
                            ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                            : 'bg-[#C7FF4A] text-[#09090B]'
                        }`}
                      >
                        {item.status === 'completed' ? 'Done' : 'Complete'}
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'consultation' && <ConsultationRoomPage />}
      {activeTab === 'exchange' && <SkillExchangePage />}
    </div>
  );
};
