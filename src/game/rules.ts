import type { CourseProgress, HoleDef } from './types';

export const STORAGE_KEY = 'tabletop_links_progress_v1';

export interface ScoreLabelInfo {
  label: string;
  tone: 'gold' | 'emerald' | 'coral' | 'slate';
  isCelebration: boolean;
  isHoleInOne: boolean;
}

/**
 * Human-readable golf scoring term for a completed hole.
 */
export function getScoreLabel(strokes: number, par: number): ScoreLabelInfo {
  if (strokes <= 1) {
    return {
      label: 'Hole in One!',
      tone: 'gold',
      isCelebration: true,
      isHoleInOne: true,
    };
  }
  const diff = strokes - par;
  if (diff <= -3) {
    return {
      label: 'Albatross',
      tone: 'gold',
      isCelebration: true,
      isHoleInOne: false,
    };
  }
  if (diff === -2) {
    return {
      label: 'Eagle',
      tone: 'gold',
      isCelebration: true,
      isHoleInOne: false,
    };
  }
  if (diff === -1) {
    return {
      label: 'Birdie',
      tone: 'emerald',
      isCelebration: true,
      isHoleInOne: false,
    };
  }
  if (diff === 0) {
    return {
      label: 'Par',
      tone: 'slate',
      isCelebration: false,
      isHoleInOne: false,
    };
  }
  if (diff === 1) {
    return {
      label: 'Bogey',
      tone: 'coral',
      isCelebration: false,
      isHoleInOne: false,
    };
  }
  if (diff === 2) {
    return {
      label: 'Double Bogey',
      tone: 'coral',
      isCelebration: false,
      isHoleInOne: false,
    };
  }
  return {
    label: `+${diff}`,
    tone: 'coral',
    isCelebration: false,
    isHoleInOne: false,
  };
}

/**
 * Formats a stroke delta relative to par (e.g. "-3", "E", "+2").
 */
export function formatParDelta(strokes: number, par: number): string {
  const diff = strokes - par;
  if (diff === 0) return 'E';
  return diff > 0 ? `+${diff}` : `${diff}`;
}

/**
 * Sums total strokes and total par for holes that have been completed.
 */
export function computeScoreTotals(
  scores: (number | null)[],
  holes: Pick<HoleDef, 'par'>[]
): {
  totalStrokes: number;
  totalParCompleted: number;
  completedCount: number;
  totalCoursePar: number;
  isAllComplete: boolean;
} {
  let totalStrokes = 0;
  let totalParCompleted = 0;
  let completedCount = 0;
  let totalCoursePar = 0;

  for (let i = 0; i < holes.length; i++) {
    totalCoursePar += holes[i].par;
    const s = scores[i];
    if (s !== null && s !== undefined && s > 0) {
      totalStrokes += s;
      totalParCompleted += holes[i].par;
      completedCount++;
    }
  }

  return {
    totalStrokes,
    totalParCompleted,
    completedCount,
    totalCoursePar,
    isAllComplete: completedCount === holes.length && holes.length > 0,
  };
}

/**
 * Updates best-score record safely without mutating the input.
 */
export function applyHoleRecord(
  prev: CourseProgress,
  holeNumber: number,
  strokes: number
): CourseProgress {
  const existing = prev.bestHoles[holeNumber];
  const bestHoles = {
    ...prev.bestHoles,
    [holeNumber]: existing === undefined ? strokes : Math.min(existing, strokes),
  };
  return {
    bestCourseTotal: prev.bestCourseTotal,
    bestHoles,
  };
}

export function applyCourseRecord(
  prev: CourseProgress,
  totalStrokes: number
): { progress: CourseProgress; isNewBest: boolean } {
  const isNewBest =
    prev.bestCourseTotal === null || totalStrokes < prev.bestCourseTotal;
  return {
    progress: {
      bestCourseTotal: isNewBest ? totalStrokes : prev.bestCourseTotal,
      bestHoles: { ...prev.bestHoles },
    },
    isNewBest,
  };
}

export function loadProgress(): CourseProgress {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return { bestCourseTotal: null, bestHoles: {} };
    }
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { bestCourseTotal: null, bestHoles: {} };
    const parsed = JSON.parse(raw) as Partial<CourseProgress>;
    return {
      bestCourseTotal:
        typeof parsed.bestCourseTotal === 'number' &&
        Number.isFinite(parsed.bestCourseTotal)
          ? parsed.bestCourseTotal
          : null,
      bestHoles:
        parsed.bestHoles && typeof parsed.bestHoles === 'object'
          ? parsed.bestHoles
          : {},
    };
  } catch {
    return { bestCourseTotal: null, bestHoles: {} };
  }
}

export function saveProgress(progress: CourseProgress): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota or sandbox errors
  }
}
