import React, { useState, useMemo, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Search,
  Filter,
  CheckCircle2,
  Building2,
  GraduationCap,
  Star,
  Bookmark,
  Sparkles,
  Clock,
  Users,
  Video,
  MessageSquare,
  Phone,
  UserPlus,
} from 'lucide-react';
import { Button } from '../components/common/Button';
import { Modal } from '../components/common/Modal';
import { EmptyState } from '../components/common/EmptyState';
import { useAuth } from '../context/AuthContext';
import { useCall } from '../context/CallContext';
import { useToast } from '../context/ToastContext';
import { demoStore } from '../services/demoStore';
import { calculateMentorRecommendations } from '../services/recommendationEngine';

export const MentorDirectoryPage: React.FC = () => {
  const { user, profile, role } = useAuth();
  const { startCall } = useCall();
  const toast = useToast();
  const navigate = useNavigate();
  const [, setStoreTick] = useState(0);

  useEffect(() => {
    void demoStore.syncIfStale(user?.id, 3000);
    return demoStore.subscribe(() => setStoreTick((t) => t + 1));
  }, [user?.id]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedIndustry, setSelectedIndustry] = useState<string>('all');
  const [selectedTopic, setSelectedTopic] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'rating' | 'experience' | 'sessions'>('rating');

  const [activeRequestMentor, setActiveRequestMentor] = useState<{
    id: string;
    name: string;
    company: string;
    topics: string[];
  } | null>(null);
  const [requestTopic, setRequestTopic] = useState('');
  const [requestDesc, setRequestDesc] = useState('');
  const [preferredDate, setPreferredDate] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [requestSuccess, setRequestSuccess] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const state = demoStore.getState();

  const verifiedMentors = useMemo(() => {
    return state.mentorProfiles
      .filter((m) => m.verification_status === 'approved')
      .map((mp) => ({
        profile: state.profiles.find((p) => p.id === mp.profile_id)!,
        mentorProfile: mp,
      }))
      .filter((pair) => Boolean(pair.profile));
  }, [state.mentorProfiles, state.profiles]);

  const recommendations = useMemo(() => {
    if (profile && profile.role === 'student') {
      const onboarding = demoStore.getOnboarding(profile.id);
      return calculateMentorRecommendations(profile, verifiedMentors, {
        department: profile.department,
        targetRole: profile.target_role || onboarding?.target_role,
        skills: [...(profile.skills || []), ...(onboarding?.skills || [])],
        interests: onboarding?.interests || [],
      });
    }
    return [];
  }, [profile, verifiedMentors]);

  const industries = useMemo(() => {
    const set = new Set(verifiedMentors.map((m) => m.mentorProfile.industry));
    return Array.from(set);
  }, [verifiedMentors]);

  const allTopics = useMemo(() => {
    const set = new Set<string>();
    verifiedMentors.forEach((m) => m.mentorProfile.mentoring_topics.forEach((t) => set.add(t)));
    return Array.from(set);
  }, [verifiedMentors]);

  const filteredMentors = useMemo(() => {
    return verifiedMentors
      .filter(({ profile: p, mentorProfile: m }) => {
        const matchesSearch =
          searchTerm === '' ||
          p.full_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
          m.current_company.toLowerCase().includes(searchTerm.toLowerCase()) ||
          m.designation.toLowerCase().includes(searchTerm.toLowerCase()) ||
          m.skills.some((s) => s.toLowerCase().includes(searchTerm.toLowerCase())) ||
          m.expertise.some((e) => e.toLowerCase().includes(searchTerm.toLowerCase()));

        const matchesIndustry = selectedIndustry === 'all' || m.industry === selectedIndustry;
        const matchesTopic = selectedTopic === 'all' || m.mentoring_topics.includes(selectedTopic);

        return matchesSearch && matchesIndustry && matchesTopic;
      })
      .sort((a, b) => {
        if (sortBy === 'rating') {
          return b.mentorProfile.average_rating - a.mentorProfile.average_rating;
        }
        if (sortBy === 'experience') {
          return b.mentorProfile.years_of_experience - a.mentorProfile.years_of_experience;
        }
        return b.mentorProfile.total_sessions_completed - a.mentorProfile.total_sessions_completed;
      });
  }, [verifiedMentors, searchTerm, selectedIndustry, selectedTopic, sortBy]);

  const handleOpenRequest = (mentor: typeof activeRequestMentor) => {
    setActiveRequestMentor(mentor);
    setRequestTopic(mentor?.topics[0] || 'General Mentorship');
    setRequestDesc('');
    setPreferredDate(new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 16));
    setRequestSuccess(false);
    setErrorMessage('');
  };

  const handleSendRequest = (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      setErrorMessage('Please login to send a mentorship request.');
      return;
    }
    if (!activeRequestMentor) return;

    const hasDuplicate = state.requests.some(
      (r) =>
        r.student_id === user.id &&
        r.mentor_id === activeRequestMentor.id &&
        (r.status === 'pending' || r.status === 'accepted')
    );

    if (hasDuplicate) {
      setErrorMessage('You already have an active mentorship request with this mentor.');
      return;
    }

    setIsSubmitting(true);
    try {
      demoStore.createRequest({
        student_id: user.id,
        mentor_id: activeRequestMentor.id,
        topic: requestTopic,
        description: requestDesc,
        preferred_start_at: new Date(preferredDate).toISOString(),
      });
      setIsSubmitting(false);
      setRequestSuccess(true);
      setTimeout(() => {
        setActiveRequestMentor(null);
      }, 1500);
    } catch {
      setIsSubmitting(false);
      setErrorMessage('Unable to submit request. Please try again.');
    }
  };

  const handleToggleSave = (mentorId: string) => {
    if (user) {
      demoStore.toggleSaveMentor(user.id, mentorId);
    }
  };

  return (
    <div className="min-h-screen bg-[#050505] text-[#F5F5F5] py-8 overflow-x-hidden selection:bg-[#C7FF4A] selection:text-[#050505]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Page Title & Mission */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#141414] border border-[#262626] text-xs font-mono text-[#C7FF4A] mb-3">
              <Sparkles className="w-3.5 h-3.5" />
              <span>ATRIA ALUMNI DIRECTORY</span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-black text-white tracking-tight">
              Verified Alumni <span className="text-[#C7FF4A]">Mentors</span>
            </h1>
            <p className="text-sm text-[#A1A1AA] mt-1 max-w-2xl">
              Connect with vetted Atria alumni across top engineering, product, AI, and security teams for 1:1 guidance and referrals.
            </p>
          </div>

          <Link
            to="/consultation-room"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#141414] hover:bg-[#1C1C1C] border border-[#262626] hover:border-[#C7FF4A]/40 text-xs font-semibold text-[#C7FF4A] transition-all shrink-0 self-start md:self-auto"
          >
            <Video className="w-4 h-4" />
            <span>Open 1:1 Video &amp; Whiteboard Room</span>
          </Link>
        </div>

        {/* Search & Filter Bar */}
        <div className="bg-[#0C0C0C] p-4 rounded-2xl border border-[#262626] shadow-xl mb-8 space-y-3">
          <div className="flex flex-col md:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute left-3.5 top-3.5 text-[#71717A]" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search by name, skills (e.g. Go, PyTorch), company, or title..."
                className="w-full pl-10 pr-4 py-2.5 text-sm bg-[#141414] border border-[#262626] rounded-xl focus:outline-none focus:border-[#C7FF4A] transition-all text-white placeholder-[#71717A]"
              />
            </div>

            <div className="w-full md:w-52">
              <select
                value={selectedIndustry}
                onChange={(e) => setSelectedIndustry(e.target.value)}
                className="w-full py-2.5 px-3 text-xs font-semibold bg-[#141414] border border-[#262626] rounded-xl focus:outline-none focus:border-[#C7FF4A] text-[#F5F5F5]"
              >
                <option value="all">All Industries</option>
                {industries.map((ind) => (
                  <option key={ind} value={ind}>
                    {ind}
                  </option>
                ))}
              </select>
            </div>

            <div className="w-full md:w-52">
              <select
                value={selectedTopic}
                onChange={(e) => setSelectedTopic(e.target.value)}
                className="w-full py-2.5 px-3 text-xs font-semibold bg-[#141414] border border-[#262626] rounded-xl focus:outline-none focus:border-[#C7FF4A] text-[#F5F5F5]"
              >
                <option value="all">All Topics</option>
                {allTopics.map((topic) => (
                  <option key={topic} value={topic}>
                    {topic}
                  </option>
                ))}
              </select>
            </div>

            <div className="w-full md:w-48">
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as any)}
                className="w-full py-2.5 px-3 text-xs font-semibold bg-[#141414] border border-[#262626] rounded-xl focus:outline-none focus:border-[#C7FF4A] text-[#F5F5F5]"
              >
                <option value="rating">Sort: Highest Rating</option>
                <option value="experience">Sort: Experience</option>
                <option value="sessions">Sort: Most Sessions</option>
              </select>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs text-[#A1A1AA] font-mono pt-1">
            <span className="font-medium text-white">Showing {filteredMentors.length} verified mentors</span>
            {(selectedIndustry !== 'all' || selectedTopic !== 'all' || searchTerm) && (
              <button
                onClick={() => {
                  setSelectedIndustry('all');
                  setSelectedTopic('all');
                  setSearchTerm('');
                }}
                className="text-[#C7FF4A] hover:underline ml-2 font-semibold"
              >
                Reset filters
              </button>
            )}
          </div>
        </div>

        {/* Mentor Cards Grid */}
        {verifiedMentors.length === 0 ? (
          <EmptyState
            icon={Users}
            title="No Verified Mentors Available Yet"
            description="Verified alumni mentors appear here once approved by the Atria administration team."
            actionText="Register as Alumni Mentor"
            onAction={() => (window.location.href = '/signup')}
          />
        ) : filteredMentors.length === 0 ? (
          <EmptyState
            icon={Filter}
            title="No mentors match your criteria"
            description="Try clearing filters or searching for broader skills like 'Cloud', 'Python', or 'System Design'."
            actionText="Clear All Filters"
            onAction={() => {
              setSelectedIndustry('all');
              setSelectedTopic('all');
              setSearchTerm('');
            }}
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredMentors.map(({ profile: p, mentorProfile: m }) => {
              const isSaved = state.savedMentors.includes(p.id);
              const rec = recommendations.find((r) => r.profile.id === p.id);

              return (
                <div
                  key={p.id}
                  className="bg-[#0C0C0C] rounded-2xl border border-[#262626] hover:border-[#C7FF4A]/50 transition-all duration-300 p-6 flex flex-col justify-between shadow-xl hover-lift"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3 mb-4">
                      <div className="flex items-start gap-3.5 min-w-0">
                        <img
                          src={p.avatar_path}
                          alt={p.full_name}
                          className="w-14 h-14 rounded-2xl object-cover border border-[#262626] shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <h3 className="font-bold text-white text-base truncate">{p.full_name}</h3>
                            <CheckCircle2 className="w-4 h-4 text-[#C7FF4A] shrink-0" />
                          </div>
                          <p className="text-xs font-semibold text-[#C7FF4A] mt-0.5 truncate">{m.designation}</p>
                          <p className="text-xs text-[#A1A1AA] flex items-center gap-1 mt-0.5 truncate">
                            <Building2 className="w-3.5 h-3.5 text-[#71717A] shrink-0" />
                            <span className="truncate">{m.current_company}</span>
                          </p>
                        </div>
                      </div>
                      <button
                        onClick={() => handleToggleSave(p.id)}
                        className={`p-2 rounded-xl transition-colors shrink-0 cursor-pointer ${
                          isSaved
                            ? 'text-[#C7FF4A] bg-[#C7FF4A]/15 border border-[#C7FF4A]/30'
                            : 'text-[#71717A] hover:text-white hover:bg-[#141414]'
                        }`}
                        title={isSaved ? 'Remove Bookmark' : 'Save Mentor'}
                      >
                        <Bookmark className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`} />
                      </button>
                    </div>

                    {rec && rec.matchScore >= 75 && (
                      <div className="mb-3 px-3 py-1.5 rounded-xl bg-[#C7FF4A]/10 border border-[#C7FF4A]/30 text-[#C7FF4A] text-xs flex items-center gap-1.5 font-mono">
                        <Sparkles className="w-3.5 h-3.5 shrink-0" />
                        <span className="font-bold">{rec.matchScore}% Match:</span>
                        <span className="truncate text-[#E4E4E7]">{rec.matchReasons[0]}</span>
                      </div>
                    )}

                    <div className="flex items-center gap-3 py-2.5 border-y border-[#1C1C1C] text-xs mb-3 font-mono">
                      <div className="flex items-center gap-1 font-bold text-amber-400">
                        <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                        <span>{m.average_rating}</span>
                      </div>
                      <span className="text-[#3F3F46]">•</span>
                      <span className="text-[#A1A1AA]">{m.total_reviews} reviews</span>
                      <span className="text-[#3F3F46]">•</span>
                      <span className="text-[#A1A1AA]">{m.years_of_experience} yrs exp</span>
                    </div>

                    <div className="text-xs text-[#A1A1AA] flex items-center gap-1.5 mb-3">
                      <GraduationCap className="w-3.5 h-3.5 text-[#71717A] shrink-0" />
                      <span className="truncate">
                        Atria Class of {p.graduation_year} • {p.department}
                      </span>
                    </div>

                    <p className="text-xs text-[#A1A1AA] line-clamp-2 leading-relaxed mb-4">{p.bio}</p>

                    <div className="flex flex-wrap gap-1.5 mb-4">
                      {m.skills.slice(0, 4).map((skill) => (
                        <span
                          key={skill}
                          className="text-[11px] font-mono px-2.5 py-0.5 rounded-lg bg-[#141414] border border-[#262626] text-[#D4D4D8]"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>

                    <div className="text-[11px] text-[#71717A] font-mono flex items-center gap-1 mb-5">
                      <Clock className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">
                        {m.availability.days.join(', ')} ({m.availability.time_window})
                      </span>
                    </div>
                  </div>

                  <div className="space-y-2 pt-3 border-t border-[#1C1C1C]">
                    <div className="grid grid-cols-2 gap-2.5">
                      <Link to={`/mentors/${p.id}`} className="w-full">
                        <Button variant="outline" size="sm" className="w-full text-xs">
                          View Profile
                        </Button>
                      </Link>
                      <Button
                        variant="primary"
                        size="sm"
                        className="w-full text-xs"
                        onClick={() =>
                          handleOpenRequest({
                            id: p.id,
                            name: p.full_name,
                            company: m.current_company,
                            topics: m.mentoring_topics,
                          })
                        }
                      >
                        Book Session
                      </Button>
                    </div>
                    {user && user.id !== p.id && (() => {
                      const connStatus = demoStore.getConnectionStatus(user.id, p.id);
                      if (connStatus === 'connected') {
                        return (
                          <div className="grid grid-cols-3 gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                const conv = demoStore.getOrCreateConversation(user.id, p.id);
                                const base = role === 'mentor' ? '/mentor/messages' : '/student/messages';
                                navigate(`${base}?conv=${conv.id}&peer=${p.id}`);
                              }}
                              className="py-1.5 px-2 rounded-lg bg-[#141414] border border-[#262626] hover:border-[#22c55e] text-[11px] font-semibold text-[#a5f3a8] flex items-center justify-center gap-1 cursor-pointer"
                            >
                              <MessageSquare className="w-3 h-3" />
                              <span>Chat</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => void startCall(p, 'audio')}
                              className="py-1.5 px-2 rounded-lg bg-[#141414] border border-[#262626] hover:border-emerald-500 text-[11px] font-semibold text-emerald-400 flex items-center justify-center gap-1 cursor-pointer"
                            >
                              <Phone className="w-3 h-3" />
                              <span>Call</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => void startCall(p, 'video')}
                              className="py-1.5 px-2 rounded-lg bg-[#141414] border border-[#262626] hover:border-sky-400 text-[11px] font-semibold text-sky-400 flex items-center justify-center gap-1 cursor-pointer"
                            >
                              <Video className="w-3 h-3" />
                              <span>Video</span>
                            </button>
                          </div>
                        );
                      }
                      if (connStatus === 'pending_received') {
                        const incoming = demoStore
                          .getPendingInvitations(user.id)
                          .find((c) => c.requester_id === p.id);
                        return (
                          <button
                            type="button"
                            onClick={() => {
                              if (incoming) {
                                demoStore.acceptConnection(incoming.id);
                                toast.celebrate(`Connected with ${p.full_name}! Chat & Calls unlocked.`);
                              }
                            }}
                            className="w-full py-1.5 px-3 rounded-lg bg-[#22c55e] hover:bg-[#16a34a] text-[#07110b] text-[11px] font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Accept Connection</span>
                          </button>
                        );
                      }
                      return connStatus === 'pending_sent' ? (
                        <button
                          type="button"
                          onClick={() => {
                            demoStore.cancelConnectionRequest(user.id, p.id);
                            toast.info(`Cancelled connection request to ${p.full_name}`);
                          }}
                          className="w-full py-1.5 px-3 rounded-lg border border-amber-500/40 bg-amber-500/10 hover:bg-amber-500/20 text-[11px] font-semibold text-amber-300 flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <span>Request Pending • Undo</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            demoStore.sendConnectionRequest(user.id, p.id);
                            toast.info(`Connection request sent to ${p.full_name}`);
                          }}
                          className="w-full py-1.5 px-3 rounded-lg border bg-[#141414] border-[#262626] hover:border-[#22c55e] text-[11px] font-semibold text-[#a5f3a8] flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <UserPlus className="w-3.5 h-3.5" />
                          <span>Connect to Chat &amp; Call</span>
                        </button>
                      );
                    })()}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Mentorship Request Booking Modal */}
        {activeRequestMentor && (
          <Modal
            isOpen={Boolean(activeRequestMentor)}
            onClose={() => setActiveRequestMentor(null)}
            title={`Request Mentorship with ${activeRequestMentor.name}`}
            description={`${activeRequestMentor.company} • 1-on-1 career consultation`}
          >
            {requestSuccess ? (
              <div className="text-center py-6 space-y-3">
                <div className="w-12 h-12 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 mx-auto flex items-center justify-center">
                  <CheckCircle2 className="w-7 h-7" />
                </div>
                <h4 className="text-lg font-bold text-white">Request Sent Successfully!</h4>
                <p className="text-xs text-[#A1A1AA] max-w-sm mx-auto">
                  {activeRequestMentor.name} has been notified. You can track this in your Student Dashboard.
                </p>
              </div>
            ) : (
              <form onSubmit={handleSendRequest} className="space-y-4">
                {errorMessage && (
                  <div className="p-3 bg-red-950/40 text-red-300 border border-red-800 rounded-xl text-xs">
                    {errorMessage}
                  </div>
                )}

                <div>
                  <label className="block text-xs font-mono text-[#A1A1AA] mb-1">
                    SELECT MENTORING TOPIC *
                  </label>
                  <select
                    value={requestTopic}
                    onChange={(e) => setRequestTopic(e.target.value)}
                    required
                    className="w-full px-3 py-2 text-sm border border-[#262626] rounded-xl focus:outline-none focus:border-[#C7FF4A] bg-[#141414] text-white"
                  >
                    {activeRequestMentor.topics.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                    <option value="General Career Guidance">General Career Guidance</option>
                    <option value="Resume & Portfolio Review">Resume &amp; Portfolio Review</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-mono text-[#A1A1AA] mb-1">
                    DESCRIBE YOUR GOALS OR QUESTIONS *
                  </label>
                  <textarea
                    rows={3}
                    value={requestDesc}
                    onChange={(e) => setRequestDesc(e.target.value)}
                    required
                    placeholder="e.g. Preparing for summer SWE interviews, need help reviewing distributed cache design..."
                    className="w-full px-3 py-2 text-sm border border-[#262626] rounded-xl focus:outline-none focus:border-[#C7FF4A] text-white bg-[#141414] placeholder-[#52525B]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-mono text-[#A1A1AA] mb-1">
                    PREFERRED DATE &amp; TIME *
                  </label>
                  <input
                    type="datetime-local"
                    value={preferredDate}
                    onChange={(e) => setPreferredDate(e.target.value)}
                    required
                    className="w-full px-3 py-2 text-sm border border-[#262626] rounded-xl focus:outline-none focus:border-[#C7FF4A] text-white bg-[#141414]"
                  />
                </div>

                <div className="flex items-center justify-end gap-2 pt-4 border-t border-[#262626]">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setActiveRequestMentor(null)}
                  >
                    Cancel
                  </Button>
                  <Button type="submit" variant="primary" size="sm" isLoading={isSubmitting}>
                    Submit Request
                  </Button>
                </div>
              </form>
            )}
          </Modal>
        )}
      </div>
    </div>
  );
};
