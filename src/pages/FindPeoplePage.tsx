import React, { useState, useMemo, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Users,
  UserPlus,
  Search,
  Sparkles,
  CheckCircle2,
  MessageSquare,
  Phone,
  Video,
  Undo2,
  Heart,
  GraduationCap,
  Building2,
  RefreshCw,
  Compass,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCall } from '../context/CallContext';
import { useToast } from '../context/ToastContext';
import { demoStore } from '../services/demoStore';
import { Badge } from '../components/common/Badge';
import type { Profile, MentorProfile } from '../types/database';

type FindTab = 'suggested' | 'mentors' | 'peers' | 'all';

interface SuggestionMatch {
  profile: Profile;
  mentor?: MentorProfile;
  score: number;
  reasons: string[];
}

const TOPIC_KEYWORDS = [
  'ai',
  'ml',
  'machine learning',
  'cloud',
  'aws',
  'kubernetes',
  'docker',
  'react',
  'typescript',
  'frontend',
  'backend',
  'fullstack',
  'system design',
  'distributed',
  'dsa',
  'python',
  'java',
  'go',
  'data',
  'security',
  'devops',
  'internship',
  'interview',
  'resume',
  'startup',
  'product',
  'robotics',
];

export const FindPeoplePage: React.FC = () => {
  const { user, profile: myProfile, role } = useAuth();
  const { startCall } = useCall();
  const toast = useToast();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState<FindTab>('suggested');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedDept, setSelectedDept] = useState('all');
  const [isSyncing, setIsSyncing] = useState(false);
  const [storeTick, setStoreTick] = useState(0);

  useEffect(() => {
    void demoStore.syncIfStale(user?.id, 3000);
    return demoStore.subscribe(() => setStoreTick((t) => t + 1));
  }, [user?.id]);

  const state = demoStore.getState();
  const currentUid = user?.id || '';

  const incomingInvitations = useMemo(
    () => (currentUid ? demoStore.getPendingInvitations(currentUid) : []),
    [currentUid, state.connections, storeTick]
  );

  const sentInvitations = useMemo(
    () =>
      currentUid
        ? (state.connections || []).filter(
            (c) => c.requester_id === currentUid && c.status === 'pending'
          )
        : [],
    [currentUid, state.connections, storeTick]
  );

  // Extract interests & liked keywords from user's liked/bookmarked posts, onboarding, skills & profile
  const rankedPeople: SuggestionMatch[] = useMemo(() => {
    const likedIds = new Set([
      ...(currentUid ? demoStore.getLikedPostIds(currentUid) : []),
      ...(currentUid ? demoStore.getBookmarkedPostIds(currentUid) : []),
    ]);

    const likedPosts = (state.posts || []).filter((p) => likedIds.has(p.id));
    const likedAuthors = new Set(likedPosts.map((p) => p.author_id));
    const likedTypes = new Set(likedPosts.map((p) => p.post_type).filter(Boolean));

    const likedTextBlob = likedPosts
      .map((p) => `${p.content || ''} ${p.post_type || ''}`)
      .join(' ')
      .toLowerCase();

    const likedTopics = TOPIC_KEYWORDS.filter((kw) => likedTextBlob.includes(kw));

    const onboarding = currentUid ? demoStore.getOnboarding(currentUid) : undefined;
    const mySkills = new Set(
      [
        ...(myProfile?.skills || []),
        ...(onboarding?.skills || []),
        ...(onboarding?.interests || []),
        ...(myProfile?.target_role ? [myProfile.target_role] : []),
      ]
        .map((s) => s.toLowerCase().trim())
        .filter(Boolean)
    );

    const results: SuggestionMatch[] = state.profiles
      .filter((p) => p.id !== currentUid)
      .map((candidate) => {
        const mentor = state.mentorProfiles.find((m) => m.profile_id === candidate.id);
        const reasons: string[] = [];
        let score = 38;

        const candidateBlob = [
          candidate.headline || '',
          candidate.bio || '',
          candidate.department || '',
          candidate.target_role || '',
          ...(candidate.skills || []),
          ...(mentor?.skills || []),
          ...(mentor?.expertise || []),
          ...(mentor?.mentoring_topics || []),
          mentor?.current_company || '',
          mentor?.designation || '',
        ]
          .join(' ')
          .toLowerCase();

        // 1. Direct like of candidate's community post
        if (likedAuthors.has(candidate.id)) {
          score += 28;
          reasons.push('You liked their post');
        }

        // 2. Topic overlap from liked & bookmarked posts
        const matchedLikedTopics = likedTopics.filter((kw) => candidateBlob.includes(kw));
        if (matchedLikedTopics.length > 0) {
          score += Math.min(24, matchedLikedTopics.length * 10);
          reasons.push(`Based on your likes: ${matchedLikedTopics.slice(0, 2).join(', ')}`);
        } else if (likedTypes.size > 0) {
          const authorPosts = (state.posts || []).filter((p) => p.author_id === candidate.id);
          if (authorPosts.some((ap) => likedTypes.has(ap.post_type))) {
            score += 14;
            reasons.push('Posts topics you follow');
          }
        }

        // 3. Skill / target role overlap
        const candidateSkills = [
          ...(candidate.skills || []),
          ...(mentor?.skills || []),
          ...(mentor?.expertise || []),
        ];
        const sharedSkills = candidateSkills.filter(
          (sk) =>
            mySkills.has(sk.toLowerCase()) ||
            Array.from(mySkills).some((ms) => sk.toLowerCase().includes(ms) || ms.includes(sk.toLowerCase()))
        );
        if (sharedSkills.length > 0) {
          score += Math.min(20, sharedSkills.length * 7);
          reasons.push(`Shared skills: ${sharedSkills.slice(0, 2).join(', ')}`);
        }

        // 4. Same department / academic cohort
        if (myProfile?.department && candidate.department === myProfile.department) {
          score += 10;
          reasons.push(`Same department`);
        }

        // 5. Verified Alumni Mentor boost
        if (mentor && mentor.verification_status === 'approved') {
          score += 8;
          if (!reasons.some((r) => r.includes('Mentor'))) {
            reasons.push(`Verified Mentor @ ${mentor.current_company}`);
          }
        }

        if (reasons.length === 0) {
          reasons.push(
            candidate.role === 'mentor'
              ? `Alumni in ${candidate.department}`
              : `Peer in ${candidate.department}`
          );
        }

        return {
          profile: candidate,
          mentor,
          score: Math.min(99, score),
          reasons: reasons.slice(0, 3),
        };
      })
      .sort((a, b) => b.score - a.score);

    return results;
  }, [currentUid, myProfile, state.mentorProfiles, state.posts, state.profiles, storeTick]);

  const filteredMatches = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return rankedPeople.filter(({ profile: p, mentor }) => {
      if (activeTab === 'mentors' && p.role !== 'mentor') return false;
      if (activeTab === 'peers' && p.role === 'mentor') return false;
      if (selectedDept !== 'all' && p.department !== selectedDept) return false;
      if (!q) return true;
      const haystack = [
        p.full_name,
        p.headline,
        p.department,
        p.bio,
        ...(p.skills || []),
        mentor?.current_company,
        mentor?.designation,
        ...(mentor?.skills || []),
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [activeTab, rankedPeople, searchTerm, selectedDept]);

  const departments = Array.from(
    new Set(state.profiles.map((p) => p.department).filter(Boolean))
  );

  const handleConnect = (target: Profile) => {
    if (!currentUid) return;
    demoStore.sendConnectionRequest(currentUid, target.id);
    toast.info(`Connection request sent to ${target.full_name}`);
  };

  const handleUndoConnect = (target: Profile) => {
    if (!currentUid) return;
    const cancelled = demoStore.cancelConnectionRequest(currentUid, target.id);
    if (cancelled) {
      toast.info(`Cancelled connection request to ${target.full_name}`);
    }
  };

  const handleAccept = (connectionId: string, name: string) => {
    demoStore.acceptConnection(connectionId);
    toast.celebrate(`Connected with ${name}! Chat & Audio/Video Calls are now unlocked.`);
  };

  const handleIgnore = (connectionId: string) => {
    demoStore.ignoreConnection(connectionId);
    toast.info('Connection request declined.');
  };

  const likedCount = currentUid ? demoStore.getLikedPostIds(currentUid).length : 0;

  return (
    <div className="min-h-screen app-canvas pb-20">
      {/* Header Banner */}
      <div className="border-b border-white/[0.08] surface-panel border-x-0 border-t-0">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-5 space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-wider text-[#a5f3a8] font-semibold">
                <Compass className="w-3.5 h-3.5" />
                <span>DreamConnect Discovery</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight font-display">
                Find People, Peers &amp; Alumni Mentors
              </h1>
              <p className="text-xs text-[var(--text-secondary)] mt-1">
                Personalized suggestions powered by your post likes ({likedCount}), skills, and department.
                Connect first to unlock direct Chat and live Audio/Video Calls.
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                setIsSyncing(true);
                void demoStore.syncWithSupabase(user?.id).finally(() => setIsSyncing(false));
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl surface-inset text-xs font-semibold hover:opacity-85 self-start md:self-auto cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
              <span>Sync Directory</span>
            </button>
          </div>

          {/* Search & Tab Controls */}
          <div className="flex flex-col lg:flex-row gap-3 lg:items-center justify-between">
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1" role="tablist">
              {[
                { id: 'suggested', label: 'Suggested For You', icon: Sparkles },
                { id: 'mentors', label: 'Find Mentors', icon: GraduationCap },
                { id: 'peers', label: 'Find Peers', icon: Users },
                { id: 'all', label: 'All People', icon: Building2 },
              ].map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id as FindTab)}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                      active
                        ? 'bg-[#22c55e] text-[#07110b] font-bold'
                        : 'surface-inset text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-col sm:flex-row gap-2 sm:items-center">
              <div className="relative w-full sm:w-64">
                <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-[var(--text-muted)]" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search people, skills, companies..."
                  className="w-full pl-8 pr-3 py-2 text-xs surface-inset rounded-xl focus:outline-none"
                />
              </div>
              <select
                value={selectedDept}
                onChange={(e) => setSelectedDept(e.target.value)}
                className="px-3 py-2 text-xs surface-inset rounded-xl focus:outline-none"
              >
                <option value="all">All Departments</option>
                {departments.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {/* Incoming Connection Requests Banner */}
        {incomingInvitations.length > 0 && (
          <div className="surface-panel rounded-2xl border border-emerald-500/40 p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-[#22c55e] animate-pulse" />
                <span>Incoming Connection Requests ({incomingInvitations.length})</span>
              </h2>
              <span className="text-[11px] font-mono text-[var(--text-muted)]">
                Accept to unlock Chat &amp; Calls
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {incomingInvitations.map((inv) => {
                const reqUser = state.profiles.find((p) => p.id === inv.requester_id);
                if (!reqUser) return null;
                return (
                  <div
                    key={inv.id}
                    className="p-3.5 rounded-xl surface-inset flex items-center justify-between gap-3"
                  >
                    <Link to={`/in/${reqUser.id}`} className="flex items-center gap-3 min-w-0">
                      <img
                        src={
                          reqUser.avatar_path ||
                          'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=120'
                        }
                        alt={reqUser.full_name}
                        className="w-11 h-11 rounded-xl object-cover shrink-0"
                      />
                      <div className="min-w-0">
                        <p className="text-xs font-bold truncate">{reqUser.full_name}</p>
                        <p className="text-[11px] text-[var(--text-muted)] truncate">
                          {reqUser.headline || reqUser.department}
                        </p>
                      </div>
                    </Link>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleIgnore(inv.id)}
                        className="p-2 rounded-lg surface-panel text-xs text-[var(--text-muted)] hover:text-white cursor-pointer"
                        title="Ignore"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleAccept(inv.id, reqUser.full_name)}
                        className="px-3 py-1.5 rounded-lg bg-[#22c55e] hover:bg-[#16a34a] text-[#07110b] text-xs font-bold cursor-pointer"
                      >
                        Accept
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Sent Pending Requests Summary (with instant Undo) */}
        {sentInvitations.length > 0 && (
          <div className="surface-panel rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
            <span className="text-[var(--text-secondary)]">
              You have <strong>{sentInvitations.length}</strong> pending outgoing connection request(s).
            </span>
            <div className="flex flex-wrap gap-2">
              {sentInvitations.slice(0, 4).map((inv) => {
                const target = state.profiles.find((p) => p.id === inv.receiver_id);
                if (!target) return null;
                return (
                  <button
                    key={inv.id}
                    type="button"
                    onClick={() => handleUndoConnect(target)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg surface-inset hover:border-amber-400/50 text-[11px] font-medium cursor-pointer"
                  >
                    <span>{target.full_name}</span>
                    <Undo2 className="w-3 h-3 text-amber-400" />
                    <span className="text-amber-400 font-semibold">Undo</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* People & Suggestion Grid */}
        {filteredMatches.length === 0 ? (
          <div className="surface-panel rounded-2xl p-10 text-center space-y-2">
            <Users className="w-10 h-10 mx-auto text-[var(--text-muted)]" />
            <h3 className="text-base font-bold">No matching people found</h3>
            <p className="text-xs text-[var(--text-secondary)]">
              Try clearing your search or switching departments, or like community posts to get personalized matches.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredMatches.map(({ profile: person, mentor, score, reasons }) => {
              const connStatus = currentUid
                ? demoStore.getConnectionStatus(currentUid, person.id)
                : 'none';
              const incoming =
                connStatus === 'pending_received'
                  ? incomingInvitations.find((c) => c.requester_id === person.id)
                  : undefined;

              return (
                <div
                  key={person.id}
                  className="surface-panel rounded-2xl p-5 flex flex-col justify-between gap-4 hover:border-emerald-500/40 transition-all"
                >
                  <div className="space-y-3">
                    {/* Header */}
                    <div className="flex items-start justify-between gap-3">
                      <Link to={`/in/${person.id}`} className="flex items-start gap-3 min-w-0">
                        <img
                          src={
                            person.avatar_path ||
                            'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150'
                          }
                          alt={person.full_name}
                          className="w-12 h-12 rounded-2xl object-cover border border-[var(--border-subtle)] shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <h3 className="text-sm font-bold truncate hover:underline">
                              {person.full_name}
                            </h3>
                            <CheckCircle2 className="w-3.5 h-3.5 text-[#22c55e] shrink-0" />
                          </div>
                          <p className="text-xs text-[var(--text-secondary)] line-clamp-1 mt-0.5">
                            {mentor
                              ? `${mentor.designation} @ ${mentor.current_company}`
                              : person.headline || person.department}
                          </p>
                          <div className="flex items-center gap-1.5 mt-1">
                            <Badge variant={person.role === 'mentor' ? 'info' : 'default'} size="sm">
                              {person.role === 'mentor' ? 'Mentor' : person.role === 'admin' ? 'Faculty' : 'Peer'}
                            </Badge>
                            <span className="text-[10px] font-mono text-[var(--text-muted)]">
                              Class of {person.graduation_year || 2026}
                            </span>
                          </div>
                        </div>
                      </Link>

                      {activeTab === 'suggested' && (
                        <span className="px-2 py-1 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-[10px] font-mono font-bold text-[#22c55e] shrink-0">
                          {score}% Match
                        </span>
                      )}
                    </div>

                    {/* Reasons (Likes / Skills / Dept) */}
                    <div className="flex flex-wrap gap-1.5">
                      {reasons.map((reason) => (
                        <span
                          key={reason}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md surface-inset text-[10px] font-medium text-[var(--text-accent)]"
                        >
                          {reason.toLowerCase().includes('like') && <Heart className="w-2.5 h-2.5 text-rose-400" />}
                          <span>{reason}</span>
                        </span>
                      ))}
                    </div>

                    {person.bio && (
                      <p className="text-xs text-[var(--text-secondary)] line-clamp-2 leading-relaxed">
                        {person.bio}
                      </p>
                    )}

                    {(person.skills || mentor?.skills || []).length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {(mentor?.skills || person.skills || []).slice(0, 4).map((skill) => (
                          <span
                            key={skill}
                            className="px-2 py-0.5 rounded-md surface-inset text-[10px] font-mono text-[var(--text-muted)]"
                          >
                            {skill}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Connection & Post-Connection Chat/Call Controls */}
                  <div className="pt-3 border-t border-[var(--border-subtle)] space-y-2">
                    {connStatus === 'connected' ? (
                      <>
                        <div className="flex items-center justify-between text-[11px] font-mono text-[#22c55e]">
                          <span className="inline-flex items-center gap-1 font-bold">
                            <CheckCircle2 className="w-3.5 h-3.5" /> Connected
                          </span>
                          <Link to={`/in/${person.id}`} className="hover:underline text-[var(--text-muted)]">
                            View Profile
                          </Link>
                        </div>
                        <div className="grid grid-cols-3 gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              if (!currentUid) return;
                              const conv = demoStore.getOrCreateConversation(currentUid, person.id);
                              const base = role === 'mentor' ? '/mentor/messages' : '/student/messages';
                              navigate(`${base}?conv=${conv.id}&peer=${person.id}`);
                            }}
                            className="py-1.5 px-2 rounded-lg surface-inset hover:border-[#22c55e] text-[11px] font-semibold text-[#22c55e] flex items-center justify-center gap-1 cursor-pointer"
                          >
                            <MessageSquare className="w-3 h-3" />
                            <span>Chat</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => void startCall(person, 'audio')}
                            className="py-1.5 px-2 rounded-lg surface-inset hover:border-emerald-500 text-[11px] font-semibold text-emerald-400 flex items-center justify-center gap-1 cursor-pointer"
                          >
                            <Phone className="w-3 h-3" />
                            <span>Call</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => void startCall(person, 'video')}
                            className="py-1.5 px-2 rounded-lg bg-[#22c55e] hover:bg-[#16a34a] text-[11px] font-bold text-[#07110b] flex items-center justify-center gap-1 cursor-pointer"
                          >
                            <Video className="w-3 h-3" />
                            <span>Video</span>
                          </button>
                        </div>
                      </>
                    ) : connStatus === 'pending_received' && incoming ? (
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => handleIgnore(incoming.id)}
                          className="py-2 px-3 rounded-xl surface-inset text-xs font-semibold cursor-pointer"
                        >
                          Ignore
                        </button>
                        <button
                          type="button"
                          onClick={() => handleAccept(incoming.id, person.full_name)}
                          className="py-2 px-3 rounded-xl bg-[#22c55e] hover:bg-[#16a34a] text-[#07110b] text-xs font-bold cursor-pointer"
                        >
                          Accept Request
                        </button>
                      </div>
                    ) : connStatus === 'pending_sent' ? (
                      <button
                        type="button"
                        onClick={() => handleUndoConnect(person)}
                        className="w-full py-2 px-3 rounded-xl surface-inset border border-amber-400/40 text-amber-400 hover:bg-amber-500/10 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                      >
                        <Undo2 className="w-3.5 h-3.5" />
                        <span>Request Sent • Undo</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleConnect(person)}
                        className="w-full py-2 px-3 rounded-xl bg-[#22c55e] hover:bg-[#16a34a] text-[#07110b] text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                      >
                        <UserPlus className="w-3.5 h-3.5" />
                        <span>Connect to Chat &amp; Call</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
