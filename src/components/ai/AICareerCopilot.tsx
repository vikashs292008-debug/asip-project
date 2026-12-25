import React, { useState, useRef, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  Sparkles,
  X,
  Send,
  Bot,
  User,
  RotateCcw,
  Copy,
  Check,
  BookmarkPlus,
  Code2,
  Briefcase,
  FileText,
  Mic,
  Clock,
  Maximize2,
  Minimize2,
  Minus,
  Download,
  Volume2,
  VolumeX,
  Building2,
  Terminal,
  CheckSquare,
  Timer,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { demoStore } from '../../services/demoStore';
import { useToast } from '../../context/ToastContext';

type CopilotMode = 'career' | 'dsa' | 'resume' | 'interview' | 'planner' | 'campus';

interface Message {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  time: string;
  mode?: CopilotMode;
  modelBadge?: string;
}

const MODE_DEFINITIONS: { id: CopilotMode; label: string; mentorLabel?: string; icon: React.ElementType }[] = [
  { id: 'career', label: 'Placements', mentorLabel: 'Coaching', icon: Briefcase },
  { id: 'dsa', label: 'DSA & Code', mentorLabel: 'Code Review', icon: Code2 },
  { id: 'resume', label: 'Resume', mentorLabel: 'Candidate CV', icon: FileText },
  { id: 'interview', label: 'Interview', mentorLabel: 'Eval Rubric', icon: Mic },
  { id: 'planner', label: 'Study Plan', mentorLabel: 'Session Prep', icon: Clock },
  { id: 'campus', label: 'Atria Guide', mentorLabel: 'Platform', icon: Building2 },
];

const STARTER_PROMPTS_BY_MODE: Record<CopilotMode, string[]> = {
  career: [
    'Build a personalized placement action plan from my open tasks',
    'How to ask an Atria alumni for a referral effectively?',
    'Top companies & roles aligned with my skills',
  ],
  dsa: [
    'Explain Sliding Window pattern with Python & TypeScript code',
    'Give me 3 high-yield Graph & DP practice problems today',
    'Optimize my time complexity for Tree traversal',
  ],
  resume: [
    'Turn my college project into a quantified Google XYZ bullet',
    'Audit essential ATS keywords for Full-Stack & AI roles',
    'Spot top red flags in undergraduate engineering resumes',
  ],
  interview: [
    'Ask me a behavioral STAR question and critique my response',
    'Run a 10-minute System Design drill: URL Shortener',
    'Top technical screening questions for Atria placements',
  ],
  planner: [
    'Auto-schedule today around my open tasks and streak goals',
    'Create a 2-week balanced DSA + capstone sprint plan',
    'Suggest the highest-leverage task I should focus on right now',
  ],
  campus: [
    'How does ASIP Capstone credit verification work?',
    'Where can I use AI Meeting Summary & 3D Alumni Globe?',
    'How do I connect with verified mentors in my department?',
  ],
};

const MENTOR_STARTER_PROMPTS: Record<CopilotMode, string[]> = {
  career: [
    'Summarize my pending mentorship requests & priority actions',
    'Draft a high-signal referral message for a standout Atria student',
    'Suggest 3 milestone projects for a final-year CSE mentee',
  ],
  dsa: [
    'Design a 45-minute technical coding & complexity evaluation rubric',
    'Give 2 medium-hard system design follow-up prompts for mentees',
    'Checklist for reviewing a student GitHub capstone PR',
  ],
  resume: [
    'Checklist to critique an undergraduate software engineering resume',
    'How to help a student rewrite weak project bullets into XYZ impact',
    'Essential keywords missing in most fresher resumes',
  ],
  interview: [
    'Generate a structured 30-min mock interview scorecard & questions',
    'Actionable feedback template for candidates who struggle with edge cases',
    'HR & behavioral calibration prompts for tier-1 readiness',
  ],
  planner: [
    'Create a tight 45-minute 1:1 mentorship consultation agenda',
    'Draft follow-up action items after a career guidance call',
    'Optimize my weekly mentoring slots without calendar fatigue',
  ],
  campus: [
    'How do verified mentors schedule & summarize 1:1 sessions?',
    'Where can I share internal job openings & startup co-founder roles?',
    'How does Reverse Mentorship Skill Exchange work?',
  ],
};

export const AICareerCopilot: React.FC = () => {
  const { user, profile, role } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const toast = useToast();
  const currentUid = user?.id || '';
  const isMentor = role === 'mentor';

  const [isOpen, setIsOpen] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [activeMode, setActiveMode] = useState<CopilotMode>('career');
  const [language, setLanguage] = useState<string>('English');
  const [provider, setProvider] = useState<'gemini' | 'openai'>('gemini');
  const [activeModelLabel, setActiveModelLabel] = useState<string>('Gemini 3 Flash');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [copiedCodeIdx, setCopiedCodeIdx] = useState<string | null>(null);
  const [speakingId, setSpeakingId] = useState<string | null>(null);

  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'msg-welcome',
      sender: 'assistant',
      text: isMentor
        ? `Hello **${profile?.full_name?.split(' ')[0] || 'Mentor'}**! I am your **Antigravity Mentor Copilot** powered by **Gemini 3 Flash**.\n\nI can read your pending mentee requests, craft 1:1 session agendas, draft referrals, or design interview rubrics—and turn insights into tasks with one click.`
        : `Hello **${profile?.full_name?.split(' ')[0] || 'Innovator'}**! I am your **Antigravity Career Copilot** powered by **Gemini 3 Flash**.\n\nI'm connected to your live tasks, goals, and mentorship sessions—ask for study plans, DSA solutions, ATS resume rewrites, or click **+ Add Task** on any reply!`,
      time: 'Just now',
      mode: 'career',
      modelBadge: 'Gemini 3 Flash',
    },
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const windowRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    if (isOpen) {
      scrollToBottom();
    }
  }, [messages, isOpen]);

  // Keyboard shortcuts: Escape to close, Ctrl/Cmd+J to toggle, plus custom open event
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        handleClose();
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'j') {
        e.preventDefault();
        setIsOpen((prev) => !prev);
      }
    };
    const handleCustomOpen = (ev: Event) => {
      setIsOpen(true);
      const customPrompt = (ev as CustomEvent<{ prompt?: string }>)?.detail?.prompt;
      if (typeof customPrompt === 'string' && customPrompt.trim()) {
        setActiveMode('dsa');
        setInput(customPrompt.trim());
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('alumniconnect:open-copilot', handleCustomOpen);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('alumniconnect:open-copilot', handleCustomOpen);
    };
  }, [isOpen]);

  // Clean up speech synthesis on unmount
  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const handleClose = () => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setSpeakingId(null);
    setIsOpen(false);
  };

  const handleSendMessage = async (userPrompt: string) => {
    const textToSend = userPrompt || input;
    if (!textToSend.trim() || isLoading) return;

    const userMsg: Message = {
      id: 'msg-' + Date.now(),
      sender: 'user',
      text: textToSend.trim(),
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      mode: activeMode,
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setIsLoading(true);

    // Build live workspace snapshot strictly for authenticated user
    const openTasks = currentUid
      ? demoStore.getTasks(currentUid).filter((t) => t.status !== 'completed')
      : [];
    const goals = currentUid ? demoStore.getGoals(currentUid) : [];
    const gamification = currentUid
      ? demoStore.getGamification(currentUid)
      : { learning_streak_days: 0, total_xp: 0 };
    const storeState = demoStore.getState();
    const upcomingSess = currentUid
      ? storeState.sessions.find(
          (s) => (s.student_id === currentUid || s.mentor_id === currentUid) && s.status === 'scheduled'
        )
      : undefined;
    const pendingReqCount = currentUid
      ? isMentor
        ? storeState.requests.filter((r) => r.mentor_id === currentUid && r.status === 'pending').length
        : storeState.requests.filter((r) => r.student_id === currentUid && r.status === 'pending').length
      : 0;

    try {
      const res = await fetch('/api/ai-copilot', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: textToSend,
          mode: activeMode,
          language,
          provider,
          history: messages.slice(-6).map((m) => ({ sender: m.sender, text: m.text })),
          profile: {
            name: profile?.full_name || (isMentor ? 'Verified Mentor' : 'Atria Student'),
            role: role || 'student',
            institution: 'Atria Institute of Technology',
          },
          workspaceContext: {
            openTasksCount: openTasks.length,
            openTasks: openTasks.slice(0, 5).map((t) => `[${t.priority}] ${t.title}`),
            goalsCount: goals.length,
            goals: goals.slice(0, 4).map((g) => `${g.title} (${g.progress}%)`),
            streakDays: gamification.learning_streak_days,
            totalXp: gamification.total_xp,
            upcomingSession: upcomingSess
              ? `${upcomingSess.title} on ${new Date(upcomingSess.start_at).toLocaleDateString()}`
              : undefined,
            pendingRequestsCount: pendingReqCount,
          },
        }),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || 'Copilot response error');
      }
      const data = await res.json();
      const sourceLabel =
        String(data.model || data.source || '').includes('gemini')
          ? 'Gemini 3 Flash'
          : String(data.model || data.source || '').includes('gpt')
            ? 'GPT-4o'
            : 'Antigravity AI';
      setActiveModelLabel(sourceLabel);

      const aiMsg: Message = {
        id: 'msg-' + Date.now() + '-ai',
        sender: 'assistant',
        text: data.reply || "I'm here to assist your career journey at Atria Institute of Technology.",
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        mode: activeMode,
        modelBadge: sourceLabel,
      };

      setMessages((prev) => [...prev, aiMsg]);
    } catch (err: any) {
      const errMsg: Message = {
        id: 'msg-' + Date.now() + '-err',
        sender: 'assistant',
        text: err?.message || 'Live AI model providers are temporarily busy. Please send your message again in a few seconds.',
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        mode: activeMode,
        modelBadge: 'Retry',
      };
      setMessages((prev) => [...prev, errMsg]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleCreateTaskFromReply = (text: string) => {
    if (!currentUid) {
      toast.info('Please sign in to save tasks to your workspace.');
      return;
    }
    const lines = text
      .split('\n')
      .map((l) => l.replace(/^[#*\-\d.\s]+/, '').replace(/\*\*/g, '').trim())
      .filter((l) => l.length > 8 && !l.startsWith('```'));
    const cleanTitle = (lines[0] || 'AI Copilot Action Item').slice(0, 72);
    const categoryMap: Record<CopilotMode, 'Placement' | 'Academics' | 'Mentorship' | 'Coding' | 'Personal'> = {
      career: 'Placement',
      dsa: 'Coding',
      resume: 'Placement',
      interview: 'Mentorship',
      planner: 'Personal',
      campus: 'Academics',
    };
    demoStore.addTask({
      user_id: currentUid,
      title: cleanTitle,
      description: text.slice(0, 400),
      priority: 'high',
      status: 'todo',
      category: categoryMap[activeMode] || 'Placement',
      tags: ['AI-Copilot', activeMode.toUpperCase()],
      subtasks: [],
    });
    toast.success(`Saved to Action Items (+25 XP): "${cleanTitle.slice(0, 36)}..."`);
  };

  const handleCopyText = (msgId: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(msgId);
    toast.success('Copied to clipboard');
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleCopyCode = (codeKey: string, codeText: string) => {
    navigator.clipboard.writeText(codeText);
    setCopiedCodeIdx(codeKey);
    toast.success('Code copied to clipboard');
    setTimeout(() => setCopiedCodeIdx(null), 2000);
  };

  const handleSaveToVault = (text: string) => {
    demoStore.addNote({
      user_id: currentUid,
      title: `Copilot Insight: ${text.slice(0, 30)}...`,
      content: text,
      tags: ['AI-Copilot', activeMode.toUpperCase()],
      is_pinned: false,
      is_favorite: false,
      shared_with_mentor: false,
    });
    toast.success('Saved to your Personal Knowledge Vault! 💡');
  };

  const handleToggleSpeech = (msgId: string, text: string) => {
    if (speakingId === msgId) {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
      setSpeakingId(null);
      return;
    }

    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      toast.info('Voice synthesis is not supported on this browser.');
      return;
    }

    window.speechSynthesis.cancel();
    const clean = text
      .replace(/```[\s\S]*?```/g, 'Code block omitted.')
      .replace(/[#*`_~]/g, '')
      .trim();

    const utterance = new SpeechSynthesisUtterance(clean);
    utterance.rate = 1.05;
    utterance.pitch = 1.0;
    utterance.onend = () => setSpeakingId(null);
    utterance.onerror = () => setSpeakingId(null);
    setSpeakingId(msgId);
    window.speechSynthesis.speak(utterance);
  };

  const handleDownloadTranscript = () => {
    let md = `# Atria AI Career Copilot — Session Transcript\n`;
    md += `**Institution:** Atria Institute of Technology • Team TECH VORTEX\n`;
    md += `**Mode:** ${activeMode.toUpperCase()}\n`;
    md += `**Generated:** ${new Date().toLocaleString()}\n\n---\n\n`;

    messages.forEach((m) => {
      const header = m.sender === 'user' ? '👤 Student' : '🤖 Atria AI Copilot';
      md += `### ${header} (${m.time})\n\n${m.text}\n\n---\n\n`;
    });

    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `atria-copilot-transcript-${Date.now()}.md`;
    link.click();
    URL.revokeObjectURL(url);
    toast.success('Transcript downloaded as Markdown');
  };

  const handleClearHistory = () => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setSpeakingId(null);
    setMessages([
      {
        id: 'msg-welcome-new',
        sender: 'assistant',
        text: `Conversation restarted in **${activeMode.toUpperCase()}** mode. How can I assist your career or academics at Atria today?`,
        time: 'Just now',
        mode: activeMode,
      },
    ]);
  };

  // Render message body with parsed code blocks & responsive word-break
  const renderMessageContent = (msgId: string, text: string) => {
    // Check for code blocks ```lang ... ```
    const codeBlockRegex = /```(\w+)?\n([\s\S]*?)```/g;
    const parts = [];
    let lastIndex = 0;
    let match;
    let blockIndex = 0;

    while ((match = codeBlockRegex.exec(text)) !== null) {
      // Push preceding text
      if (match.index > lastIndex) {
        parts.push({
          type: 'text',
          content: text.slice(lastIndex, match.index),
        });
      }

      parts.push({
        type: 'code',
        lang: match[1] || 'code',
        code: match[2].trim(),
        key: `${msgId}-code-${blockIndex++}`,
      });

      lastIndex = match.index + match[0].length;
    }

    if (lastIndex < text.length) {
      parts.push({
        type: 'text',
        content: text.slice(lastIndex),
      });
    }

    if (parts.length === 0) {
      return (
        <div className="whitespace-pre-wrap break-words [word-break:break-word] text-xs leading-relaxed">
          {text}
        </div>
      );
    }

    return (
      <div className="space-y-2 text-xs leading-relaxed break-words [word-break:break-word]">
        {parts.map((p, idx) => {
          if (p.type === 'text') {
            return (
              <div key={idx} className="whitespace-pre-wrap break-words [word-break:break-word]">
                {p.content}
              </div>
            );
          }

          const isCopied = copiedCodeIdx === p.key;
          return (
            <div
              key={p.key}
              className="my-2 rounded-xl bg-[#09090B] border border-white/[0.08] overflow-hidden"
            >
              <div className="bg-[#18181C] px-3 py-1.5 border-b border-white/[0.08] flex items-center justify-between text-[11px] font-mono text-[#A1A1AA]">
                <div className="flex items-center gap-1.5">
                  <Terminal className="w-3.5 h-3.5 text-[#C7FF4A]" />
                  <span className="uppercase text-[#C7FF4A] font-semibold">{p.lang}</span>
                </div>
                <button
                  type="button"
                  onClick={() => handleCopyCode(p.key!, p.code!)}
                  className="flex items-center gap-1 px-2 py-0.5 rounded bg-[#111114] hover:bg-white/[0.08] text-[#F5F5F5] hover:text-[#C7FF4A] transition-colors cursor-pointer"
                >
                  {isCopied ? <Check className="w-3 h-3 text-[#C7FF4A]" /> : <Copy className="w-3 h-3" />}
                  <span>{isCopied ? 'Copied' : 'Copy Code'}</span>
                </button>
              </div>
              <div className="p-3 overflow-x-auto font-mono text-xs text-[#E4E4E7] bg-[#09090B]">
                <pre className="m-0 whitespace-pre">{p.code}</pre>
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  if (['/', '/landing', '/login', '/signup', '/forgot-password'].includes(location.pathname)) {
    return null;
  }

  return (
    <>
      {/* Mobile Subtle Backdrop */}
      {isOpen && (
        <div
          onClick={handleClose}
          className="fixed inset-0 bg-black/50 backdrop-blur-xs z-40 sm:hidden"
        />
      )}

      {/* Floating Widget Container */}
      <div className="fixed bottom-3 right-3 sm:bottom-6 sm:right-6 z-50 pointer-events-auto">
        {/* Floating Trigger Button */}
        {!isOpen && (
          <button
            onClick={() => setIsOpen(true)}
            className="group relative flex items-center gap-2 px-4 py-2.5 bg-[#111114] border border-white/[0.12] hover:border-[#C7FF4A]/60 text-[#F5F5F5] rounded-full shadow-2xl transition-all duration-200 hover:-translate-y-0.5 active:scale-95 cursor-pointer font-mono"
            title="Open Atria AI Career Copilot"
          >
            <Sparkles className="w-4 h-4 text-[#C7FF4A]" />
            <span className="text-xs uppercase tracking-wider font-semibold hidden sm:inline text-white">
              AI Copilot
            </span>
            <span className="w-1.5 h-1.5 rounded-full bg-[#C7FF4A]" />
          </button>
        )}

        {/* Expanded Precision Studio Copilot Window */}
        {isOpen && (
          <div
            ref={windowRef}
            className={`glass-panel border border-white/[0.12] rounded-2xl shadow-2xl flex flex-col overflow-hidden text-[#F5F5F5] transition-all duration-200 font-sans ${
              isExpanded
                ? 'w-[calc(100vw-1.5rem)] sm:w-[680px] h-[min(700px,calc(100dvh-3.5rem))] max-h-[92vh]'
                : 'w-[calc(100vw-1.5rem)] sm:w-[460px] h-[min(560px,calc(100dvh-5.5rem))] max-h-[82vh]'
            }`}
          >
            {/* Header */}
            <div className="bg-[#111114] border-b border-white/[0.08] p-3 sm:p-3.5 flex items-center justify-between gap-2 flex-shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-xl bg-[#18181C] border border-white/[0.1] flex items-center justify-center text-[#C7FF4A] flex-shrink-0">
                  <Sparkles className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <h3 className="text-sm font-semibold text-white tracking-tight truncate">
                      {isMentor ? 'Mentor Copilot' : 'Career Copilot'}
                    </h3>
                    <span className="px-1.5 py-0.5 text-[9px] font-mono font-semibold bg-[#18181C] text-zinc-300 rounded border border-white/[0.1] flex-shrink-0">
                      {activeModelLabel}
                    </span>
                  </div>
                  <div className="text-[10px] text-[#A1A1AA] font-mono truncate">
                    Workspace-Aware • Ctrl+J
                  </div>
                </div>
              </div>

              {/* Header Window Action Controls */}
              <div className="flex items-center gap-1 flex-shrink-0">
                <select
                  value={provider}
                  onChange={(e) => {
                    const next = e.target.value as 'gemini' | 'openai';
                    setProvider(next);
                    setActiveModelLabel(next === 'gemini' ? 'Gemini 3 Flash' : 'GPT-4o');
                  }}
                  className="px-1.5 py-1 rounded-lg bg-[#18181C] border border-white/[0.08] text-[10px] font-mono text-zinc-200 focus:outline-none"
                  title="AI Engine"
                >
                  <option value="gemini">Gemini 3</option>
                  <option value="openai">GPT-4o</option>
                </select>
                <select
                  value={language}
                  onChange={(e) => setLanguage(e.target.value)}
                  className="px-1.5 py-1 rounded-lg bg-[#18181C] border border-white/[0.08] text-[10px] font-mono text-[#C7FF4A] focus:outline-none"
                  title="Select Copilot Response Language"
                >
                  {['English', 'Hindi', 'Kannada', 'Tamil', 'Telugu', 'Spanish', 'German'].map((lang) => (
                    <option key={lang} value={lang}>
                      {lang}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={handleDownloadTranscript}
                  className="p-1.5 text-[#A1A1AA] hover:text-white rounded-lg hover:bg-white/[0.06] transition-colors cursor-pointer"
                  title="Download transcript (.md)"
                >
                  <Download className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={handleClearHistory}
                  className="p-1.5 text-[#A1A1AA] hover:text-white rounded-lg hover:bg-white/[0.06] transition-colors cursor-pointer"
                  title="Restart conversation"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={() => setIsExpanded((prev) => !prev)}
                  className="p-1.5 text-[#A1A1AA] hover:text-white rounded-lg hover:bg-white/[0.06] transition-colors hidden sm:inline-flex cursor-pointer"
                  title={isExpanded ? 'Restore size' : 'Expand window'}
                >
                  {isExpanded ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
                </button>

                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="p-1.5 text-[#A1A1AA] hover:text-white rounded-lg hover:bg-white/[0.06] transition-colors cursor-pointer"
                  title="Minimize"
                >
                  <Minus className="w-4 h-4" />
                </button>

                {/* Explicit, high-visibility Close Button */}
                <button
                  type="button"
                  onClick={handleClose}
                  className="p-1.5 rounded-lg text-rose-400 sm:text-[#A1A1AA] sm:hover:text-rose-400 hover:bg-rose-500/10 border border-transparent transition-all cursor-pointer"
                  title="Close AI Copilot (Esc)"
                  aria-label="Close"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Mode Selector Tabs */}
            <div className="bg-[#09090B] p-1.5 flex items-center gap-1 overflow-x-auto border-b border-white/[0.08] text-xs flex-shrink-0 no-scrollbar">
              {MODE_DEFINITIONS.map((m) => {
                const Icon = m.icon;
                const isActive = activeMode === m.id;
                const label = isMentor && m.mentorLabel ? m.mentorLabel : m.label;
                return (
                  <button
                    key={m.id}
                    onClick={() => setActiveMode(m.id)}
                    className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg font-mono text-[11px] whitespace-nowrap transition-all cursor-pointer ${
                      isActive
                        ? 'bg-[#C7FF4A] text-[#050505] font-semibold'
                        : 'text-[#A1A1AA] hover:text-white bg-[#111114] border border-white/[0.06]'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>

            {/* Messages Body (scrollable & bounded) */}
            <div className="flex-1 p-3 sm:p-3.5 overflow-y-auto space-y-3 bg-[#09090B] min-h-0">
              {messages.map((m) => {
                const isUser = m.sender === 'user';
                const isSpeaking = speakingId === m.id;

                return (
                  <div
                    key={m.id}
                    className={`flex items-start gap-2 ${isUser ? 'flex-row-reverse' : ''}`}
                  >
                    <div
                      className={`w-6 h-6 rounded-lg flex items-center justify-center flex-shrink-0 text-xs font-semibold ${
                        isUser
                          ? 'bg-[#18181C] border border-white/[0.1] text-white'
                          : 'bg-[#18181C] text-[#C7FF4A] border border-white/[0.1]'
                      }`}
                    >
                      {isUser ? <User className="w-3.5 h-3.5" /> : <Bot className="w-3.5 h-3.5" />}
                    </div>

                    <div className={`max-w-[88%] sm:max-w-[85%] flex flex-col ${isUser ? 'items-end' : 'items-start'}`}>
                      <div
                        className={`p-3 rounded-xl text-xs leading-relaxed overflow-hidden ${
                          isUser
                            ? 'bg-[#18181C] border border-white/[0.1] text-white rounded-tr-none'
                            : 'bg-[#111114] border border-white/[0.08] text-[#F5F5F5] rounded-tl-none'
                        }`}
                      >
                        {renderMessageContent(m.id, m.text)}
                      </div>

                      {!isUser && (
                        <div className="flex items-center gap-2.5 mt-1.5 px-1 flex-wrap">
                          <button
                            type="button"
                            onClick={() => handleCopyText(m.id, m.text)}
                            className="text-[10px] text-[#A1A1AA] hover:text-[#C7FF4A] flex items-center gap-1 transition-colors font-mono cursor-pointer"
                          >
                            {copiedId === m.id ? (
                              <Check className="w-3 h-3 text-[#C7FF4A]" />
                            ) : (
                              <Copy className="w-3 h-3" />
                            )}
                            <span>{copiedId === m.id ? 'Copied' : 'Copy'}</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleToggleSpeech(m.id, m.text)}
                            className={`text-[10px] flex items-center gap-1 transition-colors font-mono cursor-pointer ${
                              isSpeaking
                                ? 'text-[#C7FF4A] font-semibold'
                                : 'text-[#A1A1AA] hover:text-[#C7FF4A]'
                            }`}
                            title={isSpeaking ? 'Stop voice readout' : 'Listen to answer'}
                          >
                            {isSpeaking ? <VolumeX className="w-3 h-3" /> : <Volume2 className="w-3 h-3" />}
                            <span>{isSpeaking ? 'Speaking...' : 'Listen'}</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleCreateTaskFromReply(m.text)}
                            className="text-[10px] text-zinc-300 hover:text-white flex items-center gap-1 transition-colors font-mono cursor-pointer"
                            title="Save top action item to your checklist"
                          >
                            <CheckSquare className="w-3 h-3" />
                            <span>+ Add Task</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleSaveToVault(m.text)}
                            className="text-[10px] text-[#C7FF4A] hover:underline flex items-center gap-1 transition-colors font-mono cursor-pointer"
                          >
                            <BookmarkPlus className="w-3 h-3" />
                            <span>Save to Vault</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setIsOpen(false);
                              navigate('/focus');
                            }}
                            className="text-[10px] text-zinc-300 hover:text-white flex items-center gap-1 transition-colors font-mono cursor-pointer"
                          >
                            <Timer className="w-3 h-3" />
                            <span>Focus Sprint</span>
                          </button>

                          <span className="text-[10px] text-[#52525B] font-mono">• {m.time}</span>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}

              {isLoading && (
                <div className="flex items-center gap-2 text-xs text-[#C7FF4A] p-2 font-mono">
                  <Sparkles className="w-4 h-4 animate-spin" />
                  <span>Thinking with {activeModelLabel}...</span>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Quick Starter Chips */}
            <div className="p-2 border-t border-white/[0.08] bg-[#111114] overflow-x-auto flex gap-1.5 no-scrollbar flex-shrink-0">
              {(isMentor ? MENTOR_STARTER_PROMPTS : STARTER_PROMPTS_BY_MODE)[activeMode]?.map((p, idx) => (
                <button
                  key={idx}
                  onClick={() => handleSendMessage(p)}
                  className="whitespace-nowrap px-2.5 py-1 text-[11px] rounded-lg border border-white/[0.08] bg-[#18181C] hover:border-white/[0.2] hover:text-white text-[#A1A1AA] transition-colors cursor-pointer font-sans"
                >
                  {p}
                </button>
              ))}
            </div>

            {/* Input Footer */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSendMessage(input);
              }}
              className="p-2.5 border-t border-white/[0.08] bg-[#111114] flex items-center gap-2 flex-shrink-0"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={`Ask Atria Copilot in ${activeMode.toUpperCase()} mode...`}
                className="flex-1 px-3 py-2 text-xs rounded-xl border border-white/[0.08] bg-[#18181C] text-white placeholder-[#52525B] focus:outline-none focus:border-[#C7FF4A]/60 transition-colors"
              />
              <button
                type="submit"
                disabled={!input.trim() || isLoading}
                className="p-2 rounded-xl bg-[#C7FF4A] hover:bg-[#d5ff73] disabled:opacity-40 text-[#050505] transition-colors cursor-pointer"
                title="Send message"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        )}
      </div>
    </>
  );
};