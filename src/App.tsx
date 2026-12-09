/* Main app — orchestrates all review features, personas, easter eggs, sounds, and achievements */
import { useState, useEffect, useCallback, useRef } from 'react';
import { Terminal, Volume2, VolumeX } from 'lucide-react';
import { motion } from 'framer-motion';
import CrtOverlay from './components/CrtOverlay';
import ReviewFeedback from './components/ReviewFeedback';
import SeverityMeter from './components/SeverityMeter';
import PersonaSelector from './components/PersonaSelector';
import GlobalCounter from './components/GlobalCounter';
import AchievementToast from './components/AchievementToast';
import ReviewResultsSection, { type ResultsTab } from './components/ReviewResultsSection';
import { COMPLAINTS, FAKE_ISSUES } from './data/reviewData';
import { PERSONAS } from './data/personas';
import { EASTER_EGGS } from './data/easterEggs';
import { ACHIEVEMENTS } from './data/achievements';
import { glitchText, shuffle } from './utils/glitch';
import { shouldReduceMotion } from './utils/motionGuards';
import {
  UNLOCKED_KEY,
  PERSONAS_USED_KEY,
  loadStringArray,
  saveStringArray,
} from './utils/storage';
import { playTypingSound, playBuzzerSound, playDramaticSound, playAchievementSound } from './utils/sounds';
import { fireComplaintConfetti } from './utils/confetti';
import { getGlobalCount, incrementGlobalCount, getSessionReviewCount } from './utils/globalCounter';
import type { FakeIssue } from './data/reviewData';
import type { Persona } from './data/personas';
import type { Achievement } from './data/achievements';

type Phase = 'idle' | 'reviewing' | 'done';

const BASE_TITLE = 'AI CODE REVIEWER';

