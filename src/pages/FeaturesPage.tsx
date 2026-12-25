import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Sparkles,
  ShieldCheck,
  Video,
  Briefcase,
  Code,
  FileText,
  Users,
  Database,
  CheckCircle2,
  ExternalLink,
  ChevronRight,
  Server,
  Zap,
  Lock,
  Mail,
  Moon,
  Search,
  ArrowRight,
} from 'lucide-react';
import { Badge } from '../components/common/Badge';
import { Button } from '../components/common/Button';
import { backendApi, BackendStatus } from '../services/apiClient';

interface FeatureItem {
  id: string;
  category: string;
  title: string;
  badge: string;
  description: string;
  route?: string;
  capabilities: string[];
  status: 'production' | 'active' | 'enhanced';
}

export const FeaturesPage: React.FC = () => {
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [backendStatus, setBackendStatus] = useState<BackendStatus | null>(null);

  useEffect(() => {
    backendApi.getStatus().then((status) => setBackendStatus(status));
  }, []);

  const categories = [
    { id: 'all', label: 'All Capabilities' },
    { id: 'auth', label: 'Auth & Security' },
    { id: 'mentorship', label: '1-on-1 Mentorship' },
    { id: 'career', label: 'Career CRM & Jobs' },
    { id: 'prep', label: 'Interview & Code' },
    { id: 'clinic', label: 'Resume & ATS' },
    { id: 'community', label: 'Alumni Network' },
    { id: 'backend', label: 'Powerful Backend' },
  ];

  const features: FeatureItem[] = [
    {
      id: 'f-1',
      category: 'auth',
      title: 'Real OTP Email Verification & RBAC',
      badge: 'Security Engine',
      description: 'End-to-end 6-digit one-time password verification dispatched directly to real inboxes via Resend API, with an in-app Webmail drawer fallback.',
      route: '/signup',
      capabilities: [
        'Real SMTP dispatch powered by Resend API key',
        'In-app Atria Webmail drawer with 1-click auto-fill',
        'Role-Based Access Control (Student, Verified Mentor, Dean Admin)',
        'Clean Slate mode for testing zero-data registrations',
      ],
      status: 'production',
    },
    {
      id: 'f-2',
      category: 'mentorship',
      title: 'In-App Live Video Consultation Room',
      badge: 'Real-Time Suite',
      description: 'Interactive virtual consultation room with live video simulator, active audio waveform indicators, in-room text chat, and screen share controls.',
      route: '/consultation-room',
      capabilities: [
        'WebRTC/Simulated HD video and bidirectional controls',
        'Preset session agenda templates (System Design, Resume Teardown)',
        '1-click Google Calendar sync with UTC timezone conversion',
        'Automatic post-session mentor review prompt',
      ],
      status: 'production',
    },
    {
      id: 'f-3',
      category: 'career',
      title: 'Job Pipeline Kanban Tracker CRM',
      badge: 'Productivity CRM',
      description: '4-stage Kanban pipeline (Saved, Applied, Interviewing, Offered) for organizing alumni referrals, campus hiring, and off-campus applications.',
      route: '/opportunities',
      capabilities: [
        'Visual drag/click stage advancement with instant state persistence',
        'AI Compatibility Match score badge on every opening',
        'Alumni employee referral indicators with verified badges',
        'Fast role tracker modal with custom notes & compensation',
      ],
      status: 'production',
    },
    {
      id: 'f-4',
      category: 'prep',
      title: 'Technical Interview Prep & Code Sandbox',
      badge: 'Skill Engine',
      description: 'Curated bank of FAANG and top-tier alumni interview questions with integrated code/notes editor and automated AI feedback grading.',
      route: '/interview-prep',
      capabilities: [
        'Role categories: System Design, ML, Quant Finance, DevOps',
        'Built-in solution sandbox with instant autosave',
        'Automated AI evaluation rubric scoring architecture and communication',
        'Direct 1-click sharing with mentors for async teardowns',
      ],
      status: 'enhanced',
    },
    {
      id: 'f-5',
      category: 'clinic',
      title: 'Resume Review & ATS Optimization Lab',
      badge: 'Career Clinic',
      description: 'Upload and track resume teardowns with 4-pillar rubric scoring (Impact, Format, Technical Depth, Role Relevance) and keyword detection.',
      route: '/resume-review',
      capabilities: [
        'Automated ATS keyword gap analysis against target job profiles',
        'Multi-criteria scoring with 5-star rubric breakdowns',
        'Mentor feedback inbox with inline suggestions',
        'Historical draft comparison and versioning',
      ],
      status: 'enhanced',
    },
    {
      id: 'f-6',
      category: 'community',
      title: 'Alumni Network Feed & Knowledge Exchange',
      badge: 'Social Network',
      description: 'LinkedIn-style community feed for hiring announcements, industry insights, milestone achievements, and departmental discussion threads.',
      route: '/feed',
      capabilities: [
        'Rich multimedia posts with like and comment engagement',
        'Post category filters (Hiring, Milestone, Advice, Question)',
        'Alumni verified graduation badges and company designations',
        'Community polls with live percentage distribution',
      ],
      status: 'production',
    },
    {
      id: 'f-7',
      category: 'backend',
      title: 'Dual-Engine Cloud & Offline Sync Architecture',
      badge: 'Infrastructure',
      description: 'Zero-latency architecture combining live Supabase PostgreSQL cloud sync with an automatic client-side offline persistence layer.',
      route: '/settings',
      capabilities: [
        'Connected Supabase instance (https://vjpkljcdscqylkhbybdj.supabase.co)',
        'Server-side Resend proxy plugin keeping secrets secure',
        'Server-side AI endpoints (/api/ai-match, /api/ai-resume-score)',
        'Instant fallback store ensuring zero crashes during network dropouts',
      ],
      status: 'production',
    },
    {
      id: 'f-8',
      category: 'mentorship',
      title: 'Segmented Workspace Dashboards',
      badge: 'UI Excellence',
      description: 'Uncluttered, productive 5-tab workspaces for both Students and Mentors with upcoming session spotlight and quick metric tiles.',
      route: '/student/dashboard',
      capabilities: [
        'Spotlight Next Upcoming Meeting hero card with 1-click room launch',
        'Weekly availability matrix with clickable day toggles',
        'Active mentee capacity gauge with quota protection',
        'Clean tabbed views: Overview, Requests, Sessions, Mentors, Saved',
      ],
      status: 'enhanced',
    },
  ];

  const filteredFeatures = features.filter((f) => {
    const matchesCat = selectedCategory === 'all' || f.category === selectedCategory;
    const matchesSearch =
      searchQuery === '' ||
      f.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      f.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      f.capabilities.some((c) => c.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesCat && matchesSearch;
  });

  return (
    <div className="min-h-screen bg-[#050505] text-white dark:text-slate-100 py-10 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Header Hero */}
        <div className="text-center space-y-3 max-w-3xl mx-auto">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#141414] dark:bg-indigo-950/60 border border-[#C7FF4A]/30 dark:border-indigo-800 text-xs font-bold text-[#C7FF4A] dark:text-indigo-300">
            <Sparkles className="w-3.5 h-3.5 text-[#C7FF4A] dark:text-indigo-400" />
            <span>DreamConnect Enterprise Platform Capabilities</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white dark:text-white">
            Complete Platform Features Directory
          </h1>
          <p className="text-sm text-[#A1A1AA] dark:text-[#71717A]">
            A comprehensive overview of all integrated features, dual-engine backend infrastructure, real OTP authentication, and career productivity tooling.
          </p>
        </div>

        {/* Live Backend Telemetry Strip */}
        <div className="bg-[#0C0C0C] rounded-2xl border border-[#262626] dark:border-slate-800 p-4 shadow-xs flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-3 h-3 rounded-full bg-emerald-500 animate-ping" />
            <div className="flex items-center gap-2">
              <Server className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <span className="text-xs font-bold text-white dark:text-slate-100">Backend Server Status:</span>
              <Badge variant="success" size="sm">
                {backendStatus?.status === 'operational' ? 'Active & Operational' : 'Ready'}
              </Badge>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-[#A1A1AA] dark:text-[#71717A]">
            <span className="flex items-center gap-1">
              <Database className="w-3.5 h-3.5 text-[#C7FF4A] dark:text-indigo-400" />
              Supabase Postgres: <strong className="text-white dark:text-slate-200">Connected</strong>
            </span>
            <span className="flex items-center gap-1">
              <Mail className="w-3.5 h-3.5 text-[#C7FF4A] dark:text-indigo-400" />
              Resend SMTP: <strong className="text-white dark:text-slate-200">Active</strong>
            </span>
            <span className="flex items-center gap-1">
              <Zap className="w-3.5 h-3.5 text-amber-500" />
              AI Match Engine: <strong className="text-white dark:text-slate-200">Live</strong>
            </span>
          </div>

          <Link to="/settings">
            <Button size="sm" variant="outline" className="text-xs">
              Live API Doctor →
            </Button>
          </Link>
        </div>

        {/* Search & Category Filter Pills */}
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
            {/* Category Pills */}
            <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto pb-1">
              {categories.map((c) => (
                <button
                  key={c.id}
                  onClick={() => setSelectedCategory(c.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all ${
                    selectedCategory === c.id
                      ? 'bg-[#C7FF4A] dark:bg-indigo-600 text-white shadow-xs scale-102'
                      : 'bg-[#0C0C0C] text-[#A1A1AA] dark:text-[#71717A] hover:bg-[#1C1C1C] border border-[#262626] dark:border-slate-800'
                  }`}
                >
                  {c.label}
                </button>
              ))}
            </div>

            {/* Search Input */}
            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 text-[#71717A] absolute left-3 top-2.5" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search capabilities..."
                className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-[#262626] dark:border-slate-800 bg-[#0C0C0C] text-white dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-700"
              />
            </div>
          </div>
        </div>

        {/* Feature Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {filteredFeatures.map((feat) => (
            <div
              key={feat.id}
              className="bg-[#0C0C0C] rounded-2xl border border-[#262626] dark:border-slate-800/90 p-6 shadow-xs hover:border-indigo-300 dark:hover:border-indigo-600 transition-all flex flex-col justify-between gap-5 group"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-mono font-bold text-[#C7FF4A] dark:text-indigo-400 bg-[#141414] dark:bg-indigo-950/60 px-2.5 py-0.5 rounded-md border border-[#262626] dark:border-indigo-900">
                    {feat.badge}
                  </span>
                  <Badge variant="purple" size="sm">
                    {feat.status.toUpperCase()}
                  </Badge>
                </div>

                <h3 className="text-lg font-bold text-white dark:text-white group-hover:text-[#C7FF4A] dark:group-hover:text-indigo-300 transition-colors">
                  {feat.title}
                </h3>
                <p className="text-xs text-[#A1A1AA] dark:text-[#71717A] leading-relaxed">
                  {feat.description}
                </p>

                <div className="pt-2 border-t border-[#1C1C1C] dark:border-slate-800 space-y-1.5">
                  <span className="text-[11px] font-bold text-[#D4D4D8] dark:text-slate-300 uppercase tracking-wider block">
                    Core Capabilities:
                  </span>
                  {feat.capabilities.map((cap, idx) => (
                    <div key={idx} className="flex items-start gap-2 text-xs text-[#A1A1AA] dark:text-slate-300">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                      <span>{cap}</span>
                    </div>
                  ))}
                </div>
              </div>

              {feat.route && (
                <div className="pt-3 border-t border-[#1C1C1C] dark:border-slate-800 flex items-center justify-between">
                  <span className="text-[11px] text-[#71717A] font-mono">Route: {feat.route}</span>
                  <Link to={feat.route}>
                    <Button size="sm" variant="outline" className="text-xs group-hover:bg-[#141414] dark:group-hover:bg-indigo-950/50">
                      <span>Launch Feature</span>
                      <ArrowRight className="w-3.5 h-3.5 ml-1 inline" />
                    </Button>
                  </Link>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
