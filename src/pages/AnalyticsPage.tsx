import React, { useMemo } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';
import {
  TrendingUp,
  Award,
  Star,
  CheckCircle2,
} from 'lucide-react';
import { Badge } from '../components/common/Badge';
import { demoStore } from '../services/demoStore';

export const AnalyticsPage: React.FC = () => {
  const state = demoStore.getState();

  const totalSessionsCompleted = state.sessions.filter((s) => s.status === 'completed').length;
  const totalFeedback = state.feedback.length;
  const avgMentorRating =
    totalFeedback > 0
      ? (state.feedback.reduce((sum, f) => sum + f.rating, 0) / totalFeedback).toFixed(2)
      : '0.00';
  const totalReferrals = (state.referrals || []).length;
  const activeStudentsCount = state.profiles.filter((p) => p.role === 'student').length;
  const approvedMentors = state.mentorProfiles.filter((m) => m.verification_status === 'approved');

  const monthlyData = useMemo(() => {
    const months = ['Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return months.map((m, idx) => {
      const targetMonthIdx = (6 + idx) % 12;
      const sessions = state.sessions.filter((s) => new Date(s.start_at).getMonth() === targetMonthIdx).length;
      const requests = state.requests.filter((r) => new Date(r.created_at).getMonth() === targetMonthIdx).length;
      return { month: `${m} 2026`, sessions, mentees: activeStudentsCount, requests };
    });
  }, [state.sessions, state.requests, activeStudentsCount]);

  const industryData = useMemo(() => {
    const palette = ['#C7FF4A', '#22D3EE', '#22C55E', '#A855F7', '#F59E0B'];
    const counts: Record<string, number> = {};
    approvedMentors.forEach((m) => {
      const ind = m.industry || 'Technology';
      counts[ind] = (counts[ind] || 0) + 1;
    });
    const total = approvedMentors.length;
    if (total === 0) return [];
    return Object.entries(counts).map(([name, cnt], idx) => ({
      name,
      value: Math.round((cnt / total) * 100),
      color: palette[idx % palette.length],
    }));
  }, [approvedMentors]);

  const skillsData = useMemo(() => {
    const counts: Record<string, number> = {};
    approvedMentors.forEach((m) => {
      (m.skills || []).forEach((s) => {
        counts[s] = (counts[s] || 0) + 1;
      });
    });
    return Object.entries(counts)
      .map(([skill, count]) => ({ skill, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 6);
  }, [approvedMentors]);

  const topMentors = useMemo(() => {
    return state.mentorProfiles
      .filter((m) => m.verification_status === 'approved')
      .map((mp) => ({
        profile: state.profiles.find((p) => p.id === mp.profile_id)!,
        mentorProfile: mp,
      }))
      .filter((p) => Boolean(p.profile))
      .sort((a, b) => b.mentorProfile.total_sessions_completed - a.mentorProfile.total_sessions_completed)
      .slice(0, 5);
  }, [state.mentorProfiles, state.profiles]);

  return (
    <div className="min-h-screen bg-[#050505] text-[#F5F5F5] py-8 overflow-x-hidden selection:bg-[#C7FF4A] selection:text-[#050505]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="bg-[#0C0C0C] rounded-2xl border border-[#262626] p-6 shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#141414] border border-[#262626] text-[#C7FF4A] text-xs font-mono mb-2">
              <TrendingUp className="w-3.5 h-3.5" />
              <span>INSTITUTIONAL TELEMETRY</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-white">DreamConnect Network Analytics</h1>
            <p className="text-xs text-[#A1A1AA] mt-0.5">
              Real-time insights across student engagement, alumni mentorship hours, and industry skill demand.
            </p>
          </div>

          <Badge variant="default" size="md">
            Cohort 2025–2026 Live
          </Badge>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-[#0C0C0C] p-5 rounded-2xl border border-[#262626] shadow-lg">
            <span className="text-xs text-[#A1A1AA] font-mono uppercase tracking-wider">
              Mentorship Sessions
            </span>
            <p className="text-3xl font-black text-white font-mono mt-1">{totalSessionsCompleted} hrs</p>
            <span className="text-[11px] text-[#C7FF4A] font-mono">Live completed database logs</span>
          </div>

          <div className="bg-[#0C0C0C] p-5 rounded-2xl border border-[#262626] shadow-lg">
            <span className="text-xs text-[#A1A1AA] font-mono uppercase tracking-wider">
              Avg Mentor Rating
            </span>
            <p className="text-3xl font-black text-amber-400 font-mono mt-1 flex items-center gap-1.5">
              <Star className="w-6 h-6 fill-amber-400 text-amber-400" />
              {avgMentorRating}
            </p>
            <span className="text-[11px] text-[#71717A] font-mono">{totalFeedback} verified reviews</span>
          </div>

          <div className="bg-[#0C0C0C] p-5 rounded-2xl border border-[#262626] shadow-lg">
            <span className="text-xs text-[#A1A1AA] font-mono uppercase tracking-wider">
              Active Referrals
            </span>
            <p className="text-3xl font-black text-[#C7FF4A] font-mono mt-1">{totalReferrals}</p>
            <span className="text-[11px] text-[#A1A1AA] font-mono">Submitted by Atria students</span>
          </div>

          <div className="bg-[#0C0C0C] p-5 rounded-2xl border border-[#262626] shadow-lg">
            <span className="text-xs text-[#A1A1AA] font-mono uppercase tracking-wider">
              Active Students
            </span>
            <p className="text-3xl font-black text-white font-mono mt-1">{activeStudentsCount}</p>
            <span className="text-[11px] text-cyan-400 font-mono">Registered members</span>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 bg-[#0C0C0C] p-6 rounded-2xl border border-[#262626] shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-white">Mentorship Sessions &amp; Student Demand</h3>
                <p className="text-[11px] text-[#A1A1AA]">Completed 1-on-1 consultations per month</p>
              </div>
              <Badge variant="success" size="sm">
                Live Telemetry
              </Badge>
            </div>

            <div className="h-72 w-full pt-2">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={monthlyData}>
                  <defs>
                    <linearGradient id="colorSessions" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#C7FF4A" stopOpacity={0.45} />
                      <stop offset="95%" stopColor="#C7FF4A" stopOpacity={0.0} />
                    </linearGradient>
                    <linearGradient id="colorMentees" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#22D3EE" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#22D3EE" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1C1C1C" />
                  <XAxis dataKey="month" stroke="#71717A" fontSize={11} />
                  <YAxis stroke="#71717A" fontSize={11} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#141414',
                      borderColor: '#262626',
                      borderRadius: '12px',
                      color: '#F5F5F5',
                      fontSize: '12px',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }} />
                  <Area
                    type="monotone"
                    dataKey="sessions"
                    name="Completed Sessions"
                    stroke="#C7FF4A"
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#colorSessions)"
                  />
                  <Area
                    type="monotone"
                    dataKey="mentees"
                    name="Active Students"
                    stroke="#22D3EE"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#colorMentees)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="lg:col-span-4 bg-[#0C0C0C] p-6 rounded-2xl border border-[#262626] shadow-xl space-y-4">
            <div>
              <h3 className="text-sm font-bold text-white">Alumni Industry Sectors</h3>
              <p className="text-[11px] text-[#A1A1AA]">Distribution of verified mentors</p>
            </div>

            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={industryData}
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={80}
                    paddingAngle={4}
                    dataKey="value"
                  >
                    {industryData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(val) => `${val}%`}
                    contentStyle={{
                      backgroundColor: '#141414',
                      borderColor: '#262626',
                      borderRadius: '12px',
                      color: '#F5F5F5',
                      fontSize: '11px',
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>

            <div className="space-y-1.5 pt-1 text-xs">
              {industryData.map((ind) => (
                <div key={ind.name} className="flex items-center justify-between text-[11px]">
                  <span className="flex items-center gap-2 text-[#A1A1AA]">
                    <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: ind.color }} />
                    {ind.name}
                  </span>
                  <span className="font-mono font-bold text-white">{ind.value}%</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 bg-[#0C0C0C] p-6 rounded-2xl border border-[#262626] shadow-xl space-y-4">
            <div>
              <h3 className="text-sm font-bold text-white">Most In-Demand Technical Skills</h3>
              <p className="text-[11px] text-[#A1A1AA]">Requested across mock interviews &amp; mentorship calls</p>
            </div>

            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={skillsData} layout="vertical" margin={{ left: 30, right: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#1C1C1C" />
                  <XAxis type="number" stroke="#71717A" fontSize={11} />
                  <YAxis type="category" dataKey="skill" stroke="#A1A1AA" fontSize={11} width={120} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#141414',
                      borderColor: '#262626',
                      borderRadius: '12px',
                      color: '#F5F5F5',
                      fontSize: '11px',
                    }}
                  />
                  <Bar dataKey="count" name="Session Requests" fill="#C7FF4A" radius={[0, 6, 6, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="lg:col-span-5 bg-[#0C0C0C] p-6 rounded-2xl border border-[#262626] shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-white">Alumni Impact Champions</h3>
                <p className="text-[11px] text-[#A1A1AA]">Top mentors by completed sessions</p>
              </div>
              <Award className="w-5 h-5 text-[#C7FF4A]" />
            </div>

            <div className="divide-y divide-[#1C1C1C]">
              {topMentors.map(({ profile: p, mentorProfile: m }, idx) => (
                <div key={p.id} className="py-3 flex items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-5 text-center font-mono font-bold text-[#C7FF4A] text-sm shrink-0">
                      #{idx + 1}
                    </span>
                    <img
                      src={p.avatar_path}
                      alt={p.full_name}
                      className="w-9 h-9 rounded-xl object-cover border border-[#262626] shrink-0"
                    />
                    <div className="min-w-0">
                      <h4 className="font-bold text-white flex items-center gap-1 truncate">
                        {p.full_name}
                        <CheckCircle2 className="w-3 h-3 text-[#C7FF4A] shrink-0" />
                      </h4>
                      <p className="text-[11px] text-[#A1A1AA] truncate">
                        {m.designation} • {m.current_company}
                      </p>
                    </div>
                  </div>

                  <div className="text-right shrink-0 font-mono">
                    <span className="font-bold text-white block">
                      {m.total_sessions_completed} sessions
                    </span>
                    <span className="text-[10px] text-amber-400 font-semibold flex items-center justify-end gap-0.5">
                      <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                      {m.average_rating}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
