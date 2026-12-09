/* Share Report Card — renders a "code report card" as PNG using html2canvas */
import { useRef, useState, useEffect } from 'react';

interface ShareReportCardProps {
  issueCount: number;
  complaintCount: number;
  personaName: string;
  verdict: string;
}

/* Always gives terrible grades — weighted random from F- to D */
function getLetterGrade(issueCount: number): string {
  const grades = ['F-', 'F-', 'F-', 'F', 'F', 'F+', 'D-', 'D-', 'D'];
  /* More issues = worse grade (lower index) */
  const idx = Math.max(0, Math.min(grades.length - 1, grades.length - 1 - Math.floor(issueCount / 3)));
  return grades[idx];
}

export default function ShareReportCard({ issueCount, complaintCount, personaName, verdict }: ShareReportCardProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const mountedRef = useRef(true);
  const [isGenerating, setIsGenerating] = useState(false);
  const grade = getLetterGrade(issueCount);

  useEffect(() => {
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const handleShare = async () => {
    if (!cardRef.current || isGenerating) return;
    setIsGenerating(true);

    try {
      const { default: html2canvas } = await import('html2canvas');
      const canvas = await html2canvas(cardRef.current, {
        backgroundColor: '#000000',
        scale: 2,
      });

      /* Download as PNG */
      const link = document.createElement('a');
      link.download = 'code-report-card.png';
      link.href = canvas.toDataURL('image/png');
      link.click();
    } catch (err) {
      console.error('Failed to generate report card:', err);
    } finally {
      if (mountedRef.current) setIsGenerating(false);
    }
  };

  return (
    <div className="mb-6">
      {/* The rendered card (always visible so user can preview it) */}
      <div
        ref={cardRef}
        className="border border-terminal-orange/30 bg-black p-6"
        style={{ fontFamily: '"JetBrains Mono", monospace' }}
      >
        {/* Card header */}
        <div className="text-center mb-4">
          <div
            className="text-[0.5rem] tracking-[6px] mb-1"
            style={{ color: '#e06919' }}
          >
            OFFICIAL CODE REPORT CARD
          </div>
          <div
            className="text-lg tracking-[3px] font-light"
            style={{ color: '#ff7a1a' }}
          >
            AI CODE REVIEWER
          </div>
          <div
            className="text-[0.5rem] tracking-[3px] mt-1"
            style={{ color: '#ffa35c' }}
          >
            Powered by Artificial Disappointment
          </div>
        </div>

        {/* Grade circle */}
        <div className="flex justify-center mb-4">
          <div
            className="w-20 h-20 rounded-full flex items-center justify-center"
            style={{
              border: '2px solid #ff5252',
              backgroundColor: 'rgba(255,0,0,0.08)',
            }}
          >
            <span className="text-3xl font-bold" style={{ color: '#ff5252' }}>
              {grade}
            </span>
          </div>
        </div>

        {/* Stats grid */}
        <div className="grid grid-cols-2 gap-3 mb-4">
          <div
            className="text-center p-2"
            style={{ border: '1px solid rgba(255,122,26,0.2)' }}
          >
            <div className="text-xl" style={{ color: '#ff7a1a' }}>
              {complaintCount}
            </div>
            <div
              className="text-[0.5rem] tracking-wider"
              style={{ color: '#e06919' }}
            >
              COMPLAINTS
            </div>
          </div>
          <div
            className="text-center p-2"
            style={{ border: '1px solid rgba(255,122,26,0.2)' }}
          >
            <div className="text-xl" style={{ color: '#ff6644' }}>
              {issueCount}
            </div>
            <div
              className="text-[0.5rem] tracking-wider"
              style={{ color: '#e06919' }}
            >
              ISSUES
            </div>
          </div>
        </div>

        {/* Reviewer persona */}
        <div
          className="text-[0.55rem] text-center mb-3"
          style={{ color: '#ffa35c' }}
        >
          Reviewed by: {personaName}
        </div>

        {/* Verdict quote */}
        <div
          className="text-[0.6rem] text-center italic p-3"
          style={{
            color: '#ffa35c',
            borderTop: '1px solid rgba(255,122,26,0.15)',
          }}
        >
          &ldquo;{verdict.length > 120 ? verdict.slice(0, 117) + '...' : verdict}&rdquo;
        </div>

        {/* Footer */}
        <div
          className="text-[0.45rem] text-center mt-3 tracking-[2px]"
          style={{ color: '#cf5b12' }}
        >
          ai-code-reviewer-that-only-complains.netlify.app -- ARNOLD WENDER
        </div>
      </div>

      {/* Download button */}
      <button
        type="button"
        onClick={handleShare}
        disabled={isGenerating}
        className="mt-3 w-full bg-transparent border border-terminal-orange/35 text-terminal-muted font-mono text-[0.65rem] py-2.5 tracking-[2px] transition-all duration-200 hover:border-terminal-orange/60 hover:text-terminal-orange hover:bg-terminal-orange/[0.04] disabled:opacity-60 disabled:cursor-not-allowed"
      >
        {isGenerating ? 'GENERATING...' : 'DOWNLOAD REPORT CARD AS PNG'}
      </button>
    </div>
  );
}