export default function App() {
  const [code, setCode] = useState('');
  const [phase, setPhase] = useState<Phase>('idle');
  const [complaints, setComplaints] = useState<string[]>([]);
  const [issues, setIssues] = useState<FakeIssue[]>([]);
  const [finalVerdict, setFinalVerdict] = useState('');
  const [title, setTitle] = useState(BASE_TITLE);
  const [persona, setPersona] = useState<Persona>(PERSONAS[0]);
  const [globalCount, setGlobalCount] = useState(getGlobalCount);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [activeToast, setActiveToast] = useState<Achievement | null>(null);
  const [activeTab, setActiveTab] = useState<ResultsTab>('review');
  const [unlockedIds, setUnlockedIds] = useState<string[]>(() => loadStringArray(UNLOCKED_KEY));
  const [, setPersonasUsed] = useState<string[]>(() => loadStringArray(PERSONAS_USED_KEY));
  const toastQueue = useRef<Achievement[]>([]);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const nextToastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const reviewIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const reviewTimersRef = useRef<ReturnType<typeof setTimeout>[]>([]);
  const confettiCancelRef = useRef<(() => void) | null>(null);

  const clearReviewEffects = useCallback(() => {
    if (reviewIntervalRef.current) {
      clearInterval(reviewIntervalRef.current);
      reviewIntervalRef.current = null;
    }
    reviewTimersRef.current.forEach((timer) => clearTimeout(timer));
    reviewTimersRef.current = [];
    if (confettiCancelRef.current) {
      confettiCancelRef.current();
      confettiCancelRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimer.current) clearTimeout(toastTimer.current);
      if (nextToastTimer.current) clearTimeout(nextToastTimer.current);
      clearReviewEffects();
    };
  }, [clearReviewEffects]);

  /* Glitch title effect */
  useEffect(() => {
    if (shouldReduceMotion()) return;
    let resetTimer: ReturnType<typeof setTimeout> | null = null;
    const iv = setInterval(() => {
      setTitle(glitchText(BASE_TITLE, 0.12));
      if (resetTimer) clearTimeout(resetTimer);
      resetTimer = setTimeout(() => setTitle(BASE_TITLE), 120);
    }, 3500);
    return () => {
      clearInterval(iv);
      if (resetTimer) clearTimeout(resetTimer);
    };
  }, []);

  /* Achievement toast queue — show one at a time with 3s display */
  const showNextToast = useCallback(() => {
    if (toastQueue.current.length === 0) return;
    const next = toastQueue.current.shift()!;
    setActiveToast(next);
    if (soundEnabled) playAchievementSound();
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => {
      setActiveToast(null);
      if (nextToastTimer.current) clearTimeout(nextToastTimer.current);
      nextToastTimer.current = setTimeout(() => showNextToast(), 300);
    }, 3000);
  }, [soundEnabled]);

  const queueAchievement = useCallback((ach: Achievement) => {
    toastQueue.current.push(ach);
    if (!activeToast) showNextToast();
  }, [activeToast, showNextToast]);

  /* Check and unlock achievements */
  const checkAchievements = useCallback((codeContent: string) => {
    const reviewCount = getSessionReviewCount();
    const currentUnlocked = loadStringArray(UNLOCKED_KEY);

    const ctx = { reviewCount, codeContent, unlockedIds: currentUnlocked };
    const newUnlocks: Achievement[] = [];

    ACHIEVEMENTS.forEach((ach) => {
      if (currentUnlocked.includes(ach.id)) return;
      /* Special case: persona-switcher is checked by tracking used personas */
      if (ach.id === 'persona-switcher') {
        const used = loadStringArray(PERSONAS_USED_KEY);
        if (used.length >= 4) newUnlocks.push(ach);
        return;
      }
      if (ach.condition(ctx)) newUnlocks.push(ach);
    });

    if (newUnlocks.length > 0) {
      const updatedIds = [...currentUnlocked, ...newUnlocks.map((a) => a.id)];
      saveStringArray(UNLOCKED_KEY, updatedIds);
      setUnlockedIds(updatedIds);
      newUnlocks.forEach((a) => queueAchievement(a));
    }
  }, [queueAchievement]);

  /* Track persona usage */
  const handlePersonaChange = useCallback((p: Persona) => {
    setPersona(p);
    const current = loadStringArray(PERSONAS_USED_KEY);
    if (!current.includes(p.id)) {
      const updated = [...current, p.id];
      saveStringArray(PERSONAS_USED_KEY, updated);
      setPersonasUsed(updated);
    }
  }, []);

  /* Main review logic */
  const review = useCallback(() => {
    /* Allow empty string for easter egg */
    if (code.trim() === '' && !EASTER_EGGS.find((e) => e.id === 'empty')) return;

    clearReviewEffects();
    setPhase('reviewing');
    setComplaints([]);
    setIssues([]);
    setActiveTab('review');

    /* Check for easter eggs first */
    const easterEgg = EASTER_EGGS.find((e) => e.detect(code));

    let targetComplaints: string[];
    let targetIssues: FakeIssue[];
    let targetVerdict: string;

    if (easterEgg) {
      targetComplaints = easterEgg.complaints;
      targetIssues = easterEgg.issues;
      targetVerdict = easterEgg.verdict;
    } else {
      const personaComplaints = shuffle(persona.complaints).slice(0, 3);
      const genericComplaints = shuffle(COMPLAINTS).slice(0, 3);
      targetComplaints = shuffle([...personaComplaints, ...genericComplaints]).slice(0, 5);

      targetIssues = shuffle(FAKE_ISSUES).slice(0, 5).map((issue) => ({
        ...issue,
        type: Math.random() > 0.5 ? persona.issuePrefix : issue.type,
      }));

      const personaVerdicts = persona.verdicts;
      targetVerdict = personaVerdicts[Math.floor(Math.random() * personaVerdicts.length)];
    }

    /* Stagger complaints with typing sounds */
    let i = 0;
    reviewIntervalRef.current = setInterval(() => {
      if (i < targetComplaints.length) {
        setComplaints((prev) => [...prev, targetComplaints[i]]);
        if (soundEnabled) playTypingSound();
        i++;
      } else {
        if (reviewIntervalRef.current) {
          clearInterval(reviewIntervalRef.current);
          reviewIntervalRef.current = null;
        }

        targetIssues.forEach((_issue, idx) => {
          reviewTimersRef.current.push(
            setTimeout(() => {
              if (soundEnabled) playBuzzerSound();
            }, idx * 120)
          );
        });

        setIssues(targetIssues);
        setFinalVerdict(targetVerdict);
        setPhase('done');

        if (soundEnabled) {
          reviewTimersRef.current.push(setTimeout(() => playDramaticSound(), 200));
        }

        reviewTimersRef.current.push(
          setTimeout(() => {
            confettiCancelRef.current = fireComplaintConfetti();
          }, 400)
        );

        const newCount = incrementGlobalCount();
        setGlobalCount(newCount);

        reviewTimersRef.current.push(setTimeout(() => checkAchievements(code), 800));
      }
    }, 400);
  }, [code, persona, soundEnabled, checkAchievements, clearReviewEffects]);

  /* Reset for new review */
  const reset = useCallback(() => {
    clearReviewEffects();
    setPhase('idle');
    setComplaints([]);
    setIssues([]);
    setCode('');
  }, [clearReviewEffects]);

  /* Total issue count for severity meter (complaints + issues) */
  const totalIssueCount = complaints.length + issues.length;

  return (
    <div className="min-h-screen bg-terminal-bg text-terminal-orange font-mono overflow-hidden relative">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>
      <CrtOverlay />
      <AchievementToast achievement={activeToast} onDismiss={() => setActiveToast(null)} />

      <div className="max-w-[800px] mx-auto px-6 py-8 relative z-10">
        {/* Header */}
        <header className="text-center mb-8 border-b border-terminal-orange/25 pb-6">
          <div className="text-[0.62rem] tracking-[6px] text-terminal-subtle mb-2 uppercase">
            Arnold Wender Emotional Intelligence Suite
          </div>
          <h1 className="title-glow text-[clamp(1.4rem,5vw,2.5rem)] font-light tracking-[4px] mb-1 flex items-center justify-center gap-3">
            <Terminal className="w-6 h-6 md:w-8 md:h-8 text-terminal-muted" aria-hidden="true" />
            {title}
          </h1>
          <div className="text-[0.68rem] text-terminal-dim tracking-widest">
            v6.6.6 -- POWERED BY ARTIFICIAL DISAPPOINTMENT
          </div>
          <div className="mt-3 flex justify-center gap-6 text-[0.58rem] text-terminal-subtle flex-wrap">
            <span>GPT-GRUMPY</span>
            <span>ZERO EMPATHY</span>
            <span>100% HONEST</span>
            <span>GDPR NON-COMPLIANT</span>
          </div>
        </header>

        <main id="main-content" tabIndex={-1}>
          {/* Global counter */}
          <GlobalCounter count={globalCount} />

          {/* Sound toggle */}
          <div className="flex justify-end mb-2">
            <button
              type="button"
              onClick={() => setSoundEnabled(!soundEnabled)}
              className="flex items-center gap-2 text-[0.6rem] text-terminal-dim hover:text-terminal-orange transition-colors duration-200"
              aria-label={soundEnabled ? 'Mute sound effects' : 'Enable sound effects'}
              aria-pressed={soundEnabled}
            >
              {soundEnabled ? (
                <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <VolumeX className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              <span className="tracking-wider">{soundEnabled ? 'SOUND ON' : 'SOUND OFF'}</span>
            </button>
          </div>

          {/* Persona selector */}
          <PersonaSelector
            selectedId={persona.id}
            onChange={handlePersonaChange}
            disabled={phase === 'reviewing'}
          />

          {/* Code input */}
          <section className="mb-6">
            <label
              htmlFor="code-review-textarea"
              className="text-[0.62rem] tracking-[3px] text-terminal-dim mb-2 block"
            >
              PASTE YOUR CODE FOR REVIEW:
            </label>
            <textarea
              id="code-review-textarea"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder={"// paste your code here\n// we will judge it harshly\n// and you personally"}
              className="w-full h-48 bg-terminal-dark border border-terminal-orange/30 text-terminal-orange font-mono text-xs p-3 outline-none resize-none leading-[1.8] transition-all duration-300"
              spellCheck={false}
            />

            {/* Review button with pulsing glow animation */}
            <motion.button
              type="button"
              onClick={review}
              disabled={phase === 'reviewing'}
              className="mt-2 w-full bg-transparent border border-terminal-orange text-terminal-orange font-mono text-sm py-3 tracking-[3px] transition-all duration-200 disabled:opacity-60 disabled:cursor-not-allowed"
              animate={
                phase === 'idle'
                  ? {
                      boxShadow: [
                        '0 0 20px rgba(255,102,0,0.2)',
                        '0 0 40px rgba(255,102,0,0.3)',
                        '0 0 20px rgba(255,102,0,0.2)',
                      ],
                    }
                  : {}
              }
              transition={
                phase === 'idle'
                  ? { duration: 2, repeat: Infinity, ease: 'easeInOut' }
                  : {}
              }
              whileHover={phase !== 'reviewing' ? { scale: 1.01, backgroundColor: 'rgba(255,122,26,0.08)' } : {}}
              whileTap={phase !== 'reviewing' ? { scale: 0.99 } : {}}
            >
              {phase === 'reviewing'
                ? 'JUDGING YOUR LIFE CHOICES...'
                : '[ REVIEW MY CODE ]'}
            </motion.button>
          </section>

          {/* Severity meter */}
          {(phase === 'reviewing' || phase === 'done') && (
            <SeverityMeter issueCount={totalIssueCount} maxIssues={10} />
          )}

          {/* Complaint feed */}
          <ReviewFeedback complaints={complaints} />

          {/* Results section */}
          {phase === 'done' && (
            <ReviewResultsSection
              code={code}
              complaints={complaints}
              issues={issues}
              finalVerdict={finalVerdict}
              persona={persona}
              activeTab={activeTab}
              onTabChange={setActiveTab}
              unlockedIds={unlockedIds}
              onReset={reset}
            />
          )}
        </main>

        {/* Footer */}
        <footer className="border-t border-terminal-orange/15 pt-6 mt-8 text-center text-[0.56rem] text-terminal-subtle tracking-widest leading-[2.4]">
          <div>AI CODE REVIEWER IS NOT RESPONSIBLE FOR CAREER CHANGES, EXISTENTIAL CRISES, OR DELETED REPOS</div>
          <div>BUILT BY ARNOLD WENDER -- 18 YEARS OF CLEAN CODE. THIS IS NOT THAT.</div>
          <div className="text-terminal-red mt-1">HTTP 418 -- YOUR CODE IS ALSO A TEAPOT</div>
          {/* Legal pages are static files in public/ so they stay reachable without JavaScript */}
          <nav aria-label="Legal" className="mt-3 flex justify-center gap-6 text-[0.7rem] text-terminal-muted">
            <a href="/impressum/" className="underline underline-offset-4 hover:text-terminal-orange focus-visible:outline focus-visible:outline-1 focus-visible:outline-terminal-orange">IMPRESSUM</a>
            <a href="/datenschutz/" className="underline underline-offset-4 hover:text-terminal-orange focus-visible:outline focus-visible:outline-1 focus-visible:outline-terminal-orange">DATENSCHUTZ</a>
          </nav>
        </footer>
      </div>
    </div>
  );
}
