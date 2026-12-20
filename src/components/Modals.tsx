import { COURSES } from '../game/courses';
import { computeScoreTotals, formatParDelta } from '../game/rules';
import type { HudSnapshot } from '../game/types';

interface HoleSelectModalProps {
  hud: HudSnapshot;
  onSelectHole: (index: number) => void;
  onClose: () => void;
}

export function HoleSelectModal({ hud, onSelectHole, onClose }: HoleSelectModalProps) {
  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-[rgba(28,22,16,0.42)] p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Select Hole"
    >
      <div className="w-full max-w-2xl rounded-2xl border border-[#dcd0ba] bg-[#f8f3e9] p-6 shadow-[0_18px_48px_rgba(24,18,12,0.28)] sm:p-7">
        <div className="mb-5 flex items-start justify-between gap-4">
          <div>
            <h2 className="font-display text-[28px] font-bold leading-tight text-[#1f1a15]">
              Course Directory
            </h2>
            <p className="mt-0.5 text-[13.5px] text-[#6d5f4e]">
              Jump directly to any of the nine diorama holes.
            </p>
          </div>
          <button
            type="button"
            aria-label="Close hole selector"
            onClick={onClose}
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-[#d9ccb5] bg-[#f3ece0] text-[#3a3026] transition-colors hover:bg-[#e8decc]"
          >
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {COURSES.map((hole, idx) => {
            const isCurrent = hud.phase !== 'title' && hud.holeIndex === idx;
            const currentScore = hud.scores[idx];
            const best = hud.bestHoles[hole.number];
            return (
              <button
                key={hole.number}
                type="button"
                onClick={() => onSelectHole(idx)}
                className={`flex cursor-pointer flex-col items-start rounded-xl border p-3.5 text-left transition-colors ${
                  isCurrent
                    ? 'border-[#245c3c] bg-[#eef5f0]'
                    : 'border-[#dfd3be] bg-[#faf6ee] hover:bg-[#f1e9da]'
                }`}
              >
                <div className="flex w-full items-center justify-between text-[12px] font-semibold">
                  <span className="font-mono-tabular text-[#235c3c]">
                    {String(hole.number).padStart(2, '0')}
                  </span>
                  <span className="text-[#6c5f50]">Par {hole.par}</span>
                </div>
                <span className="font-display mt-1.5 text-[16px] font-bold leading-snug text-[#1f1a15]">
                  {hole.name}
                </span>
                <div className="mt-2 text-[12px] font-medium text-[#756756]">
                  {currentScore !== null ? (
                    <span className="font-semibold text-[#235c3c]">Score {currentScore}</span>
                  ) : (
                    <span>Unplayed</span>
                  )}
                  {best !== undefined && (
                    <span className="ml-2 text-[#8a7659]">· Best {best}</span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

interface PauseModalProps {
  hud: HudSnapshot;
  onResume: () => void;
  onRestart: () => void;
  onOpenScorecard: () => void;
  onOpenHoles: () => void;
  onTitle: () => void;
}

export function PauseModal({
  hud,
  onResume,
  onRestart,
  onOpenScorecard,
  onOpenHoles,
  onTitle,
}: PauseModalProps) {
  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-[rgba(28,22,16,0.42)] p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Game Paused"
    >
      <div className="w-full max-w-[320px] rounded-2xl border border-[#dcd0ba] bg-[#f8f3e9] p-6 text-center shadow-[0_18px_48px_rgba(24,18,12,0.28)]">
        <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#6d5f4e]">
          Hole {String(hud.holeNumber).padStart(2, '0')} · {hud.holeName}
        </div>
        <h2 className="font-display mt-1 text-[30px] font-bold text-[#1f1a15]">Paused</h2>

        <div className="mt-5 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onResume}
            className="w-full cursor-pointer rounded-lg bg-[#245c3c] py-2.5 text-[14px] font-semibold text-[#faf6ef] transition-colors hover:bg-[#1c4a30]"
          >
            Resume
          </button>
          <button
            type="button"
            onClick={onRestart}
            className="w-full cursor-pointer rounded-lg border border-[#d6c9b2] bg-[#faf6ee] py-2.5 text-[13.5px] font-semibold text-[#2a231c] transition-colors hover:bg-[#efe7d8]"
          >
            Restart Hole
          </button>
          <button
            type="button"
            onClick={onOpenHoles}
            className="w-full cursor-pointer rounded-lg border border-[#d6c9b2] bg-[#faf6ee] py-2.5 text-[13.5px] font-semibold text-[#2a231c] transition-colors hover:bg-[#efe7d8]"
          >
            Course Directory
          </button>
          <button
            type="button"
            onClick={onOpenScorecard}
            className="w-full cursor-pointer rounded-lg border border-[#d6c9b2] bg-[#faf6ee] py-2.5 text-[13.5px] font-semibold text-[#2a231c] transition-colors hover:bg-[#efe7d8]"
          >
            Scorecard
          </button>
          <button
            type="button"
            onClick={onTitle}
            className="mt-1 w-full cursor-pointer rounded-lg py-2 text-[13px] font-medium text-[#6c5f50] transition-colors hover:bg-[#efe7d8] hover:text-[#1f1a15]"
          >
            Title Screen
          </button>
        </div>
      </div>
    </div>
  );
}

interface ScorecardModalProps {
  hud: HudSnapshot;
  isFinal: boolean;
  onClose?: () => void;
  onPlayAgain: () => void;
  onTitle?: () => void;
}

export function ScorecardModal({
  hud,
  isFinal,
  onClose,
  onPlayAgain,
  onTitle,
}: ScorecardModalProps) {
  const totals = computeScoreTotals(hud.scores, COURSES);
  const deltaStr =
    totals.completedCount > 0
      ? formatParDelta(totals.totalStrokes, totals.totalParCompleted)
      : 'E';

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-[rgba(28,22,16,0.44)] p-4"
      role="dialog"
      aria-modal="true"
      aria-label={isFinal ? 'Final Scorecard' : 'Course Scorecard'}
    >
      <div className="w-full max-w-xl rounded-2xl border border-[#dcd0ba] bg-[#f8f3e9] p-6 shadow-[0_18px_48px_rgba(24,18,12,0.28)] sm:p-7">
        <div className="mb-4 flex items-start justify-between gap-4">
          <div>
            <h2 className="font-display text-[28px] font-bold leading-tight text-[#1f1a15]">
              {isFinal ? 'Final Scorecard' : 'Scorecard'}
            </h2>
            <p className="mt-0.5 text-[13px] text-[#6d5f4e]">
              {isFinal && hud.isNewBestCourse
                ? 'New personal best round!'
                : 'Nine-hole tabletop round summary.'}
            </p>
          </div>
          {!isFinal && onClose && (
            <button
              type="button"
              aria-label="Close scorecard"
              onClick={onClose}
              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-[#d9ccb5] bg-[#f3ece0] text-[#3a3026] transition-colors hover:bg-[#e8decc]"
            >
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round">
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </button>
          )}
        </div>

        <div className="mb-4 grid grid-cols-3 gap-3 rounded-xl border border-[#e0d5c1] bg-[#f1eada] p-3 text-center">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#6c5f50]">Total</div>
            <div className="font-mono-tabular mt-0.5 text-[24px] font-bold leading-none text-[#1f1a15]">
              {totals.totalStrokes}
            </div>
          </div>
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#6c5f50]">vs Par</div>
            <div
              className={`font-mono-tabular mt-0.5 text-[24px] font-bold leading-none ${
                totals.totalStrokes < totals.totalParCompleted
                  ? 'text-[#235c3c]'
                  : totals.totalStrokes > totals.totalParCompleted
                    ? 'text-[#b53e2c]'
                    : 'text-[#1f1a15]'
              }`}
            >
              {deltaStr}
            </div>
          </div>
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#6c5f50]">Best</div>
            <div className="font-mono-tabular mt-0.5 text-[24px] font-bold leading-none text-[#a87518]">
              {hud.bestCourseTotal ?? '—'}
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-[13.5px]">
            <thead>
              <tr className="border-b border-[#d6c9b2] text-[11px] font-bold uppercase tracking-[0.08em] text-[#6d5f4e]">
                <th className="py-2 pr-2">#</th>
                <th className="py-2 pr-2">Hole</th>
                <th className="py-2 px-2 text-right">Par</th>
                <th className="py-2 px-2 text-center">Score</th>
                <th className="py-2 pl-2 text-right">Best</th>
              </tr>
            </thead>
            <tbody>
              {COURSES.map((hole, idx) => {
                const s = hud.scores[idx];
                const best = hud.bestHoles[hole.number];
                const scoreColor =
                  s === null
                    ? 'text-[#8e806f]'
                    : s < hole.par
                      ? 'text-[#235c3c] font-bold'
                      : s > hole.par
                        ? 'text-[#b53e2c] font-bold'
                        : 'text-[#1f1a15] font-bold';
                return (
                  <tr
                    key={hole.number}
                    className={`border-b border-[#e8decb] last:border-b-0 ${
                      !isFinal && hud.holeIndex === idx ? 'bg-[#eef5f0]' : ''
                    }`}
                  >
                    <td className="font-mono-tabular py-2 pr-2 text-[12px] font-semibold text-[#235c3c]">
                      {String(hole.number).padStart(2, '0')}
                    </td>
                    <td className="py-2 pr-2 font-medium text-[#1f1a15]">{hole.name}</td>
                    <td className="font-mono-tabular py-2 px-2 text-right text-[#6c5f50]">{hole.par}</td>
                    <td className={`font-mono-tabular py-2 px-2 text-center ${scoreColor}`}>
                      {s ?? '—'}
                    </td>
                    <td className="font-mono-tabular py-2 pl-2 text-right text-[#6c5f50]">
                      {best ?? '—'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-end gap-3">
          {!isFinal && onClose && (
            <button
              type="button"
              onClick={onClose}
              className="cursor-pointer rounded-lg border border-[#d6c9b2] bg-[#faf6ee] px-4 py-2 text-[13.5px] font-semibold text-[#2a231c] transition-colors hover:bg-[#efe7d8]"
            >
              Close
            </button>
          )}
          {isFinal && onTitle && (
            <button
              type="button"
              onClick={onTitle}
              className="cursor-pointer rounded-lg border border-[#d6c9b2] bg-[#faf6ee] px-4 py-2 text-[13.5px] font-semibold text-[#2a231c] transition-colors hover:bg-[#efe7d8]"
            >
              Title Screen
            </button>
          )}
          <button
            type="button"
            data-start={isFinal ? 'true' : undefined}
            onClick={onPlayAgain}
            className="cursor-pointer rounded-lg bg-[#245c3c] px-5 py-2 text-[13.5px] font-semibold text-[#faf6ef] transition-colors hover:bg-[#1c4a30]"
          >
            {isFinal ? 'Play Again' : 'New Round'}
          </button>
        </div>
      </div>
    </div>
  );
}
