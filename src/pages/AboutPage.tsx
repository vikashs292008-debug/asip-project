import React from 'react';
import { Link } from 'react-router-dom';
import {
  GraduationCap,
  ShieldCheck,
  Target,
  Sparkles,
  BookOpen,
  Award,
  ArrowRight,
} from 'lucide-react';
import { Button } from '../components/common/Button';

export const AboutPage: React.FC = () => {
  return (
    <div className="min-h-screen bg-[#050505] text-[#F5F5F5] py-12 overflow-x-hidden selection:bg-[#C7FF4A] selection:text-[#050505]">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        <div className="text-center space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#141414] border border-[#262626] text-[#C7FF4A] text-xs font-mono font-semibold">
            <GraduationCap className="w-4 h-4" />
            <span>Atria Institute of Technology • Team TECH VORTEX</span>
          </div>
          <h1 className="text-3xl sm:text-5xl font-black text-white tracking-tight">
            About <span className="text-[#C7FF4A]">DreamConnect</span>
          </h1>
          <p className="text-base sm:text-lg text-[#A1A1AA] max-w-2xl mx-auto">
            A next-generation career ecosystem engineered to bridge academic rigor at Atria with global technology leadership.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="bg-[#0C0C0C] p-8 rounded-2xl border border-[#262626] shadow-xl">
            <div className="w-10 h-10 rounded-xl bg-[#141414] border border-[#262626] text-[#C7FF4A] flex items-center justify-center mb-4">
              <Target className="w-5 h-5" />
            </div>
            <h2 className="text-xl font-bold text-white mb-2">Our Mission</h2>
            <p className="text-sm text-[#A1A1AA] leading-relaxed">
              Eliminate barriers between students seeking career guidance and Atria alumni eager to give back. By centralizing verified mentorship, alumni referrals, AI mock interviews, and student project showcases, we accelerate engineering careers.
            </p>
          </div>

          <div className="bg-[#0C0C0C] p-8 rounded-2xl border border-[#262626] shadow-xl">
            <div className="w-10 h-10 rounded-xl bg-[#141414] border border-[#262626] text-cyan-400 flex items-center justify-center mb-4">
              <Sparkles className="w-5 h-5" />
            </div>
            <h2 className="text-xl font-bold text-white mb-2">TECH VORTEX Vision</h2>
            <p className="text-sm text-[#A1A1AA] leading-relaxed">
              Built at Atria Institute of Technology, DreamConnect integrates live OpenAI career coaching, ATS resume optimization, interactive consultation rooms, and verifiable security powered by Supabase and Gmail SMTP.
            </p>
          </div>
        </div>

        <div className="bg-[#0C0C0C] p-8 rounded-2xl border border-[#262626] shadow-xl space-y-6">
          <h2 className="text-2xl font-bold text-white text-center">Value For Every Member</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-4">
            <div className="space-y-2">
              <div className="flex items-center gap-2 font-bold text-[#C7FF4A] text-base">
                <BookOpen className="w-5 h-5" />
                <span>For Students</span>
              </div>
              <ul className="text-xs text-[#A1A1AA] space-y-2 list-disc list-inside">
                <li>1-on-1 mentorship &amp; interactive video whiteboards</li>
                <li>Direct alumni referral pipeline tracking</li>
                <li>AI Mock Interview Simulator &amp; ATS Resume Tailor</li>
                <li>Campus Product Hunt showcase &amp; XP streaks</li>
              </ul>
            </div>

            <div className="space-y-2">
              <div className="flex items-center gap-2 font-bold text-cyan-400 text-base">
                <Award className="w-5 h-5" />
                <span>For Alumni Mentors</span>
              </div>
              <ul className="text-xs text-[#A1A1AA] space-y-2 list-disc list-inside">
                <li>Mentor students directly from Atria</li>
                <li>Review referral pitches &amp; endorse capstones</li>
                <li>Post team openings to vetted talent</li>
                <li>Build an institutional coaching legacy</li>
              </ul>
            </div>

            <div className="space-y-2">
              <div className="flex items-center gap-2 font-bold text-emerald-400 text-base">
                <ShieldCheck className="w-5 h-5" />
                <span>For Administrators</span>
              </div>
              <ul className="text-xs text-[#A1A1AA] space-y-2 list-disc list-inside">
                <li>Alumni verification &amp; moderation controls</li>
                <li>Content governance &amp; audit trail logs</li>
                <li>Placement &amp; mentorship telemetry analytics</li>
                <li>PostgreSQL Row Level Security enforcement</li>
              </ul>
            </div>
          </div>
        </div>

        <div className="bg-[#0C0C0C] border border-[#C7FF4A]/30 p-8 rounded-2xl space-y-4">
          <h3 className="text-lg font-bold text-white">Explore the Verified Atria Network</h3>
          <p className="text-xs text-[#A1A1AA] leading-relaxed">
            Browse mentors, launch a capstone project, practice system design interviews, or connect with hiring alumni today.
          </p>
          <div className="pt-2">
            <Link to="/mentors">
              <Button size="sm" variant="primary" rightIcon={<ArrowRight className="w-4 h-4" />}>
                Browse Mentor Directory
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};
