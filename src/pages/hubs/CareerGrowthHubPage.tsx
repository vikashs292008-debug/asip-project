import React, { useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import {
  Sparkles,
  Compass,
  Briefcase,
  FileText,
  CheckSquare,
  Award,
  Code,
  Timer,
  BookOpen,
  Calendar,
  Target,
} from 'lucide-react';
import { AtriaGrowthIntelligence } from '../../components/intelligence/AtriaGrowthIntelligence';
import { PlacementPrepTracker } from '../../components/career/PlacementPrepTracker';
import { CareerRoadmapPage } from '../productivity/CareerRoadmapPage';
import { OpportunitiesPage } from '../OpportunitiesPage';
import { ReferralDeskPage } from '../ReferralDeskPage';
import { ResumeReviewPage } from '../ResumeReviewPage';
import { InterviewPrepPage } from '../InterviewPrepPage';
import { GoalsTrackerPage } from '../productivity/GoalsTrackerPage';
import { FocusModePage } from '../productivity/FocusModePage';
import { KnowledgeVaultPage } from '../productivity/KnowledgeVaultPage';
import { SmartCalendarPage } from '../productivity/SmartCalendarPage';
import { useAuth } from '../../context/AuthContext';

export type CareerHubTab = 'intelligence' | 'roadmap' | 'opportunities' | 'clinic' | 'prep' | 'execution';

export const CareerGrowthHubPage: React.FC<{ initialTab?: CareerHubTab }> = ({
  initialTab = 'intelligence',
}) => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { role } = useAuth();
  const activeTab = (searchParams.get('tab') as CareerHubTab) || initialTab;

  const [oppSubView, setOppSubView] = useState<'jobs' | 'referrals'>('jobs');
  const [clinicSubView, setClinicSubView] = useState<'resume' | 'interview'>('resume');
  const [execSubView, setExecSubView] = useState<'goals' | 'focus' | 'vault' | 'calendar'>('goals');

  const setTab = (tab: CareerHubTab) => setSearchParams({ tab });

  const tabs: { id: CareerHubTab; label: string; icon: React.ElementType }[] = [
    { id: 'intelligence', label: 'Growth Intelligence', icon: Sparkles },
    { id: 'roadmap', label: 'Roadmap & Skill Gaps', icon: Compass },
    { id: 'opportunities', label: 'Jobs & Referrals CRM', icon: Briefcase },
    { id: 'clinic', label: 'Resume & Interview Clinic', icon: FileText },
    { id: 'prep', label: 'DSA & System Prep', icon: Code },
    ...(role === 'student' || role === 'admin'
      ? [{ id: 'execution' as CareerHubTab, label: 'Execution Studio', icon: CheckSquare }]
      : []),
  ];

  return (
    <div className="min-h-screen app-canvas pb-20">
      <div className="border-b border-white/[0.08] surface-panel border-x-0 border-t-0">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-4 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="inline-flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-wider text-[#C7FF4A] font-semibold">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Module 3 • Career Growth Hub</span>
              </div>
              <h1 className="text-2xl font-bold tracking-tight font-display">
                Career Intelligence, Opportunities &amp; Execution
              </h1>
            </div>
            <Link
              to="/mentorship"
              className="px-3.5 py-2 rounded-lg surface-inset text-xs font-medium hover:border-[#C7FF4A]/40 self-start sm:self-auto"
            >
              Find a Mentor →
            </Link>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1" role="tablist" aria-label="Career Growth tabs">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  role="tab"
                  aria-selected={active}
                  onClick={() => setTab(tab.id)}
                  className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                    active ? 'bg-[#C7FF4A] text-[#09090B]' : 'surface-inset text-zinc-400 hover:text-white'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {activeTab === 'intelligence' && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <AtriaGrowthIntelligence />
        </div>
      )}

      {activeTab === 'roadmap' && <CareerRoadmapPage />}

      {activeTab === 'opportunities' && (
        <div>
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 flex items-center gap-2">
            <button
              onClick={() => setOppSubView('jobs')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                oppSubView === 'jobs' ? 'bg-[#C7FF4A]/20 text-[#C7FF4A] border border-[#C7FF4A]/35' : 'surface-inset text-zinc-400'
              }`}
            >
              <Briefcase className="w-3.5 h-3.5" /> Jobs &amp; Pipeline CRM
            </button>
            <button
              onClick={() => setOppSubView('referrals')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                oppSubView === 'referrals' ? 'bg-[#C7FF4A]/20 text-[#C7FF4A] border border-[#C7FF4A]/35' : 'surface-inset text-zinc-400'
              }`}
            >
              <Award className="w-3.5 h-3.5" /> Alumni Referral Desk
            </button>
          </div>
          {oppSubView === 'jobs' ? <OpportunitiesPage /> : <ReferralDeskPage />}
        </div>
      )}

      {activeTab === 'clinic' && (
        <div>
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 flex items-center gap-2">
            <button
              onClick={() => setClinicSubView('resume')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                clinicSubView === 'resume' ? 'bg-[#C7FF4A]/20 text-[#C7FF4A] border border-[#C7FF4A]/35' : 'surface-inset text-zinc-400'
              }`}
            >
              <FileText className="w-3.5 h-3.5" /> Resume ATS &amp; Mentor Clinic
            </button>
            <button
              onClick={() => setClinicSubView('interview')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                clinicSubView === 'interview' ? 'bg-[#C7FF4A]/20 text-[#C7FF4A] border border-[#C7FF4A]/35' : 'surface-inset text-zinc-400'
              }`}
            >
              <Code className="w-3.5 h-3.5" /> Mock Interview Arena
            </button>
          </div>
          {clinicSubView === 'resume' ? <ResumeReviewPage /> : <InterviewPrepPage />}
        </div>
      )}

      {activeTab === 'prep' && <PlacementPrepTracker />}

      {activeTab === 'execution' && (
        <div>
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 flex flex-wrap items-center gap-2">
            {[
              { id: 'goals', label: 'Weekly Goals', icon: Target },
              { id: 'focus', label: 'Focus Sprint', icon: Timer },
              { id: 'vault', label: 'Knowledge Vault', icon: BookOpen },
              { id: 'calendar', label: 'Calendar', icon: Calendar },
            ].map((sub) => {
              const Icon = sub.icon;
              return (
                <button
                  key={sub.id}
                  onClick={() => setExecSubView(sub.id as typeof execSubView)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                    execSubView === sub.id
                      ? 'bg-[#C7FF4A]/20 text-[#C7FF4A] border border-[#C7FF4A]/35'
                      : 'surface-inset text-zinc-400'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" /> {sub.label}
                </button>
              );
            })}
          </div>
          {execSubView === 'goals' && <GoalsTrackerPage />}
          {execSubView === 'focus' && <FocusModePage />}
          {execSubView === 'vault' && <KnowledgeVaultPage />}
          {execSubView === 'calendar' && <SmartCalendarPage />}
        </div>
      )}
    </div>
  );
};
