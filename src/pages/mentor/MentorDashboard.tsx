import React, { useState, useMemo, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Users,
  Calendar,
  Clock,
  CheckCircle2,
  Video,
  Star,
  Sparkles,
  AlertCircle,
  MessageSquare,
  ShieldCheck,
  Settings,
  Briefcase,
  ChevronRight,
  UserCheck,
  Award,
  ArrowLeftRight,
  MessagesSquare,
  BarChart3,
  Plus,
  UserPlus,
  UserMinus,
  Megaphone,
  Trash2,
  Send,
} from 'lucide-react';
import { Button } from '../../components/common/Button';
import { Badge } from '../../components/common/Badge';
import { Modal } from '../../components/common/Modal';
import { EmptyState } from '../../components/common/EmptyState';
import { VideoCallRoomModal } from '../../components/mentorship/VideoCallRoomModal';
import { useAuth } from '../../context/AuthContext';
import { useCall } from '../../context/CallContext';
import { useToast } from '../../context/ToastContext';
import { demoStore } from '../../services/demoStore';
import { createGoogleCalendarUrl } from '../../utils/calendar';

type DashboardTab = 'overview' | 'requests' | 'sessions' | 'availability' | 'feedback';

export const MentorDashboard: React.FC = () => {
  const { user, profile, mentorProfile, updateMentorProfile } = useAuth();
  const { startCall } = useCall();
  const navigate = useNavigate();
  const toast = useToast();
  const [refreshTick, setRefreshTick] = useState(0);
  useEffect(() => demoStore.subscribe(() => setRefreshTick((t) => t + 1)), []);
  const state = demoStore.getState();

  const [activeTab, setActiveTab] = useState<DashboardTab>('overview');
  const [requestFilter, setRequestFilter] = useState<'all' | 'pending' | 'accepted' | 'completed'>('all');

  // Broadcast Task to All Active Mentees Modal State
  const [isBroadcastModalOpen, setIsBroadcastModalOpen] = useState(false);
  const [broadcastTitle, setBroadcastTitle] = useState('');
  const [broadcastDesc, setBroadcastDesc] = useState('');

  const handleBroadcastTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !broadcastTitle.trim()) return;
    const count = demoStore.broadcastTaskToCohort(
      user.id,
      profile?.full_name || 'Alumni Mentor',
      broadcastTitle.trim(),
      broadcastDesc.trim()
    );
    if (count === 0) {
      toast.info('No active mentees in your cohort yet. Add a student first.');
    } else {
      toast.celebrate(`Assigned task to all ${count} active mentee(s)!`);
    }
    setIsBroadcastModalOpen(false);
    setBroadcastTitle('');
    setBroadcastDesc('');
  };

  // Add Student Directly to Cohort Modal State
  const [isAddStudentModalOpen, setIsAddStudentModalOpen] = useState(false);
  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [cohortTopic, setCohortTopic] = useState('ASIP Career & Engineering Mentorship');

  // Create Program / Broadcast Post Modal State
  const [isCreateProgramModalOpen, setIsCreateProgramModalOpen] = useState(false);
  const [publishMode, setPublishMode] = useState<'program' | 'post'>('program');
  const [programTitle, setProgramTitle] = useState('');
  const [programDesc, setProgramDesc] = useState('');
  const [programCategory, setProgramCategory] = useState('Workshop');
  const [programDate, setProgramDate] = useState(() => {
    const d = new Date(Date.now() + 86400000 * 2);
    d.setMinutes(0, 0, 0);
    return d.toISOString().slice(0, 16);
  });
  const [programLocation, setProgramLocation] = useState('Virtual Live Room • DreamConnect');
  const [programBroadcastPost, setProgramBroadcastPost] = useState(true);

  const handleAddStudentToCohort = (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !selectedStudentId) return;
    const targetStudent = state.profiles.find((p) => p.id === selectedStudentId);
    demoStore.addMenteeDirect(user.id, selectedStudentId, cohortTopic.trim() || 'Mentorship Cohort');
    toast.celebrate(`Added ${targetStudent?.full_name || 'student'} to your active mentees!`);
    setIsAddStudentModalOpen(false);
    setSelectedStudentId('');
  };

  const handleRemoveStudentFromCohort = (studentId: string, studentName: string) => {
    if (!user) return;
    if (window.confirm(`Remove ${studentName} from your active mentorship cohort?`)) {
      demoStore.removeMenteeDirect(user.id, studentId);
      toast.info(`${studentName} was removed from your mentorship cohort.`, 'Mentee Removed');
    }
  };

  const handleCreateProgramOrPost = (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (publishMode === 'program') {
      if (!programTitle.trim()) return;
      const startIso = new Date(programDate || Date.now() + 86400000).toISOString();
      const endIso = new Date(new Date(startIso).getTime() + 3600000).toISOString();
      demoStore.createEvent({
        title: programTitle.trim(),
        description: programDesc.trim() || `Led by Mentor ${profile?.full_name || 'Alumni'}`,
        category: programCategory,
        starts_at: startIso,
        ends_at: endIso,
        timezone: 'IST',
        location: programLocation.trim() || 'Virtual Live Room',
        organizer_id: user.id,
        capacity: 100,
      });
      if (programBroadcastPost) {
        demoStore.addPost(
          user.id,
          `[New ${programCategory}] ${programTitle.trim()}\n\n${programDesc.trim()}\n\nSchedule: ${new Date(startIso).toLocaleString()} • ${programLocation.trim()}`,
          'advice',
          undefined,
          ['MentorProgram', programCategory.replace(/\s+/g, '')]
        );
      }
      toast.celebrate('Program published! Students can now see and register for it.');
    } else {
      if (!programDesc.trim()) return;
      demoStore.addPost(
        user.id,
        programTitle.trim() ? `${programTitle.trim()}\n\n${programDesc.trim()}` : programDesc.trim(),
        'advice',
        undefined,
        ['MentorUpdate', 'CareerGuidance']
      );
      toast.celebrate('Mentor post published directly to the Student Portal & Feed!');
    }
    setIsCreateProgramModalOpen(false);
    setProgramTitle('');
    setProgramDesc('');
  };

  // Modals state
  const [activeSchedulingReq, setActiveSchedulingReq] = useState<{
    id: string;
    studentId: string;
    studentName: string;
    topic: string;
  } | null>(null);

  const [sessionTitle, setSessionTitle] = useState('');
  const [sessionStart, setSessionStart] = useState('');
  const [sessionEnd, setSessionEnd] = useState('');
  const [meetingUrl, setMeetingUrl] = useState('');
  const [meetingMethod, setMeetingMethod] = useState<'google_meet' | 'zoom' | 'teams' | 'in_person'>('google_meet');
  const [schedulingError, setSchedulingError] = useState('');
  const [isScheduling, setIsScheduling] = useState(false);

  // Decline modal state
  const [declineReqId, setDeclineReqId] = useState<string | null>(null);
  const [declineReason, setDeclineReason] = useState('');

  // Video call modal state
  const [activeVideoSession, setActiveVideoSession] = useState<any | null>(null);

  // Assign task to mentee modal
  const [assignTaskTarget, setAssignTaskTarget] = useState<{ studentId: string; studentName: string } | null>(null);
  const [assignTaskTitle, setAssignTaskTitle] = useState('');
  const [assignTaskDesc, setAssignTaskDesc] = useState('');

  const handleAssignTaskToMentee = (e: React.FormEvent) => {
    e.preventDefault();
    if (!assignTaskTarget || !user || !assignTaskTitle.trim()) return;
    demoStore.addTask({
      user_id: assignTaskTarget.studentId,
      title: assignTaskTitle.trim(),
      description: assignTaskDesc.trim() || `Assigned by Mentor ${profile?.full_name || 'Alumni'}`,
      priority: 'high',
      status: 'todo',
      category: 'Mentorship',
      tags: ['Mentor-Assigned'],
      subtasks: [],
      assigned_by_mentor_id: user.id,
      mentor_name: profile?.full_name || 'Alumni Mentor',
    });
    demoStore.addNotification({
      recipient_id: assignTaskTarget.studentId,
      title: 'New Action Task from Mentor',
      body: `${profile?.full_name || 'Your mentor'} assigned "${assignTaskTitle.trim()}" to your workspace.`,
      type: 'system',
    });
    toast.celebrate(`Assigned task to ${assignTaskTarget.studentName}!`);
    setAssignTaskTarget(null);
    setAssignTaskTitle('');
    setAssignTaskDesc('');
  };

  // Availability modal
  const [isAvailabilityModalOpen, setIsAvailabilityModalOpen] = useState(false);
  const [maxMentees, setMaxMentees] = useState(mentorProfile?.maximum_active_mentees || 5);
  const [timeWindow, setTimeWindow] = useState(mentorProfile?.availability?.time_window || '18:00 - 20:00 UTC');

  const ALL_DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

  const handleToggleDay = (day: string) => {
    const currentDays = mentorProfile?.availability?.days || ['Tuesday', 'Thursday'];
    const updated = currentDays.includes(day)
      ? currentDays.filter((d) => d !== day)
      : [...currentDays, day];
    updateMentorProfile({
      availability: {
        ...(mentorProfile?.availability || { mode: 'virtual', time_window: '18:00 - 20:00 UTC' }),
        days: updated,
      },
    });
  };

  // Mentor's requests
  const incomingRequests = useMemo(() => {
    return state.requests
      .filter((r) => r.mentor_id === user?.id)
      .map((r) => {
        const studentProf = state.profiles.find((p) => p.id === r.student_id);
        return {
          ...r,
          studentName: studentProf?.full_name || 'Student Mentee',
          studentDept: studentProf?.department || 'Engineering',
          studentYear: studentProf?.graduation_year,
          studentAvatar: studentProf?.avatar_path,
        };
      });
  }, [state.requests, user?.id, state.profiles, refreshTick]);

  // Mentor's sessions
  const scheduledSessions = useMemo(() => {
    return state.sessions
      .filter((s) => s.mentor_id === user?.id)
      .map((s) => {
        const studentProf = state.profiles.find((p) => p.id === s.student_id);
        return {
          ...s,
          studentName: studentProf?.full_name || 'Student Mentee',
          studentAvatar: studentProf?.avatar_path,
        };
      });
  }, [state.sessions, user?.id, state.profiles, refreshTick]);

  // Next upcoming session
  const nextSession = useMemo(() => {
    const upcoming = scheduledSessions
      .filter((s) => s.status === 'scheduled')
      .sort((a, b) => new Date(a.start_at).getTime() - new Date(b.start_at).getTime());
    return upcoming.length > 0 ? upcoming[0] : null;
  }, [scheduledSessions]);

  // Filtered requests
  const filteredRequests = useMemo(() => {
    if (requestFilter === 'all') return incomingRequests;
    return incomingRequests.filter((r) => r.status === requestFilter);
  }, [incomingRequests, requestFilter]);

  // Reviews received
  const myReviews = useMemo(() => {
    return state.feedback.filter((f) => f.mentor_id === user?.id);
  }, [state.feedback, user?.id]);

  const handleAcceptRequest = (requestId: string) => {
    if (mentorProfile?.verification_status !== 'approved') {
      alert('Only administrator-verified alumni mentors can accept mentorship requests.');
      return;
    }
    demoStore.acceptRequest(requestId, 'Accepted by mentor. Let us schedule our session!');
  };

  const handleOpenScheduleModal = (req: (typeof incomingRequests)[0]) => {
    setActiveSchedulingReq({
      id: req.id,
      studentId: req.student_id,
      studentName: req.studentName,
      topic: req.topic,
    });
    setSessionTitle(`Mentorship Consultation: ${req.topic}`);
    const defaultStart = new Date(Date.now() + 2 * 86400000);
    const defaultEnd = new Date(defaultStart.getTime() + 45 * 60000);
    setSessionStart(defaultStart.toISOString().slice(0, 16));
    setSessionEnd(defaultEnd.toISOString().slice(0, 16));
    setSchedulingError('');
  };

  const handleConfirmSchedule = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeSchedulingReq || !user) return;

    setIsScheduling(true);
    setSchedulingError('');
    try {
      demoStore.scheduleSession({
        request_id: activeSchedulingReq.id,
        student_id: activeSchedulingReq.studentId,
        mentor_id: user.id,
        title: sessionTitle,
        start_at: new Date(sessionStart).toISOString(),
        end_at: new Date(sessionEnd).toISOString(),
        meeting_method: meetingMethod,
        meeting_url: meetingUrl,
      });
      setIsScheduling(false);
      setActiveSchedulingReq(null);
    } catch (err: any) {
      setIsScheduling(false);
      setSchedulingError(err.message || 'Conflicting session or scheduling error.');
    }
  };

  const handleDeclineRequest = (e: React.FormEvent) => {
    e.preventDefault();
    if (!declineReqId) return;
    demoStore.declineRequest(declineReqId, declineReason || 'Unavailable at requested time.');
    setDeclineReqId(null);
    setDeclineReason('');
  };

  const handleCompleteSession = (sessionId: string) => {
    if (window.confirm('Mark this mentorship session as completed?')) {
      demoStore.completeSession(sessionId);
    }
  };

  const handleSaveAvailability = (e: React.FormEvent) => {
    e.preventDefault();
    updateMentorProfile({
      maximum_active_mentees: maxMentees,
      availability: {
        ...(mentorProfile?.availability || { days: ['Tuesday', 'Thursday'], mode: 'virtual' }),
        time_window: timeWindow,
      },
    });
    setIsAvailabilityModalOpen(false);
  };

  const pendingCount = incomingRequests.filter((r) => r.status === 'pending').length;
  const activeMenteesCount = incomingRequests.filter((r) => r.status === 'accepted').length;

  return (
    <div className="min-h-screen bg-[#09090B] text-[#FAFAFA] py-6 sm:py-8 selection:bg-[#C7FF4A] selection:text-[#09090B]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        {/* Precision Studio Mentor Header */}
        <div className="surface-panel rounded-xl p-6 sm:p-7">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-xl bg-[#C7FF4A] text-[#09090B] flex items-center justify-center font-bold text-lg shrink-0 font-display">
                {profile?.full_name?.charAt(0) || 'M'}
              </div>
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-white/[0.05] border border-white/[0.08] text-[10px] font-medium uppercase tracking-wider text-[#D4D4D8]">
                    <span className={`w-1.5 h-1.5 rounded-full ${mentorProfile?.verification_status === 'approved' ? 'bg-[#C7FF4A]' : 'bg-amber-400'}`} />
                    {mentorProfile?.verification_status === 'approved'
                      ? 'Verified Alumni Mentor'
                      : 'Pending Admin Verification'}
                  </span>
                </div>
                <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight font-display">
                  {profile?.full_name || 'Alumni Mentor'}
                </h1>
                <p className="text-xs font-mono text-[#A1A1AA]">
                  <span className="text-[#C7FF4A] font-semibold">
                    {mentorProfile?.designation || 'Senior Engineer'} @ {mentorProfile?.current_company || 'Partner Company'}
                  </span>{' '}
                  • {profile?.department || 'Engineering'} • Class of {profile?.graduation_year || 2020}
                </p>
              </div>
            </div>

            {/* Quick Action Controls */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setIsAddStudentModalOpen(true)}
                className="px-3.5 py-2 rounded-lg bg-[#C7FF4A] hover:bg-[#d2ff6e] text-[#09090B] text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <UserPlus className="w-4 h-4" />
                <span>Add Student</span>
              </button>
              <button
                type="button"
                onClick={() => setIsCreateProgramModalOpen(true)}
                className="px-3.5 py-2 rounded-lg bg-[#18181C] hover:bg-[#222228] border border-white/[0.12] text-white text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Megaphone className="w-4 h-4 text-[#C7FF4A]" />
                <span>Create Program / Post</span>
              </button>
              <Link
                to="/consultation-room"
                className="px-3.5 py-2 rounded-lg bg-[#18181C] hover:bg-[#222228] border border-white/[0.08] text-[#D4D4D8] hover:text-white text-xs font-medium flex items-center gap-1.5 transition-colors"
              >
                <Video className="w-4 h-4" />
                <span>Video Room</span>
              </Link>
              <button
                type="button"
                onClick={() => window.dispatchEvent(new CustomEvent('alumniconnect:open-copilot'))}
                className="px-3.5 py-2 rounded-lg bg-[#18181C] hover:bg-[#222228] border border-white/[0.08] text-xs font-medium text-[#D4D4D8] hover:text-white flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Sparkles className="w-4 h-4 text-[#C7FF4A]" />
                <span>AI Copilot</span>
              </button>
              <Link
                to="/referrals"
                className="px-3.5 py-2 rounded-lg bg-[#18181C] hover:bg-[#222228] border border-white/[0.08] text-xs font-medium text-[#D4D4D8] hover:text-white flex items-center gap-1.5 transition-colors"
              >
                <Award className="w-4 h-4" />
                <span>Post Referral</span>
              </Link>
            </div>
          </div>
        </div>

        {/* 4 Summary Metric Tiles (Unified Bento Style matching Student Dashboard) */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div
            onClick={() => setActiveTab('requests')}
            className={`p-4 rounded-xl border transition-all cursor-pointer ${
              activeTab === 'requests'
                ? 'bg-[#141414] border-[#C7FF4A] ring-1 ring-[#C7FF4A]/40'
                : 'bg-[#0C0C0C] border-[#262626] hover:border-[#8B5CF6]/50'
            }`}
          >
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs font-mono uppercase tracking-wider text-[#A1A1AA]">Pending Inbox</span>
              <Users className="w-4 h-4 text-[#C7FF4A]" />
            </div>
            <p className="text-2xl font-bold text-[#C7FF4A]">{pendingCount}</p>
            <span className="text-[11px] text-[#71717A]">Awaiting your review</span>
          </div>

          <div
            onClick={() => setActiveTab('sessions')}
            className={`p-4 rounded-xl border transition-all cursor-pointer ${
              activeTab === 'sessions'
                ? 'bg-[#141414] border-[#C7FF4A] ring-1 ring-[#C7FF4A]/40'
                : 'bg-[#0C0C0C] border-[#262626] hover:border-[#8B5CF6]/50'
            }`}
          >
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs font-mono uppercase tracking-wider text-[#A1A1AA]">Active Capacity</span>
              <Calendar className="w-4 h-4 text-[#22D3EE]" />
            </div>
            <p className="text-2xl font-bold text-white">
              {activeMenteesCount} / {mentorProfile?.maximum_active_mentees || 5}
            </p>
            <span className="text-[11px] text-[#71717A]">Current mentee slots</span>
          </div>

          <div
            onClick={() => setActiveTab('sessions')}
            className="p-4 rounded-xl border bg-[#0C0C0C] border-[#262626] hover:border-[#8B5CF6]/50 transition-all cursor-pointer"
          >
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs font-mono uppercase tracking-wider text-[#A1A1AA]">Sessions Done</span>
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            </div>
            <p className="text-2xl font-bold text-emerald-400">
              {mentorProfile?.total_sessions_completed || 0}
            </p>
            <span className="text-[11px] text-[#71717A]">Verified mentoring calls</span>
          </div>

          <div
            onClick={() => setActiveTab('feedback')}
            className={`p-4 rounded-xl border transition-all cursor-pointer ${
              activeTab === 'feedback'
                ? 'bg-[#18181C] border-[#C7FF4A]/70 ring-1 ring-[#C7FF4A]/30'
                : 'surface-panel hover:border-white/[0.14]'
            }`}
          >
            <div className="flex items-center justify-between mb-1">
              <span className="text-[11px] font-mono uppercase tracking-wider text-[#A1A1AA]">Mentor Rating</span>
              <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
            </div>
            <p className="text-2xl font-bold tabular-nums text-amber-400">
              {mentorProfile?.average_rating || 5.0}
            </p>
            <span className="text-[11px] text-[#71717A]">{myReviews.length} student reviews</span>
          </div>
        </div>

        {/* Pending Verification Notice */}
        {mentorProfile?.verification_status !== 'approved' && (
          <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/25 text-amber-200 flex items-start gap-3 text-xs leading-relaxed">
            <AlertCircle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
            <div>
              <span className="font-semibold block text-sm text-white">Account Verification In Progress</span>
              New alumni mentor profiles are verified by College Administrators to maintain network integrity. Once approved, you will appear in the directory and can accept booking requests.
            </div>
          </div>
        )}

        {/* Unified Segmented Pill Tab Control */}
        <div className="bg-[#111114] p-1 rounded-xl border border-white/[0.08] flex flex-wrap items-center gap-1">
          <button
            onClick={() => setActiveTab('overview')}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'overview'
                ? 'bg-[#C7FF4A] text-[#050505]'
                : 'text-[#A1A1AA] hover:text-white hover:bg-white/[0.04]'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Workspace Overview</span>
          </button>

          <button
            onClick={() => setActiveTab('requests')}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'requests'
                ? 'bg-[#C7FF4A] text-[#050505]'
                : 'text-[#A1A1AA] hover:text-white hover:bg-white/[0.04]'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>Student Requests ({pendingCount})</span>
          </button>

          <button
            onClick={() => setActiveTab('sessions')}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'sessions'
                ? 'bg-[#C7FF4A] text-[#050505]'
                : 'text-[#A1A1AA] hover:text-white hover:bg-white/[0.04]'
            }`}
          >
            <Calendar className="w-3.5 h-3.5" />
            <span>Scheduled Sessions ({scheduledSessions.filter((s) => s.status === 'scheduled').length})</span>
          </button>

          <button
            onClick={() => setActiveTab('availability')}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'availability'
                ? 'bg-[#C7FF4A] text-[#050505]'
                : 'text-[#A1A1AA] hover:text-white hover:bg-white/[0.04]'
            }`}
          >
            <Settings className="w-3.5 h-3.5" />
            <span>Schedule &amp; Quota</span>
          </button>

          <button
            onClick={() => setActiveTab('feedback')}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'feedback'
                ? 'bg-[#C7FF4A] text-[#050505]'
                : 'text-[#A1A1AA] hover:text-white'
            }`}
          >
            <Star className="w-3.5 h-3.5" />
            <span>Mentee Feedback ({myReviews.length})</span>
          </button>
        </div>

        {/* ================= TAB 1: OVERVIEW ================= */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            {/* Spotlight Card: Next Upcoming Video Session */}
            {nextSession ? (
              <div className="bg-gradient-to-r from-[#0C0C0C] via-[#141414] to-[#0C0C0C] rounded-2xl p-6 border border-[#8B5CF6]/40 text-white shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div className="space-y-2">
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#8B5CF6]/15 border border-[#8B5CF6]/30 text-xs font-mono text-[#C4B5FD]">
                    <Video className="w-3.5 h-3.5 text-[#C7FF4A]" />
                    <span>Next Upcoming Mentoring Call</span>
                  </div>
                  <h2 className="text-xl font-bold tracking-tight text-white">{nextSession.title}</h2>
                  <div className="flex flex-wrap items-center gap-4 text-xs text-[#A1A1AA]">
                    <span className="flex items-center gap-1.5 font-medium text-white">
                      <UserCheck className="w-3.5 h-3.5 text-[#22D3EE]" />
                      Mentee: {nextSession.studentName}
                    </span>
                    <span className="flex items-center gap-1.5 font-mono">
                      <Clock className="w-3.5 h-3.5 text-[#C7FF4A]" />
                      {new Date(nextSession.start_at).toLocaleDateString()} at{' '}
                      {new Date(nextSession.start_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} UTC
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <Button
                    size="sm"
                    variant="primary"
                    leftIcon={<Video className="w-4 h-4" />}
                    onClick={() => setActiveVideoSession(nextSession)}
                  >
                    Launch Video Room
                  </Button>
                  <Link
                    to="/consultation-room"
                    className="px-3 py-1.5 rounded-lg border border-[#8B5CF6]/40 bg-[#141414] hover:bg-[#1C1C1C] text-xs font-semibold text-[#C4B5FD] transition-colors flex items-center gap-1.5"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-[#C7FF4A]" />
                    <span>AI Scribe Room</span>
                  </Link>
                  <a
                    href={createGoogleCalendarUrl(
                      nextSession.title,
                      nextSession.start_at,
                      nextSession.end_at,
                      `Mentorship Consultation with ${nextSession.studentName}\nMeeting link: ${nextSession.meeting_url || ''}`,
                      nextSession.meeting_url
                    )}
                    target="_blank"
                    rel="noreferrer"
                    className="px-3 py-1.5 rounded-lg border border-[#262626] bg-[#0C0C0C] hover:border-[#C7FF4A]/40 text-xs font-semibold text-white transition-colors flex items-center gap-1.5"
                  >
                    <Calendar className="w-3.5 h-3.5 text-[#22D3EE]" />
                    <span>Sync GCal</span>
                  </a>
                </div>
              </div>
            ) : (
              <div className="surface-panel rounded-xl p-5 flex flex-col sm:flex-row items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#18181C] border border-white/[0.08] flex items-center justify-center text-[#C7FF4A] shrink-0">
                    <Calendar className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-white">No scheduled sessions for today</h3>
                    <p className="text-xs text-[#A1A1AA]">
                      Accept pending student requests or configure office hours to open slots.
                    </p>
                  </div>
                </div>
                <Button size="sm" variant="outline" onClick={() => setActiveTab('requests')} className="text-xs">
                  Review Incoming Requests ({pendingCount})
                </Button>
              </div>
            )}

            {/* Mentor Productivity & Impact Bento Suite */}
            <div className="surface-panel rounded-xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-400 font-semibold">
                    Mentor Productivity Suite
                  </span>
                  <h3 className="text-base font-semibold text-white">Quick Coaching &amp; Network Tools</h3>
                </div>
                <button
                  onClick={() => window.dispatchEvent(new CustomEvent('alumniconnect:open-copilot'))}
                  className="text-xs font-mono text-[#C7FF4A] hover:underline cursor-pointer"
                >
                  Open AI Copilot →
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
                <Link
                  to="/consultation-room"
                  className="p-3.5 rounded-xl border border-white/[0.08] hover:border-white/[0.2] bg-[#18181C]/80 transition-all flex flex-col gap-2 group"
                >
                  <Video className="w-4 h-4 text-[#C7FF4A]" />
                  <div>
                    <div className="text-xs font-semibold text-white group-hover:text-[#C7FF4A]">AI Scribe Room</div>
                    <div className="text-[10px] text-[#71717A] font-mono">Consented summaries</div>
                  </div>
                </Link>
                <Link
                  to="/referrals"
                  className="p-3.5 rounded-xl border border-white/[0.08] hover:border-white/[0.2] bg-[#18181C]/80 transition-all flex flex-col gap-2 group"
                >
                  <Award className="w-4 h-4 text-zinc-300" />
                  <div>
                    <div className="text-xs font-semibold text-white group-hover:text-[#C7FF4A]">Referrals Desk</div>
                    <div className="text-[10px] text-[#71717A] font-mono">Sponsor candidates</div>
                  </div>
                </Link>
                <Link
                  to="/opportunities"
                  className="p-3.5 rounded-xl border border-white/[0.08] hover:border-white/[0.2] bg-[#18181C]/80 transition-all flex flex-col gap-2 group"
                >
                  <Briefcase className="w-4 h-4 text-zinc-300" />
                  <div>
                    <div className="text-xs font-semibold text-white group-hover:text-[#C7FF4A]">Post Jobs</div>
                    <div className="text-[10px] text-[#71717A] font-mono">{mentorProfile?.current_company || 'Company'} roles</div>
                  </div>
                </Link>
                <Link
                  to="/rooms"
                  className="p-3.5 rounded-xl border border-white/[0.08] hover:border-white/[0.2] bg-[#18181C]/80 transition-all flex flex-col gap-2 group"
                >
                  <MessagesSquare className="w-4 h-4 text-emerald-400" />
                  <div>
                    <div className="text-xs font-semibold text-white group-hover:text-emerald-400">Discussion Rooms</div>
                    <div className="text-[10px] text-[#71717A] font-mono">Host topic AMAs</div>
                  </div>
                </Link>
                <Link
                  to="/skill-exchange"
                  className="p-3.5 rounded-xl border border-white/[0.08] hover:border-white/[0.2] bg-[#18181C]/80 transition-all flex flex-col gap-2 group"
                >
                  <ArrowLeftRight className="w-4 h-4 text-amber-400" />
                  <div>
                    <div className="text-xs font-semibold text-white group-hover:text-amber-400">Skill Exchange</div>
                    <div className="text-[10px] text-[#71717A] font-mono">Reverse mentorship</div>
                  </div>
                </Link>
                <Link
                  to="/feed"
                  className="p-3.5 rounded-xl border border-[#262626] hover:border-[#C7FF4A] bg-[#141414] transition-all flex flex-col gap-2 group"
                >
                  <Megaphone className="w-5 h-5 text-[#C7FF4A]" />
                  <div>
                    <div className="text-xs font-bold text-white group-hover:text-[#C7FF4A]">Campus Feed</div>
                    <div className="text-[10px] text-[#71717A] font-mono">Posts &amp; programs</div>
                  </div>
                </Link>
              </div>
            </div>

            {/* Quick Action Hub */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
              <div
                onClick={() => setActiveTab('requests')}
                className="bg-[#0C0C0C] p-4 rounded-xl border border-[#262626] hover:border-[#C7FF4A]/50 transition-all cursor-pointer group"
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="w-8 h-8 rounded-lg bg-[#141414] border border-[#262626] text-[#C7FF4A] flex items-center justify-center font-bold">
                    <Users className="w-4 h-4" />
                  </div>
                  <ChevronRight className="w-4 h-4 text-[#71717A] group-hover:text-[#C7FF4A] transition-colors" />
                </div>
                <h4 className="text-xs font-bold text-white">Student Requests</h4>
                <p className="text-[11px] text-[#A1A1AA] mt-0.5">
                  {pendingCount} awaiting your confirmation
                </p>
              </div>

              <div
                onClick={() => setActiveTab('availability')}
                className="bg-[#0C0C0C] p-4 rounded-xl border border-[#262626] hover:border-[#22D3EE]/50 transition-all cursor-pointer group"
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 flex items-center justify-center font-bold">
                    <Clock className="w-4 h-4" />
                  </div>
                  <ChevronRight className="w-4 h-4 text-[#71717A] group-hover:text-emerald-400 transition-colors" />
                </div>
                <h4 className="text-xs font-bold text-white">Weekly Availability</h4>
                <p className="text-[11px] text-[#A1A1AA] mt-0.5">
                  {(mentorProfile?.availability?.days || []).length} consulting days configured
                </p>
              </div>

              <button
                type="button"
                onClick={() => setIsBroadcastModalOpen(true)}
                className="bg-[#0C0C0C] p-4 rounded-xl border border-[#262626] hover:border-[#C7FF4A]/50 transition-all cursor-pointer group text-left"
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="w-8 h-8 rounded-lg bg-[#C7FF4A]/15 border border-[#C7FF4A]/30 text-[#C7FF4A] flex items-center justify-center font-bold">
                    <Send className="w-4 h-4" />
                  </div>
                  <ChevronRight className="w-4 h-4 text-[#71717A] group-hover:text-[#C7FF4A] transition-colors" />
                </div>
                <h4 className="text-xs font-bold text-white">Broadcast Cohort Task</h4>
                <p className="text-[11px] text-[#A1A1AA] mt-0.5">
                  Push 1 assignment to all {activeMenteesCount} active mentees
                </p>
              </button>

              <Link
                to="/analytics"
                className="bg-[#0C0C0C] p-4 rounded-xl border border-[#262626] hover:border-[#22D3EE]/50 transition-all cursor-pointer group block"
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="w-8 h-8 rounded-lg bg-[#22D3EE]/10 border border-[#22D3EE]/30 text-[#22D3EE] flex items-center justify-center font-bold">
                    <BarChart3 className="w-4 h-4" />
                  </div>
                  <ChevronRight className="w-4 h-4 text-[#71717A] group-hover:text-[#22D3EE] transition-colors" />
                </div>
                <h4 className="text-xs font-bold text-white">College Impact Telemetry</h4>
                <p className="text-[11px] text-[#A1A1AA] mt-0.5">
                  Live alumni placement &amp; session metrics
                </p>
              </Link>
            </div>

            {/* Your Published Programs & Posts Manager */}
            <div className="bg-[#0C0C0C] rounded-xl border border-[#262626] p-5 shadow-xs space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Megaphone className="w-4 h-4 text-[#22D3EE]" />
                  <h3 className="font-bold text-sm text-white">Your Published Programs &amp; Posts (Synced to Students)</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setIsCreateProgramModalOpen(true)}
                  className="px-2.5 py-1 rounded-lg bg-[#C7FF4A]/15 hover:bg-[#C7FF4A]/25 border border-[#C7FF4A]/35 text-[11px] font-semibold text-[#C7FF4A] cursor-pointer transition-colors"
                >
                  + New Program / Post
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-400 block">
                    Workshops &amp; Programs ({state.events.filter((ev) => ev.organizer_id === user?.id).length})
                  </span>
                  {state.events.filter((ev) => ev.organizer_id === user?.id).length === 0 ? (
                    <p className="text-xs text-[#71717A] py-3 bg-[#18181C]/70 rounded-lg px-3 border border-white/[0.06]">
                      No programs created yet. Click "+ New Program / Post" to publish one.
                    </p>
                  ) : (
                    state.events
                      .filter((ev) => ev.organizer_id === user?.id)
                      .map((ev) => (
                        <div key={ev.id} className="p-3 rounded-lg bg-[#18181C] border border-white/[0.06] flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-white truncate">{ev.title}</p>
                            <p className="text-[10px] font-mono text-[#A1A1AA]">
                              {ev.category} • {ev.registered_count} students joined
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              demoStore.deleteEvent(ev.id);
                              toast.info(`Removed program "${ev.title}"`);
                            }}
                            className="p-1.5 rounded-lg text-rose-400 hover:bg-rose-500/10 cursor-pointer shrink-0"
                            title="Delete program"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))
                  )}
                </div>

                <div className="space-y-2">
                  <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-400 block">
                    Your Feed Announcements ({state.posts.filter((p) => p.author_id === user?.id).length})
                  </span>
                  {state.posts.filter((p) => p.author_id === user?.id).length === 0 ? (
                    <p className="text-xs text-[#71717A] py-3 bg-[#18181C]/70 rounded-lg px-3 border border-white/[0.06]">
                      No announcements published yet. Posts appear straight in the Student Portal.
                    </p>
                  ) : (
                    state.posts
                      .filter((p) => p.author_id === user?.id)
                      .slice(0, 4)
                      .map((p) => (
                        <div key={p.id} className="p-3 rounded-lg bg-[#18181C] border border-white/[0.06] flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-xs text-[#E4E4E7] line-clamp-2">{p.content}</p>
                            <p className="text-[10px] font-mono text-[#71717A] mt-0.5">
                              {new Date(p.created_at).toLocaleDateString()} • {p.likes_count} likes
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              demoStore.deletePost(p.id);
                              toast.info('Post removed.');
                            }}
                            className="p-1.5 rounded-lg text-rose-400 hover:bg-rose-500/10 cursor-pointer shrink-0"
                            title="Delete post"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))
                  )}
                </div>
              </div>
            </div>

            {/* Two-Column Overview: Active Mentees & Recent Feedback */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Active Mentees Card */}
              <div className="surface-panel rounded-xl p-5 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Users className="w-4 h-4 text-[#C7FF4A]" />
                    <h3 className="font-semibold text-sm text-white">Active Mentees</h3>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold tabular-nums text-[#A1A1AA]">
                      {activeMenteesCount} / {mentorProfile?.maximum_active_mentees || 5}
                    </span>
                    <button
                      type="button"
                      onClick={() => setIsAddStudentModalOpen(true)}
                      className="px-2.5 py-1 rounded-lg bg-[#C7FF4A]/15 hover:bg-[#C7FF4A]/25 border border-[#C7FF4A]/35 text-[11px] font-semibold text-[#C7FF4A] flex items-center gap-1 cursor-pointer"
                    >
                      <UserPlus className="w-3 h-3" />
                      <span>Add</span>
                    </button>
                  </div>
                </div>

                {incomingRequests.filter((r) => r.status === 'accepted').length === 0 ? (
                  <p className="text-xs text-[#A1A1AA] text-center py-6">
                    No active mentees currently. Click "Add" to enroll a student or accept pending requests.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {incomingRequests
                      .filter((r) => r.status === 'accepted')
                      .map((req) => (
                        <div
                          key={req.id}
                          className="p-3 rounded-lg border border-[#1C1C1C] bg-[#050505] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                        >
                          <div className="flex items-center gap-3">
                            <img
                              src={
                                req.studentAvatar ||
                                'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150'
                              }
                              alt={req.studentName}
                              className="w-9 h-9 rounded-full object-cover border border-[#262626]"
                            />
                            <div>
                              <p className="text-xs font-bold text-white">{req.studentName}</p>
                              <p className="text-[11px] text-[#A1A1AA]">{req.topic}</p>
                            </div>
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5">
                            {(() => {
                              const connStatus = user ? demoStore.getConnectionStatus(user.id, req.student_id) : 'none';
                              if (connStatus === 'connected') {
                                return (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        if (!user) return;
                                        const conv = demoStore.getOrCreateConversation(req.student_id, user.id);
                                        navigate(`/mentor/messages?conv=${conv.id}&peer=${req.student_id}`);
                                      }}
                                      className="px-2.5 py-1.5 rounded-lg bg-[#141414] hover:bg-[#1C1C1C] border border-[#262626] text-[11px] font-semibold text-[#22D3EE] flex items-center gap-1 cursor-pointer"
                                      title="Direct message student"
                                    >
                                      <MessageSquare className="w-3.5 h-3.5" />
                                      <span>Chat</span>
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const sp = state.profiles.find((p) => p.id === req.student_id);
                                        if (sp) void startCall(sp, 'video');
                                      }}
                                      className="px-2.5 py-1.5 rounded-lg bg-[#141414] hover:bg-[#1C1C1C] border border-emerald-500/40 text-[11px] font-semibold text-emerald-400 flex items-center gap-1 cursor-pointer"
                                      title="Start live WebRTC video call"
                                    >
                                      <Video className="w-3.5 h-3.5" />
                                      <span>Call</span>
                                    </button>
                                  </>
                                );
                              }
                              if (connStatus === 'pending_received' && user) {
                                const incoming = demoStore
                                  .getPendingInvitations(user.id)
                                  .find((c) => c.requester_id === req.student_id);
                                return (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      if (incoming) {
                                        demoStore.acceptConnection(incoming.id);
                                        toast.celebrate(`Connected with ${req.studentName}! Chat & Calls unlocked.`);
                                      }
                                    }}
                                    className="px-2.5 py-1.5 rounded-lg bg-[#22c55e] text-[#07110b] text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                                  >
                                    <CheckCircle2 className="w-3.5 h-3.5" />
                                    <span>Accept Connect</span>
                                  </button>
                                );
                              }
                              return connStatus === 'pending_sent' ? (
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (!user) return;
                                    demoStore.cancelConnectionRequest(user.id, req.student_id);
                                    toast.info(`Cancelled connection request to ${req.studentName}`);
                                  }}
                                  className="px-2.5 py-1.5 rounded-lg bg-amber-500/15 border border-amber-500/40 text-[11px] font-semibold text-amber-300 flex items-center gap-1 cursor-pointer"
                                >
                                  <span>Undo Connect</span>
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (!user) return;
                                    demoStore.sendConnectionRequest(user.id, req.student_id);
                                    toast.info(`Connection request sent to ${req.studentName}`);
                                  }}
                                  className="px-2.5 py-1.5 rounded-lg bg-[#141414] border border-[#262626] text-[11px] font-semibold text-[#a5f3a8] flex items-center gap-1 cursor-pointer"
                                >
                                  <UserPlus className="w-3.5 h-3.5" />
                                  <span>Connect</span>
                                </button>
                              );
                            })()}
                            <button
                              type="button"
                              onClick={() => setAssignTaskTarget({ studentId: req.student_id, studentName: req.studentName })}
                              className="px-2.5 py-1.5 rounded-lg bg-[#141414] hover:bg-[#1C1C1C] border border-[#8B5CF6]/40 text-[11px] font-semibold text-[#C4B5FD] flex items-center gap-1 cursor-pointer"
                              title="Push study or coding task straight to mentee Kanban"
                            >
                              <Plus className="w-3.5 h-3.5" />
                              <span>Task</span>
                            </button>
                            <Button
                              size="sm"
                              variant="secondary"
                              className="text-xs"
                              onClick={() => handleOpenScheduleModal(req)}
                            >
                              Schedule Call
                            </Button>
                            <button
                              type="button"
                              onClick={() => handleRemoveStudentFromCohort(req.student_id, req.studentName)}
                              className="px-2 py-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-[11px] font-semibold text-rose-400 flex items-center gap-1 cursor-pointer"
                              title="Remove student from active cohort"
                            >
                              <UserMinus className="w-3.5 h-3.5" />
                              <span>Remove</span>
                            </button>
                          </div>
                        </div>
                      ))}
                  </div>
                )}
              </div>

              {/* Recent Testimonials */}
              <div className="bg-[#0C0C0C] rounded-xl border border-[#262626] p-5 shadow-xs space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Star className="w-4 h-4 text-amber-500" />
                    <h3 className="font-bold text-sm text-white">Recent Mentee Reviews</h3>
                  </div>
                  <button
                    onClick={() => setActiveTab('feedback')}
                    className="text-xs font-bold text-[#C7FF4A] hover:underline"
                  >
                    View All ({myReviews.length})
                  </button>
                </div>

                {myReviews.length === 0 ? (
                  <p className="text-xs text-[#A1A1AA] text-center py-6">
                    No reviews yet. As sessions complete, students will leave ratings here.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {myReviews.slice(0, 2).map((rev) => (
                      <div key={rev.id} className="p-3 rounded-lg border border-[#1C1C1C] bg-[#050505]">
                        <div className="flex items-center gap-1 text-amber-400 mb-1">
                          {[...Array(rev.rating)].map((_, i) => (
                            <Star key={i} className="w-3.5 h-3.5 fill-current" />
                          ))}
                        </div>
                        <p className="text-xs text-[#D4D4D8] italic">"{rev.review}"</p>
                        <span className="text-[10px] text-[#71717A] mt-1 block">
                          {new Date(rev.created_at).toLocaleDateString()}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ================= TAB 2: STUDENT REQUESTS PIPELINE ================= */}
        {activeTab === 'requests' && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#0C0C0C] p-4 rounded-xl border border-[#262626]">
              <div className="flex items-center gap-2">
                <Users className="w-5 h-5 text-[#C7FF4A]" />
                <h2 className="text-base font-bold text-white">Mentorship Request Inbox</h2>
              </div>

              {/* Status Filters */}
              <div className="flex items-center gap-1.5 overflow-x-auto">
                {(['all', 'pending', 'accepted', 'completed'] as const).map((filter) => (
                  <button
                    key={filter}
                    onClick={() => setRequestFilter(filter)}
                    className={`px-3 py-1 rounded-lg text-xs font-semibold capitalize transition-colors ${
                      requestFilter === filter
                        ? 'bg-[#C7FF4A] text-[#050505] shadow-2xs'
                        : 'bg-[#141414] text-[#A1A1AA] hover:bg-[#262626]'
                    }`}
                  >
                    {filter}
                    {filter === 'pending' && pendingCount > 0 && ` (${pendingCount})`}
                  </button>
                ))}
              </div>
            </div>

            {filteredRequests.length === 0 ? (
              <EmptyState
                icon={Users}
                title="No mentorship requests found"
                description={`There are currently no requests with '${requestFilter}' status.`}
              />
            ) : (
              <div className="space-y-3">
                {filteredRequests.map((req) => (
                  <div
                    key={req.id}
                    className="p-5 rounded-xl border border-[#262626] bg-[#0C0C0C] hover:border-[#262626] transition-all shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-4"
                  >
                    <div className="flex items-start gap-4">
                      <img
                        src={
                          req.studentAvatar ||
                          'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150'
                        }
                        alt={req.studentName}
                        className="w-12 h-12 rounded-full object-cover border border-[#262626] shrink-0"
                      />
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-bold text-white text-sm">{req.studentName}</h3>
                          <Badge
                            variant={
                              req.status === 'pending'
                                ? 'warning'
                                : req.status === 'accepted'
                                ? 'success'
                                : req.status === 'completed'
                                ? 'purple'
                                : 'danger'
                            }
                            size="sm"
                          >
                            {req.status.toUpperCase()}
                          </Badge>
                          <span className="text-[11px] text-[#71717A]">
                            {new Date(req.created_at).toLocaleDateString()}
                          </span>
                        </div>
                        <p className="text-xs text-[#A1A1AA]">
                          {req.studentDept} • Class of {req.studentYear}
                        </p>
                        <p className="text-xs font-semibold text-[#C7FF4A] mt-1">Topic: {req.topic}</p>
                        <p className="text-xs text-[#A1A1AA] italic bg-[#050505] p-2.5 rounded-lg border border-[#1C1C1C] max-w-xl">
                          "{req.description}"
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 self-end md:self-center shrink-0">
                      {req.status === 'pending' && (
                        <>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => setDeclineReqId(req.id)}
                            className="text-xs text-rose-600 border-rose-200 hover:bg-rose-50"
                          >
                            Decline
                          </Button>
                          <Button
                            size="sm"
                            variant="primary"
                            onClick={() => handleAcceptRequest(req.id)}
                            className="text-xs"
                          >
                            Accept Request
                          </Button>
                        </>
                      )}

                      {req.status === 'accepted' && (
                        <>
                          <Link to="/mentor/messages">
                            <Button size="sm" variant="outline" className="text-xs">
                              Message Mentee
                            </Button>
                          </Link>
                          <Button
                            size="sm"
                            variant="secondary"
                            className="text-xs font-bold"
                            onClick={() => handleOpenScheduleModal(req)}
                          >
                            Schedule Session
                          </Button>
                        </>
                      )}

                      {req.status === 'completed' && (
                        <span className="text-xs text-purple-700 font-semibold bg-purple-50 px-2.5 py-1 rounded-md border border-purple-200">
                          Session Completed ✓
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ================= TAB 3: SCHEDULED SESSIONS ================= */}
        {activeTab === 'sessions' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between bg-[#0C0C0C] p-4 rounded-xl border border-[#262626]">
              <div className="flex items-center gap-2">
                <Calendar className="w-5 h-5 text-[#C7FF4A]" />
                <h2 className="text-base font-bold text-white">Your Scheduled Consultations</h2>
              </div>
              <span className="text-xs text-[#A1A1AA] font-semibold">
                {scheduledSessions.filter((s) => s.status === 'scheduled').length} upcoming
              </span>
            </div>

            {scheduledSessions.length === 0 ? (
              <EmptyState
                icon={Calendar}
                title="No sessions scheduled"
                description="When you accept student requests and book times, meetings will appear here with Google Meet links."
              />
            ) : (
              <div className="space-y-3">
                {scheduledSessions.map((session) => (
                  <div
                    key={session.id}
                    className="p-5 rounded-xl border border-[#262626] bg-[#0C0C0C] shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="font-bold text-white text-sm">{session.title}</h4>
                        <Badge
                          variant={session.status === 'scheduled' ? 'info' : 'success'}
                          size="sm"
                        >
                          {session.status.toUpperCase()}
                        </Badge>
                      </div>
                      <p className="text-xs text-[#A1A1AA] mt-1">
                        Mentee: <span className="font-semibold text-white">{session.studentName}</span>
                      </p>
                      <p className="text-xs text-[#A1A1AA] flex items-center gap-1.5 mt-1 font-mono">
                        <Clock className="w-3.5 h-3.5 text-[#71717A]" />
                        <span>
                          {new Date(session.start_at).toLocaleDateString()} at{' '}
                          {new Date(session.start_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} UTC
                        </span>
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {session.status === 'scheduled' && (
                        <>
                          <Button
                            size="sm"
                            variant="primary"
                            leftIcon={<Video className="w-3.5 h-3.5" />}
                            onClick={() => setActiveVideoSession(session)}
                          >
                            Join Call
                          </Button>
                          <a
                            href={createGoogleCalendarUrl(
                              session.title,
                              session.start_at,
                              session.end_at,
                              `Mentorship Consultation with ${session.studentName}\nMeeting link: ${session.meeting_url || ''}`,
                              session.meeting_url
                            )}
                            target="_blank"
                            rel="noreferrer"
                            title="Add to Google Calendar"
                          >
                            <Button size="sm" variant="outline" className="text-xs">
                              + GCal
                            </Button>
                          </a>
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() => handleCompleteSession(session.id)}
                            className="text-xs"
                          >
                            Mark Done
                          </Button>
                        </>
                      )}
                      {session.status === 'completed' && (
                        <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-md border border-emerald-200">
                          Completed Session ✓
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ================= TAB 4: SCHEDULE & QUOTA ================= */}
        {activeTab === 'availability' && (
          <div className="bg-[#0C0C0C] rounded-xl border border-[#262626] p-6 shadow-xs space-y-6">
            <div className="flex items-center justify-between border-b border-[#1C1C1C] pb-4">
              <div>
                <h3 className="font-bold text-base text-white">Consultation Availability & Quota</h3>
                <p className="text-xs text-[#A1A1AA] mt-0.5">
                  Set the days and time intervals when students can request 1-on-1 consultations with you.
                </p>
              </div>
              <Button
                size="sm"
                variant="primary"
                onClick={() => setIsAvailabilityModalOpen(true)}
              >
                Edit Preferences
              </Button>
            </div>

            {/* Weekly Days Matrix */}
            <div>
              <span className="text-xs font-bold text-[#F5F5F5] block mb-2">
                Active Consulting Days (Click day to toggle)
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-2">
                {ALL_DAYS.map((day) => {
                  const isSelected = (mentorProfile?.availability?.days || []).includes(day);
                  return (
                    <button
                      key={day}
                      type="button"
                      onClick={() => handleToggleDay(day)}
                      className={`p-3 rounded-xl border text-center transition-all ${
                        isSelected
                          ? 'bg-[#C7FF4A] border-indigo-900 text-white shadow-xs font-bold'
                          : 'bg-[#050505] border-[#262626] text-[#A1A1AA] hover:bg-[#141414]'
                      }`}
                    >
                      <span className="text-xs block font-bold">{day.slice(0, 3)}</span>
                      <span className="text-[10px] mt-1 block opacity-80">
                        {isSelected ? 'Available' : 'Off'}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Capacity Progress Bar */}
            <div className="space-y-2 p-4 bg-[#050505] rounded-xl border border-[#262626]">
              <div className="flex items-center justify-between text-xs font-semibold text-[#D4D4D8]">
                <span>Active Mentee Capacity Gauge</span>
                <span className="text-[#C7FF4A] font-bold">
                  {activeMenteesCount} / {mentorProfile?.maximum_active_mentees || 5} Active Mentees
                </span>
              </div>
              <div className="w-full bg-slate-200 rounded-full h-2.5 overflow-hidden">
                <div
                  className="bg-indigo-600 h-2.5 rounded-full transition-all duration-500"
                  style={{
                    width: `${Math.min(
                      100,
                      (activeMenteesCount / (mentorProfile?.maximum_active_mentees || 5)) * 100
                    )}%`,
                  }}
                />
              </div>
              <p className="text-[11px] text-[#A1A1AA]">
                When you reach maximum capacity, your profile automatically notifies students that slots will reopen next month.
              </p>
            </div>

            {/* Window & Method Details */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-4 rounded-xl border border-[#262626] bg-[#0C0C0C]">
                <p className="text-xs text-[#A1A1AA] font-medium">Standard Meeting Window</p>
                <p className="text-base font-bold text-white mt-1 font-mono">
                  {mentorProfile?.availability?.time_window || '18:00 - 20:00 UTC'}
                </p>
              </div>
              <div className="p-4 rounded-xl border border-[#262626] bg-[#0C0C0C]">
                <p className="text-xs text-[#A1A1AA] font-medium">Consultation Delivery Mode</p>
                <p className="text-base font-bold text-white mt-1 capitalize">
                  {mentorProfile?.availability?.mode || 'Virtual Call Room'}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* ================= TAB 5: MENTEE FEEDBACK ================= */}
        {activeTab === 'feedback' && (
          <div className="bg-[#0C0C0C] rounded-xl border border-[#262626] p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-[#1C1C1C] pb-3">
              <div className="flex items-center gap-2">
                <Star className="w-5 h-5 text-amber-500 fill-amber-500" />
                <h3 className="font-bold text-base text-white">Student Reviews & Ratings</h3>
              </div>
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#D4D4D8]">
                <span className="text-amber-600 font-extrabold text-sm">
                  {mentorProfile?.average_rating || 5.0}
                </span>
                <span>/ 5.0 ({myReviews.length} verified reviews)</span>
              </div>
            </div>

            {myReviews.length === 0 ? (
              <EmptyState
                icon={Star}
                title="No feedback yet"
                description="Once students finish their consultations, their honest reviews will be displayed here."
              />
            ) : (
              <div className="space-y-4 divide-y divide-[#1C1C1C]">
                {myReviews.map((rev) => (
                  <div key={rev.id} className="pt-4 first:pt-0 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1 text-amber-400">
                        {[...Array(rev.rating)].map((_, i) => (
                          <Star key={i} className="w-4 h-4 fill-current" />
                        ))}
                      </div>
                      <span className="text-xs text-[#71717A]">
                        {new Date(rev.created_at).toLocaleDateString()}
                      </span>
                    </div>
                    <p className="text-xs text-[#D4D4D8] italic bg-[#050505] p-3 rounded-lg border border-[#1C1C1C]">
                      "{rev.review}"
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Schedule Session Modal */}
        {activeSchedulingReq && (
          <Modal
            isOpen={Boolean(activeSchedulingReq)}
            onClose={() => setActiveSchedulingReq(null)}
            title="Schedule Mentoring Session"
            description={`Coordinate consultation date and time with ${activeSchedulingReq.studentName}`}
          >
            <form onSubmit={handleConfirmSchedule} className="space-y-4">
              {schedulingError && (
                <div className="p-3 bg-rose-50 text-rose-700 border border-rose-200 rounded-lg text-xs">
                  {schedulingError}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-[#D4D4D8] mb-1">Session Title *</label>
                <input
                  type="text"
                  required
                  value={sessionTitle}
                  onChange={(e) => setSessionTitle(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#262626] rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-700 text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#D4D4D8] mb-1">Start Time (UTC) *</label>
                  <input
                    type="datetime-local"
                    required
                    value={sessionStart}
                    onChange={(e) => setSessionStart(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-[#262626] rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-700"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#D4D4D8] mb-1">End Time (UTC) *</label>
                  <input
                    type="datetime-local"
                    required
                    value={sessionEnd}
                    onChange={(e) => setSessionEnd(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-[#262626] rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-700"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#D4D4D8] mb-1">Meeting Method *</label>
                <select
                  value={meetingMethod}
                  onChange={(e) => setMeetingMethod(e.target.value as any)}
                  className="w-full px-3 py-2 text-sm border border-[#262626] rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-700 bg-[#0C0C0C]"
                >
                  <option value="google_meet">Google Meet</option>
                  <option value="zoom">Zoom</option>
                  <option value="teams">Microsoft Teams</option>
                  <option value="in_person">Campus In-Person</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#D4D4D8] mb-1">Meeting URL or Link *</label>
                <input
                  type="url"
                  required
                  value={meetingUrl}
                  onChange={(e) => setMeetingUrl(e.target.value)}
                  placeholder="https://meet.google.com/..."
                  className="w-full px-3 py-2 text-sm border border-[#262626] rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-700 text-white"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-4 border-t border-[#1C1C1C]">
                <Button type="button" variant="outline" size="sm" onClick={() => setActiveSchedulingReq(null)}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary" size="sm" isLoading={isScheduling}>
                  Confirm &amp; Send Calendar Invite
                </Button>
              </div>
            </form>
          </Modal>
        )}

        {/* Decline Request Modal */}
        {declineReqId && (
          <Modal
            isOpen={Boolean(declineReqId)}
            onClose={() => setDeclineReqId(null)}
            title="Decline Mentorship Request"
            description="Provide an optional friendly explanation for the student"
          >
            <form onSubmit={handleDeclineRequest} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#D4D4D8] mb-1">Reason for declining</label>
                <textarea
                  rows={3}
                  value={declineReason}
                  onChange={(e) => setDeclineReason(e.target.value)}
                  placeholder="e.g. Current active mentee capacity is full this month, please consider requesting next quarter..."
                  className="w-full px-3 py-2 text-sm border border-[#262626] rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-700 text-white"
                />
              </div>
              <div className="flex items-center justify-end gap-2 pt-2">
                <Button type="button" variant="outline" size="sm" onClick={() => setDeclineReqId(null)}>
                  Cancel
                </Button>
                <Button type="submit" variant="danger" size="sm">
                  Confirm Decline
                </Button>
              </div>
            </form>
          </Modal>
        )}

        {/* Availability Settings Modal */}
        <Modal
          isOpen={isAvailabilityModalOpen}
          onClose={() => setIsAvailabilityModalOpen(false)}
          title="Update Availability & Quota"
        >
          <form onSubmit={handleSaveAvailability} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[#D4D4D8] mb-1">Time Window</label>
              <input
                type="text"
                value={timeWindow}
                onChange={(e) => setTimeWindow(e.target.value)}
                placeholder="e.g. 18:00 - 20:00 UTC"
                className="w-full px-3 py-2 text-sm border border-[#262626] rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-700 text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#D4D4D8] mb-1">Maximum Active Mentees</label>
              <input
                type="number"
                min={1}
                max={15}
                value={maxMentees}
                onChange={(e) => setMaxMentees(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm border border-[#262626] rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-700 text-white"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <Button type="button" variant="outline" size="sm" onClick={() => setIsAvailabilityModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="primary" size="sm">
                Save Settings
              </Button>
            </div>
          </form>
        </Modal>

        {/* Assign Task to Student Mentee Modal */}
        <Modal
          isOpen={Boolean(assignTaskTarget)}
          onClose={() => setAssignTaskTarget(null)}
          title={`Assign Action Task to ${assignTaskTarget?.studentName || 'Mentee'}`}
          description="Appears immediately inside the student's Action Items list"
        >
          <form onSubmit={handleAssignTaskToMentee} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[#D4D4D8] mb-1">Task Title</label>
              <input
                type="text"
                required
                value={assignTaskTitle}
                onChange={(e) => setAssignTaskTitle(e.target.value)}
                placeholder="e.g., Implement LRU Cache + submit PR before Friday"
                className="w-full px-3 py-2 text-sm border border-[#262626] rounded-lg bg-[#050505] text-white focus:outline-none focus:border-[#C7FF4A]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#D4D4D8] mb-1">Guidance / Acceptance Criteria</label>
              <textarea
                rows={3}
                value={assignTaskDesc}
                onChange={(e) => setAssignTaskDesc(e.target.value)}
                placeholder="Optional notes, LeetCode links, or architecture rubric..."
                className="w-full px-3 py-2 text-sm border border-[#262626] rounded-lg bg-[#050505] text-white focus:outline-none focus:border-[#C7FF4A]"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" size="sm" onClick={() => setAssignTaskTarget(null)}>
                Cancel
              </Button>
              <Button type="submit" variant="primary" size="sm">
                Assign to Student Workspace
              </Button>
            </div>
          </form>
        </Modal>

        {/* Broadcast Cohort Task Modal */}
        <Modal
          isOpen={isBroadcastModalOpen}
          onClose={() => setIsBroadcastModalOpen(false)}
          title="Broadcast Task to All Active Mentees"
          description={`Pushes an action item simultaneously to all ${activeMenteesCount} active mentee(s)`}
        >
          <form onSubmit={handleBroadcastTask} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[#D4D4D8] mb-1">Assignment Title *</label>
              <input
                type="text"
                required
                value={broadcastTitle}
                onChange={(e) => setBroadcastTitle(e.target.value)}
                placeholder="e.g. Complete 5 Blind-75 Graph problems & share GitHub repo"
                className="w-full px-3 py-2 text-sm border border-[#262626] rounded-lg bg-[#050505] text-white focus:outline-none focus:border-[#C7FF4A]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#D4D4D8] mb-1">Instructions / Rubric</label>
              <textarea
                rows={3}
                value={broadcastDesc}
                onChange={(e) => setBroadcastDesc(e.target.value)}
                placeholder="Describe expected deliverables or deadline..."
                className="w-full px-3 py-2 text-sm border border-[#262626] rounded-lg bg-[#050505] text-white focus:outline-none focus:border-[#C7FF4A]"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" size="sm" onClick={() => setIsBroadcastModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="primary" size="sm">
                Broadcast to Cohort
              </Button>
            </div>
          </form>
        </Modal>

        {/* Add Student Directly to Mentorship Cohort Modal */}
        <Modal
          isOpen={isAddStudentModalOpen}
          onClose={() => setIsAddStudentModalOpen(false)}
          title="Add Student to Mentorship Cohort"
          description="Select a registered Atria student to enroll directly into your active cohort"
        >
          <form onSubmit={handleAddStudentToCohort} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[#D4D4D8] mb-1">Registered Student *</label>
              <select
                required
                value={selectedStudentId}
                onChange={(e) => setSelectedStudentId(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#262626] rounded-lg bg-[#050505] text-white focus:outline-none focus:border-[#C7FF4A]"
              >
                <option value="">Select a registered student...</option>
                {state.profiles
                  .filter((p) => p.role === 'student')
                  .map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.full_name} ({s.department} • Class of {s.graduation_year || 2026})
                    </option>
                  ))}
              </select>
              {state.profiles.filter((p) => p.role === 'student').length === 0 && (
                <p className="text-[11px] text-amber-400 mt-1.5">
                  No students registered yet. Students appear here automatically as soon as they sign up or are added by Admin.
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#D4D4D8] mb-1">Mentorship Focus / Cohort Track</label>
              <input
                type="text"
                value={cohortTopic}
                onChange={(e) => setCohortTopic(e.target.value)}
                placeholder="e.g. System Design & Placement Readiness"
                className="w-full px-3 py-2 text-sm border border-[#262626] rounded-lg bg-[#050505] text-white focus:outline-none focus:border-[#C7FF4A]"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" size="sm" onClick={() => setIsAddStudentModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="primary" size="sm" disabled={!selectedStudentId}>
                Add to Cohort
              </Button>
            </div>
          </form>
        </Modal>

        {/* Create Mentor Program / Workshop / Post Modal */}
        <Modal
          isOpen={isCreateProgramModalOpen}
          onClose={() => setIsCreateProgramModalOpen(false)}
          title="Publish Program or Post to Students"
          description="Everything published here appears live inside the Student Portal & Campus Feed"
        >
          <form onSubmit={handleCreateProgramOrPost} className="space-y-4">
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setPublishMode('program')}
                className={`py-2 px-3 rounded-lg text-xs font-bold transition-colors ${
                  publishMode === 'program'
                    ? 'bg-[#C7FF4A] text-[#050505]'
                    : 'bg-[#141414] text-[#D4D4D8] border border-[#262626]'
                }`}
              >
                Workshop / Program
              </button>
              <button
                type="button"
                onClick={() => setPublishMode('post')}
                className={`py-2 px-3 rounded-lg text-xs font-bold transition-colors ${
                  publishMode === 'post'
                    ? 'bg-[#8B5CF6] text-white'
                    : 'bg-[#141414] text-[#D4D4D8] border border-[#262626]'
                }`}
              >
                Announcement / Post
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#D4D4D8] mb-1">
                {publishMode === 'program' ? 'Program / Workshop Title *' : 'Headline (Optional)'}
              </label>
              <input
                type="text"
                required={publishMode === 'program'}
                value={programTitle}
                onChange={(e) => setProgramTitle(e.target.value)}
                placeholder={
                  publishMode === 'program'
                    ? 'e.g. Weekend System Design Bootcamp'
                    : 'e.g. Placement Prep Strategy for Final Year Students'
                }
                className="w-full px-3 py-2 text-sm border border-[#262626] rounded-lg bg-[#050505] text-white focus:outline-none focus:border-[#C7FF4A]"
              />
            </div>

            {publishMode === 'program' && (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#D4D4D8] mb-1">Program Type</label>
                  <select
                    value={programCategory}
                    onChange={(e) => setProgramCategory(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-[#262626] rounded-lg bg-[#050505] text-white focus:outline-none focus:border-[#C7FF4A]"
                  >
                    <option value="Workshop">Workshop</option>
                    <option value="Bootcamp">Bootcamp</option>
                    <option value="Tech Talk">Tech Talk</option>
                    <option value="Mock Interview">Mock Interview Drive</option>
                    <option value="Cohort">Mentorship Cohort</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#D4D4D8] mb-1">Starts At *</label>
                  <input
                    type="datetime-local"
                    required
                    value={programDate}
                    onChange={(e) => setProgramDate(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-[#262626] rounded-lg bg-[#050505] text-white focus:outline-none focus:border-[#C7FF4A]"
                  />
                </div>
              </div>
            )}

            {publishMode === 'program' && (
              <div>
                <label className="block text-xs font-semibold text-[#D4D4D8] mb-1">Venue / Live Link</label>
                <input
                  type="text"
                  value={programLocation}
                  onChange={(e) => setProgramLocation(e.target.value)}
                  placeholder="Virtual Room or Seminar Hall"
                  className="w-full px-3 py-2 text-sm border border-[#262626] rounded-lg bg-[#050505] text-white focus:outline-none focus:border-[#C7FF4A]"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-[#D4D4D8] mb-1">
                {publishMode === 'program' ? 'Program Agenda & Outcomes *' : 'Post Content *'}
              </label>
              <textarea
                rows={4}
                required
                value={programDesc}
                onChange={(e) => setProgramDesc(e.target.value)}
                placeholder="Share details, resources, prerequisites, or guidance for students..."
                className="w-full px-3 py-2 text-sm border border-[#262626] rounded-lg bg-[#050505] text-white focus:outline-none focus:border-[#C7FF4A]"
              />
            </div>

            {publishMode === 'program' && (
              <label className="flex items-center gap-2 text-xs text-[#D4D4D8] cursor-pointer">
                <input
                  type="checkbox"
                  checked={programBroadcastPost}
                  onChange={(e) => setProgramBroadcastPost(e.target.checked)}
                  className="rounded border-[#262626] bg-[#050505] text-[#C7FF4A]"
                />
                <span>Also broadcast this program to the Student Portal & Campus Feed</span>
              </label>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" size="sm" onClick={() => setIsCreateProgramModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="primary" size="sm">
                Publish to Student Portal
              </Button>
            </div>
          </form>
        </Modal>

        {/* In-App Live 1-on-1 Mentorship Video Call Room */}
        {activeVideoSession && (
          <VideoCallRoomModal
            isOpen={Boolean(activeVideoSession)}
            onClose={() => setActiveVideoSession(null)}
            sessionTitle={activeVideoSession.title}
            mentorName={profile?.full_name || 'Verified Mentor'}
            mentorCompany={mentorProfile?.current_company || 'Atria Alumna'}
            mentorAvatar={profile?.avatar_path}
            studentName={activeVideoSession.studentName}
            studentAvatar={activeVideoSession.studentAvatar}
            onCompleteSession={() => {
              handleCompleteSession(activeVideoSession.id);
              setActiveVideoSession(null);
            }}
          />
        )}
      </div>
    </div>
  );
};
