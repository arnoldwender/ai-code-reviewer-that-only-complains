/* Red/orange confetti explosion — "celebrating" terrible code */
import { shouldReduceMotion } from './motionGuards';

export function fireComplaintConfetti(): () => void {
  if (shouldReduceMotion()) {
    return () => {};
  }

  let cancelled = false;
  let rafId: number | null = null;
  let topTimer: ReturnType<typeof setTimeout> | null = null;

  void import('canvas-confetti').then(({ default: confetti }) => {
    if (cancelled) return;

    /* First burst — orange/red from left */
    confetti({
      particleCount: 80,
      spread: 70,
      origin: { x: 0.2, y: 0.6 },
      colors: ['#ff7a1a', '#ff5252', '#ffa35c', '#e06919', '#ff9900'],
      gravity: 1.2,
      scalar: 0.9,
    });

    /* Second burst — from right, slightly delayed via RAF */
    rafId = requestAnimationFrame(() => {
      if (cancelled) return;
      confetti({
        particleCount: 80,
        spread: 70,
        origin: { x: 0.8, y: 0.6 },
        colors: ['#ff7a1a', '#ff5252', '#ffa35c', '#e06919', '#ff9900'],
        gravity: 1.2,
        scalar: 0.9,
      });
    });

    /* Top rain burst after short delay */
    topTimer = setTimeout(() => {
      if (cancelled) return;
      confetti({
        particleCount: 50,
        spread: 120,
        startVelocity: 25,
        origin: { x: 0.5, y: 0 },
        colors: ['#ff7a1a', '#ff5252', '#cc3300'],
        gravity: 0.8,
        ticks: 200,
      });
    }, 300);
  });

  return () => {
    cancelled = true;
    if (rafId !== null) cancelAnimationFrame(rafId);
    if (topTimer !== null) clearTimeout(topTimer);
  };
}
