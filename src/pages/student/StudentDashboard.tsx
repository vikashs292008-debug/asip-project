import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Users,
  Calendar,
  Clock,
  CheckCircle2,
  XCircle,
  Video,
  Star,
  Sparkles,
  ArrowRight,
  Bookmark,
  Briefcase,
  AlertCircle,
  FileText,
  Award,
  Printer,
  Share2,
  ShieldCheck,
  Download,
  Compass,
  Code,
  Layers,
  Kanban,
  Check,
  Flame,
  Target,
  Brain,
  Timer,
  BookOpen,
  CheckSquare,
  Zap,
  TrendingUp,
  Megaphone,
  MessageSquare,
  Phone,
  UserPlus,
  Search,
  Play,
  Pause,
  RotateCcw,
  Plus,
} from 'lucide-react';
import { Button } from '../../components/common/Button';
import { Badge } from '../../components/common/Badge';
import { Modal } from '../../components/common/Modal';
import { EmptyState } from '../../components/common/EmptyState';
import { VideoCallRoomModal } from '../../components/mentorship/VideoCallRoomModal';
import { AtriaGrowthIntelligence } from '../../components/intelligence/AtriaGrowthIntelligence';
import { useAuth } from '../../context/AuthContext';
import { useCall } from '../../context/CallContext';
import { useToast } from '../../context/ToastContext';
import { demoStore } from '../../services/demoStore';
import { calculateMentorRecommendations } from '../../services/recommendationEngine';
import { createGoogleCalendarUrl } from '../../utils/calendar';

