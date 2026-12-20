import { useEffect, useRef, useState } from 'react';
import { GameHud } from './components/GameHud';
import { HoleSelectModal, PauseModal, ScorecardModal } from './components/Modals';
import { TitleOverlay } from './components/TitleOverlay';
import { COURSES, TOTAL_HOLES } from './game/courses';
import { TabletopGolfEngine } from './game/engine';
import { computeScoreTotals } from './game/rules';
import type { HudSnapshot } from './game/types';

const INITIAL_HUD: HudSnapshot = {
  phase: 'title',
  holeIndex: 0,
  holeNumber: 1,
  holeName: COURSES[0].name,
  par: COURSES[0].par,
  strokes: 0,
  totalStrokes: 0,
  totalParSoFar: 0,
  scores: new Array(TOTAL_HOLES).fill(null),
  bestCourseTotal: null,
  bestHoles: {},
  canShoot: true,
  isAiming: false,
  muted: false,
  cameraMode: 'follow',
  lastEventLabel: null,
  lastEventTone: null,
  isNewBestCourse: false,
  lastHoleStrokes: 0,
  lastHolePar: COURSES[0].par,
};

const TOTAL_COURSE_PAR = computeScoreTotals([], COURSES).totalCoursePar;

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<TabletopGolfEngine | null>(null);
  const powerBarContainerRef = useRef<HTMLDivElement | null>(null);
  const powerBarFillRef = useRef<HTMLDivElement | null>(null);
  const powerTextRef = useRef<HTMLSpanElement | null>(null);

  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [showHoleSelect, setShowHoleSelect] = useState(false);
  const [showScorecard, setShowScorecard] = useState(false);

  // Keep latest modal state accessible inside keyboard listener without tearing down canvas
  const stateRef = useRef({ phase: hud.phase, showHoleSelect, showScorecard });
  stateRef.current = { phase: hud.phase, showHoleSelect, showScorecard };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const engine = new TabletopGolfEngine(container, {
      onHudChange: (snapshot) => {
        setHud(snapshot);
      },
      onPowerRefUpdate: (visible, power01) => {
        const box = powerBarContainerRef.current;
        const fill = powerBarFillRef.current;
        const text = powerTextRef.current;
        if (!box || !fill || !text) return;
        const pct = Math.round(Math.max(0, Math.min(1, power01)) * 100);
        box.style.opacity = visible ? '1' : '0';
        box.style.transform = visible ? 'translateY(0)' : 'translateY(8px)';
        fill.style.width = `${pct}%`;
        if (power01 < 0.45) fill.style.backgroundColor = '#2c6943';
        else if (power01 < 0.78) fill.style.backgroundColor = '#c9932e';
        else fill.style.backgroundColor = '#c44632';
        text.textContent = `${pct}%`;
      },
    });
    engineRef.current = engine;

    const handleGlobalKey = (e: KeyboardEvent) => {
      const { phase, showHoleSelect: hs, showScorecard: sc } = stateRef.current;

      if (e.code === 'Escape') {
        if (hs) {
          setShowHoleSelect(false);
          return;
        }
        if (sc) {
          setShowScorecard(false);
          return;
        }
        if (phase === 'playing' || phase === 'paused') {
          engine.togglePause();
        }
        return;
      }

      if (phase === 'title' && (e.code === 'Enter' || e.code === 'Space') && !hs) {
        e.preventDefault();
        engine.startCourse();
        return;
      }

      if (phase === 'hole_complete' && (e.code === 'Enter' || e.code === 'Space')) {
        e.preventDefault();
        engine.nextHole();
        return;
      }

      if (phase === 'course_complete' && (e.code === 'Enter' || e.code === 'Space')) {
        e.preventDefault();
        engine.startCourse();
        return;
      }

      if (e.code === 'KeyP' && (phase === 'playing' || phase === 'paused') && !hs && !sc) {
        engine.togglePause();
      } else if (e.code === 'KeyR' && (phase === 'playing' || phase === 'hole_complete' || phase === 'paused')) {
        engine.resetBallManual();
      } else if (e.code === 'KeyM') {
        engine.toggleMute();
      }
    };

    window.addEventListener('keydown', handleGlobalKey);

    return () => {
      window.removeEventListener('keydown', handleGlobalKey);
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-[#efe6d5]">
      {/* Isolated WebGL mount container — React HUD updates never tear down the canvas */}
      <div ref={mountRef} className="absolute inset-0 z-0 h-full w-full" />

      {hud.phase === 'title' && (
        <TitleOverlay
          bestCourseTotal={hud.bestCourseTotal}
          totalCoursePar={TOTAL_COURSE_PAR}
          onStart={() => {
            setShowHoleSelect(false);
            setShowScorecard(false);
            engineRef.current?.startCourse();
          }}
          onOpenHoles={() => setShowHoleSelect(true)}
        />
      )}

      {(hud.phase === 'playing' || hud.phase === 'hole_complete') && (
        <GameHud
          hud={hud}
          powerBarContainerRef={powerBarContainerRef}
          powerBarFillRef={powerBarFillRef}
          powerTextRef={powerTextRef}
          onOpenHoles={() => setShowHoleSelect(true)}
          onOpenScorecard={() => setShowScorecard(true)}
          onRestart={() => engineRef.current?.restartHole()}
          onCycleCamera={() => engineRef.current?.cycleCameraMode()}
          onToggleMute={() => engineRef.current?.toggleMute()}
          onTogglePause={() => engineRef.current?.togglePause()}
          onNextHole={() => engineRef.current?.nextHole()}
        />
      )}

      {showHoleSelect && (
        <HoleSelectModal
          hud={hud}
          onSelectHole={(idx) => {
            setShowHoleSelect(false);
            setShowScorecard(false);
            engineRef.current?.selectHole(idx);
          }}
          onClose={() => setShowHoleSelect(false)}
        />
      )}

      {hud.phase === 'paused' && !showHoleSelect && !showScorecard && (
        <PauseModal
          hud={hud}
          onResume={() => engineRef.current?.resumeGame()}
          onRestart={() => {
            setShowHoleSelect(false);
            engineRef.current?.restartHole();
          }}
          onOpenHoles={() => setShowHoleSelect(true)}
          onOpenScorecard={() => setShowScorecard(true)}
          onTitle={() => {
            setShowHoleSelect(false);
            setShowScorecard(false);
            engineRef.current?.returnToTitle();
          }}
        />
      )}

      {showScorecard && hud.phase !== 'course_complete' && (
        <ScorecardModal
          hud={hud}
          isFinal={false}
          onClose={() => setShowScorecard(false)}
          onPlayAgain={() => {
            setShowScorecard(false);
            engineRef.current?.startCourse();
          }}
        />
      )}

      {hud.phase === 'course_complete' && (
        <ScorecardModal
          hud={hud}
          isFinal={true}
          onPlayAgain={() => {
            setShowScorecard(false);
            engineRef.current?.startCourse();
          }}
          onTitle={() => {
            setShowScorecard(false);
            engineRef.current?.returnToTitle();
          }}
        />
      )}
    </main>
  );
}
