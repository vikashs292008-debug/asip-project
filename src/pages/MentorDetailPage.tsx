import React, { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  Building2,
  GraduationCap,
  Star,
  CheckCircle2,
  Calendar,
  MessageSquare,
  Clock,
  ArrowLeft,
  Globe,
  Share2,
  Bookmark,
  Lock,
} from 'lucide-react';
import { LinkedInIcon, GitHubIcon } from '../components/common/Icons';
import { Button } from '../components/common/Button';
import { Badge } from '../components/common/Badge';
import { Modal } from '../components/common/Modal';
import { useAuth } from '../context/AuthContext';
import { demoStore } from '../services/demoStore';
import { isSupabaseConfigured } from '../lib/supabase';

export const MentorDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { user, authMode } = useAuth();
  const isSafeguardedSandbox = !user || authMode !== 'supabase' || !isSupabaseConfigured;
  const state = demoStore.getState();

  const profile = state.profiles.find((p) => p.id === id);
  const mentorProfile = state.mentorProfiles.find((m) => m.profile_id === id);

  const [isRequestModalOpen, setIsRequestModalOpen] = useState(false);
  const [topic, setTopic] = useState('');
  const [description, setDescription] = useState('');
  const [preferredDate, setPreferredDate] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const PRESET_AGENDAS = [
    { label: '🎯 System Design & Architecture', topic: 'System Design', desc: 'Mock architectural design session focusing on scaling, caching strategies, and microservice tradeoffs.' },
    { label: '📄 Resume & Project Teardown', topic: 'Resume Review', desc: 'Line-by-line review of projects, bullet point impact metrics, and ATS optimization.' },
    { label: '🚀 Technical Interview Prep', topic: 'Interview Preparation', desc: 'Discussion on coding mock pacing, behavioral STAR answers, and recruiter expectations.' },
    { label: '🤝 Internal Referral Chat', topic: 'Career Guidance', desc: 'Discuss team open roles, company culture, and qualifications for alumni employee referrals.' },
  ];

  const handleApplyAgenda = (agenda: typeof PRESET_AGENDAS[0]) => {
    setTopic(agenda.topic);
    setDescription(agenda.desc);
  };

  const SUGGESTED_SLOTS = [
    { label: 'Tomorrow 18:30 UTC', offsetDays: 1, hour: 18, min: 30 },
    { label: 'In 2 Days 19:00 UTC', offsetDays: 2, hour: 19, min: 0 },
    { label: 'This Friday 18:00 UTC', offsetDays: 3, hour: 18, min: 0 },
  ];

  const handleApplySlot = (slot: typeof SUGGESTED_SLOTS[0]) => {
    const d = new Date(Date.now() + slot.offsetDays * 86400000);
    d.setUTCHours(slot.hour, slot.min, 0, 0);
    setPreferredDate(d.toISOString().slice(0, 16));
  };

  if (!profile || !mentorProfile) {
    return (
      <div className="min-h-screen bg-[#050505] flex items-center justify-center p-4">
        <div className="bg-[#0C0C0C] p-8 rounded-xl border border-[#262626] text-center max-w-md">
          <h2 className="text-xl font-bold text-[#F5F5F5] mb-2">Mentor Not Found</h2>
          <p className="text-sm text-[#A1A1AA] mb-4">The requested alumni profile could not be located.</p>
          <Link to="/mentors">
            <Button size="sm">Back to Directory</Button>
          </Link>
        </div>
      </div>
    );
  }

  // Get reviews
  const reviews = state.feedback.filter(
    (f) => f.mentor_id === profile.id && f.moderation_status === 'approved'
  );

  const isSaved = state.savedMentors.includes(profile.id);

  const handleBooking = (e: React.FormEvent) => {
    e.preventDefault();
    if (isSafeguardedSandbox) {
      setErrorMsg('Direct unmoderated booking is locked in ASIP demo mode. Submit requests via ASIP Phase 2 instead.');
      return;
    }
    if (!user) {
      setErrorMsg('Please log in to submit a mentorship request.');
      return;
    }

    const hasDuplicate = state.requests.some(
      (r) =>
        r.student_id === user.id &&
        r.mentor_id === profile.id &&
        (r.status === 'pending' || r.status === 'accepted')
    );
    if (hasDuplicate) {
      setErrorMsg('You already have an active mentorship request with this mentor.');
      return;
    }

    setIsSubmitting(true);
    try {
      demoStore.createRequest({
        student_id: user.id,
        mentor_id: profile.id,
        topic: topic || mentorProfile.mentoring_topics[0] || 'Mentorship',
        description,
        preferred_start_at: new Date(preferredDate).toISOString(),
      });
      setIsSubmitting(false);
      setSuccess(true);
      setTimeout(() => {
        setIsRequestModalOpen(false);
      }, 1500);
    } catch {
      setIsSubmitting(false);
      setErrorMsg('Failed to submit mentorship request.');
    }
  };

  return (
    <div className="min-h-screen bg-[#050505] py-8">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        {/* Breadcrumb / Back button */}
        <Link
          to="/mentors"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#C7FF4A] hover:text-[#C7FF4A] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Mentor Directory</span>
        </Link>

        {/* Profile Header Card (LinkedIn Banner Style) */}
        <div className="bg-[#0C0C0C] rounded-xl border border-[#262626] shadow-xs overflow-hidden">
          {/* Cover gradient */}
          <div className="h-32 bg-gradient-to-r from-[#7C3AED]/30 via-[#0C0C0C] to-[#06B6D4]/25 border-b border-[#262626] relative">
            <div className="absolute right-4 top-4 flex gap-2">
              <button
                onClick={() => user && demoStore.toggleSaveMentor(user.id, profile.id)}
                className={`p-2 rounded-lg backdrop-blur-xs transition-colors ${
                  isSaved ? 'bg-[#0C0C0C] text-[#C7FF4A]' : 'bg-black/30 text-white hover:bg-black/40'
                }`}
                title={isSaved ? 'Bookmarked' : 'Save Mentor'}
              >
                <Bookmark className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`} />
              </button>
            </div>
          </div>

          <div className="px-6 pb-6 pt-0 relative">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between -mt-14 mb-4 gap-4">
              <div className="flex items-end gap-4">
                <img
                  src={profile.avatar_path}
                  alt={profile.full_name}
                  className="w-24 h-24 rounded-full object-cover border-4 border-white shadow-md bg-[#0C0C0C] shrink-0"
                />
                <div className="mb-1">
                  <div className="flex items-center gap-2">
                    <h1 className="text-2xl font-bold text-white">{profile.full_name}</h1>
                    <Badge variant="success" size="sm">
                      <CheckCircle2 className="w-3 h-3 mr-1" />
                      Verified Alum
                    </Badge>
                  </div>
                  <p className="text-sm font-semibold text-[#C7FF4A] mt-0.5">{mentorProfile.designation}</p>
                  <p className="text-xs text-[#A1A1AA] flex items-center gap-1.5 mt-0.5">
                    <Building2 className="w-3.5 h-3.5 text-[#71717A]" />
                    <span>{mentorProfile.current_company}</span>
                    <span>•</span>
                    <span>{profile.location}</span>
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {isSafeguardedSandbox ? (
                  <Link
                    to="/asip?phase=phase2"
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#22c55e] hover:bg-[#16a34a] text-[#07110b] text-xs font-bold shadow-sm transition-colors"
                  >
                    <Lock className="w-3.5 h-3.5" />
                    <span>Request via ASIP Moderation</span>
                  </Link>
                ) : (
                  <Button
                    size="md"
                    variant="primary"
                    onClick={() => {
                      setTopic(mentorProfile.mentoring_topics[0] || 'General Guidance');
                      setPreferredDate(new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 16));
                      setSuccess(false);
                      setErrorMsg('');
                      setIsRequestModalOpen(true);
                    }}
                  >
                    Book 1-on-1 Session
                  </Button>
                )}
              </div>
            </div>

            {/* Quick stats ribbon */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 py-4 border-y border-[#1C1C1C] text-center my-4">
              <div>
                <p className="text-xl font-bold text-amber-600 flex items-center justify-center gap-1">
                  <Star className="w-4 h-4 fill-amber-500 text-amber-500" />
                  {mentorProfile.average_rating}
                </p>
                <p className="text-[11px] text-[#A1A1AA] font-medium">Average Rating</p>
              </div>
              <div>
                <p className="text-xl font-bold text-[#F5F5F5]">{mentorProfile.total_reviews}</p>
                <p className="text-[11px] text-[#A1A1AA] font-medium">Student Reviews</p>
              </div>
              <div>
                <p className="text-xl font-bold text-[#F5F5F5]">{mentorProfile.total_sessions_completed}</p>
                <p className="text-[11px] text-[#A1A1AA] font-medium">Sessions Conducted</p>
              </div>
              <div>
                <p className="text-xl font-bold text-[#F5F5F5]">{mentorProfile.years_of_experience} yrs</p>
                <p className="text-[11px] text-[#A1A1AA] font-medium">Industry Experience</p>
              </div>
            </div>

            {/* Social links */}
            <div className="flex items-center gap-3 text-xs text-[#A1A1AA]">
              {profile.linkedin_url && (
                <a
                  href={profile.linkedin_url}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-1 hover:text-[#C7FF4A]"
                >
                  <LinkedInIcon className="w-4 h-4" /> LinkedIn
                </a>
              )}
              {profile.github_url && (
                <a
                  href={profile.github_url}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-1 hover:text-[#C7FF4A]"
                >
                  <GitHubIcon className="w-4 h-4" /> GitHub
                </a>
              )}
            </div>
          </div>
        </div>

        {/* Details Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Main Content (Left 2 cols) */}
          <div className="md:col-span-2 space-y-6">
            {/* Bio Card */}
            <div className="bg-[#0C0C0C] p-6 rounded-xl border border-[#262626] shadow-xs">
              <h2 className="text-base font-bold text-white mb-3">About {profile.full_name}</h2>
              <p className="text-xs sm:text-sm text-[#A1A1AA] leading-relaxed whitespace-pre-line">{profile.bio}</p>
            </div>

            {/* Mentoring Topics */}
            <div className="bg-[#0C0C0C] p-6 rounded-xl border border-[#262626] shadow-xs">
              <h2 className="text-base font-bold text-white mb-3">Mentoring Topics Offered</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {mentorProfile.mentoring_topics.map((t) => (
                  <div key={t} className="p-3 rounded-lg bg-[#141414] border border-[#262626] flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#C7FF4A] shrink-0" />
                    <span className="text-xs font-semibold text-[#F5F5F5]">{t}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Reviews Section */}
            <div className="bg-[#0C0C0C] p-6 rounded-xl border border-[#262626] shadow-xs">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-base font-bold text-white">Student Reviews &amp; Feedback</h2>
                <span className="text-xs text-[#A1A1AA]">{reviews.length} total reviews</span>
              </div>

              {reviews.length === 0 ? (
                <p className="text-xs text-[#A1A1AA] py-4 text-center">No reviews submitted yet for this mentor.</p>
              ) : (
                <div className="space-y-4 divide-y divide-[#1C1C1C]">
                  {reviews.map((rev) => (
                    <div key={rev.id} className="pt-4 first:pt-0">
                      <div className="flex items-center justify-between mb-1">
                        <div className="flex items-center gap-1 text-amber-500">
                          {[...Array(rev.rating)].map((_, i) => (
                            <Star key={i} className="w-3.5 h-3.5 fill-current" />
                          ))}
                        </div>
                        <span className="text-[11px] text-[#71717A]">
                          {new Date(rev.created_at).toLocaleDateString()}
                        </span>
                      </div>
                      <p className="text-xs text-[#D4D4D8] leading-relaxed italic">"{rev.review}"</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right Sidebar Info */}
          <div className="space-y-6">
            {/* Alma Mater Card */}
            <div className="bg-[#0C0C0C] p-5 rounded-xl border border-[#262626] shadow-xs space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#A1A1AA]">College Background</h3>
              <div className="flex items-start gap-2.5">
                <GraduationCap className="w-5 h-5 text-[#C7FF4A] shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-bold text-[#F5F5F5]">{profile.institution}</p>
                  <p className="text-xs text-[#A1A1AA]">{profile.department}</p>
                  <p className="text-xs text-[#A1A1AA] font-medium">Class of {profile.graduation_year}</p>
                </div>
              </div>
            </div>

            {/* Availability Card */}
            <div className="bg-[#0C0C0C] p-5 rounded-xl border border-[#262626] shadow-xs space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#A1A1AA]">Session Availability</h3>
              <div className="space-y-2 text-xs">
                <div className="flex items-center gap-2 text-[#D4D4D8]">
                  <Calendar className="w-4 h-4 text-[#C7FF4A] shrink-0" />
                  <span>Days: {mentorProfile.availability.days.join(', ')}</span>
                </div>
                <div className="flex items-center gap-2 text-[#D4D4D8]">
                  <Clock className="w-4 h-4 text-[#C7FF4A] shrink-0" />
                  <span>Window: {mentorProfile.availability.time_window}</span>
                </div>
                <div className="flex items-center gap-2 text-[#D4D4D8]">
                  <Globe className="w-4 h-4 text-[#C7FF4A] shrink-0" />
                  <span>Mode: Virtual (Google Meet / Zoom)</span>
                </div>
              </div>
            </div>

            {/* Skills & Expertise */}
            <div className="bg-[#0C0C0C] p-5 rounded-xl border border-[#262626] shadow-xs space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#A1A1AA]">Technical Skills</h3>
              <div className="flex flex-wrap gap-1.5">
                {mentorProfile.skills.map((skill) => (
                  <span
                    key={skill}
                    className="text-xs px-2.5 py-1 rounded-md bg-[#141414] text-[#F5F5F5] font-medium"
                  >
                    {skill}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Mentorship Request Modal */}
        <Modal
          isOpen={isRequestModalOpen}
          onClose={() => setIsRequestModalOpen(false)}
          title={`Book Mentorship Session with ${profile.full_name}`}
          description="Direct 1-on-1 career consultation"
        >
          {success ? (
            <div className="text-center py-6 space-y-3">
              <div className="w-12 h-12 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 mx-auto flex items-center justify-center">
                <CheckCircle2 className="w-7 h-7" />
              </div>
              <h4 className="text-lg font-bold text-white">Request Sent Successfully!</h4>
              <p className="text-xs text-[#A1A1AA]">
                {profile.full_name} has received your request. You will receive an in-app notification upon confirmation.
              </p>
            </div>
          ) : (
            <form onSubmit={handleBooking} className="space-y-4">
              {errorMsg && (
                <div className="p-3 bg-rose-500/10 text-rose-300 border border-rose-500/30 rounded-lg text-xs">
                  {errorMsg}
                </div>
              )}

              {/* Quick Agenda Templates */}
              <div>
                <label className="block text-xs font-semibold text-[#D4D4D8] mb-1.5">
                  Suggested Session Agendas (1-Click Fill)
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {PRESET_AGENDAS.map((agenda, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleApplyAgenda(agenda)}
                      className="text-[11px] px-2.5 py-1 rounded-lg border border-[#C7FF4A]/30 bg-[#141414] hover:bg-[#1C1C1C] text-[#C7FF4A] font-medium transition-colors"
                    >
                      {agenda.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#D4D4D8] mb-1">Mentoring Topic *</label>
                <select
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  required
                  className="w-full px-3 py-2 text-sm border border-[#262626] rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-700 bg-[#0C0C0C]"
                >
                  {mentorProfile.mentoring_topics.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                  <option value="System Design">System Design</option>
                  <option value="Resume Review">Resume Review</option>
                  <option value="Interview Preparation">Interview Preparation</option>
                  <option value="Career Guidance">Career Guidance</option>
                  <option value="General Guidance">General Guidance</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#D4D4D8] mb-1">
                  What would you like to achieve in this session? *
                </label>
                <textarea
                  rows={3}
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="e.g. Questions on backend architecture interview prep, resume feedback, and advice on junior engineering roles..."
                  className="w-full px-3 py-2 text-sm border border-[#262626] rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-700 text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#D4D4D8] mb-1.5">
                  Recommended Time Slots (Based on {profile.full_name}'s Availability)
                </label>
                <div className="flex flex-wrap gap-1.5 mb-2">
                  {SUGGESTED_SLOTS.map((slot, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleApplySlot(slot)}
                      className="text-[11px] px-2.5 py-1 rounded-lg border border-[#262626] bg-[#050505] hover:bg-[#141414] text-[#D4D4D8] font-mono transition-colors flex items-center gap-1"
                    >
                      <Clock className="w-3 h-3 text-[#71717A]" />
                      <span>{slot.label}</span>
                    </button>
                  ))}
                </div>

                <label className="block text-xs font-semibold text-[#D4D4D8] mb-1">
                  Proposed Date &amp; Time (UTC) *
                </label>
                <input
                  type="datetime-local"
                  required
                  value={preferredDate}
                  onChange={(e) => setPreferredDate(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#262626] rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-700 text-white bg-[#0C0C0C] font-mono"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-4 border-t border-[#1C1C1C]">
                <Button type="button" variant="outline" size="sm" onClick={() => setIsRequestModalOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary" size="sm" isLoading={isSubmitting}>
                  Confirm &amp; Send Request
                </Button>
              </div>
            </form>
          )}
        </Modal>
      </div>
    </div>
  );
};
