import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  MessageSquare,
  Share2,
  Send,
  Sparkles,
  Briefcase,
  Bookmark,
  CheckCircle2,
  Image as ImageIcon,
  TrendingUp,
  Newspaper,
  Award,
  HelpCircle,
  Code2,
  ThumbsUp,
  BookmarkCheck,
  UserPlus,
  Compass,
  BarChart2,
  Users,
  Calendar,
} from 'lucide-react';
import { Button } from '../components/common/Button';
import { Badge } from '../components/common/Badge';
import { useAuth } from '../context/AuthContext';
import { demoStore } from '../services/demoStore';
import { CommunityPost, LinkedInReactionType } from '../types/database';
import { LinkedInReactionPicker, REACTION_CONFIG } from '../components/feed/LinkedInReactionPicker';
import { useToast } from '../context/ToastContext';

export const FeedPage: React.FC = () => {
  const { user, profile, role } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();

  const [postContent, setPostContent] = useState('');
  const [postType, setPostType] = useState<CommunityPost['post_type']>('general');
  const [mediaUrl, setMediaUrl] = useState('');
  const [showMediaInput, setShowMediaInput] = useState(false);
  const [showPollInput, setShowPollInput] = useState(false);
  const [pollQuestion, setPollQuestion] = useState('');
  const [pollOpt1, setPollOpt1] = useState('');
  const [pollOpt2, setPollOpt2] = useState('');
  const [pollOpt3, setPollOpt3] = useState('');
  const [isPosting, setIsPosting] = useState(false);
  const [commentInputs, setCommentInputs] = useState<Record<string, string>>({});
  const [openComments, setOpenComments] = useState<Record<string, boolean>>({});
  const [activePickerPostId, setActivePickerPostId] = useState<string | null>(null);
  const [filterType, setFilterType] = useState<string>('all');
  const [boardTab, setBoardTab] = useState<'mentor' | 'admin' | 'student'>('mentor');
  const [, setStoreTick] = useState(0);

  useEffect(() => {
    return demoStore.subscribe(() => setStoreTick((t) => t + 1));
  }, []);

  const state = demoStore.getState();

  const handleCreatePost = (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !postContent.trim()) return;

    setIsPosting(true);
    const cleanOptions = [pollOpt1, pollOpt2, pollOpt3].map((o) => o.trim()).filter(Boolean);
    const poll =
      showPollInput && pollQuestion.trim() && cleanOptions.length >= 2
        ? {
            question: pollQuestion.trim(),
            options: cleanOptions.map((label, idx) => ({
              id: `opt-${Date.now()}-${idx}`,
              label,
              votes: [],
            })),
          }
        : undefined;

    demoStore.addPost(
      user.id,
      postContent.trim(),
      postType,
      mediaUrl.trim() || undefined,
      undefined,
      poll
    );
    setPostContent('');
    setMediaUrl('');
    setShowMediaInput(false);
    setShowPollInput(false);
    setPollQuestion('');
    setPollOpt1('');
    setPollOpt2('');
    setPollOpt3('');
    setIsPosting(false);
    toast.celebrate('Your post has been published to the Atria network!');
  };

  const handleStartDirectChat = (targetId: string) => {
    if (!user) return;
    demoStore.getOrCreateConversation(user.id, targetId);
    navigate(role === 'mentor' ? '/mentor/messages' : '/student/messages');
  };

  const handleSelectReaction = (postId: string, reaction: LinkedInReactionType) => {
    if (!user) return;
    demoStore.togglePostReaction(postId, user.id, reaction);
    setActivePickerPostId(null);
  };

  const handleDirectLikeClick = (postId: string, currentReaction?: LinkedInReactionType) => {
    if (!user) return;
    if (currentReaction) {
      demoStore.togglePostReaction(postId, user.id, currentReaction);
    } else {
      demoStore.togglePostReaction(postId, user.id, 'like');
    }
  };

  const handleCommentSubmit = (postId: string, e: React.FormEvent) => {
    e.preventDefault();
    const text = commentInputs[postId]?.trim();
    if (!user || !text) return;

    demoStore.addComment(postId, user.id, text);
    setCommentInputs((prev) => ({ ...prev, [postId]: '' }));
    toast.info('Comment posted successfully');
  };

  const toggleComments = (postId: string) => {
    setOpenComments((prev) => ({ ...prev, [postId]: !prev[postId] }));
  };

  const handleBookmark = (postId: string) => {
    demoStore.toggleBookmarkPost(postId);
    toast.info('Updated saved posts');
  };

  const handleShare = (post: CommunityPost) => {
    navigator.clipboard.writeText(`${window.location.origin}/feed#${post.id}`);
    toast.success('Post link copied to clipboard!');
  };

  const handleConnectWithMentor = (targetId: string) => {
    if (!user) return;
    demoStore.sendConnectionRequest(user.id, targetId);
    toast.info('Connection request dispatched!');
  };

  const filteredPosts = state.posts.filter((p) => {
    if (filterType === 'all') return true;
    return p.post_type === filterType;
  });

  const boardPeople = state.profiles
    .filter((p) => p.id !== user?.id && p.role === boardTab)
    .slice(0, 6);

  const myPostImpressions = user
    ? state.posts
        .filter((p) => p.author_id === user.id)
        .reduce((acc, p) => acc + p.likes_count + (p.comments_count || 0) + (p.reposts_count || 0), 0)
    : 0;

  const myConnectionsCount = user ? demoStore.getConnections(user.id).length : 0;

  const trendingNews = [
    {
      id: 1,
      title: 'Community Discussions Active',
      readers: `${state.posts.length} posts live`,
      time: 'Live',
    },
    {
      id: 2,
      title: 'Verified Campus Mentors',
      readers: `${state.mentorProfiles.filter((m) => m.verification_status === 'approved').length} mentors online`,
      time: 'Live',
    },
    {
      id: 3,
      title: 'Job & Internship Radar',
      readers: `${state.opportunities.length} open roles`,
      time: 'Live',
    },
    {
      id: 4,
      title: 'Campus Study Squads',
      readers: `${(state.campusSquads || []).length} active squads`,
      time: 'Live',
    },
    {
      id: 5,
      title: 'Placement Drives Scheduled',
      readers: `${(state.placementDrives || []).length} drives listed`,
      time: 'Live',
    },
  ];

  return (
    <div className="min-h-screen bg-[#09090B] text-[#FAFAFA] py-6 overflow-x-hidden selection:bg-[#C7FF4A] selection:text-[#09090B]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">

          {/* ================= LEFT COLUMN ================= */}
          <div className="lg:col-span-3 space-y-4">
            {/* User Mini Profile Card */}
            <div className="surface-panel rounded-xl overflow-hidden">
              <div className="h-16 bg-gradient-to-r from-[#18181C] via-[#1E1E24] to-[#18181C] border-b border-white/[0.07] relative">
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_0%,rgba(199,255,74,0.12),transparent_70%)]" />
              </div>
              <div className="px-4 pb-4 pt-0 text-center relative">
                <Link to={user ? `/in/${user.id}` : '/login'}>
                  <img
                    src={
                      profile?.avatar_path ||
                      'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150'
                    }
                    alt={profile?.full_name}
                    className="w-18 h-18 rounded-2xl object-cover border-2 border-[#C7FF4A]/40 shadow-lg -mt-9 mx-auto bg-[#141414] hover:opacity-90 transition-opacity"
                  />
                </Link>
                <Link to={user ? `/in/${user.id}` : '/login'} className="hover:text-[#C7FF4A] transition-colors block mt-2">
                  <h3 className="text-sm font-bold text-white flex items-center justify-center gap-1">
                    <span>{profile?.full_name || 'Atria Member'}</span>
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#C7FF4A]" />
                  </h3>
                </Link>
                <p className="text-[11px] text-[#A1A1AA] font-medium leading-snug line-clamp-2 mt-0.5">
                  {profile?.headline || 'Atria Institute of Technology • Computer Science'}
                </p>

                <div className="mt-4 pt-3 border-t border-[#262626] text-left space-y-2 text-xs font-mono">
                  <div className="flex items-center justify-between text-[#A1A1AA]">
                    <span>Profile completion</span>
                    <span className="font-bold text-[#C7FF4A]">{profile?.profile_completion ?? 0}%</span>
                  </div>
                  <div className="flex items-center justify-between text-[#A1A1AA]">
                    <span>Post engagements</span>
                    <span className="font-bold text-[#C7FF4A]">{myPostImpressions}</span>
                  </div>
                  <div className="flex items-center justify-between text-[#A1A1AA]">
                    <span>Connections</span>
                    <span className="font-bold text-white">{myConnectionsCount}</span>
                  </div>
                </div>

                <div className="mt-3 pt-3 border-t border-[#262626] text-left space-y-1">
                  <Link
                    to="/network"
                    className="flex items-center gap-2 text-xs font-semibold text-[#A1A1AA] hover:text-[#C7FF4A] py-1 transition-colors"
                  >
                    <Compass className="w-4 h-4 text-[#C7FF4A]" />
                    <span>Grow your Atria Network</span>
                  </Link>
                  <Link
                    to="/referrals"
                    className="flex items-center gap-2 text-xs font-semibold text-[#A1A1AA] hover:text-[#C7FF4A] py-1 transition-colors"
                  >
                    <Briefcase className="w-4 h-4 text-emerald-400" />
                    <span>Alumni Referral Desk</span>
                  </Link>
                </div>
              </div>
            </div>

            {/* Feed Categories Card */}
            <div className="bg-[#0C0C0C] rounded-2xl border border-[#262626] p-4 shadow-xl">
              <h4 className="text-[11px] font-mono font-bold text-[#A1A1AA] uppercase tracking-wider mb-3">
                Feed Categories
              </h4>
              <div className="space-y-1">
                {[
                  { id: 'all', label: 'All Updates', icon: Sparkles },
                  { id: 'general', label: 'General & Discussions', icon: MessageSquare },
                  { id: 'hiring', label: 'Hiring & Referrals', icon: Briefcase },
                  { id: 'milestone', label: 'Career Wins', icon: Award },
                  { id: 'advice', label: 'Career Advice', icon: HelpCircle },
                  { id: 'project', label: 'Projects Showcase', icon: Code2 },
                ].map((cat) => {
                  const Icon = cat.icon;
                  const isActive = filterType === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setFilterType(cat.id)}
                      className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold transition-all text-left cursor-pointer ${
                        isActive
                          ? 'bg-[#C7FF4A]/15 text-[#C7FF4A] border border-[#C7FF4A]/40'
                          : 'text-[#A1A1AA] hover:text-white hover:bg-[#141414]'
                      }`}
                    >
                      <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-[#C7FF4A]' : 'text-[#71717A]'}`} />
                      <span>{cat.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* ================= MIDDLE COLUMN ================= */}
          <div className="lg:col-span-6 space-y-4">
            {/* Post Composer Box */}
            <div className="surface-panel rounded-xl p-4">
              <div className="flex items-start gap-3">
                <img
                  src={
                    profile?.avatar_path ||
                    'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150'
                  }
                  alt={profile?.full_name}
                  className="w-10 h-10 rounded-xl object-cover shrink-0 border border-white/[0.1]"
                />
                <div className="flex-1 min-w-0">
                  <textarea
                    rows={2}
                    value={postContent}
                    onChange={(e) => setPostContent(e.target.value)}
                    placeholder="Share a win, ask for career advice, or post an Atria referral..."
                    className="w-full text-sm bg-[#18181C] border border-white/[0.08] rounded-xl px-3.5 py-2.5 focus:outline-none focus:border-[#C7FF4A]/60 text-white resize-none transition-all placeholder:text-[#71717A]"
                  />

                  {showMediaInput && (
                    <div className="mt-2 flex items-center gap-2">
                      <input
                        type="url"
                        value={mediaUrl}
                        onChange={(e) => setMediaUrl(e.target.value)}
                        placeholder="Paste image or project screenshot URL (https://...)"
                        className="flex-1 text-xs px-3 py-1.5 bg-[#18181C] border border-white/[0.08] rounded-lg text-white focus:outline-none focus:border-[#C7FF4A]/60"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          setMediaUrl('');
                          setShowMediaInput(false);
                        }}
                        className="text-xs text-[#A1A1AA] hover:text-white"
                      >
                        Cancel
                      </button>
                    </div>
                  )}

                  {showPollInput && (
                    <div className="mt-2 p-3 rounded-xl bg-[#18181C] border border-white/[0.1] space-y-2">
                      <div className="flex items-center justify-between text-xs font-mono text-[#C7FF4A]">
                        <span>Campus Poll</span>
                        <button
                          type="button"
                          onClick={() => setShowPollInput(false)}
                          className="text-[#A1A1AA] hover:text-white cursor-pointer"
                        >
                          Remove
                        </button>
                      </div>
                      <input
                        type="text"
                        value={pollQuestion}
                        onChange={(e) => setPollQuestion(e.target.value)}
                        placeholder="Poll question (e.g., Best tech stack for ASIP Capstone?)"
                        className="w-full text-xs px-3 py-1.5 bg-[#111114] border border-white/[0.08] rounded-lg text-white focus:outline-none focus:border-[#C7FF4A]/60"
                      />
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        <input
                          type="text"
                          value={pollOpt1}
                          onChange={(e) => setPollOpt1(e.target.value)}
                          placeholder="Option 1"
                          className="text-xs px-2.5 py-1.5 bg-[#111114] border border-white/[0.08] rounded-lg text-white focus:outline-none focus:border-[#C7FF4A]/60"
                        />
                        <input
                          type="text"
                          value={pollOpt2}
                          onChange={(e) => setPollOpt2(e.target.value)}
                          placeholder="Option 2"
                          className="text-xs px-2.5 py-1.5 bg-[#111114] border border-white/[0.08] rounded-lg text-white focus:outline-none focus:border-[#C7FF4A]/60"
                        />
                        <input
                          type="text"
                          value={pollOpt3}
                          onChange={(e) => setPollOpt3(e.target.value)}
                          placeholder="Option 3 (optional)"
                          className="text-xs px-2.5 py-1.5 bg-[#111114] border border-white/[0.08] rounded-lg text-white focus:outline-none focus:border-[#C7FF4A]/60"
                        />
                      </div>
                    </div>
                  )}

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/[0.06]">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setShowMediaInput((prev) => !prev)}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                          showMediaInput || mediaUrl
                            ? 'bg-[#C7FF4A]/15 text-[#C7FF4A] border border-[#C7FF4A]/30'
                            : 'text-[#A1A1AA] hover:text-white hover:bg-[#18181C]'
                        }`}
                      >
                        <ImageIcon className="w-4 h-4 text-[#C7FF4A]" />
                        <span>Media</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setShowPollInput((prev) => !prev)}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                          showPollInput
                            ? 'bg-[#C7FF4A]/15 text-[#C7FF4A] border border-[#C7FF4A]/30'
                            : 'text-[#A1A1AA] hover:text-white hover:bg-[#18181C]'
                        }`}
                      >
                        <BarChart2 className="w-4 h-4 text-zinc-300" />
                        <span>Poll</span>
                      </button>

                      <select
                        value={postType}
                        onChange={(e) => setPostType(e.target.value as any)}
                        className="text-xs font-semibold bg-[#18181C] border border-white/[0.08] rounded-lg px-2.5 py-1.5 text-[#F5F5F5] focus:outline-none focus:border-[#C7FF4A]/60"
                      >
                        <option value="general">General</option>
                        <option value="milestone">Milestone / Win</option>
                        <option value="hiring">Hiring / Referral</option>
                        <option value="advice">Advice / Guide</option>
                        <option value="project">Project Showcase</option>
                      </select>
                    </div>

                    <Button
                      type="button"
                      variant="primary"
                      size="sm"
                      onClick={handleCreatePost}
                      isLoading={isPosting}
                      disabled={!postContent.trim()}
                    >
                      Post
                    </Button>
                  </div>
                </div>
              </div>
            </div>

            {/* Post Feed Items */}
            <div className="space-y-4">
              {filteredPosts.length === 0 ? (
                <div className="surface-panel rounded-xl p-8 text-center">
                  <Sparkles className="w-7 h-7 text-[#C7FF4A] mx-auto mb-2" />
                  <h4 className="text-sm font-semibold text-white">No posts found in this category</h4>
                  <p className="text-xs text-[#A1A1AA] mt-1">
                    Be the first from Atria Institute of Technology to post!
                  </p>
                </div>
              ) : (
                filteredPosts.map((post) => {
                  const author = state.profiles.find((p) => p.id === post.author_id);
                  const isCommentsOpen = openComments[post.id] ?? false;
                  const currentReaction = post.user_reaction;
                  const reactionMeta = currentReaction ? REACTION_CONFIG[currentReaction] : null;

                  return (
                    <article
                      key={post.id}
                      id={post.id}
                      className="surface-panel rounded-xl hover:border-white/[0.14] overflow-hidden transition-all duration-150"
                    >
                      {/* Post Header */}
                      <div className="p-4 flex items-start justify-between gap-3">
                        <div className="flex items-start gap-3 min-w-0">
                          <Link to={`/in/${author?.id || post.author_id}`}>
                            <img
                              src={
                                author?.avatar_path ||
                                'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150'
                              }
                              alt={author?.full_name || 'Author'}
                              className="w-11 h-11 rounded-xl object-cover border border-white/[0.1] hover:opacity-90 transition-opacity shrink-0"
                            />
                          </Link>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <Link
                                to={`/in/${author?.id || post.author_id}`}
                                className="text-sm font-semibold text-white hover:text-[#C7FF4A] transition-colors flex items-center gap-1"
                              >
                                <span>{author?.full_name || 'Atria Alum'}</span>
                                <CheckCircle2 className="w-3.5 h-3.5 text-[#C7FF4A]" />
                              </Link>
                              <span className="text-[10px] px-2 py-0.5 rounded-md font-mono font-semibold bg-[#18181C] border border-white/[0.08] text-[#A1A1AA]">
                                {author?.role === 'mentor' ? 'Alumni Mentor' : 'Atria Student'}
                              </span>
                            </div>
                            <p className="text-[11px] text-[#A1A1AA] line-clamp-1">
                              {author?.headline || 'Atria Institute of Technology'}
                            </p>
                            <p className="text-[10px] text-[#71717A] font-mono mt-0.5">
                              {new Date(post.created_at).toLocaleDateString(undefined, {
                                month: 'short',
                                day: 'numeric',
                              })}{' '}
                              • Public
                            </p>
                          </div>
                        </div>

                        {post.post_type && post.post_type !== 'general' && (
                          <Badge
                            variant={
                              post.post_type === 'hiring'
                                ? 'success'
                                : post.post_type === 'milestone'
                                ? 'warning'
                                : 'info'
                            }
                            size="sm"
                          >
                            {post.post_type === 'hiring'
                              ? 'Referral'
                              : post.post_type === 'milestone'
                              ? 'Milestone'
                              : 'Advice'}
                          </Badge>
                        )}
                      </div>

                      {/* Post Content */}
                      <div className="px-4 pb-3">
                        <p className="text-sm text-[#E4E4E7] whitespace-pre-wrap leading-relaxed break-words">
                          {post.content}
                        </p>

                        {post.media_url && (
                          <div className="mt-3 rounded-xl overflow-hidden border border-white/[0.08] bg-[#18181C] max-h-96">
                            <img
                              src={post.media_url}
                              alt="Post attachment"
                              className="w-full h-auto object-cover max-h-96"
                            />
                          </div>
                        )}

                        {post.poll && (
                          <div className="mt-3 p-3.5 rounded-xl bg-[#18181C] border border-white/[0.08] space-y-2">
                            <p className="text-xs font-semibold text-white">{post.poll.question}</p>
                            {(() => {
                              const totalVotes = post.poll.options.reduce((sum, o) => sum + o.votes.length, 0);
                              return (
                                <div className="space-y-1.5">
                                  {post.poll.options.map((opt) => {
                                    const voted = user ? opt.votes.includes(user.id) : false;
                                    const pct = totalVotes > 0 ? Math.round((opt.votes.length / totalVotes) * 100) : 0;
                                    return (
                                      <button
                                        key={opt.id}
                                        type="button"
                                        onClick={() => user && demoStore.votePostPoll(post.id, opt.id, user.id)}
                                        className={`w-full relative overflow-hidden rounded-lg border px-3 py-2 text-left text-xs transition-all cursor-pointer ${
                                          voted
                                            ? 'border-[#C7FF4A]/70 text-white font-semibold'
                                            : 'border-white/[0.08] text-[#D4D4D8] hover:border-white/[0.2]'
                                        }`}
                                      >
                                        <div
                                          className={`absolute inset-y-0 left-0 transition-all ${
                                            voted ? 'bg-[#C7FF4A]/20' : 'bg-[#262626]/40'
                                          }`}
                                          style={{ width: `${pct}%` }}
                                        />
                                        <div className="relative flex items-center justify-between">
                                          <span>{opt.label}</span>
                                          <span className="font-mono text-[11px] text-[#A1A1AA]">
                                            {pct}% ({opt.votes.length})
                                          </span>
                                        </div>
                                      </button>
                                    );
                                  })}
                                </div>
                              );
                            })()}
                          </div>
                        )}
                      </div>

                      {/* Social Counters Bar */}
                      <div className="px-4 py-2 border-t border-[#1C1C1C] flex items-center justify-between text-xs text-[#A1A1AA] font-mono">
                        <div className="flex items-center gap-1.5">
                          <span className="font-bold text-[#C7FF4A]">{post.likes_count}</span>
                          <span>reactions</span>
                        </div>
                        <div className="flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() => toggleComments(post.id)}
                            className="hover:text-white transition-colors"
                          >
                            {post.comments_count || (post.comments ? post.comments.length : 0)} comments
                          </button>
                          <span>•</span>
                          <span>{post.reposts_count || 0} reposts</span>
                        </div>
                      </div>

                      {/* Reaction & Action Bar */}
                      <div className="px-2 py-1.5 border-t border-[#1C1C1C] grid grid-cols-4 gap-1 relative bg-[#0A0A0A]">
                        <div
                          className="relative"
                          onMouseEnter={() => setActivePickerPostId(post.id)}
                          onMouseLeave={() => setActivePickerPostId(null)}
                        >
                          {activePickerPostId === post.id && (
                            <LinkedInReactionPicker
                              currentReaction={currentReaction}
                              onSelectReaction={(reaction) => handleSelectReaction(post.id, reaction)}
                              onClose={() => setActivePickerPostId(null)}
                            />
                          )}

                          <button
                            type="button"
                            onClick={() => handleDirectLikeClick(post.id, currentReaction)}
                            className={`w-full py-2 px-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                              reactionMeta
                                ? 'bg-[#C7FF4A]/15 text-[#C7FF4A] font-bold'
                                : 'text-[#A1A1AA] hover:text-white hover:bg-[#141414]'
                            }`}
                          >
                            {reactionMeta ? (
                              <span className="text-base select-none leading-none">{reactionMeta.emoji}</span>
                            ) : (
                              <ThumbsUp className="w-4 h-4" />
                            )}
                            <span>{reactionMeta ? reactionMeta.label : 'Like'}</span>
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => toggleComments(post.id)}
                          className={`py-2 px-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                            isCommentsOpen
                              ? 'bg-[#C7FF4A]/15 text-[#C7FF4A]'
                              : 'text-[#A1A1AA] hover:text-white hover:bg-[#141414]'
                          }`}
                        >
                          <MessageSquare className="w-4 h-4" />
                          <span>Comment</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleShare(post)}
                          className="py-2 px-2 rounded-xl text-xs font-semibold text-[#A1A1AA] hover:text-white hover:bg-[#141414] flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                        >
                          <Share2 className="w-4 h-4" />
                          <span>Share</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleBookmark(post.id)}
                          className={`py-2 px-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                            post.is_saved
                              ? 'text-[#C7FF4A] font-bold bg-[#C7FF4A]/15'
                              : 'text-[#A1A1AA] hover:text-white hover:bg-[#141414]'
                          }`}
                        >
                          {post.is_saved ? (
                            <BookmarkCheck className="w-4 h-4 text-[#C7FF4A]" />
                          ) : (
                            <Bookmark className="w-4 h-4" />
                          )}
                          <span>{post.is_saved ? 'Saved' : 'Save'}</span>
                        </button>
                      </div>

                      {/* Comments Drawer */}
                      {isCommentsOpen && (
                        <div className="p-4 border-t border-[#1C1C1C] bg-[#141414]/40 space-y-3">
                          <form
                            onSubmit={(e) => handleCommentSubmit(post.id, e)}
                            className="flex items-center gap-2"
                          >
                            <img
                              src={
                                profile?.avatar_path ||
                                'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150'
                              }
                              alt={profile?.full_name}
                              className="w-8 h-8 rounded-full object-cover shrink-0 border border-[#262626]"
                            />
                            <input
                              type="text"
                              value={commentInputs[post.id] || ''}
                              onChange={(e) =>
                                setCommentInputs((prev) => ({
                                  ...prev,
                                  [post.id]: e.target.value,
                                }))
                              }
                              placeholder="Add a comment to this discussion..."
                              className="flex-1 text-xs bg-[#141414] border border-[#262626] rounded-full px-4 py-2 focus:outline-none focus:border-[#C7FF4A] text-white placeholder-[#71717A]"
                            />
                            <button
                              type="submit"
                              disabled={!commentInputs[post.id]?.trim()}
                              className="p-2 rounded-full bg-[#C7FF4A] text-[#050505] disabled:opacity-40 hover:bg-[#b8f53a] transition-colors cursor-pointer"
                            >
                              <Send className="w-3.5 h-3.5" />
                            </button>
                          </form>

                          <div className="space-y-2.5 pt-2">
                            {post.comments && post.comments.length > 0 ? (
                              post.comments.map((c) => {
                                const cAuthor = state.profiles.find((p) => p.id === c.author_id);
                                return (
                                  <div key={c.id} className="flex items-start gap-2.5 text-xs">
                                    <Link to={`/in/${c.author_id}`}>
                                      <img
                                        src={
                                          cAuthor?.avatar_path ||
                                          'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150'
                                        }
                                        alt={cAuthor?.full_name}
                                        className="w-7 h-7 rounded-full object-cover shrink-0 mt-0.5 border border-[#262626]"
                                      />
                                    </Link>
                                    <div className="flex-1 bg-[#0C0C0C] p-3 rounded-xl border border-[#262626]">
                                      <div className="flex items-center justify-between">
                                        <Link
                                          to={`/in/${c.author_id}`}
                                          className="font-bold text-white hover:text-[#C7FF4A]"
                                        >
                                          {cAuthor?.full_name || 'Atria Alum'}
                                        </Link>
                                        <span className="text-[10px] text-[#71717A] font-mono">
                                          {new Date(c.created_at).toLocaleTimeString([], {
                                            hour: '2-digit',
                                            minute: '2-digit',
                                          })}
                                        </span>
                                      </div>
                                      <p className="text-[11px] text-[#71717A]">
                                        {cAuthor?.headline || 'Atria Member'}
                                      </p>
                                      <p className="mt-1 text-[#E4E4E7]">{c.content}</p>
                                    </div>
                                  </div>
                                );
                              })
                            ) : (
                              <p className="text-center text-xs text-[#71717A] py-1">
                                No comments yet. Be the first to share your thoughts!
                              </p>
                            )}
                          </div>
                        </div>
                      )}
                    </article>
                  );
                })
              )}
            </div>
          </div>

          {/* ================= RIGHT COLUMN ================= */}
          <div className="lg:col-span-3 space-y-4">
            <div className="bg-[#0C0C0C] rounded-2xl border border-[#262626] p-4 shadow-xl">
              <div className="flex items-center justify-between mb-3">
                <h4 className="text-xs font-mono font-bold text-white flex items-center gap-1.5 uppercase tracking-wider">
                  <TrendingUp className="w-4 h-4 text-[#C7FF4A]" />
                  <span>Atria &amp; Tech News</span>
                </h4>
                <Newspaper className="w-3.5 h-3.5 text-[#71717A]" />
              </div>

              <div className="space-y-3">
                {trendingNews.map((item) => (
                  <div key={item.id} className="group cursor-pointer p-2 rounded-xl hover:bg-[#141414] transition-colors">
                    <p className="text-xs font-semibold text-[#F5F5F5] group-hover:text-[#C7FF4A] transition-colors line-clamp-2 leading-snug">
                      • {item.title}
                    </p>
                    <p className="text-[10px] text-[#71717A] font-mono mt-0.5 pl-2.5">
                      {item.time} • {item.readers}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-[#0C0C0C] rounded-2xl border border-[#262626] p-4 shadow-xl space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-mono font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5 text-[#22D3EE]" />
                  <span>Campus Board</span>
                </h4>
                <Link
                  to="/network"
                  className="text-[11px] font-semibold text-[#C7FF4A] hover:underline"
                >
                  View All
                </Link>
              </div>

              {/* Filter Tabs: Mentors | Teachers | Friends */}
              <div className="grid grid-cols-3 gap-1 bg-[#141414] p-1 rounded-xl border border-[#262626]">
                {(
                  [
                    { id: 'mentor', label: 'Mentors' },
                    { id: 'admin', label: 'Teachers' },
                    { id: 'student', label: 'Friends' },
                  ] as const
                ).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setBoardTab(t.id)}
                    className={`py-1 rounded-lg text-[10px] font-mono font-bold transition-colors cursor-pointer ${
                      boardTab === t.id ? 'bg-[#C7FF4A] text-[#050505]' : 'text-[#A1A1AA] hover:text-white'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              <div className="space-y-3">
                {boardPeople.length === 0 ? (
                  <p className="text-[11px] text-[#71717A] text-center py-3">
                    No {boardTab === 'admin' ? 'teachers/faculty' : boardTab === 'mentor' ? 'mentors' : 'friends'} registered yet.
                  </p>
                ) : (
                  boardPeople.map((person) => {
                    const mInfo = state.mentorProfiles.find((m) => m.profile_id === person.id);
                    const connStatus = user
                      ? demoStore.getConnectionStatus(user.id, person.id)
                      : 'none';

                    return (
                      <div key={person.id} className="flex items-start gap-2.5">
                        <Link to={`/in/${person.id}`}>
                          <img
                            src={
                              person.avatar_path ||
                              'https://images.unsplash.com/photo-1580489944761-15a19d654956?w=150'
                            }
                            alt={person.full_name}
                            className="w-10 h-10 rounded-xl object-cover shrink-0 border border-[#262626]"
                          />
                        </Link>
                        <div className="flex-1 min-w-0">
                          <Link
                            to={`/in/${person.id}`}
                            className="text-xs font-bold text-white hover:text-[#C7FF4A] transition-colors block truncate"
                          >
                            {person.full_name}
                          </Link>
                          <p className="text-[11px] text-[#A1A1AA] truncate">
                            {mInfo ? `${mInfo.designation} @ ${mInfo.current_company}` : person.headline || person.department}
                          </p>
                          <p className="text-[10px] text-[#71717A] truncate">
                            Atria {person.department}
                          </p>

                          <div className="flex items-center gap-1.5 mt-1.5">
                            <button
                              type="button"
                              onClick={() => handleConnectWithMentor(person.id)}
                              disabled={connStatus === 'connected' || connStatus === 'pending_sent'}
                              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold transition-all cursor-pointer ${
                                connStatus === 'connected'
                                  ? 'bg-[#141414] text-[#71717A] border border-[#262626] cursor-default'
                                  : connStatus === 'pending_sent'
                                  ? 'bg-[#C7FF4A]/10 text-[#C7FF4A] border border-[#C7FF4A]/30'
                                  : 'bg-[#141414] border border-[#C7FF4A]/40 text-[#C7FF4A] hover:bg-[#C7FF4A] hover:text-[#050505]'
                              }`}
                            >
                              <UserPlus className="w-3 h-3" />
                              <span>
                                {connStatus === 'connected'
                                  ? 'Connected'
                                  : connStatus === 'pending_sent'
                                  ? 'Pending'
                                  : 'Connect'}
                              </span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleStartDirectChat(person.id)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-[#141414] border border-[#262626] hover:border-[#22D3EE] text-[#22D3EE] transition-all cursor-pointer"
                            >
                              <MessageSquare className="w-3 h-3" />
                              <span>Chat</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {state.events.length > 0 && (
              <div className="bg-[#0C0C0C] rounded-2xl border border-[#262626] p-4 shadow-xl space-y-2.5">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-mono font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-[#C7FF4A]" />
                    <span>Mentor Programs</span>
                  </h4>
                  <span className="text-[10px] font-mono text-[#A1A1AA]">{state.events.length} active</span>
                </div>
                {state.events.slice(0, 3).map((ev) => {
                  const isRegistered = user
                    ? state.eventRegistrations.some((r) => r.eventId === ev.id && r.userId === user.id)
                    : false;
                  return (
                    <div key={ev.id} className="p-2.5 rounded-xl bg-[#141414] border border-[#262626] space-y-1.5">
                      <p className="text-xs font-bold text-white line-clamp-1">{ev.title}</p>
                      <p className="text-[10px] font-mono text-[#A1A1AA]">
                        {ev.category} • {new Date(ev.starts_at).toLocaleDateString()}
                      </p>
                      {user && (
                        <button
                          type="button"
                          onClick={() => {
                            if (isRegistered) {
                              demoStore.cancelEventRegistration(ev.id, user.id);
                              toast.info(`Left ${ev.title}`);
                            } else {
                              try {
                                demoStore.registerEvent(ev.id, user.id);
                                toast.celebrate(`Joined ${ev.title}!`);
                              } catch (err: any) {
                                toast.error(err?.message || 'Could not join program');
                              }
                            }
                          }}
                          className={`w-full py-1 rounded-lg text-[10px] font-bold cursor-pointer transition-colors ${
                            isRegistered
                              ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                              : 'bg-[#C7FF4A] text-[#050505]'
                          }`}
                        >
                          {isRegistered ? 'Registered' : 'Join Program'}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            <div className="text-center text-[11px] font-mono text-[#71717A] space-y-1">
              <p>DreamConnect • Atria Institute of Technology</p>
              <p>© 2026 Team TECH VORTEX</p>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
};
