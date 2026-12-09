import { lazy, Suspense } from 'react';
import { motion } from 'framer-motion';
import IssuesList from './IssuesList';
import ScoreBoard from './ScoreBoard';
import Verdict from './Verdict';
import { ACHIEVEMENTS } from '../data/achievements';
import { getSessionReviewCount } from '../utils/globalCounter';
import type { FakeIssue } from '../data/reviewData';
import type { Persona } from '../data/personas';

const GitHubPRReview = lazy(() => import('./GitHubPRReview'));
const LineByLineRoast = lazy(() => import('./LineByLineRoast'));
const CICDPipeline = lazy(() => import('./CICDPipeline'));
const DevDashboard = lazy(() => import('./DevDashboard'));
const ProTierCLI = lazy(() => import('./ProTierCLI'));
const ShareReportCard = lazy(() => import('./ShareReportCard'));
const FakeChangelog = lazy(() => import('./FakeChangelog'));

export type ResultsTab = 'review' | 'pipeline' | 'dashboard';

const TABS: { id: ResultsTab; label: string; icon: string }[] = [
  { id: 'review', label: 'PR REVIEW', icon: '🧐' },
  { id: 'pipeline', label: 'CI/CD', icon: '⚙️' },
  { id: 'dashboard', label: 'METRICS', icon: '📊' },
];

interface ReviewResultsSectionProps {
  code: string;
  complaints: string[];
  issues: FakeIssue[];
  finalVerdict: string;
  persona: Persona;
  activeTab: ResultsTab;
  onTabChange: (tab: ResultsTab) => void;
  unlockedIds: string[];
  onReset: () => void;
}

export default function ReviewResultsSection({
  code,
  complaints,
  issues,
  finalVerdict,
  persona,
  activeTab,
  onTabChange,
  unlockedIds,
  onReset,
}: ReviewResultsSectionProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
    >
      {/* Tab navigation for results views */}
      <div
        role="tablist"
        aria-label="Review result views"
        className="flex gap-px mb-4 border border-terminal-orange/25 bg-terminal-orange/10 overflow-hidden"
      >
        {TABS.map((tab) => (
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === tab.id}
            key={tab.id}
            onClick={() => onTabChange(tab.id)}
            className={`flex-1 text-[0.58rem] tracking-wider py-2.5 transition-all duration-200 ${
              activeTab === tab.id
                ? 'bg-terminal-dark text-terminal-orange border-b-2 border-terminal-orange'
                : 'bg-terminal-dark text-terminal-dim hover:text-terminal-orange'
            }`}
          >
            <span className="mr-1.5" aria-hidden="true">{tab.icon}</span>
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab content — PR Review tab */}
      {activeTab === 'review' && (
        <motion.div
          key="review-tab"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.2 }}
        >
          <Suspense fallback={null}>
            <GitHubPRReview code={code} complaints={complaints} isActive />
            <LineByLineRoast code={code} isActive />
          </Suspense>
          <IssuesList issues={issues} />
          <ScoreBoard />
          <Verdict text={finalVerdict} />
        </motion.div>
      )}

      {/* Tab content — CI/CD Pipeline tab */}
      {activeTab === 'pipeline' && (
        <motion.div
          key="pipeline-tab"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.2 }}
        >
          <Suspense fallback={null}>
            <CICDPipeline isActive={activeTab === 'pipeline'} />
          </Suspense>
          <Verdict text={finalVerdict} />
        </motion.div>
      )}

      {/* Tab content — Dashboard / Metrics tab */}
      {activeTab === 'dashboard' && (
        <motion.div
          key="dashboard-tab"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.2 }}
        >
          <Suspense fallback={null}>
            <DevDashboard
              isActive={activeTab === 'dashboard'}
              currentReviewCount={getSessionReviewCount()}
            />
          </Suspense>
          <ScoreBoard />
        </motion.div>
      )}

      {/* Pro Tier & CLI Mode */}
      <Suspense fallback={null}>
        <ProTierCLI
          complaints={complaints}
          issues={issues}
          verdict={finalVerdict}
          isActive
        />
      </Suspense>

      {/* Share report card */}
      <Suspense fallback={null}>
        <ShareReportCard
          issueCount={issues.length}
          complaintCount={complaints.length}
          personaName={persona.name}
          verdict={finalVerdict}
        />
      </Suspense>

      {/* Fake Changelog */}
      <Suspense fallback={null}>
        <FakeChangelog />
      </Suspense>

      {/* Unlocked achievements display */}
      {unlockedIds.length > 0 && (
        <div className="mb-6">
          <div className="text-[0.62rem] tracking-[4px] text-terminal-dim mb-3">
            ACHIEVEMENTS ({unlockedIds.length}/{ACHIEVEMENTS.length}):
          </div>
          <div className="flex flex-wrap gap-2">
            {ACHIEVEMENTS.map((ach) => {
              const unlocked = unlockedIds.includes(ach.id);
              return (
                <div
                  key={ach.id}
                  className={`px-3 py-2 border text-[0.6rem] ${
                    unlocked
                      ? 'border-terminal-orange/35 bg-terminal-orange/[0.06] text-terminal-muted'
                      : 'border-terminal-orange/15 bg-transparent text-terminal-subtle'
                  }`}
                  title={unlocked ? `${ach.name}: ${ach.description}` : 'Locked'}
                >
                  <span className="mr-1.5" aria-hidden="true">{unlocked ? ach.icon : '?'}</span>
                  <span className="tracking-wider">{unlocked ? ach.name : '???'}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Reset button */}
      <button
        type="button"
        onClick={onReset}
        className="w-full bg-transparent border border-terminal-orange/30 text-terminal-dim font-mono text-[0.65rem] py-2.5 tracking-widest transition-all duration-200 hover:border-terminal-orange/60 hover:text-terminal-orange hover:bg-terminal-orange/[0.04]"
      >
        SUBMIT MORE CODE FOR PUNISHMENT
      </button>
    </motion.div>
  );
}
