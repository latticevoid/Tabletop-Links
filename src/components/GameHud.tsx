import type { RefObject } from 'react';
import { formatParDelta } from '../game/rules';
import { TOTAL_HOLES } from '../game/courses';
import type { HudSnapshot } from '../game/types';

interface GameHudProps {
  hud: HudSnapshot;
  powerBarContainerRef: RefObject<HTMLDivElement | null>;
  powerBarFillRef: RefObject<HTMLDivElement | null>;
  powerTextRef: RefObject<HTMLSpanElement | null>;
  onOpenHoles: () => void;
  onOpenScorecard: () => void;
  onRestart: () => void;
  onCycleCamera: () => void;
  onToggleMute: () => void;
  onTogglePause: () => void;
  onNextHole: () => void;
}

export function GameHud({
  hud,
  powerBarContainerRef,
  powerBarFillRef,
  powerTextRef,
  onOpenHoles,
  onOpenScorecard,
  onRestart,
  onCycleCamera,
  onToggleMute,
  onTogglePause,
  onNextHole,
}: GameHudProps) {
  const holeNumPadded = String(hud.holeNumber).padStart(2, '0');
  const totalHolesPadded = String(TOTAL_HOLES).padStart(2, '0');
  const totalDelta = formatParDelta(hud.totalStrokes, hud.totalParSoFar);
  const cameraLabel =
    hud.cameraMode === 'follow'
      ? 'Follow'
      : hud.cameraMode === 'overview'
        ? 'Top'
        : 'Low';

  const toneColor =
    hud.lastEventTone === 'gold'
      ? 'text-[#a87518]'
      : hud.lastEventTone === 'emerald'
        ? 'text-[#235c3c]'
        : hud.lastEventTone === 'coral'
          ? 'text-[#b53e2c]'
          : 'text-[#241e18]';

  const cardBtnBase =
    'flex h-9 cursor-pointer items-center justify-center rounded-xl border border-[#dcd0ba] bg-[#f8f3e9] text-[#28211a] shadow-[0_2px_8px_rgba(36,26,16,0.12)] transition-colors hover:bg-[#efe7d8] shrink-0 whitespace-nowrap';

  return (
    <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between p-3.5 sm:p-5">
      {/* Top Perimeter */}
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-start sm:justify-between">
        {/* Top-Left: Soft Cream Hole & Score Card */}
        <div className="pointer-events-auto self-start rounded-xl border border-[#dcd0ba] bg-[#f8f3e9] px-3.5 py-2 shadow-[0_3px_12px_rgba(36,26,16,0.12)]">
          <div className="flex items-baseline gap-2">
            <span className="font-mono-tabular whitespace-nowrap shrink-0 text-[12px] font-semibold text-[#235c3c]">
              {holeNumPadded} / {totalHolesPadded}
            </span>
            <span className="font-display truncate text-[18px] font-bold leading-tight text-[#1f1a15] sm:text-[20px]">
              {hud.holeName}
            </span>
          </div>
          <div className="mt-1 flex items-center gap-3 text-[12.5px] font-medium text-[#6c5f50]">
            <span className="whitespace-nowrap">
              Par <strong className="font-mono-tabular ml-0.5 text-[14px] font-bold text-[#221c16]">{hud.par}</strong>
            </span>
            <span className="h-3.5 w-[1px] bg-[#d6c9b2]" />
            <span className="whitespace-nowrap">
              Strokes{' '}
              <strong
                data-testid="hud-strokes"
                className="font-mono-tabular ml-0.5 text-[14px] font-bold text-[#b84330]"
              >
                {hud.strokes}
              </strong>
            </span>
            <span className="h-3.5 w-[1px] bg-[#d6c9b2]" />
            <span className="whitespace-nowrap">
              Total{' '}
              <strong className="font-mono-tabular ml-0.5 text-[14px] font-bold text-[#221c16]">
                {hud.totalParSoFar > 0 ? `${hud.totalStrokes} (${totalDelta})` : hud.strokes}
              </strong>
            </span>
          </div>
        </div>

        {/* Top-Right: Separate Soft Cream Floating Control Cards */}
        <div className="pointer-events-auto flex flex-wrap items-center gap-2">
          <button
            type="button"
            tabIndex={-1}
            title="Course Directory"
            aria-label="Select hole"
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenHoles();
            }}
            className={`${cardBtnBase} gap-1.5 px-2.5 text-[12.5px] font-semibold sm:px-3`}
          >
            <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2.1">
              <rect x="4" y="4" width="6" height="6" rx="1" />
              <rect x="14" y="4" width="6" height="6" rx="1" />
              <rect x="4" y="14" width="6" height="6" rx="1" />
              <rect x="14" y="14" width="6" height="6" rx="1" />
            </svg>
            <span className="hidden sm:inline">Holes</span>
          </button>

          <button
            type="button"
            tabIndex={-1}
            title="Scorecard"
            aria-label="View scorecard"
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenScorecard();
            }}
            className={`${cardBtnBase} w-9`}
          >
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2">
              <rect x="4" y="4" width="16" height="16" rx="2" />
              <line x1="4" y1="9" x2="20" y2="9" />
              <line x1="10" y1="9" x2="10" y2="20" />
              <line x1="15" y1="9" x2="15" y2="20" />
            </svg>
          </button>

          <button
            type="button"
            tabIndex={-1}
            title={`Camera: ${cameraLabel} (C)`}
            aria-label={`Switch camera view, currently ${cameraLabel}`}
            onClick={(e) => {
              e.currentTarget.blur();
              onCycleCamera();
            }}
            className={`${cardBtnBase} gap-1.5 px-2.5 text-[12.5px] font-semibold sm:px-3`}
          >
            <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
              <circle cx="12" cy="13" r="3.5" />
            </svg>
            <span className="hidden sm:inline">{cameraLabel}</span>
          </button>

          <button
            type="button"
            tabIndex={-1}
            title="Restart Hole (R)"
            aria-label="Restart hole"
            onClick={(e) => {
              e.currentTarget.blur();
              onRestart();
            }}
            className={`${cardBtnBase} w-9`}
          >
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
              <polyline points="3 3 3 8 8 8" />
            </svg>
          </button>

          <button
            type="button"
            tabIndex={-1}
            title={hud.muted ? 'Unmute (M)' : 'Mute (M)'}
            aria-label={hud.muted ? 'Unmute audio' : 'Mute audio'}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleMute();
            }}
            className={`${cardBtnBase} w-9`}
          >
            {hud.muted ? (
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                <line x1="22" y1="9" x2="16" y2="15" />
                <line x1="16" y1="9" x2="22" y2="15" />
              </svg>
            ) : (
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                <path d="M15.5 8.5a5 5 0 0 1 0 7" />
                <path d="M19 5a9.5 9.5 0 0 1 0 14" />
              </svg>
            )}
          </button>

          <button
            type="button"
            tabIndex={-1}
            title="Pause (Esc / P)"
            aria-label="Pause game"
            onClick={(e) => {
              e.currentTarget.blur();
              onTogglePause();
            }}
            className={`${cardBtnBase} w-9`}
          >
            <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="currentColor">
              <rect x="5" y="4" width="4.5" height="16" rx="1" />
              <rect x="14.5" y="4" width="4.5" height="16" rx="1" />
            </svg>
          </button>
        </div>
      </div>

      {/* Center Hole Complete Card */}
      {hud.phase === 'hole_complete' && (
        <div className="pointer-events-auto mx-auto mb-2 w-full max-w-[330px] rounded-2xl border border-[#dcd0ba] bg-[#f8f3e9] p-6 text-center shadow-[0_12px_32px_rgba(32,24,14,0.22)]">
          <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#6d5f4e]">
            Hole {holeNumPadded} · Par {hud.lastHolePar}
          </div>
          <div className={`font-display mt-1 text-[34px] font-bold leading-tight ${toneColor}`}>
            {hud.lastEventLabel ?? 'Sunk!'}
          </div>
          <div className="mt-1.5 text-[14px] font-semibold text-[#4c4034]">
            {hud.lastHoleStrokes} {hud.lastHoleStrokes === 1 ? 'stroke' : 'strokes'}
          </div>
          <div className="mt-5 flex items-center justify-center gap-3">
            <button
              type="button"
              data-testid="next-hole-btn"
              onClick={(e) => {
                e.currentTarget.blur();
                onNextHole();
              }}
              className="cursor-pointer whitespace-nowrap rounded-lg bg-[#245c3c] px-5 py-2.5 text-[13.5px] font-semibold text-[#faf6ef] shadow-[0_2px_8px_rgba(32,48,36,0.22)] transition-colors hover:bg-[#1c4a30]"
            >
              {hud.holeNumber < TOTAL_HOLES ? `Next Hole (${hud.holeNumber + 1})` : 'View Scorecard'}
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                onRestart();
              }}
              className="cursor-pointer whitespace-nowrap rounded-lg border border-[#d6c9b2] bg-[#efe7d8] px-4 py-2.5 text-[13.5px] font-semibold text-[#2b231b] transition-colors hover:bg-[#e5dac6]"
            >
              Replay
            </button>
          </div>
        </div>
      )}

      {/* Bottom Row: Soft Rounded Cream Power Meter + Aim Helper */}
      <div className="flex flex-col items-center gap-2">
        <div
          ref={powerBarContainerRef}
          className="flex w-64 items-center gap-3 rounded-xl border border-[#dcd0ba] bg-[#f8f3e9] px-3.5 py-2.5 shadow-[0_4px_14px_rgba(36,26,16,0.16)]"
          style={{ opacity: 0, transform: 'translateY(8px)', transition: 'opacity 110ms ease, transform 110ms ease' }}
        >
          <span className="text-[11px] font-bold tracking-[0.08em] text-[#5e5143]">POWER</span>
          <div className="relative h-2.5 flex-1 overflow-hidden rounded-full bg-[#e6dcc9]">
            <div
              ref={powerBarFillRef}
              className="h-full origin-left rounded-full bg-[#245c3c]"
              style={{ width: '0%' }}
            />
          </div>
          <span
            ref={powerTextRef}
            className="font-mono-tabular w-9 text-right text-[12px] font-bold text-[#1f1a15]"
          >
            0%
          </span>
        </div>

        {hud.phase === 'playing' && hud.lastEventLabel && hud.strokes > 0 && hud.lastEventLabel.includes('Water') && (
          <div className="rounded-lg border border-[#e2b4ab] bg-[#f8f3e9] px-3 py-1 text-[12px] font-semibold text-[#b23b29] shadow-[0_2px_8px_rgba(36,26,16,0.12)]">
            {hud.lastEventLabel}
          </div>
        )}

        {hud.phase === 'playing' && hud.strokes === 0 && (
          <div className="rounded-lg border border-[#dcd0ba] bg-[#f8f3e9]/95 px-3.5 py-1 text-[12px] font-medium text-[#4e4337] shadow-[0_2px_8px_rgba(36,26,16,0.1)]">
            Pull back anywhere on the course to aim &amp; putt
          </div>
        )}
      </div>

      <a
        href="https://instagram.com/latticevoid"
        target="_blank"
        rel="noopener noreferrer"
        className="pointer-events-auto hidden items-center rounded-lg border border-[#dcd0ba] bg-[#f8f3e9]/95 px-3 py-1 text-[11.5px] font-semibold text-[#235c3c] shadow-[0_2px_8px_rgba(36,26,16,0.1)] transition-colors hover:bg-[#efe7d8] hover:text-[#1c4a30] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#245c3c] sm:fixed sm:bottom-5 sm:left-5 sm:inline-flex"
      >
        @latticevoid
      </a>
    </div>
  );
}