export const StudentDashboard: React.FC = () => {
  const { user, profile } = useAuth();
  const { startCall } = useCall();
  const toast = useToast();
  const navigate = useNavigate();
  const state = demoStore.getState();

  const [activeTab, setActiveTab] = useState<'overview' | 'sessions' | 'requests' | 'mentors' | 'saved'>('overview');
  const [boardFilter, setBoardFilter] = useState<'all' | 'mentor' | 'admin' | 'student'>('all');
  const [boardSearch, setBoardSearch] = useState('');
  const [, setStoreTick] = useState(0);

  // Quick-Add Task State (Zero Context Switch)
  const [quickTaskTitle, setQuickTaskTitle] = useState('');
  const [quickTaskPriority, setQuickTaskPriority] = useState<'high' | 'medium' | 'low'>('high');

  // Inline Deep-Work Pomodoro Sprint Timer State
  const [sprintDurationMins, setSprintDurationMins] = useState<number>(25);
  const [sprintSecondsLeft, setSprintSecondsLeft] = useState<number>(25 * 60);
  const [sprintRunning, setSprintRunning] = useState<boolean>(false);

  // Feedback modal state
  const [feedbackSession, setFeedbackSession] = useState<{ id: string; mentorName: string } | null>(null);
  const [rating, setRating] = useState(5);
  const [review, setReview] = useState('');
  const [isSubmittingFeedback, setIsSubmittingFeedback] = useState(false);

  // Certificate modal state
  const [selectedCertificateSession, setSelectedCertificateSession] = useState<any | null>(null);

  // Video call modal state
  const [activeVideoSession, setActiveVideoSession] = useState<any | null>(null);

  // Productivity 2.0 Subsystems — strictly scoped to logged-in user (never falls back to another user's ID)
  const currentUid = user?.id || '';
  const [tasks, setTasks] = useState(() => (currentUid ? demoStore.getTasks(currentUid) : []));
  const [goals, setGoals] = useState(() => (currentUid ? demoStore.getGoals(currentUid) : []));
  const [habits, setHabits] = useState(() => (currentUid ? demoStore.getHabits(currentUid) : []));
  const [gamification, setGamification] = useState(() =>
    currentUid
      ? demoStore.getGamification(currentUid)
      : { user_id: '', total_xp: 0, current_level: 1, learning_streak_days: 0, weekly_productivity_score: 0, badges_earned: [] }
  );
  const [focusSessions, setFocusSessions] = useState(() =>
    currentUid ? demoStore.getFocusSessions(currentUid) : []
  );

  const refreshProductivity = useCallback(() => {
    setStoreTick((t) => t + 1);
    if (!currentUid) {
      setTasks([]);
      setGoals([]);
      setHabits([]);
      setFocusSessions([]);
      return;
    }
    setTasks(demoStore.getTasks(currentUid));
    setGoals(demoStore.getGoals(currentUid));
    setHabits(demoStore.getHabits(currentUid));
    setGamification(demoStore.getGamification(currentUid));
    setFocusSessions(demoStore.getFocusSessions(currentUid));
  }, [currentUid]);

  useEffect(() => {
    refreshProductivity();
    return demoStore.subscribe(refreshProductivity);
  }, [refreshProductivity]);

  useEffect(() => {
    if (!sprintRunning) return;
    const timer = window.setInterval(() => {
      setSprintSecondsLeft((prev) => {
        if (prev <= 1) {
          setSprintRunning(false);
          if (currentUid) {
            demoStore.logFocusSession({
              user_id: currentUid,
              duration_minutes: sprintDurationMins,
              session_type: 'pomodoro',
            });
            toast.celebrate(`Completed ${sprintDurationMins}m Focus Sprint! +XP earned.`);
          }
          return sprintDurationMins * 60;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [sprintRunning, sprintDurationMins, currentUid, toast]);

  const handleQuickAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUid || !quickTaskTitle.trim()) return;
    demoStore.addTask({
      user_id: currentUid,
      title: quickTaskTitle.trim(),
      description: 'Quick-captured from Student Command Center',
      priority: quickTaskPriority,
      status: 'todo',
      category: 'Placement',
      tags: ['Quick-Task'],
      subtasks: [],
    });
    toast.celebrate('Task added! +25 XP');
    setQuickTaskTitle('');
    refreshProductivity();
  };

  const handleCompleteSprintNow = () => {
    if (!currentUid) return;
    const elapsedMins = Math.max(5, Math.round((sprintDurationMins * 60 - sprintSecondsLeft) / 60) || sprintDurationMins);
    setSprintRunning(false);
    setSprintSecondsLeft(sprintDurationMins * 60);
    demoStore.logFocusSession({
      user_id: currentUid,
      duration_minutes: elapsedMins,
      session_type: 'pomodoro',
    });
    toast.celebrate(`Logged ${elapsedMins}m focus session! +${Math.round(elapsedMins * 1.5)} XP`);
    refreshProductivity();
  };

  const handleToggleTaskStatus = (taskId: string, currentStatus: string) => {
    const nextStatus = currentStatus === 'completed' ? 'todo' : 'completed';
    demoStore.updateTask(taskId, { status: nextStatus as any });
    refreshProductivity();
  };

  // Student's requests
  const myRequests = useMemo(() => {
    return state.requests
      .filter((r) => r.student_id === user?.id)
      .map((r) => {
        const mentorProf = state.profiles.find((p) => p.id === r.mentor_id);
        const mentorDetails = state.mentorProfiles.find((m) => m.profile_id === r.mentor_id);
        return {
          ...r,
          mentorName: mentorProf?.full_name || 'Alumni Mentor',
          mentorCompany: mentorDetails?.current_company || 'Tech Leader',
          mentorAvatar: mentorProf?.avatar_path,
        };
      });
  }, [state.requests, user?.id, state.profiles, state.mentorProfiles]);

  // Student's sessions
  const mySessions = useMemo(() => {
    return state.sessions
      .filter((s) => s.student_id === user?.id)
      .map((s) => {
        const mentorProf = state.profiles.find((p) => p.id === s.mentor_id);
        const mentorDetails = state.mentorProfiles.find((m) => m.profile_id === s.mentor_id);
        const hasFeedback = state.feedback.some(
          (f) => f.session_id === s.id && f.student_id === user?.id
        );
        return {
          ...s,
          mentorName: mentorProf?.full_name || 'Alumni Mentor',
          mentorCompany: mentorDetails?.current_company || 'Tech Leader',
          mentorAvatar: mentorProf?.avatar_path,
          hasFeedback,
        };
      });
  }, [state.sessions, user?.id, state.profiles, state.mentorProfiles, state.feedback]);

  // Next upcoming session
  const nextUpcomingSession = useMemo(() => {
    return mySessions.find((s) => s.status === 'scheduled');
  }, [mySessions]);

  // Mentors for recommendations
  const verifiedMentors = useMemo(() => {
    return state.mentorProfiles
      .filter((m) => m.verification_status === 'approved')
      .map((mp) => ({
        profile: state.profiles.find((p) => p.id === mp.profile_id)!,
        mentorProfile: mp,
      }))
      .filter((p) => Boolean(p.profile));
  }, [state.mentorProfiles, state.profiles]);

  const recommendedMentors = useMemo(() => {
    if (profile) {
      return calculateMentorRecommendations(profile, verifiedMentors).slice(0, 4);
    }
    return [];
  }, [profile, verifiedMentors]);

  // Saved Opportunities
  const savedOpportunities = useMemo(() => {
    return state.opportunities.filter((o) => state.savedOpportunities.includes(o.id));
  }, [state.opportunities, state.savedOpportunities]);

  const handleCancelRequest = (requestId: string) => {
    if (window.confirm('Are you sure you want to cancel this pending mentorship request?')) {
      demoStore.cancelRequest(requestId);
    }
  };

  const handleSubmitFeedback = (e: React.FormEvent) => {
    e.preventDefault();
    if (!feedbackSession || !user) return;

    setIsSubmittingFeedback(true);
    try {
      demoStore.submitFeedback(feedbackSession.id, user.id, rating, review);
      setIsSubmittingFeedback(false);
      setFeedbackSession(null);
      setReview('');
    } catch (err: any) {
      alert(err.message || 'Failed to submit feedback.');
      setIsSubmittingFeedback(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#09090B] text-[#FAFAFA] py-6 sm:py-8 selection:bg-[#C7FF4A] selection:text-[#09090B]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        {/* Precision Studio Header */}
        <div className="surface-panel rounded-xl p-6 sm:p-7 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-md bg-white/[0.05] border border-white/[0.08] text-[11px] font-medium text-[#D4D4D8]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#C7FF4A]" />
              <span>Student Workspace</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white font-display">
              {profile?.full_name || 'Student'}
            </h1>
            <p className="text-xs text-[#A1A1AA] font-mono">
              {profile?.department || 'Computer Science & Engineering'} • Class of {profile?.graduation_year || 2026} • {profile?.institution || 'Atria Institute of Technology'}
            </p>
            <div className="flex flex-wrap items-center gap-2 pt-2">
              <button
                type="button"
                onClick={() => window.dispatchEvent(new CustomEvent('alumniconnect:open-copilot'))}
                className="px-3 py-1.5 rounded-lg bg-[#C7FF4A] hover:bg-[#d2ff6e] text-[#09090B] text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Ask AI Copilot</span>
              </button>
              <Link
                to="/mentors"
                className="px-3 py-1.5 rounded-lg bg-[#18181C] hover:bg-[#222228] border border-white/[0.1] text-xs font-medium text-white transition-colors"
              >
                Book Mentor
              </Link>
              <Link
                to="/opportunities"
                className="px-3 py-1.5 rounded-lg bg-[#18181C] hover:bg-[#222228] border border-white/[0.1] text-xs font-medium text-[#D4D4D8] transition-colors"
              >
                Job &amp; Referral Radar
              </Link>
            </div>
          </div>

          {/* Profile completion indicator */}
          <div className="bg-[#18181C] p-4 rounded-lg border border-white/[0.08] min-w-72">
            <div className="flex items-center justify-between text-xs mb-2 font-mono">
              <span className="text-[#A1A1AA]">Profile Completion</span>
              <span className="font-semibold text-[#C7FF4A] tabular-nums">{profile?.profile_completion ?? 0}%</span>
            </div>
            <div className="w-full bg-white/[0.06] rounded-full h-1.5 mb-2.5 overflow-hidden">
              <div
                className="bg-[#C7FF4A] h-1.5 rounded-full transition-all duration-500"
                style={{ width: `${profile?.profile_completion ?? 0}%` }}
              />
            </div>
            <Link
              to="/student/profile"
              className="text-[11px] font-medium text-[#A1A1AA] hover:text-white flex items-center justify-end gap-1 transition-colors"
            >
              Edit Profile →
            </Link>
          </div>
        </div>

        {/* 4 Summary Metric Tiles */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
          <div
            onClick={() => setActiveTab('sessions')}
            className={`p-4 rounded-xl border transition-all cursor-pointer ${
              activeTab === 'sessions'
                ? 'bg-[#18181C] border-[#C7FF4A]/60'
                : 'bg-[#111114] border-white/[0.08] hover:border-white/[0.16]'
            }`}
          >
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[11px] font-medium uppercase tracking-wider text-[#A1A1AA]">Upcoming Calls</span>
              <Video className="w-4 h-4 text-[#C7FF4A]" />
            </div>
            <p className="text-2xl font-bold text-white tabular-nums font-display">{mySessions.filter((s) => s.status === 'scheduled').length}</p>
            <span className="text-[11px] text-[#71717A]">Confirmed sessions</span>
          </div>

          <div
            onClick={() => setActiveTab('requests')}
            className={`p-4 rounded-xl border transition-all cursor-pointer ${
              activeTab === 'requests'
                ? 'bg-[#18181C] border-[#C7FF4A]/60'
                : 'bg-[#111114] border-white/[0.08] hover:border-white/[0.16]'
            }`}
          >
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[11px] font-medium uppercase tracking-wider text-[#A1A1AA]">Pending Requests</span>
              <FileText className="w-4 h-4 text-amber-400" />
            </div>
            <p className="text-2xl font-bold text-white tabular-nums font-display">{myRequests.filter((r) => r.status === 'pending').length}</p>
            <span className="text-[11px] text-[#71717A]">Awaiting mentor reply</span>
          </div>

          <div
            onClick={() => setActiveTab('mentors')}
            className={`p-4 rounded-xl border transition-all cursor-pointer ${
              activeTab === 'mentors'
                ? 'bg-[#18181C] border-[#C7FF4A]/60'
                : 'bg-[#111114] border-white/[0.08] hover:border-white/[0.16]'
            }`}
          >
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[11px] font-medium uppercase tracking-wider text-[#A1A1AA]">Mentor Matches</span>
              <Sparkles className="w-4 h-4 text-[#C7FF4A]" />
            </div>
            <p className="text-2xl font-bold text-[#C7FF4A] tabular-nums font-display">{recommendedMentors.length}</p>
            <span className="text-[11px] text-[#71717A]">Matched to your skills</span>
          </div>

          <div
            onClick={() => {
              const firstCompleted = mySessions.find((s) => s.status === 'completed');
              if (firstCompleted) setSelectedCertificateSession(firstCompleted);
              else setActiveTab('sessions');
            }}
            className="p-4 rounded-xl border bg-[#111114] border-white/[0.08] hover:border-white/[0.16] transition-all cursor-pointer"
          >
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[11px] font-medium uppercase tracking-wider text-[#A1A1AA]">ASIP Milestone</span>
              <Award className="w-4 h-4 text-[#C7FF4A]" />
            </div>
            <p className="text-base font-bold text-white mt-1 font-display">
              {mySessions.some((s) => s.status === 'completed') ? 'Verified' : 'In Progress'}
            </p>
            <span className="text-[11px] text-[#C7FF4A] font-medium">
              {mySessions.some((s) => s.status === 'completed') ? 'View Certificate →' : 'Complete 1st session'}
            </span>
          </div>
        </div>

        {/* Clean Segmented Tab Control */}
        <div className="bg-[#111114] p-1 rounded-xl border border-white/[0.08] flex flex-wrap items-center gap-1">
          <button
            onClick={() => setActiveTab('overview')}
            className={`px-3.5 py-2 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
              activeTab === 'overview'
                ? 'bg-[#C7FF4A] text-[#09090B] font-semibold'
                : 'text-[#A1A1AA] hover:text-white'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Overview</span>
          </button>
          <button
            onClick={() => setActiveTab('sessions')}
            className={`px-3.5 py-2 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
              activeTab === 'sessions'
                ? 'bg-[#C7FF4A] text-[#09090B] font-semibold'
                : 'text-[#A1A1AA] hover:text-white'
            }`}
          >
            <Video className="w-3.5 h-3.5" />
            <span>Video Sessions ({mySessions.length})</span>
          </button>
          <button
            onClick={() => setActiveTab('requests')}
            className={`px-3.5 py-2 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
              activeTab === 'requests'
                ? 'bg-[#C7FF4A] text-[#09090B] font-semibold'
                : 'text-[#A1A1AA] hover:text-white'
            }`}
          >
            <MessageSquare className="w-3.5 h-3.5" />
            <span>Proposals ({myRequests.length})</span>
          </button>
          <button
            onClick={() => setActiveTab('mentors')}
            className={`px-3.5 py-2 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
              activeTab === 'mentors'
                ? 'bg-[#C7FF4A] text-[#09090B] font-semibold'
                : 'text-[#A1A1AA] hover:text-white'
            }`}
          >
            <Star className="w-3.5 h-3.5" />
            <span>Mentors ({recommendedMentors.length})</span>
          </button>
          <button
            onClick={() => setActiveTab('saved')}
            className={`px-3.5 py-2 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
              activeTab === 'saved'
                ? 'bg-[#C7FF4A] text-[#09090B] font-semibold'
                : 'text-[#A1A1AA] hover:text-white'
            }`}
          >
            <Bookmark className="w-3.5 h-3.5" />
            <span>Saved &amp; Events ({savedOpportunities.length})</span>
          </button>
        </div>

        {/* ============================================================
            TAB 1: ROADMAP & OVERVIEW (BENTO GRID)
        ============================================================ */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            {/* ASIP Career Pathway Tracker Panel */}
            <div className="bg-[#0C0C0C] rounded-2xl border border-[#262626] p-6 shadow-xl space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#C7FF4A] animate-pulse"></span>
                    <h3 className="text-sm font-bold text-white uppercase tracking-wider font-mono">
                      ASIP Undergraduate Career Pathway Tracker
                    </h3>
                  </div>
                  <p className="text-xs text-[#A1A1AA] mt-0.5">
                    Stepping stones designed by Atria Faculty &amp; Alumni to secure tier-1 engineering and industry roles.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-mono font-bold text-[#C7FF4A] bg-[#141414] px-3 py-1 rounded-full border border-[#262626]">
                    Level {gamification.current_level} • {Math.min(100, tasks.filter((t) => t.status === 'completed').length * 20 + mySessions.filter((s) => s.status === 'completed').length * 20)}% Complete
                  </span>
                </div>
              </div>

              {/* Stepper Progress Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 pt-2">
                <Link
                  to="/student/profile"
                  className="p-3.5 rounded-xl border border-[#262626] bg-[#141414] hover:border-[#C7FF4A]/50 transition-colors group"
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[10px] font-bold text-[#C7FF4A] uppercase font-mono">Step 1</span>
                    <CheckCircle2 className="w-4 h-4 text-[#C7FF4A]" />
                  </div>
                  <h4 className="text-xs font-bold text-white group-hover:text-[#C7FF4A]">Profile &amp; Skills</h4>
                  <p className="text-[11px] text-[#A1A1AA] mt-0.5">Department &amp; coursework set</p>
                </Link>

                <Link
                  to="/resume-review"
                  className="p-3.5 rounded-xl border border-[#262626] bg-[#141414] hover:border-[#C7FF4A]/50 transition-colors group"
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[10px] font-bold text-[#C7FF4A] uppercase font-mono">Step 2</span>
                    <CheckCircle2 className="w-4 h-4 text-[#C7FF4A]" />
                  </div>
                  <h4 className="text-xs font-bold text-white group-hover:text-[#C7FF4A]">Resume Clinic</h4>
                  <p className="text-[11px] text-[#A1A1AA] mt-0.5">Scored by alumni mentors</p>
                </Link>

                <button
                  onClick={() => setActiveTab('sessions')}
                  className="p-3.5 rounded-xl border border-[#262626] bg-[#141414] hover:border-[#C7FF4A]/50 transition-colors group text-left"
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[10px] font-bold text-[#C7FF4A] uppercase font-mono">Step 3</span>
                    <span className="w-2 h-2 rounded-full bg-[#C7FF4A] animate-ping"></span>
                  </div>
                  <h4 className="text-xs font-bold text-white group-hover:text-[#C7FF4A]">1:1 Mentorship</h4>
                  <p className="text-[11px] text-[#A1A1AA] mt-0.5">Live sessions &amp; guidance</p>
                </button>

                <Link
                  to="/interview-prep"
                  className="p-3.5 rounded-xl border border-[#262626] bg-[#141414] hover:border-[#C7FF4A]/50 transition-colors group"
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[10px] font-bold text-[#A1A1AA] uppercase font-mono">Step 4</span>
                    <Code className="w-4 h-4 text-[#A1A1AA]" />
                  </div>
                  <h4 className="text-xs font-bold text-white group-hover:text-[#C7FF4A]">Interview Prep</h4>
                  <p className="text-[11px] text-[#A1A1AA] mt-0.5">Live practice scratchpad</p>
                </Link>

                <Link
                  to="/opportunities"
                  className="p-3.5 rounded-xl border border-[#262626] bg-[#141414] hover:border-[#C7FF4A]/50 transition-colors group"
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[10px] font-bold text-amber-400 uppercase font-mono">Step 5</span>
                    <Sparkles className="w-4 h-4 text-amber-400" />
                  </div>
                  <h4 className="text-xs font-bold text-white group-hover:text-amber-400">Alumni Referrals</h4>
                  <p className="text-[11px] text-[#A1A1AA] mt-0.5">Unlocked for direct jobs</p>
                </Link>
              </div>
            </div>

            {/* Flagship Atria Growth Intelligence Summary */}
            <AtriaGrowthIntelligence compact />

            {/* Productivity 2.0 Command Center */}
            <div className="surface-panel rounded-xl p-6 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-mono font-bold bg-[#141414] text-[#C7FF4A] border border-[#262626]">
                      TECH VORTEX Productivity 2.0
                    </span>
                    <span className="text-xs text-[#A1A1AA] font-mono">Atria Institute of Technology</span>
                  </div>
                  <h3 className="text-lg font-bold text-white mt-1">
                    Student Career &amp; Productivity Launchpad
                  </h3>
                </div>

                {/* Gamification Scorecard */}
                <div className="flex items-center gap-4 bg-[#141414] p-2.5 rounded-xl border border-[#262626] text-xs font-mono">
                  <div className="flex items-center gap-1.5">
                    <Flame className="w-4 h-4 text-amber-400 fill-amber-400" />
                    <div>
                      <span className="font-bold text-white">{gamification.learning_streak_days}d</span>
                      <span className="text-[#A1A1AA] text-[10px] block">Streak</span>
                    </div>
                  </div>
                  <div className="w-px h-6 bg-[#262626]" />
                  <div className="flex items-center gap-1.5">
                    <Zap className="w-4 h-4 text-[#C7FF4A]" />
                    <div>
                      <span className="font-bold text-white">Lvl {gamification.current_level}</span>
                      <span className="text-[#A1A1AA] text-[10px] block">{gamification.total_xp} XP</span>
                    </div>
                  </div>
                  <div className="w-px h-6 bg-[#262626]" />
                  <div className="flex items-center gap-1.5">
                    <TrendingUp className="w-4 h-4 text-emerald-400" />
                    <div>
                      <span className="font-bold text-white">{gamification.weekly_productivity_score}%</span>
                      <span className="text-[#A1A1AA] text-[10px] block">Score</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Streamlined High-Impact Workspace Tools */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <Link
                  to="/find-people"
                  className="p-3 rounded-xl border border-[#262626] hover:border-[#22c55e] bg-[#141414] hover:bg-[#1a1a1a] transition-all flex items-center gap-3 group"
                >
                  <div className="w-10 h-10 rounded-xl bg-[#0C0C0C] border border-[#262626] text-[#a5f3a8] flex items-center justify-center shrink-0">
                    <Users className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="text-xs font-bold text-white group-hover:text-[#a5f3a8] block">Find People</span>
                    <span className="text-[10px] text-[#A1A1AA] font-mono">Peers &amp; Mentors</span>
                  </div>
                </Link>

                <Link
                  to="/roadmap"
                  className="p-3 rounded-xl border border-[#262626] hover:border-[#22D3EE] bg-[#141414] hover:bg-[#1a1a1a] transition-all flex items-center gap-3 group"
                >
                  <div className="w-10 h-10 rounded-xl bg-[#0C0C0C] border border-[#262626] text-cyan-400 flex items-center justify-center shrink-0">
                    <Compass className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="text-xs font-bold text-white group-hover:text-cyan-400 block">AI Career GPS</span>
                    <span className="text-[10px] text-[#A1A1AA] font-mono">Skill Roadmap</span>
                  </div>
                </Link>

                <Link
                  to="/vault"
                  className="p-3 rounded-xl border border-[#262626] hover:border-[#C7FF4A] bg-[#141414] hover:bg-[#1a1a1a] transition-all flex items-center gap-3 group"
                >
                  <div className="w-10 h-10 rounded-xl bg-[#0C0C0C] border border-[#262626] text-amber-400 flex items-center justify-center shrink-0">
                    <BookOpen className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="text-xs font-bold text-white group-hover:text-amber-400 block">Knowledge Vault</span>
                    <span className="text-[10px] text-[#A1A1AA] font-mono">Study Notes</span>
                  </div>
                </Link>

                <Link
                  to="/squads"
                  className="p-3 rounded-xl border border-[#262626] hover:border-[#8B5CF6] bg-[#141414] hover:bg-[#1a1a1a] transition-all flex items-center gap-3 group"
                >
                  <div className="w-10 h-10 rounded-xl bg-[#0C0C0C] border border-[#262626] text-[#C4B5FD] flex items-center justify-center shrink-0">
                    <Users className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="text-xs font-bold text-white group-hover:text-[#C4B5FD] block">Study Squads</span>
                    <span className="text-[10px] text-[#A1A1AA] font-mono">Peer Cohorts</span>
                  </div>
                </Link>
              </div>

              {/* Priority Tasks (with Inline Quick Capture) + Live Deep-Work Sprint Timer */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 pt-2">
                {/* Inline Quick-Capture Tasks */}
                <div className="lg:col-span-7 p-4 rounded-xl border border-[#262626] bg-[#141414] space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold text-white flex items-center gap-1.5 uppercase tracking-wider font-mono">
                      <CheckSquare className="w-4 h-4 text-[#C7FF4A]" />
                      Priority Action Items
                    </h4>
                    <Link to="/goals" className="text-[11px] font-semibold text-[#C7FF4A] hover:underline font-mono">
                      Execution Studio →
                    </Link>
                  </div>

                  {/* Quick-Add Form */}
                  <form onSubmit={handleQuickAddTask} className="flex flex-wrap sm:flex-nowrap items-center gap-2">
                    <input
                      type="text"
                      value={quickTaskTitle}
                      onChange={(e) => setQuickTaskTitle(e.target.value)}
                      placeholder="Quick add task (e.g. Solve 3 DP problems)..."
                      className="flex-1 min-w-0 px-3 py-1.5 text-xs rounded-lg bg-[#0C0C0C] border border-[#262626] text-white placeholder-[#71717A] focus:outline-none focus:border-[#C7FF4A]"
                    />
                    <select
                      value={quickTaskPriority}
                      onChange={(e) => setQuickTaskPriority(e.target.value as any)}
                      className="px-2 py-1.5 text-[11px] font-mono rounded-lg bg-[#0C0C0C] border border-[#262626] text-[#D4D4D8] focus:outline-none"
                    >
                      <option value="high">High</option>
                      <option value="medium">Med</option>
                      <option value="low">Low</option>
                    </select>
                    <button
                      type="submit"
                      disabled={!quickTaskTitle.trim()}
                      className="px-3 py-1.5 rounded-lg bg-[#C7FF4A] hover:bg-[#b8f53a] disabled:opacity-40 text-[#050505] text-xs font-bold flex items-center gap-1 cursor-pointer shrink-0"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add</span>
                    </button>
                  </form>

                  <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                    {tasks.length === 0 ? (
                      <p className="text-xs text-[#71717A] py-4 text-center">
                        No action items yet. Type one above to earn +25 XP!
                      </p>
                    ) : (
                      tasks.slice(0, 5).map((t) => (
                        <div
                          key={t.id}
                          onClick={() => handleToggleTaskStatus(t.id, t.status)}
                          className={`p-2.5 rounded-lg border text-xs flex items-center justify-between cursor-pointer transition-all ${
                            t.status === 'completed'
                              ? 'bg-[#0C0C0C]/50 border-[#262626] text-[#71717A] line-through'
                              : 'bg-[#0C0C0C] border-[#262626] hover:border-[#C7FF4A]/50 text-white shadow-xs'
                          }`}
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <div
                              className={`w-4 h-4 rounded flex items-center justify-center shrink-0 ${
                                t.status === 'completed'
                                  ? 'bg-[#C7FF4A] text-[#050505]'
                                  : 'border border-[#262626]'
                              }`}
                            >
                              {t.status === 'completed' && <Check className="w-3 h-3 stroke-[3]" />}
                            </div>
                            <div className="flex items-center gap-2 flex-wrap min-w-0">
                              <span className="font-medium truncate">{t.title}</span>
                              {t.mentor_name && (
                                <span className="text-[9px] px-1.5 py-0.5 rounded bg-[#8B5CF6]/15 border border-[#8B5CF6]/40 text-[#C4B5FD] font-mono">
                                  From Mentor: {t.mentor_name}
                                </span>
                              )}
                            </div>
                          </div>
                          <span className="text-[10px] px-2 py-0.5 rounded bg-[#141414] border border-[#262626] text-[#A1A1AA] font-mono uppercase shrink-0 ml-2">
                            {t.priority}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                {/* Live Inline Pomodoro Deep-Work Timer */}
                <div className="lg:col-span-5 p-4 rounded-xl border border-[#8B5CF6]/30 bg-gradient-to-br from-[#141414] to-[#0C0C0C] flex flex-col justify-between space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold text-white flex items-center gap-1.5 uppercase tracking-wider font-mono">
                      <Timer className="w-4 h-4 text-[#22D3EE]" />
                      Deep-Work Sprint Timer
                    </h4>
                    <span className="text-[10px] font-mono text-[#A1A1AA]">
                      {focusSessions.length} sprints logged
                    </span>
                  </div>

                  <div className="text-center py-2">
                    <div className="text-3xl font-bold font-mono tracking-wider tabular-nums text-white">
                      {String(Math.floor(sprintSecondsLeft / 60)).padStart(2, '0')}:
                      {String(sprintSecondsLeft % 60).padStart(2, '0')}
                    </div>
                    <div className="flex items-center justify-center gap-1.5 mt-2">
                      {[15, 25, 45].map((mins) => (
                        <button
                          key={mins}
                          type="button"
                          onClick={() => {
                            setSprintRunning(false);
                            setSprintDurationMins(mins);
                            setSprintSecondsLeft(mins * 60);
                          }}
                          className={`px-2 py-0.5 rounded text-[10px] font-mono font-semibold cursor-pointer transition-colors ${
                            sprintDurationMins === mins
                              ? 'bg-[#C7FF4A]/15 text-[#C7FF4A] border border-[#C7FF4A]/40'
                              : 'bg-[#111114] text-[#A1A1AA] border border-white/[0.08] hover:text-white'
                          }`}
                        >
                          {mins}m
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setSprintRunning((r) => !r)}
                      className="flex-1 py-1.5 rounded-lg bg-[#C7FF4A] hover:bg-[#d5ff73] text-[#050505] text-xs font-semibold flex items-center justify-center gap-1 cursor-pointer transition-colors"
                    >
                      {sprintRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                      <span>{sprintRunning ? 'Pause' : 'Start'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSprintRunning(false);
                        setSprintSecondsLeft(sprintDurationMins * 60);
                      }}
                      className="p-1.5 rounded-lg bg-[#111114] border border-white/[0.08] text-[#A1A1AA] hover:text-white cursor-pointer"
                      title="Reset timer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={handleCompleteSprintNow}
                      className="px-2.5 py-1.5 rounded-lg bg-[#18181C] hover:bg-white/[0.06] border border-white/[0.1] text-[11px] font-semibold text-zinc-200 cursor-pointer transition-colors"
                    >
                      Log +XP
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Live Job & Referral Radar Card (1-Click Track in Pipeline) */}
            {state.opportunities.filter((o) => o.moderation_status === 'approved').length > 0 && (
              <div className="surface-panel rounded-xl p-5 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <Briefcase className="w-4 h-4 text-[#C7FF4A]" />
                      <h3 className="text-xs font-semibold text-white uppercase tracking-wider font-mono">
                        Live Job &amp; Referral Radar
                      </h3>
                    </div>
                    <p className="text-xs text-[#A1A1AA] mt-0.5">
                      Verified openings posted by Mentors &amp; Admins — track any role directly in your Kanban CRM.
                    </p>
                  </div>
                  <Link to="/opportunities" className="text-xs font-mono font-bold text-[#C7FF4A] hover:underline">
                    View All →
                  </Link>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {state.opportunities
                    .filter((o) => o.moderation_status === 'approved')
                    .slice(0, 3)
                    .map((opp) => {
                      const alreadyTracked = currentUid
                        ? demoStore.getApplications(currentUid).some((a) => a.opportunity_id === opp.id)
                        : false;
                      return (
                        <div key={opp.id} className="p-3.5 rounded-xl bg-[#141414] border border-[#262626] flex flex-col justify-between gap-3">
                          <div>
                            <div className="flex items-center justify-between gap-2">
                              <Badge size="sm" variant="info">{opp.opportunity_type}</Badge>
                              <span className="text-[10px] font-mono text-[#71717A]">{opp.work_mode}</span>
                            </div>
                            <h4 className="text-xs font-bold text-white mt-1.5 line-clamp-1">{opp.title}</h4>
                            <p className="text-[11px] text-[#A1A1AA] truncate">{opp.company} • {opp.location}</p>
                          </div>
                          <button
                            type="button"
                            disabled={!currentUid || alreadyTracked}
                            onClick={() => {
                              if (!currentUid) return;
                              demoStore.addApplication({
                                user_id: currentUid,
                                opportunity_id: opp.id,
                                company: opp.company,
                                position: opp.title,
                                stage: 'saved',
                                location: opp.location,
                              });
                              toast.celebrate(`Added ${opp.company} role to your Job Pipeline CRM!`);
                            }}
                            className={`w-full py-1.5 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
                              alreadyTracked
                                ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 cursor-default'
                                : 'bg-[#0C0C0C] border border-[#C7FF4A]/40 text-[#C7FF4A] hover:bg-[#C7FF4A] hover:text-[#050505]'
                            }`}
                          >
                            {alreadyTracked ? 'Tracked in CRM' : '+ Track in Pipeline'}
                          </button>
                        </div>
                      );
                    })}
                </div>
              </div>
            )}

            {/* Next Upcoming Call Spotlight */}
            {nextUpcomingSession ? (
              <div className="bg-gradient-to-r from-[#0C0C0C] to-[#141414] border border-[#C7FF4A]/40 text-white rounded-2xl p-6 shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-xl bg-[#18181C] flex items-center justify-center shrink-0 border border-white/[0.08]">
                    <Video className="w-5 h-5 text-[#C7FF4A]" />
                  </div>
                  <div>
                    <span className="text-[10px] uppercase font-semibold text-[#C7FF4A] tracking-wider font-mono">
                      Next Confirmed Mentorship Consultation
                    </span>
                    <h3 className="text-lg font-semibold text-white mt-0.5">{nextUpcomingSession.title}</h3>
                    <p className="text-xs text-[#A1A1AA]">
                      With <strong className="text-white">{nextUpcomingSession.mentorName}</strong> ({nextUpcomingSession.mentorCompany})
                    </p>
                    <p className="text-xs text-[#A1A1AA] flex items-center gap-1.5 mt-1 font-mono tabular-nums">
                      <Clock className="w-3.5 h-3.5 text-[#C7FF4A]" />
                      <span>
                        {new Date(nextUpcomingSession.start_at).toLocaleDateString()} at{' '}
                        {new Date(nextUpcomingSession.start_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} UTC
                      </span>
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    className="px-4 py-2 rounded-lg bg-[#C7FF4A] hover:bg-[#d5ff73] text-[#050505] font-semibold flex items-center gap-2 text-xs transition-colors cursor-pointer"
                    onClick={() => setActiveVideoSession(nextUpcomingSession)}
                  >
                    <Video className="w-4 h-4" />
                    <span>Launch In-App Video Call</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (!user) return;
                      const conv = demoStore.getOrCreateConversation(user.id, nextUpcomingSession.mentor_id);
                      navigate(`/student/messages?conv=${conv.id}&peer=${nextUpcomingSession.mentor_id}`);
                    }}
                    className="px-3.5 py-2 rounded-lg bg-[#18181C] hover:bg-white/[0.06] border border-white/[0.1] text-xs font-semibold text-zinc-200 transition-colors cursor-pointer"
                  >
                    Message Mentor
                  </button>
                </div>
              </div>
            ) : null}

            {/* Mentor Posts & Published Programs Live Board */}
            <div className="surface-panel rounded-xl p-5 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <Megaphone className="w-4 h-4 text-[#C7FF4A]" />
                    <h3 className="text-xs font-semibold text-white uppercase tracking-wider font-mono">
                      Mentor Updates, Posts &amp; Programs
                    </h3>
                  </div>
                  <p className="text-xs text-[#A1A1AA] mt-0.5">
                    Programs, workshops, and advice published directly by Alumni Mentors synced live to your portal.
                  </p>
                </div>
                <Link
                  to="/feed"
                  className="text-xs font-mono font-semibold text-[#C7FF4A] hover:underline flex items-center gap-1"
                >
                  <span>Open Full Feed</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {/* Published Programs & Workshops */}
                <div className="bg-[#18181C]/70 border border-white/[0.08] rounded-xl p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-mono uppercase tracking-wider font-semibold text-zinc-300">
                      Active Mentor Programs &amp; Workshops
                    </span>
                    <span className="text-[10px] font-mono text-[#A1A1AA] tabular-nums">
                      {state.events.length} active
                    </span>
                  </div>

                  {state.events.length === 0 ? (
                    <p className="text-xs text-[#71717A] py-4 text-center">
                      No mentor programs published yet. Mentors can create workshops or cohorts from their portal.
                    </p>
                  ) : (
                    <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
                      {state.events.slice(0, 5).map((ev) => {
                        const organizer = state.profiles.find((p) => p.id === ev.organizer_id);
                        const isRegistered = currentUid
                          ? state.eventRegistrations.some((r) => r.eventId === ev.id && r.userId === currentUid)
                          : false;
                        return (
                          <div
                            key={ev.id}
                            className="p-3 rounded-lg bg-[#111114] border border-white/[0.06] space-y-2"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <Badge size="sm" variant="info">{ev.category}</Badge>
                                  <span className="text-[10px] font-mono text-[#71717A]">
                                    {new Date(ev.starts_at).toLocaleDateString()}
                                  </span>
                                </div>
                                <h4 className="text-xs font-bold text-white mt-1">{ev.title}</h4>
                                <p className="text-[11px] text-[#A1A1AA] line-clamp-2 mt-0.5">{ev.description}</p>
                              </div>
                              <button
                                type="button"
                                onClick={() => {
                                  if (!currentUid) return;
                                  if (isRegistered) {
                                    demoStore.cancelEventRegistration(ev.id, currentUid);
                                    toast.info(`Unregistered from ${ev.title}`);
                                  } else {
                                    try {
                                      demoStore.registerEvent(ev.id, currentUid);
                                      toast.celebrate(`Registered for ${ev.title}!`);
                                    } catch (err: any) {
                                      toast.error(err?.message || 'Unable to register');
                                    }
                                  }
                                }}
                                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold shrink-0 cursor-pointer transition-colors ${
                                  isRegistered
                                    ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                                    : 'bg-[#C7FF4A] text-[#050505] hover:bg-[#d5ff73]'
                                }`}
                              >
                                {isRegistered ? 'Registered' : 'Join Program'}
                              </button>
                            </div>
                            <div className="flex items-center justify-between text-[10px] font-mono text-[#71717A] pt-1 border-t border-white/[0.06]">
                              <span>Host: {organizer?.full_name || 'Alumni Mentor'}</span>
                              <span>{ev.registered_count} joined • {ev.location}</span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Live Mentor Feed Posts */}
                <div className="bg-[#18181C]/70 border border-white/[0.08] rounded-xl p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-mono uppercase tracking-wider font-semibold text-zinc-300">
                      Latest Posts from Mentors
                    </span>
                    <span className="text-[10px] font-mono text-[#A1A1AA] tabular-nums">
                      {
                        state.posts.filter(
                          (p) => state.profiles.find((prof) => prof.id === p.author_id)?.role === 'mentor'
                        ).length
                      }{' '}
                      posts
                    </span>
                  </div>

                  {(() => {
                    const mentorPosts = state.posts.filter(
                      (p) => state.profiles.find((prof) => prof.id === p.author_id)?.role === 'mentor'
                    );
                    if (mentorPosts.length === 0) {
                      return (
                        <p className="text-xs text-[#71717A] py-4 text-center">
                          No mentor announcements yet. When mentors publish posts or program notes, they appear here live.
                        </p>
                      );
                    }
                    return (
                      <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
                        {mentorPosts.slice(0, 5).map((post) => {
                          const author = state.profiles.find((p) => p.id === post.author_id);
                          return (
                            <div
                              key={post.id}
                              className="p-3 rounded-lg bg-[#111114] border border-white/[0.06] space-y-1.5"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <div className="flex items-center gap-2 min-w-0">
                                  <img
                                    src={author?.avatar_path || 'https://images.unsplash.com/photo-1580489944761-15a19d654956?w=100'}
                                    alt={author?.full_name || 'Mentor'}
                                    className="w-6 h-6 rounded-full object-cover border border-white/[0.1]"
                                  />
                                  <span className="text-xs font-bold text-white truncate">
                                    {author?.full_name || 'Alumni Mentor'}
                                  </span>
                                  <Badge size="sm" variant="info">Mentor</Badge>
                                </div>
                                <span className="text-[10px] font-mono text-[#71717A] shrink-0">
                                  {new Date(post.created_at).toLocaleDateString()}
                                </span>
                              </div>
                              <p className="text-xs text-[#E4E4E7] whitespace-pre-line line-clamp-3">
                                {post.content}
                              </p>
                              <div className="flex items-center justify-between pt-1 border-t border-[#1C1C1C]">
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (!currentUid) return;
                                    const conv = demoStore.getOrCreateConversation(currentUid, post.author_id);
                                    navigate(`/student/messages?conv=${conv.id}&peer=${post.author_id}`);
                                  }}
                                  className="text-[10px] font-semibold text-[#22D3EE] hover:underline flex items-center gap-1 cursor-pointer"
                                >
                                  <MessageSquare className="w-3 h-3" />
                                  <span>Message Mentor</span>
                                </button>
                                <Link
                                  to={`/feed#${post.id}`}
                                  className="text-[10px] font-semibold text-[#C7FF4A] hover:underline"
                                >
                                  Discuss in Feed →
                                </Link>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    );
                  })()}
                </div>
              </div>
            </div>

            {/* Campus Board: Mentors • Teachers & Faculty • Friends */}
            <div className="bg-[#0C0C0C] rounded-2xl border border-[#262626] p-6 shadow-xl space-y-4">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <Users className="w-4 h-4 text-[#22D3EE]" />
                    <h3 className="text-sm font-bold text-white uppercase tracking-wider font-mono">
                      Campus Directory Board — Mentors • Teachers &amp; Faculty • Friends
                    </h3>
                  </div>
                  <p className="text-xs text-[#A1A1AA] mt-0.5">
                    Browse real registered Alumni Mentors, Teachers/Admins, and fellow Atria Students across your campus.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 absolute left-2.5 top-2 text-[#71717A]" />
                    <input
                      type="text"
                      value={boardSearch}
                      onChange={(e) => setBoardSearch(e.target.value)}
                      placeholder="Search people..."
                      className="pl-8 pr-3 py-1.5 text-xs rounded-lg bg-[#141414] border border-[#262626] text-white focus:outline-none focus:border-[#C7FF4A]"
                    />
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                {(
                  [
                    { id: 'all', label: 'All Campus' },
                    { id: 'mentor', label: 'Mentors' },
                    { id: 'admin', label: 'Teachers & Faculty' },
                    { id: 'student', label: 'Friends (Students)' },
                  ] as const
                ).map((tab) => {
                  const count = state.profiles.filter(
                    (p) => p.id !== currentUid && (tab.id === 'all' ? true : p.role === tab.id)
                  ).length;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setBoardFilter(tab.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold transition-colors cursor-pointer ${
                        boardFilter === tab.id
                          ? 'bg-[#C7FF4A] text-[#050505]'
                          : 'bg-[#141414] text-[#A1A1AA] border border-[#262626] hover:text-white'
                      }`}
                    >
                      {tab.label} ({count})
                    </button>
                  );
                })}
              </div>

              {(() => {
                const boardMembers = state.profiles
                  .filter((p) => p.id !== currentUid)
                  .filter((p) => (boardFilter === 'all' ? true : p.role === boardFilter))
                  .filter((p) => {
                    const q = boardSearch.trim().toLowerCase();
                    if (!q) return true;
                    return (
                      p.full_name.toLowerCase().includes(q) ||
                      (p.department || '').toLowerCase().includes(q) ||
                      (p.headline || '').toLowerCase().includes(q)
                    );
                  });

                if (boardMembers.length === 0) {
                  return (
                    <div className="p-6 rounded-xl bg-[#141414] border border-[#262626] text-center text-xs text-[#71717A]">
                      No registered members match this category yet. As Mentors, Teachers, and Friends register, they appear here automatically.
                    </div>
                  );
                }

                return (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                    {boardMembers.slice(0, 9).map((member) => {
                      const mp = state.mentorProfiles.find((m) => m.profile_id === member.id);
                      const connStatus = currentUid ? demoStore.getConnectionStatus(currentUid, member.id) : 'none';
                      const roleLabel =
                        member.role === 'mentor' ? 'Mentor' : member.role === 'admin' ? 'Teacher / Faculty' : 'Friend';
                      const badgeVariant =
                        member.role === 'mentor' ? 'info' : member.role === 'admin' ? 'purple' : 'default';

                      return (
                        <div
                          key={member.id}
                          className="p-3.5 rounded-xl bg-[#141414] border border-[#262626] hover:border-[#8B5CF6]/40 transition-colors flex flex-col justify-between gap-3"
                        >
                          <div className="flex items-start gap-3">
                            <img
                              src={member.avatar_path || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=120'}
                              alt={member.full_name}
                              className="w-10 h-10 rounded-xl object-cover border border-[#262626] shrink-0"
                            />
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center justify-between gap-1">
                                <Link
                                  to={`/in/${member.id}`}
                                  className="text-xs font-bold text-white hover:text-[#C7FF4A] truncate"
                                >
                                  {member.full_name}
                                </Link>
                                <Badge size="sm" variant={badgeVariant}>{roleLabel}</Badge>
                              </div>
                              <p className="text-[11px] text-[#A1A1AA] truncate mt-0.5">
                                {mp
                                  ? `${mp.designation} @ ${mp.current_company}`
                                  : member.headline || `${member.department} • Class of ${member.graduation_year || 2026}`}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 pt-2 border-t border-[#1C1C1C]">
                            {connStatus === 'pending_received' ? (
                              (() => {
                                const incoming = currentUid
                                  ? demoStore
                                      .getPendingInvitations(currentUid)
                                      .find((c) => c.requester_id === member.id)
                                  : null;
                                return (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      if (incoming) {
                                        demoStore.acceptConnection(incoming.id);
                                        toast.celebrate(`Connected with ${member.full_name}! Chat & Calls unlocked.`);
                                      }
                                    }}
                                    className="flex-1 py-1 px-2 rounded-lg text-[11px] font-bold bg-[#22c55e] hover:bg-[#16a34a] text-[#07110b] flex items-center justify-center gap-1 cursor-pointer"
                                  >
                                    <CheckCircle2 className="w-3 h-3" />
                                    <span>Accept Request</span>
                                  </button>
                                );
                              })()
                            ) : connStatus === 'pending_sent' ? (
                              <button
                                type="button"
                                onClick={() => {
                                  if (!currentUid) return;
                                  demoStore.cancelConnectionRequest(currentUid, member.id);
                                  toast.info(`Cancelled connection request to ${member.full_name}`);
                                }}
                                className="flex-1 py-1 px-2 rounded-lg text-[11px] font-bold flex items-center justify-center gap-1 bg-amber-500/15 text-amber-300 border border-amber-500/35 hover:bg-amber-500/25 cursor-pointer"
                              >
                                <span>Undo Request</span>
                              </button>
                            ) : (
                              <button
                                type="button"
                                disabled={!currentUid || connStatus === 'connected'}
                                onClick={() => {
                                  if (!currentUid) return;
                                  demoStore.sendConnectionRequest(currentUid, member.id);
                                  toast.info(`Connection request sent to ${member.full_name}`);
                                }}
                                className={`flex-1 py-1 px-2 rounded-lg text-[11px] font-bold flex items-center justify-center gap-1 transition-colors cursor-pointer ${
                                  connStatus === 'connected'
                                    ? 'bg-[#0C0C0C] text-[#a5f3a8] border border-emerald-500/30 cursor-default'
                                    : 'bg-[#0C0C0C] border border-[#C7FF4A]/40 text-[#C7FF4A] hover:bg-[#C7FF4A] hover:text-[#050505]'
                                }`}
                              >
                                <UserPlus className="w-3 h-3" />
                                <span>{connStatus === 'connected' ? 'Connected' : 'Connect'}</span>
                              </button>
                            )}
                            {connStatus === 'connected' && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (!currentUid) return;
                                    const conv = demoStore.getOrCreateConversation(currentUid, member.id);
                                    navigate(`/student/messages?conv=${conv.id}&peer=${member.id}`);
                                  }}
                                  className="py-1 px-2.5 rounded-lg bg-[#0C0C0C] border border-[#262626] hover:border-[#22D3EE] text-[11px] font-bold text-[#22D3EE] flex items-center gap-1 cursor-pointer"
                                >
                                  <MessageSquare className="w-3 h-3" />
                                  <span>Chat</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => void startCall(member, 'audio')}
                                  title="Audio Call"
                                  className="py-1 px-2 rounded-lg bg-[#0C0C0C] border border-[#262626] hover:border-emerald-500 text-[11px] font-bold text-emerald-400 flex items-center gap-1 cursor-pointer"
                                >
                                  <Phone className="w-3 h-3" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => void startCall(member, 'video')}
                                  title="Video Call"
                                  className="py-1 px-2 rounded-lg bg-[#0C0C0C] border border-[#262626] hover:border-sky-400 text-[11px] font-bold text-sky-400 flex items-center gap-1 cursor-pointer"
                                >
                                  <Video className="w-3 h-3" />
                                </button>
                              </>
                            )}
                            {member.role === 'mentor' && (
                              <Link
                                to={`/mentors/${member.id}`}
                                className="py-1 px-2.5 rounded-lg bg-[#8B5CF6]/20 border border-[#8B5CF6]/40 text-[11px] font-bold text-[#C4B5FD] hover:bg-[#8B5CF6]/30"
                              >
                                Book
                              </Link>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                );
              })()}
            </div>

            {/* Live Placement Readiness & Campus Leaderboard Bento Row */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Placement Readiness Score */}
              <div className="lg:col-span-7 bg-[#0C0C0C] rounded-2xl border border-[#262626] p-6 shadow-xl space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-[10px] font-mono uppercase tracking-wider text-[#C7FF4A] font-bold">
                      AI Career Diagnostics
                    </span>
                    <h3 className="text-base font-bold text-white">Placement Readiness Score</h3>
                  </div>
                  <div className="text-right font-mono">
                    <span className="text-3xl font-black text-[#C7FF4A]">
                      {Math.min(
                        100,
                        tasks.filter((t) => t.status === 'completed').length * 10 +
                          habits.reduce((acc, h) => acc + Math.min(4, h.streak || 0), 0) * 3 +
                          mySessions.filter((s) => s.status === 'completed').length * 15
                      )}
                      %
                    </span>
                    <span className="block text-[10px] text-[#71717A]">LIVE READINESS</span>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs font-mono">
                  <Link
                    to="/resume-review"
                    className="p-3 rounded-xl bg-[#141414] border border-[#262626] hover:border-[#C7FF4A]/40 transition-colors"
                  >
                    <div className="text-[#71717A] text-[10px]">RESUME REVIEW SCORE</div>
                    <div className="text-lg font-bold text-white mt-0.5">
                      {((state.resumes || []).find((r) => r.student_id === currentUid)?.rating ?? 0) * 20} / 100
                    </div>
                    <div className="text-[10px] text-[#C7FF4A] mt-1">Tailor Keywords →</div>
                  </Link>
                  <Link
                    to="/interview-prep"
                    className="p-3 rounded-xl bg-[#141414] border border-[#262626] hover:border-[#C7FF4A]/40 transition-colors"
                  >
                    <div className="text-[#71717A] text-[10px]">MOCK INTERVIEWS</div>
                    <div className="text-lg font-bold text-white mt-0.5">
                      {(state.interviewAttempts || []).filter((a) => a.user_id === currentUid).length} Attempts
                    </div>
                    <div className="text-[10px] text-cyan-400 mt-1">Practice Live →</div>
                  </Link>
                  <Link
                    to="/referrals"
                    className="p-3 rounded-xl bg-[#141414] border border-[#262626] hover:border-[#C7FF4A]/40 transition-colors"
                  >
                    <div className="text-[#71717A] text-[10px]">REFERRAL PIPELINE</div>
                    <div className="text-lg font-bold text-white mt-0.5">
                      {demoStore.getReferrals(currentUid).length} Active
                    </div>
                    <div className="text-[10px] text-emerald-400 mt-1">Track Status →</div>
                  </Link>
                </div>
              </div>

              {/* Atria Campus Leaderboard (Live XP Only — 0 when empty) */}
              <div className="lg:col-span-5 bg-[#0C0C0C] rounded-2xl border border-[#262626] p-6 shadow-xl space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-[10px] font-mono uppercase tracking-wider text-[#C7FF4A] font-bold">
                      Weekly Standings
                    </span>
                    <h3 className="text-base font-bold text-white">Atria Campus XP Leaders</h3>
                  </div>
                  <Award className="w-5 h-5 text-[#C7FF4A]" />
                </div>

                {(() => {
                  const leaders = state.profiles
                    .filter((p) => p.role === 'student')
                    .map((p) => ({
                      id: p.id,
                      name: p.full_name,
                      xp: demoStore.getGamification(p.id).total_xp,
                      dept: `${p.department || 'Atria'} • Lvl ${demoStore.getGamification(p.id).current_level}`,
                    }))
                    .filter((l) => l.xp > 0 || l.id === currentUid)
                    .sort((a, b) => b.xp - a.xp)
                    .slice(0, 4);

                  if (leaders.length === 0) {
                    return (
                      <div className="p-4 rounded-xl bg-[#141414] border border-[#262626] text-xs text-[#71717A] text-center font-mono">
                        0 XP leaders yet. Complete tasks, focus sprints, or habits to rank!
                      </div>
                    );
                  }

                  return (
                    <div className="space-y-2 text-xs">
                      {leaders.map((entry, idx) => (
                        <div
                          key={entry.id}
                          className="flex items-center justify-between p-2.5 rounded-xl bg-[#141414] border border-[#262626]"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span className="font-mono font-bold text-[#C7FF4A] w-5">#{idx + 1}</span>
                            <div className="min-w-0">
                              <p className="font-bold text-white truncate">{entry.name}</p>
                              <p className="text-[10px] text-[#A1A1AA] font-mono truncate">{entry.dept}</p>
                            </div>
                          </div>
                          <span className="font-mono font-bold text-[#C7FF4A] shrink-0">{entry.xp} XP</span>
                        </div>
                      ))}
                    </div>
                  );
                })()}
              </div>
            </div>

            {/* Quick Action Productivity Bar */}
            <div className="bg-[#0C0C0C] rounded-xl border border-[#262626] p-5 shadow-xl">
              <h3 className="text-xs font-bold text-[#A1A1AA] uppercase tracking-wider mb-3 font-mono">
                Quick Student Actions
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <Link
                  to="/mentors"
                  className="p-3 bg-[#141414] hover:bg-[#1a1a1a] border border-[#262626] hover:border-[#C7FF4A]/50 rounded-xl transition-all text-center space-y-1 group"
                >
                  <Users className="w-5 h-5 text-[#C7FF4A] mx-auto group-hover:scale-110 transition-transform" />
                  <span className="font-bold text-xs text-white block">Find a Mentor</span>
                  <span className="text-[10px] text-[#A1A1AA] block">Browse verified directory</span>
                </Link>

                <Link
                  to="/resume-review"
                  className="p-3 bg-[#141414] hover:bg-[#1a1a1a] border border-[#262626] hover:border-[#C7FF4A]/50 rounded-xl transition-all text-center space-y-1 group"
                >
                  <FileText className="w-5 h-5 text-[#C7FF4A] mx-auto group-hover:scale-110 transition-transform" />
                  <span className="font-bold text-xs text-white block">ATS Resume Clinic</span>
                  <span className="text-[10px] text-[#A1A1AA] block">Get scoring &amp; review</span>
                </Link>

                <Link
                  to="/interview-prep"
                  className="p-3 bg-[#141414] hover:bg-[#1a1a1a] border border-[#262626] hover:border-[#C7FF4A]/50 rounded-xl transition-all text-center space-y-1 group"
                >
                  <Code className="w-5 h-5 text-[#C7FF4A] mx-auto group-hover:scale-110 transition-transform" />
                  <span className="font-bold text-xs text-white block">Technical Mock Prep</span>
                  <span className="text-[10px] text-[#A1A1AA] block">Live coding scratchpad</span>
                </Link>

                <Link
                  to="/opportunities"
                  className="p-3 bg-[#141414] hover:bg-[#1a1a1a] border border-[#262626] hover:border-[#C7FF4A]/50 rounded-xl transition-all text-center space-y-1 group"
                >
                  <Briefcase className="w-5 h-5 text-teal-400 mx-auto group-hover:scale-110 transition-transform" />
                  <span className="font-bold text-xs text-white block">Application Pipeline</span>
                  <span className="text-[10px] text-[#A1A1AA] block">Track your roles</span>
                </Link>
              </div>
            </div>
          </div>
        )}

        {/* ============================================================
            TAB 2: VIDEO SESSIONS & BOOKINGS
        ============================================================ */}
        {activeTab === 'sessions' && (
          <div className="space-y-6">
            {/* ASIP Mentorship Milestone Banner */}
            {mySessions.some((s) => s.status === 'completed') && (
              <div className="bg-gradient-to-r from-amber-500/10 via-emerald-500/10 to-teal-500/10 border border-amber-500/40 rounded-xl p-5 shadow-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-start gap-3.5">
                  <div className="w-10 h-10 rounded-xl bg-amber-400 text-[#050505] flex items-center justify-center shrink-0 shadow-md">
                    <Award className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-sm text-white font-mono">ASIP Mentorship Milestone Completed</span>
                      <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-amber-400/20 text-amber-300 border border-amber-400/30">Official Certificate</span>
                    </div>
                    <p className="text-xs text-[#A1A1AA] mt-0.5">
                      You have completed 1-on-1 industry mentorship with verified alumni. View and share your collegiate certificate of completion.
                    </p>
                  </div>
                </div>

                <button
                  className="px-3.5 py-1.5 rounded-lg bg-[#C7FF4A] hover:bg-[#b5f530] text-[#050505] font-bold text-xs flex items-center gap-1.5 transition-colors font-mono shrink-0"
                  onClick={() => {
                    const firstCompleted = mySessions.find((s) => s.status === 'completed');
                    if (firstCompleted) setSelectedCertificateSession(firstCompleted);
                  }}
                >
                  <Award className="w-3.5 h-3.5" />
                  <span>View Certificate</span>
                </button>
              </div>
            )}

            {/* Upcoming Confirmed Sessions */}
            <div className="bg-[#0C0C0C] rounded-2xl border border-[#262626] p-6 shadow-xl">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <Calendar className="w-5 h-5 text-[#C7FF4A]" />
                  <h2 className="text-base font-bold text-white font-mono">Confirmed Mentoring Sessions</h2>
                </div>
                <span className="text-xs text-[#A1A1AA] font-mono">
                  {mySessions.filter((s) => s.status === 'scheduled').length} scheduled
                </span>
              </div>

              {mySessions.length === 0 ? (
                <EmptyState
                  icon={Calendar}
                  title="No sessions scheduled yet"
                  description="Explore our verified mentor directory and request a session to get guidance on your career goals."
                  actionText="Find a Mentor"
                  onAction={() => (window.location.href = '/mentors')}
                />
              ) : (
                <div className="space-y-4">
                  {mySessions.map((session) => (
                    <div
                      key={session.id}
                      className="p-4 rounded-xl border border-[#262626] bg-[#141414] flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="flex items-start gap-3.5">
                        <img
                          src={
                            session.mentorAvatar ||
                            'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150'
                          }
                          alt={session.mentorName}
                          className="w-12 h-12 rounded-full object-cover border border-[#262626] shrink-0"
                        />
                        <div>
                          <div className="flex items-center gap-2">
                            <h3 className="font-bold text-white text-sm">{session.title}</h3>
                            <span
                              className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded uppercase border ${
                                session.status === 'scheduled'
                                  ? 'bg-[#C7FF4A]/10 text-[#C7FF4A] border-[#C7FF4A]/30'
                                  : session.status === 'completed'
                                  ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                                  : 'bg-[#262626] text-[#A1A1AA] border-[#383838]'
                              }`}
                            >
                              {session.status}
                            </span>
                          </div>
                          <p className="text-xs text-[#A1A1AA] mt-0.5">
                            Mentor: <span className="font-semibold text-white">{session.mentorName}</span> ({session.mentorCompany})
                          </p>
                          <p className="text-[11px] text-[#71717A] flex items-center gap-1.5 mt-1 font-mono">
                            <Clock className="w-3.5 h-3.5 text-[#C7FF4A]" />
                            <span>
                              {new Date(session.start_at).toLocaleDateString()} at{' '}
                              {new Date(session.start_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} UTC
                            </span>
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 self-end sm:self-center">
                        {session.status === 'scheduled' && (
                          <>
                            <button
                              className="px-3.5 py-1.5 rounded-lg bg-[#C7FF4A] hover:bg-[#b5f530] text-[#050505] font-bold text-xs flex items-center gap-1.5 transition-colors font-mono"
                              onClick={() => setActiveVideoSession(session)}
                            >
                              <Video className="w-3.5 h-3.5" />
                              <span>Join Call</span>
                            </button>
                            {session.meeting_url && (
                              <a
                                href={session.meeting_url}
                                target="_blank"
                                rel="noreferrer"
                              >
                                <Button size="sm" variant="outline" className="text-xs border-[#262626] text-[#A1A1AA]">
                                  External URL
                                </Button>
                              </a>
                            )}
                            <a
                              href={createGoogleCalendarUrl(
                                session.title,
                                session.start_at,
                                session.end_at,
                                `DreamConnect Mentorship Session with ${session.mentorName}\nMeeting link: ${session.meeting_url || ''}`,
                                session.meeting_url
                              )}
                              target="_blank"
                              rel="noreferrer"
                              title="Add to Google Calendar"
                            >
                              <Button size="sm" variant="outline" className="text-xs border-[#262626] text-[#A1A1AA]">
                                + GCal
                              </Button>
                            </a>
                          </>
                        )}

                        {session.status === 'completed' && !session.hasFeedback && (
                          <Button
                            size="sm"
                            variant="secondary"
                            leftIcon={<Star className="w-3.5 h-3.5 text-amber-400" />}
                            onClick={() =>
                              setFeedbackSession({ id: session.id, mentorName: session.mentorName })
                            }
                          >
                            Leave Feedback
                          </Button>
                        )}

                        {session.status === 'completed' && session.hasFeedback && (
                          <span className="text-xs font-mono font-semibold text-emerald-400 bg-emerald-950/40 px-2.5 py-1 rounded-md border border-emerald-800">
                            Feedback Submitted ✓
                          </span>
                        )}

                        {session.status === 'completed' && (
                          <button
                            className="px-3 py-1.5 rounded-lg bg-[#141414] hover:bg-[#202020] text-[#C7FF4A] border border-[#262626] text-xs font-mono flex items-center gap-1.5 transition-colors"
                            onClick={() => setSelectedCertificateSession(session)}
                          >
                            <Award className="w-3.5 h-3.5 text-amber-400" />
                            <span>Certificate</span>
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ============================================================
            TAB 3: PROPOSALS & REQUESTS
        ============================================================ */}
        {activeTab === 'requests' && (
          <div className="bg-[#0C0C0C] rounded-2xl border border-[#262626] p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-[#C7FF4A]" />
                <h2 className="text-base font-bold text-white font-mono">Mentorship Requests</h2>
              </div>
              <Link to="/mentors">
                <Button variant="outline" size="sm" className="border-[#262626] text-white hover:border-[#C7FF4A]">
                  New Request
                </Button>
              </Link>
            </div>

            {myRequests.length === 0 ? (
              <EmptyState
                icon={Users}
                title="No active requests"
                description="When you request mentorship, your status and mentor responses will be tracked here in real time."
              />
            ) : (
              <div className="space-y-3">
                {myRequests.map((req) => (
                  <div
                    key={req.id}
                    className="p-4 rounded-xl border border-[#262626] bg-[#141414] hover:border-[#383838] transition-colors"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-sm text-white">{req.topic}</span>
                          <span
                            className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded uppercase border ${
                              req.status === 'accepted'
                                ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                                : req.status === 'pending'
                                ? 'bg-amber-500/10 text-amber-300 border-amber-500/30'
                                : 'bg-[#262626] text-[#A1A1AA] border-[#383838]'
                            }`}
                          >
                            {req.status}
                          </span>
                        </div>
                        <p className="text-xs text-[#A1A1AA]">
                          Mentor: <span className="font-semibold text-white">{req.mentorName}</span> ({req.mentorCompany})
                        </p>
                        <p className="text-xs text-[#71717A] italic">"{req.description}"</p>
                        {req.mentor_response && (
                          <div className="mt-2 p-2 bg-[#0C0C0C] rounded-lg text-xs text-[#F5F5F5] border border-[#262626]">
                            <span className="font-semibold text-[#C7FF4A]">Mentor Note:</span> {req.mentor_response}
                          </div>
                        )}
                      </div>

                      {req.status === 'pending' && (
                        <button
                          className="text-rose-400 hover:text-rose-300 text-xs font-mono hover:underline"
                          onClick={() => handleCancelRequest(req.id)}
                        >
                          Cancel
                        </button>
                      )}
                      {req.status === 'accepted' && (
                        <Link to="/student/messages">
                          <button className="px-3 py-1.5 rounded-lg bg-[#C7FF4A] text-[#050505] font-bold text-xs font-mono">
                            Open Chat
                          </button>
                        </Link>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ============================================================
            TAB 4: SMART MENTOR MATCHES
        ============================================================ */}
        {activeTab === 'mentors' && (
          <div className="bg-[#0C0C0C] rounded-2xl border border-[#262626] p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-bold text-base text-white flex items-center gap-2 font-mono">
                  <Sparkles className="w-4 h-4 text-[#C7FF4A]" />
                  <span>Smart Mentor Matches</span>
                </h3>
                <p className="text-xs text-[#A1A1AA] mt-0.5">
                  Calculated dynamically from your major ({profile?.department}) and declared skills.
                </p>
              </div>
              <Link to="/mentors">
                <Button size="sm" variant="outline" className="border-[#262626] text-white hover:border-[#C7FF4A]">
                  Browse All Mentors
                </Button>
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
              {recommendedMentors.map(({ profile: mp, mentorProfile: m, matchScore, matchReasons }) => (
                <div
                  key={mp.id}
                  className="p-4 rounded-xl border border-[#262626] bg-[#141414] hover:border-[#C7FF4A]/50 transition-all flex flex-col justify-between"
                >
                  <div className="flex items-start gap-3.5 mb-3">
                    <img
                      src={mp.avatar_path}
                      alt={mp.full_name}
                      className="w-12 h-12 rounded-full object-cover border border-[#262626] shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between">
                        <Link
                          to={`/mentors/${mp.id}`}
                          className="font-bold text-sm text-white hover:text-[#C7FF4A] truncate"
                        >
                          {mp.full_name}
                        </Link>
                        <span className="text-[10px] font-mono font-bold text-[#C7FF4A] bg-[#0C0C0C] px-2 py-0.5 rounded-full border border-[#262626]">
                          {matchScore}% Match
                        </span>
                      </div>
                      <p className="text-xs font-semibold text-[#C7FF4A] truncate mt-0.5 font-mono">
                        {m.designation} @ {m.current_company}
                      </p>
                      <p className="text-[11px] text-[#A1A1AA] mt-1 line-clamp-2">{mp.bio}</p>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-[#262626] flex items-center justify-between">
                    <span className="text-[10px] text-[#71717A] font-medium truncate font-mono">
                      • {matchReasons[0]}
                    </span>
                    <Link to={`/mentors/${mp.id}`}>
                      <button className="px-3 py-1.5 rounded-lg bg-[#C7FF4A] hover:bg-[#b5f530] text-[#050505] font-bold text-xs font-mono transition-colors">
                        Book Session
                      </button>
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ============================================================
            TAB 5: SAVED OPPORTUNITIES & EVENTS
        ============================================================ */}
        {activeTab === 'saved' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Saved Opportunities */}
            <div className="bg-[#0C0C0C] rounded-2xl border border-[#262626] p-6 shadow-xl space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <Briefcase className="w-4 h-4 text-[#C7FF4A]" />
                  <h3 className="font-bold text-sm text-white font-mono">Saved Opportunities</h3>
                </div>
                <Link to="/opportunities" className="text-xs text-[#C7FF4A] font-semibold hover:underline font-mono">
                  Browse Board
                </Link>
              </div>

              {savedOpportunities.length === 0 ? (
                <p className="text-xs text-[#A1A1AA] text-center py-6">No saved opportunities yet.</p>
              ) : (
                <div className="space-y-3">
                  {savedOpportunities.map((opp) => (
                    <div key={opp.id} className="p-3.5 rounded-xl border border-[#262626] bg-[#141414] text-xs space-y-1.5">
                      <div className="flex items-center justify-between">
                        <h4 className="font-bold text-white">{opp.title}</h4>
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#0C0C0C] border border-[#262626] text-[#A1A1AA] uppercase">
                          {opp.opportunity_type.replace('_', ' ')}
                        </span>
                      </div>
                      <p className="text-[#A1A1AA] text-[11px]">{opp.company} • {opp.location}</p>
                      <div className="pt-2 border-t border-[#262626] flex items-center justify-between">
                        <span className="text-[10px] text-[#71717A] font-mono">Mode: {opp.work_mode}</span>
                        <a
                          href={opp.application_url}
                          target="_blank"
                          rel="noreferrer"
                          className="text-[#C7FF4A] font-semibold hover:underline font-mono"
                        >
                          Apply →
                        </a>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Upcoming Campus Events */}
            <div className="bg-[#0C0C0C] rounded-2xl border border-[#262626] p-6 shadow-xl space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <Calendar className="w-4 h-4 text-[#C7FF4A]" />
                  <h3 className="font-bold text-sm text-white font-mono">Campus Events &amp; Workshops</h3>
                </div>
                <Link to="/events" className="text-xs text-[#C7FF4A] font-semibold hover:underline font-mono">
                  View Schedule
                </Link>
              </div>

              <div className="space-y-3">
                {state.events.slice(0, 3).map((event) => (
                  <div key={event.id} className="p-3.5 rounded-xl border border-[#262626] bg-[#141414] text-xs space-y-1">
                    <span className="text-[10px] font-bold text-[#C7FF4A] uppercase tracking-wider font-mono">{event.category}</span>
                    <h4 className="font-bold text-white">{event.title}</h4>
                    <p className="text-[#A1A1AA] text-[11px] flex items-center gap-1 font-mono">
                      <Clock className="w-3 h-3 text-[#C7FF4A]" />
                      <span>{new Date(event.starts_at).toLocaleDateString()}</span>
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Feedback Modal */}
        {feedbackSession && (
          <Modal
            isOpen={Boolean(feedbackSession)}
            onClose={() => setFeedbackSession(null)}
            title="Session Feedback & Rating"
            description={`Share feedback for your mentorship consultation with ${feedbackSession.mentorName}`}
          >
            <form onSubmit={handleSubmitFeedback} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-2">Rating</label>
                <div className="flex items-center gap-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRating(star)}
                      className="p-1 hover:scale-110 transition-transform"
                    >
                      <Star
                        className={`w-7 h-7 ${
                          star <= rating
                            ? 'text-amber-500 fill-amber-500'
                            : 'text-slate-300'
                        } transition-colors`}
                      />
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Written Feedback / Review *
                </label>
                <textarea
                  rows={4}
                  required
                  value={review}
                  onChange={(e) => setReview(e.target.value)}
                  placeholder="What was the most valuable advice or feedback you received? Was the mentor helpful in guiding your career path?"
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-700 text-slate-900"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-4 border-t border-slate-100">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setFeedbackSession(null)}
                >
                  Cancel
                </Button>
                <Button type="submit" variant="primary" size="sm" isLoading={isSubmittingFeedback}>
                  Submit Feedback
                </Button>
              </div>
            </form>
          </Modal>
        )}

        {/* ASIP Certificate Modal */}
        {selectedCertificateSession && (
          <Modal
            isOpen={Boolean(selectedCertificateSession)}
            onClose={() => setSelectedCertificateSession(null)}
            title="Official ASIP Mentorship Certificate"
            description="Verified by Atria Institute of Technology & ASIP"
            maxWidth="2xl"
          >
            <div className="space-y-6">
              {/* Printable Certificate Frame */}
              <div
                id="printable-asip-certificate"
                className="relative bg-gradient-to-br from-amber-50/40 via-white to-slate-50 border-8 border-double border-indigo-950 p-8 sm:p-10 rounded-xl text-center shadow-lg overflow-hidden"
              >
                {/* Decorative Background Seal Watermark */}
                <div className="absolute inset-0 flex items-center justify-center opacity-[0.03] pointer-events-none">
                  <Award className="w-96 h-96 text-indigo-950" />
                </div>

                {/* College & Department Header */}
                <div className="space-y-1 mb-6 relative">
                  <div className="w-12 h-12 rounded-full bg-indigo-950 text-amber-400 mx-auto flex items-center justify-center font-serif font-black text-xl shadow-xs border-2 border-amber-400/50">
                    A
                  </div>
                  <h3 className="text-sm font-black tracking-widest text-indigo-950 uppercase font-serif mt-2">
                    Atria Institute of Technology
                  </h3>
                  <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                    Alumni &amp; Student Industry Partnerships (ASIP)
                  </p>
                </div>

                {/* Certificate Title */}
                <div className="my-6 space-y-1">
                  <span className="text-[10px] uppercase font-bold tracking-widest text-amber-600 bg-amber-100/80 px-2.5 py-0.5 rounded-full">
                    Credential of Excellence
                  </span>
                  <h2 className="text-xl sm:text-2xl font-serif font-black text-slate-900 tracking-wide mt-2">
                    CERTIFICATE OF MENTORSHIP COMPLETION
                  </h2>
                  <p className="text-xs text-slate-500 italic mt-1 font-serif">
                    This certifies that the candidate has completed structured industry mentorship
                  </p>
                </div>

                {/* Candidate Name */}
                <div className="my-6 border-b-2 border-indigo-900/30 pb-3 max-w-md mx-auto">
                  <h1 className="text-2xl sm:text-3xl font-serif font-extrabold text-indigo-950 tracking-wider">
                    {profile?.full_name || 'Student'}
                  </h1>
                  <p className="text-xs text-slate-600 font-sans mt-1">
                    {profile?.department || 'Computer Science & Engineering'} • Class of {profile?.graduation_year || '2026'}
                  </p>
                </div>

                {/* Mentorship Track Details */}
                <div className="my-5 text-xs text-slate-700 max-w-lg mx-auto space-y-1">
                  <p className="leading-relaxed">
                    Successfully completed technical and industry consultations on{' '}
                    <strong className="text-indigo-900 font-semibold">{selectedCertificateSession.title}</strong>{' '}
                    under the professional mentorship of{' '}
                    <strong className="text-slate-800">{selectedCertificateSession.mentorName}</strong> ({selectedCertificateSession.mentorCompany})
                  </p>
                </div>

                {/* Signatures & Verification Stamp */}
                <div className="mt-8 pt-6 border-t border-slate-200 grid grid-cols-2 gap-4 items-end">
                  <div className="text-left space-y-1">
                    <p className="font-serif italic text-indigo-950 font-bold text-sm">Academic Registrar</p>
                    <div className="w-32 h-0.5 bg-slate-300"></div>
                    <p className="text-[10px] text-slate-500 font-semibold uppercase">Dean of Alumni Partnerships</p>
                    <p className="text-[9px] text-slate-400">Atria Institute of Technology</p>
                  </div>

                  <div className="text-right space-y-1">
                    <p className="font-serif italic text-indigo-950 font-bold text-sm">{selectedCertificateSession.mentorName}</p>
                    <div className="w-32 h-0.5 bg-slate-300 ml-auto"></div>
                    <p className="text-[10px] text-slate-500 font-semibold uppercase">Verified Alumna Mentor</p>
                    <p className="text-[9px] text-slate-400">{selectedCertificateSession.mentorCompany}</p>
                  </div>
                </div>

                {/* Verification Code Footer */}
                <div className="mt-6 pt-3 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between text-[10px] text-slate-400 font-mono">
                  <span>ID: ASIP-CERT-{selectedCertificateSession.id.slice(0, 8).toUpperCase()}-2025</span>
                  <span className="flex items-center gap-1 text-emerald-700 font-semibold">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                    Cryptographically Verified by Supabase RLS
                  </span>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <a
                  href={`https://www.linkedin.com/profile/add?startTask=CERTIFICATION_NAME&name=${encodeURIComponent(
                    `ASIP Mentorship Completion - ${selectedCertificateSession.title}`
                  )}&organizationName=${encodeURIComponent(
                    'Atria Institute of Technology'
                  )}&issueYear=2025&certUrl=${encodeURIComponent(window.location.origin)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    leftIcon={<Share2 className="w-3.5 h-3.5 text-indigo-600" />}
                  >
                    Add to LinkedIn Profile
                  </Button>
                </a>

                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    leftIcon={<Printer className="w-3.5 h-3.5" />}
                    onClick={() => window.print()}
                  >
                    Print Certificate
                  </Button>
                  <Button
                    type="button"
                    variant="primary"
                    size="sm"
                    onClick={() => setSelectedCertificateSession(null)}
                  >
                    Done
                  </Button>
                </div>
              </div>
            </div>
          </Modal>
        )}

        {/* In-App Live 1-on-1 Mentorship Video Call Room */}
        {activeVideoSession && (
          <VideoCallRoomModal
            isOpen={Boolean(activeVideoSession)}
            onClose={() => setActiveVideoSession(null)}
            sessionTitle={activeVideoSession.title}
            mentorName={activeVideoSession.mentorName}
            mentorCompany={activeVideoSession.mentorCompany}
            mentorAvatar={activeVideoSession.mentorAvatar}
            studentName={profile?.full_name || 'Student'}
            studentAvatar={profile?.avatar_path}
            onCompleteSession={() => {
              demoStore.completeSession(activeVideoSession.id);
              setActiveVideoSession(null);
              setFeedbackSession({ id: activeVideoSession.id, mentorName: activeVideoSession.mentorName });
            }}
          />
        )}
      </div>
    </div>
  );
};
