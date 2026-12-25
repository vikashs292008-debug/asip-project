import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  Building2,
  GraduationCap,
  MapPin,
  Mail,
  Globe,
  CheckCircle2,
  UserPlus,
  MessageSquare,
  Phone,
  Video,
  Calendar,
  Share2,
  FileText,
  Award,
  Sparkles,
  Plus,
  ThumbsUp,
  ExternalLink,
  ChevronRight,
  Briefcase,
  Star,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCall } from '../context/CallContext';
import { demoStore } from '../services/demoStore';
import { useToast } from '../context/ToastContext';
import { Badge } from '../components/common/Badge';
import { Button } from '../components/common/Button';
import { Modal } from '../components/common/Modal';

export const PublicProfilePage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user, profile: authProfile, role } = useAuth();
  const { startCall } = useCall();
  const toast = useToast();

  const [, setStoreTick] = useState(0);
  const [activeTab, setActiveTab] = useState<'about' | 'experience' | 'education' | 'skills' | 'recommendations'>('about');
  const [showRecModal, setShowRecModal] = useState(false);
  const [recRelationship, setRecRelationship] = useState('');
  const [recText, setRecText] = useState('');
  const [showContactModal, setShowContactModal] = useState(false);

  const [showExpModal, setShowExpModal] = useState(false);
  const [expTitle, setExpTitle] = useState('');
  const [expCompany, setExpCompany] = useState('');
  const [expLocation, setExpLocation] = useState('Bangalore, India');
  const [expStart, setExpStart] = useState('2025-06');
  const [expDesc, setExpDesc] = useState('');

  const [showEduModal, setShowEduModal] = useState(false);
  const [eduDegree, setEduDegree] = useState('B.E.');
  const [eduField, setEduField] = useState('Computer Science & Engineering');
  const [eduGrade, setEduGrade] = useState('');

  useEffect(() => {
    return demoStore.subscribe(() => setStoreTick((t) => t + 1));
  }, []);

  const state = demoStore.getState();
  const currentUserId = user?.id || '20000000-0000-0000-0000-000000000001';

  // Target user profile (fallback to current user if no param)
  const targetId = id || currentUserId;
  const targetProfile = state.profiles.find((p) => p.id === targetId) || state.profiles[0];
  const targetMentor = state.mentorProfiles.find((m) => m.profile_id === targetId);

  const experiences = demoStore.getExperiences(targetId);
  const education = demoStore.getEducation(targetId);
  const skills = demoStore.getSkillEndorsements(targetId);
  const recommendations = demoStore.getRecommendations(targetId);
  const userPosts = state.posts.filter((p) => p.author_id === targetId);

  const isOwnProfile = user?.id === targetId;
  const connectionStatus = demoStore.getConnectionStatus(currentUserId, targetId);

  const handleConnect = () => {
    demoStore.sendConnectionRequest(currentUserId, targetId);
    toast.info('Connection invitation sent!');
  };

  const handleEndorse = (skillName: string) => {
    demoStore.endorseSkill(targetId, skillName, currentUserId);
    toast.celebrate(`You endorsed ${targetProfile.full_name} for ${skillName}!`);
  };

  const handleWriteRecommendation = (e: React.FormEvent) => {
    e.preventDefault();
    if (!recText.trim()) return;

    demoStore.addRecommendation(
      currentUserId,
      targetId,
      recRelationship.trim() || 'Colleague at Atria Institute of Technology',
      recText.trim()
    );

    setShowRecModal(false);
    setRecRelationship('');
    setRecText('');
    toast.celebrate('Recommendation published to profile!');
  };

  const handleShareProfile = () => {
    if (navigator.clipboard) {
      void navigator.clipboard.writeText(window.location.href);
      toast.info('Profile link copied to clipboard!');
    }
  };

  return (
    <div className="min-h-screen bg-[#050505] text-white dark:text-slate-100 py-6 transition-colors duration-200">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">

        {/* ================= 1. HEADER HERO CARD ================= */}
        <div className="bg-[#0C0C0C] rounded-2xl border border-[#262626] dark:border-slate-800 shadow-xs overflow-hidden">
          {/* Cover Banner */}
          <div className="h-44 sm:h-52 bg-linear-to-r from-indigo-950 via-indigo-900 to-teal-800 relative">
            <div className="absolute inset-0 bg-[radial-gradient(#ffffff15_1px,transparent_1px)] [background-size:16px_16px]" />
            <div className="absolute top-4 right-4 flex items-center gap-2">
              <button
                type="button"
                onClick={handleShareProfile}
                className="px-3 py-1.5 rounded-full bg-[#0C0C0C] hover:bg-[#0C0C0C] backdrop-blur-md text-white text-xs font-semibold flex items-center gap-1.5 transition-colors"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>Share</span>
              </button>
            </div>
          </div>

          {/* Profile Details Bar */}
          <div className="px-6 pb-6 pt-0 relative">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 -mt-16 sm:-mt-20 mb-4">
              <div className="relative">
                <img
                  src={
                    targetProfile.avatar_path ||
                    'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200'
                  }
                  alt={targetProfile.full_name}
                  className="w-28 h-28 sm:w-36 sm:h-36 rounded-full object-cover border-4 border-white dark:border-[#111726] shadow-md bg-[#0C0C0C]"
                />
                {targetMentor && (
                  <span className="absolute bottom-1 right-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-600 text-white shadow-xs">
                    Mentor
                  </span>
                )}
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-2 flex-wrap">
                {!isOwnProfile ? (
                  <>
                    {connectionStatus === 'pending_received' ? (
                      (() => {
                        const incoming = demoStore
                          .getPendingInvitations(currentUserId)
                          .find((c) => c.requester_id === targetId);
                        return (
                          <button
                            type="button"
                            onClick={() => {
                              if (incoming) {
                                demoStore.acceptConnection(incoming.id);
                                toast.celebrate('Connection accepted! Chat & Calls are now unlocked.');
                              }
                            }}
                            className="px-4 py-2 rounded-full text-xs font-bold bg-[#22c55e] hover:bg-[#16a34a] text-[#07110b] flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
                          >
                            <CheckCircle2 className="w-4 h-4" />
                            <span>Accept Connection</span>
                          </button>
                        );
                      })()
                    ) : connectionStatus === 'pending_sent' ? (
                      <button
                        type="button"
                        onClick={() => {
                          demoStore.cancelConnectionRequest(currentUserId, targetId);
                          toast.info(`Cancelled connection request to ${targetProfile.full_name}`);
                        }}
                        className="px-4 py-2 rounded-full text-xs font-bold flex items-center gap-1.5 bg-amber-500/15 border border-amber-500/40 text-amber-300 hover:bg-amber-500/25 cursor-pointer transition-colors"
                      >
                        <span>Request Sent • Undo</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={handleConnect}
                        disabled={connectionStatus === 'connected'}
                        className={`px-4 py-2 rounded-full text-xs font-bold flex items-center gap-1.5 transition-all shadow-xs ${
                          connectionStatus === 'connected'
                            ? 'bg-[#141414] dark:bg-slate-800 text-[#a5f3a8] cursor-default'
                            : 'bg-indigo-600 hover:bg-indigo-700 text-white cursor-pointer'
                        }`}
                      >
                        <UserPlus className="w-4 h-4" />
                        <span>{connectionStatus === 'connected' ? 'Connected' : '+ Connect'}</span>
                      </button>
                    )}

                    {connectionStatus === 'connected' ? (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            const myId = authProfile?.id || user?.id;
                            if (!myId) return;
                            const conv = demoStore.getOrCreateConversation(myId, targetProfile.id);
                            const base = role === 'mentor' ? '/mentor/messages' : '/student/messages';
                            navigate(`${base}?conv=${conv.id}&peer=${targetProfile.id}`);
                          }}
                          className="px-4 py-2 rounded-full text-xs font-bold bg-[#0C0C0C] border border-[#262626] dark:border-slate-700 text-[#D4D4D8] dark:text-slate-200 hover:bg-[#141414] flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
                        >
                          <MessageSquare className="w-4 h-4" />
                          <span>Message</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => void startCall(targetProfile, 'audio')}
                          className="px-3.5 py-2 rounded-full text-xs font-bold bg-emerald-600/20 border border-emerald-500/40 text-emerald-300 hover:bg-emerald-600/30 flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
                        >
                          <Phone className="w-4 h-4" />
                          <span>Call</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => void startCall(targetProfile, 'video')}
                          className="px-3.5 py-2 rounded-full text-xs font-bold bg-[#22c55e] hover:bg-[#16a34a] text-[#07110b] flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
                        >
                          <Video className="w-4 h-4" />
                          <span>Video Call</span>
                        </button>
                      </>
                    ) : (
                      <span className="px-3 py-1.5 rounded-full text-[11px] font-mono bg-[#141414] border border-[#262626] text-[#A1A1AA]">
                        Connect to unlock Chat &amp; Calls
                      </span>
                    )}

                    {targetMentor && (
                      <Link
                        to={`/mentors/${targetProfile.id}`}
                        className="px-4 py-2 rounded-full text-xs font-bold bg-linear-to-r from-teal-600 to-indigo-600 hover:from-teal-700 hover:to-indigo-700 text-white flex items-center gap-1.5 shadow-xs transition-colors"
                      >
                        <Calendar className="w-4 h-4" />
                        <span>Book Mentorship</span>
                      </Link>
                    )}
                  </>
                ) : (
                  <Link
                    to={authProfile?.role === 'mentor' ? '/mentor/profile' : '/student/profile'}
                    className="px-4 py-2 rounded-full text-xs font-bold bg-[#C7FF4A] text-[#050505] hover:bg-[#b8f53a] shadow-xs"
                  >
                    Edit Profile &amp; Photo
                  </Link>
                )}
              </div>
            </div>

            {/* Name, Headline & Location */}
            <div className="space-y-1">
              <h1 className="text-2xl font-bold text-white dark:text-white flex items-center gap-2">
                <span>{targetProfile.full_name}</span>
                <CheckCircle2 className="w-5 h-5 text-[#C7FF4A] dark:text-indigo-400 shrink-0" />
              </h1>

              <p className="text-sm font-semibold text-[#D4D4D8] dark:text-slate-300">
                {targetProfile.headline || `Graduate of Atria Institute of Technology`}
              </p>

              <div className="flex flex-wrap items-center gap-y-1 gap-x-3 text-xs text-[#A1A1AA] dark:text-[#71717A] pt-1">
                <span className="flex items-center gap-1">
                  <GraduationCap className="w-4 h-4 text-[#71717A]" />
                  <span>{targetProfile.institution} • {targetProfile.department}</span>
                </span>
                <span>•</span>
                <span className="flex items-center gap-1">
                  <MapPin className="w-4 h-4 text-[#71717A]" />
                  <span>{targetProfile.location || 'Bangalore, India'}</span>
                </span>
                <span>•</span>
                <button
                  type="button"
                  onClick={() => setShowContactModal(true)}
                  className="font-bold text-[#C7FF4A] dark:text-indigo-400 hover:underline"
                >
                  Contact Info
                </button>
              </div>

              <div className="pt-2 text-xs font-semibold text-[#C7FF4A] tabular-nums">
                <span>
                  {state.connections.filter(
                    (c) => c.status === 'accepted' && (c.requester_id === targetProfile.id || c.receiver_id === targetProfile.id)
                  ).length}{' '}
                  Network Connections
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* ================= 2. ABOUT SECTION ================= */}
        <div className="bg-[#0C0C0C] rounded-2xl border border-[#262626] dark:border-slate-800 p-6 shadow-xs space-y-3">
          <h2 className="text-base font-bold text-white dark:text-white">
            About
          </h2>
          <p className="text-sm text-[#D4D4D8] dark:text-slate-300 leading-relaxed whitespace-pre-line">
            {targetProfile.bio ||
              `${targetProfile.full_name} is an active member of the Atria Institute of Technology alumni network, passionate about engineering excellence, knowledge sharing, and career advancement.`}
          </p>
        </div>

        {/* ================= 3. EXPERIENCE SECTION ================= */}
        <div className="bg-[#0C0C0C] rounded-2xl border border-[#262626] dark:border-slate-800 p-6 shadow-xs space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-white dark:text-white flex items-center gap-2">
              <Briefcase className="w-5 h-5 text-[#C7FF4A] dark:text-indigo-400" />
              <span>Experience</span>
            </h2>
            {isOwnProfile && (
              <button
                type="button"
                onClick={() => setShowExpModal(true)}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#141414] border border-[#262626] hover:border-[#C7FF4A]/40 text-xs font-semibold text-[#C7FF4A] cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add Experience
              </button>
            )}
          </div>

          <div className="space-y-6">
            {experiences.length > 0 ? (
              experiences.map((exp, idx) => (
                <div key={exp.id} className="flex items-start gap-4 pb-5 border-b border-[#1C1C1C] dark:border-slate-800 last:border-0 last:pb-0">
                  <div className="w-12 h-12 rounded-xl bg-[#141414] dark:bg-slate-800 border border-[#262626] dark:border-slate-700 flex items-center justify-center shrink-0 overflow-hidden font-bold text-[#D4D4D8] dark:text-slate-300">
                    {exp.company_logo ? (
                      <img src={exp.company_logo} alt={exp.company} className="w-7 h-7 object-contain" />
                    ) : (
                      exp.company.slice(0, 2).toUpperCase()
                    )}
                  </div>

                  <div className="flex-1 space-y-1">
                    <h3 className="text-sm font-bold text-white dark:text-white">
                      {exp.title}
                    </h3>
                    <p className="text-xs font-semibold text-[#D4D4D8] dark:text-slate-300">
                      {exp.company} • {exp.employment_type || 'Full-time'}
                    </p>
                    <p className="text-xs text-[#71717A]">
                      {exp.start_date} – {exp.is_current ? 'Present' : exp.end_date} • {exp.location} ({exp.work_mode})
                    </p>
                    {exp.description && (
                      <p className="text-xs text-[#A1A1AA] dark:text-[#71717A] pt-1 leading-relaxed">
                        {exp.description}
                      </p>
                    )}
                    {exp.skills && exp.skills.length > 0 && (
                      <div className="pt-2 flex flex-wrap gap-1.5">
                        {exp.skills.map((s) => (
                          <span key={s} className="px-2 py-0.5 rounded text-[10px] font-semibold bg-[#141414] dark:bg-slate-800 text-[#A1A1AA] dark:text-slate-300">
                            {s}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ))
            ) : (
              <div className="text-xs text-[#71717A] italic">
                {targetMentor
                  ? `${targetMentor.designation} at ${targetMentor.current_company} (${targetMentor.years_of_experience}+ years in ${targetMentor.industry})`
                  : 'Engineering experience in progress at Atria Institute of Technology.'}
              </div>
            )}
          </div>
        </div>

        {/* ================= 4. EDUCATION SECTION ================= */}
        <div className="bg-[#0C0C0C] rounded-2xl border border-[#262626] dark:border-slate-800 p-6 shadow-xs space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-white dark:text-white flex items-center gap-2">
              <GraduationCap className="w-5 h-5 text-[#C7FF4A] dark:text-indigo-400" />
              <span>Education</span>
            </h2>
            {isOwnProfile && (
              <button
                type="button"
                onClick={() => setShowEduModal(true)}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#141414] border border-[#262626] hover:border-[#C7FF4A]/40 text-xs font-semibold text-[#C7FF4A] cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add Education
              </button>
            )}
          </div>

          <div className="space-y-4">
            {education.length > 0 ? (
              education.map((edu) => (
                <div key={edu.id} className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-xl bg-[#141414] dark:bg-indigo-950/50 border border-[#262626] dark:border-indigo-900 flex items-center justify-center shrink-0 text-[#C7FF4A] dark:text-indigo-300">
                    <GraduationCap className="w-6 h-6" />
                  </div>
                  <div className="flex-1 space-y-0.5">
                    <h3 className="text-sm font-bold text-white dark:text-white">
                      {edu.institution}
                    </h3>
                    <p className="text-xs font-semibold text-[#D4D4D8] dark:text-slate-300">
                      {edu.degree}, {edu.field_of_study}
                    </p>
                    <p className="text-xs text-[#71717A]">
                      {edu.start_year} – {edu.end_year || 'Present'} {edu.grade ? `• Grade: ${edu.grade}` : ''}
                    </p>
                    {edu.activities && (
                      <p className="text-xs text-[#A1A1AA] dark:text-[#71717A] pt-1">
                        <strong>Activities:</strong> {edu.activities}
                      </p>
                    )}
                  </div>
                </div>
              ))
            ) : (
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-xl bg-[#141414] dark:bg-indigo-950/50 border border-[#262626] dark:border-indigo-900 flex items-center justify-center shrink-0 text-[#C7FF4A] dark:text-indigo-300">
                  <GraduationCap className="w-6 h-6" />
                </div>
                <div className="flex-1 space-y-0.5">
                  <h3 className="text-sm font-bold text-white dark:text-white">
                    {targetProfile.institution}
                  </h3>
                  <p className="text-xs font-semibold text-[#D4D4D8] dark:text-slate-300">
                    Bachelor of Engineering (B.E.), {targetProfile.department}
                  </p>
                  <p className="text-xs text-[#71717A]">
                    Graduation Year: {targetProfile.graduation_year || 2026}
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* ================= 5. SKILLS & ENDORSEMENTS SECTION ================= */}
        <div className="bg-[#0C0C0C] rounded-2xl border border-[#262626] dark:border-slate-800 p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-white dark:text-white flex items-center gap-2">
              <Award className="w-5 h-5 text-[#C7FF4A] dark:text-indigo-400" />
              <span>Skills & Endorsements</span>
            </h2>
            <span className="text-xs text-[#71717A]">
              Endorsed by fellow Atria engineers
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {skills.map((skill) => {
              const isEndorsedByMe = skill.endorsed_by.includes(currentUserId);

              return (
                <div
                  key={skill.name}
                  className="p-3 rounded-xl border border-[#262626] dark:border-slate-800 bg-[#050505] dark:bg-slate-900/50 flex items-center justify-between gap-3"
                >
                  <div>
                    <h4 className="text-xs font-bold text-white dark:text-white">
                      {skill.name}
                    </h4>
                    <p className="text-[11px] text-[#A1A1AA] dark:text-[#71717A]">
                      ⭐ <strong>{skill.endorsements_count}</strong> endorsements
                    </p>
                  </div>

                  {!isOwnProfile && (
                    <button
                      type="button"
                      onClick={() => handleEndorse(skill.name)}
                      className={`px-3 py-1 rounded-full text-xs font-bold transition-all ${
                        isEndorsedByMe
                          ? 'bg-indigo-600 text-white'
                          : 'border border-indigo-600 dark:border-indigo-400 text-[#C7FF4A] dark:text-indigo-400 hover:bg-[#141414] dark:hover:bg-indigo-950/40'
                      }`}
                    >
                      {isEndorsedByMe ? '✓ Endorsed' : '+ Endorse'}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* ================= 6. RECOMMENDATIONS SECTION ================= */}
        <div className="bg-[#0C0C0C] rounded-2xl border border-[#262626] dark:border-slate-800 p-6 shadow-xs space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-white dark:text-white flex items-center gap-2">
              <Star className="w-5 h-5 text-[#C7FF4A] dark:text-indigo-400" />
              <span>Recommendations ({recommendations.length})</span>
            </h2>

            {!isOwnProfile && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowRecModal(true)}
                className="flex items-center gap-1.5"
              >
                <Plus className="w-4 h-4" />
                <span>Write Recommendation</span>
              </Button>
            )}
          </div>

          <div className="space-y-4">
            {recommendations.length > 0 ? (
              recommendations.map((rec) => {
                const author = state.profiles.find((p) => p.id === rec.author_id);
                return (
                  <div key={rec.id} className="p-4 rounded-xl bg-[#050505] dark:bg-slate-900/60 border border-[#262626] dark:border-slate-800 space-y-3">
                    <div className="flex items-start gap-3">
                      <Link to={`/in/${author?.id || ''}`}>
                        <img
                          src={author?.avatar_path || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150'}
                          alt={author?.full_name}
                          className="w-10 h-10 rounded-full object-cover shrink-0"
                        />
                      </Link>
                      <div>
                        <Link to={`/in/${author?.id || ''}`} className="text-sm font-bold text-white dark:text-white hover:underline block">
                          {author?.full_name || 'Atria Colleague'}
                        </Link>
                        <p className="text-xs text-[#A1A1AA] dark:text-[#71717A]">
                          {author?.headline || 'Atria Member'}
                        </p>
                        <p className="text-[10px] text-[#71717A] mt-0.5">
                          {rec.relationship} • {new Date(rec.created_at).toLocaleDateString(undefined, { month: 'short', year: 'numeric' })}
                        </p>
                      </div>
                    </div>
                    <p className="text-xs text-[#D4D4D8] dark:text-slate-300 italic leading-relaxed pl-13">
                      "{rec.text}"
                    </p>
                  </div>
                );
              })
            ) : (
              <div className="text-center py-6 text-xs text-[#71717A]">
                No recommendations published yet.
              </div>
            )}
          </div>
        </div>

        {/* ================= 7. RECENT ACTIVITY POSTS ================= */}
        {userPosts.length > 0 && (
          <div className="bg-[#0C0C0C] rounded-2xl border border-[#262626] dark:border-slate-800 p-6 shadow-xs space-y-4">
            <h2 className="text-base font-bold text-white dark:text-white">
              Recent Activity on Atria Feed
            </h2>
            <div className="space-y-3">
              {userPosts.slice(0, 3).map((post) => (
                <div key={post.id} className="p-3.5 rounded-xl border border-[#262626] dark:border-slate-800 space-y-2">
                  <p className="text-xs text-[#F5F5F5] dark:text-slate-200 line-clamp-2">
                    {post.content}
                  </p>
                  <div className="flex items-center gap-3 text-[11px] text-[#71717A]">
                    <span>👍 {post.likes_count} reactions</span>
                    <span>•</span>
                    <span>💬 {post.comments_count} comments</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

      </div>

      {/* Write Recommendation Modal */}
      {showRecModal && (
        <Modal
          isOpen={showRecModal}
          onClose={() => setShowRecModal(false)}
          title={`Write a Recommendation for ${targetProfile.full_name}`}
        >
          <form onSubmit={handleWriteRecommendation} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[#D4D4D8] dark:text-slate-300 mb-1">
                Your Professional Relationship *
              </label>
              <input
                type="text"
                required
                value={recRelationship}
                onChange={(e) => setRecRelationship(e.target.value)}
                placeholder="e.g. Worked together on Final Year Capstone Project / Mentored in Cloud Computing"
                className="w-full px-3 py-2 text-xs bg-[#0C0C0C] border border-[#262626] dark:border-slate-700 rounded-lg text-white dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-600"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#D4D4D8] dark:text-slate-300 mb-1">
                Recommendation Text *
              </label>
              <textarea
                rows={4}
                required
                value={recText}
                onChange={(e) => setRecText(e.target.value)}
                placeholder="Describe your experience collaborating with this engineer, their strengths, work ethic, and impact."
                className="w-full px-3 py-2 text-xs bg-[#0C0C0C] border border-[#262626] dark:border-slate-700 rounded-lg text-white dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-600"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <Button type="button" variant="ghost" size="sm" onClick={() => setShowRecModal(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="primary" size="sm">
                Publish Recommendation
              </Button>
            </div>
          </form>
        </Modal>
      )}

      {/* Contact Info Modal */}
      {showContactModal && (
        <Modal
          isOpen={showContactModal}
          onClose={() => setShowContactModal(false)}
          title={`${targetProfile.full_name}'s Contact Information`}
        >
          <div className="space-y-3.5 text-xs">
            <div className="flex items-center gap-3 p-3 rounded-xl bg-[#050505] dark:bg-slate-900">
              <Mail className="w-5 h-5 text-[#C7FF4A] dark:text-indigo-400 shrink-0" />
              <div>
                <p className="font-semibold text-[#A1A1AA]">Email Address</p>
                <a href={`mailto:${targetProfile.email}`} className="font-bold text-white dark:text-white hover:underline">
                  {targetProfile.email || 'student@atria.edu'}
                </a>
              </div>
            </div>

            <div className="flex items-center gap-3 p-3 rounded-xl bg-[#050505] dark:bg-slate-900">
              <GraduationCap className="w-5 h-5 text-[#C7FF4A] dark:text-indigo-400 shrink-0" />
              <div>
                <p className="font-semibold text-[#A1A1AA]">Campus Verification</p>
                <p className="font-bold text-white dark:text-white">
                  Atria Institute of Technology ({targetProfile.department})
                </p>
              </div>
            </div>

            {targetProfile.linkedin_url && (
              <div className="flex items-center gap-3 p-3 rounded-xl bg-[#050505] dark:bg-slate-900">
                <Globe className="w-5 h-5 text-blue-600 shrink-0" />
                <div>
                  <p className="font-semibold text-[#A1A1AA]">LinkedIn Profile</p>
                  <a href={targetProfile.linkedin_url} target="_blank" rel="noopener noreferrer" className="font-bold text-[#C7FF4A] dark:text-indigo-400 hover:underline">
                    {targetProfile.linkedin_url}
                  </a>
                </div>
              </div>
            )}
            {targetProfile.portfolio_url && (
              <div className="flex items-center gap-3 p-3 rounded-xl bg-[#050505] dark:bg-slate-900">
                <ExternalLink className="w-5 h-5 text-[#C7FF4A] shrink-0" />
                <div>
                  <p className="font-semibold text-[#A1A1AA]">Portfolio / Website</p>
                  <a href={targetProfile.portfolio_url} target="_blank" rel="noopener noreferrer" className="font-bold text-[#C7FF4A] hover:underline">
                    {targetProfile.portfolio_url}
                  </a>
                </div>
              </div>
            )}
          </div>
        </Modal>
      )}

      {/* Add Experience Modal */}
      {showExpModal && (
        <Modal isOpen={showExpModal} onClose={() => setShowExpModal(false)} title="Add Work or Internship Experience">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!expTitle.trim() || !expCompany.trim()) return;
              demoStore.addExperience({
                user_id: targetId,
                title: expTitle.trim(),
                company: expCompany.trim(),
                employment_type: 'Internship',
                location: expLocation.trim() || 'Bangalore, India',
                work_mode: 'Hybrid',
                start_date: expStart,
                is_current: true,
                description: expDesc.trim(),
              });
              setShowExpModal(false);
              setExpTitle('');
              setExpCompany('');
              setExpDesc('');
              toast.celebrate('Experience added to your profile!');
            }}
            className="space-y-3 text-xs"
          >
            <div>
              <label className="block font-semibold text-[#A1A1AA] mb-1">Role / Title *</label>
              <input
                type="text"
                required
                value={expTitle}
                onChange={(e) => setExpTitle(e.target.value)}
                placeholder="e.g. Software Engineering Intern"
                className="w-full px-3 py-2 bg-[#141414] border border-[#262626] rounded-lg text-white"
              />
            </div>
            <div>
              <label className="block font-semibold text-[#A1A1AA] mb-1">Company / Organization *</label>
              <input
                type="text"
                required
                value={expCompany}
                onChange={(e) => setExpCompany(e.target.value)}
                placeholder="e.g. Google / Atria Research Lab"
                className="w-full px-3 py-2 bg-[#141414] border border-[#262626] rounded-lg text-white"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block font-semibold text-[#A1A1AA] mb-1">Location</label>
                <input
                  type="text"
                  value={expLocation}
                  onChange={(e) => setExpLocation(e.target.value)}
                  className="w-full px-3 py-2 bg-[#141414] border border-[#262626] rounded-lg text-white"
                />
              </div>
              <div>
                <label className="block font-semibold text-[#A1A1AA] mb-1">Start (YYYY-MM)</label>
                <input
                  type="text"
                  value={expStart}
                  onChange={(e) => setExpStart(e.target.value)}
                  className="w-full px-3 py-2 bg-[#141414] border border-[#262626] rounded-lg text-white"
                />
              </div>
            </div>
            <div>
              <label className="block font-semibold text-[#A1A1AA] mb-1">Highlights &amp; Impact</label>
              <textarea
                rows={3}
                value={expDesc}
                onChange={(e) => setExpDesc(e.target.value)}
                placeholder="What did you build or improve?"
                className="w-full px-3 py-2 bg-[#141414] border border-[#262626] rounded-lg text-white"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="ghost" size="sm" onClick={() => setShowExpModal(false)}>Cancel</Button>
              <Button type="submit" variant="primary" size="sm">Save Experience</Button>
            </div>
          </form>
        </Modal>
      )}

      {/* Add Education Modal */}
      {showEduModal && (
        <Modal isOpen={showEduModal} onClose={() => setShowEduModal(false)} title="Add Academic Milestone">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              demoStore.addEducation({
                user_id: targetId,
                institution: targetProfile.institution || 'Atria Institute of Technology',
                degree: eduDegree.trim() || 'B.E.',
                field_of_study: eduField.trim() || targetProfile.department,
                start_year: (targetProfile.graduation_year || 2026) - 4,
                end_year: targetProfile.graduation_year || 2026,
                grade: eduGrade.trim() || undefined,
              });
              setShowEduModal(false);
              setEduGrade('');
              toast.celebrate('Education entry added!');
            }}
            className="space-y-3 text-xs"
          >
            <div>
              <label className="block font-semibold text-[#A1A1AA] mb-1">Degree *</label>
              <input
                type="text"
                required
                value={eduDegree}
                onChange={(e) => setEduDegree(e.target.value)}
                className="w-full px-3 py-2 bg-[#141414] border border-[#262626] rounded-lg text-white"
              />
            </div>
            <div>
              <label className="block font-semibold text-[#A1A1AA] mb-1">Field of Study *</label>
              <input
                type="text"
                required
                value={eduField}
                onChange={(e) => setEduField(e.target.value)}
                className="w-full px-3 py-2 bg-[#141414] border border-[#262626] rounded-lg text-white"
              />
            </div>
            <div>
              <label className="block font-semibold text-[#A1A1AA] mb-1">CGPA / Grade (optional)</label>
              <input
                type="text"
                value={eduGrade}
                onChange={(e) => setEduGrade(e.target.value)}
                placeholder="e.g. 9.1 CGPA"
                className="w-full px-3 py-2 bg-[#141414] border border-[#262626] rounded-lg text-white"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="ghost" size="sm" onClick={() => setShowEduModal(false)}>Cancel</Button>
              <Button type="submit" variant="primary" size="sm">Save Education</Button>
            </div>
          </form>
        </Modal>
      )}

    </div>
  );
};
