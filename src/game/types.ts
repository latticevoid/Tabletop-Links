export type GamePhase =
  | 'title'
  | 'playing'
  | 'hole_complete'
  | 'paused'
  | 'course_complete';

export type CameraMode = 'follow' | 'overview' | 'low';

export type CourseTheme =
  | 'meadow'
  | 'windmill'
  | 'terrace'
  | 'pinball'
  | 'harbor'
  | 'canyon'
  | 'clockwork'
  | 'alpine'
  | 'observatory';

export interface Vec2 {
  x: number;
  z: number;
}

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

/**
 * Axis-aligned floor slab or sloped ramp.
 * For a ramp, yStart is the surface Y at zStart (or xStart depending on slopeAxis)
 * and yEnd is the surface Y at zEnd (or xEnd).
 */
export interface SurfaceDef {
  id: string;
  kind: 'turf' | 'sand' | 'wood' | 'stone' | 'boost' | 'water' | 'ramp';
  x: number; // center X
  z: number; // center Z
  width: number; // X span
  length: number; // Z span
  y: number; // flat surface Y (or base reference Y)
  // Ramp slope parameters:
  slopeAxis?: 'z' | 'x';
  yMin?: number; // surface height at negative edge (-length/2 or -width/2)
  yMax?: number; // surface height at positive edge (+length/2 or +width/2)
  // Boost strip direction (unit XZ vector) & acceleration:
  boostDirX?: number;
  boostDirZ?: number;
  boostAccel?: number;
  // Optional surface tint override
  color?: string;
}

/**
 * Oriented vertical wall / rail segment (can also be placed on elevated decks).
 */
export interface WallDef {
  x: number; // center X
  z: number; // center Z
  width: number; // local X thickness/span
  length: number; // local Z span
  height: number; // vertical height
  yBottom: number; // Y coordinate of bottom of wall
  angle?: number; // rotation around Y axis in radians
  restitution?: number; // bounce factor (default 0.72)
  style?: 'wood' | 'stone' | 'brass' | 'rubber' | 'rail' | 'terracotta';
}

/**
 * Static or oscillating cylindrical bumper.
 */
export interface BumperDef {
  id: string;
  x: number;
  z: number;
  yBottom: number;
  radius: number;
  height: number;
  restitution: number; // 0.85..1.45
  kickSpeed?: number; // extra outward impulse speed
  moveAxis?: 'x' | 'z';
  moveRange?: number; // half-amplitude of sine travel
  moveSpeed?: number; // radians per second
  movePhase?: number; // initial phase offset
  style?: 'brass' | 'crimson' | 'rubber' | 'wood';
}

/**
 * Rotating horizontal bar / windmill blade sweeper hazard.
 */
export interface SpinnerDef {
  id: string;
  x: number;
  z: number;
  yBottom: number;
  length: number; // total bar length
  thickness: number; // bar width
  height: number; // vertical bar height
  angularSpeed: number; // rad/s
  phase?: number;
  arms?: 1 | 2; // 1 = full bar through center, 2 = cross (+)
  style?: 'brass' | 'wood' | 'crimson';
  /** If true, renders as a decorative windmill gate arch sweeping across the fairway */
  isWindmill?: boolean;
  /** Periodic gate window height: when blade angle is near open, ball slips right through */
  gateMode?: boolean;
}

/**
 * Sliding rectangular gate/block oscillating linearly.
 */
export interface MovingGateDef {
  id: string;
  x: number;
  z: number;
  yBottom: number;
  width: number;
  length: number;
  height: number;
  moveAxis: 'x' | 'z';
  moveRange: number;
  moveSpeed: number;
  movePhase?: number;
  restitution?: number;
  style?: 'wood' | 'brass' | 'terracotta';
}

export interface PropDef {
  kind:
    | 'cypress'
    | 'oak'
    | 'pine'
    | 'windmill_tower'
    | 'birdhouse'
    | 'lantern'
    | 'bench'
    | 'cactus'
    | 'mesa_arch'
    | 'cabin'
    | 'observatory'
    | 'bollard'
    | 'hedge'
    | 'rock'
    | 'lilypad'
    | 'lighthouse'
    | 'flag_arch';
  x: number;
  y: number;
  z: number;
  scale?: number;
  rotY?: number;
  color?: string;
}

export interface HoleDef {
  index: number; // 0..8
  number: number; // 1..9
  name: string;
  par: number;
  theme: CourseTheme;
  tee: Vec3;
  cup: Vec3;
  plinthWidth: number;
  plinthLength: number;
  plinthBottomY: number;
  plinthTopY: number;
  plinthColor: string;
  turfColorA: string;
  turfColorB: string;
  trimColor: string;
  accentColor: string;
  skyTint: string;
  surfaces: SurfaceDef[];
  walls: WallDef[];
  bumpers: BumperDef[];
  spinners: SpinnerDef[];
  gates: MovingGateDef[];
  props: PropDef[];
}

export interface BallState {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  safeX: number;
  safeY: number;
  safeZ: number;
  grounded: boolean;
  inWater: boolean;
  inCup: boolean;
  cupTimer: number;
  restTimer: number;
  spinX: number;
  spinZ: number;
  lastSurfaceKind: SurfaceDef['kind'];
}

export type PhysicsEventType =
  | 'wall'
  | 'bumper'
  | 'spinner'
  | 'gate'
  | 'water'
  | 'boost'
  | 'cup_rim'
  | 'cup_sink';

export interface PhysicsEvent {
  type: PhysicsEventType;
  x: number;
  y: number;
  z: number;
  intensity: number; // 0..1
}

export interface DynamicBumperPose {
  id: string;
  x: number;
  z: number;
  radius: number;
}

export interface DynamicSpinnerPose {
  id: string;
  angle: number;
}

export interface DynamicGatePose {
  id: string;
  x: number;
  z: number;
}

export interface HoleScoreRecord {
  holeNumber: number;
  par: number;
  strokes: number | null;
}

export interface CourseProgress {
  bestCourseTotal: number | null;
  bestHoles: Record<number, number>; // holeNumber (1..9) -> best strokes
}

export interface HudSnapshot {
  phase: GamePhase;
  holeIndex: number; // 0..8
  holeNumber: number; // 1..9
  holeName: string;
  par: number;
  strokes: number;
  totalStrokes: number;
  totalParSoFar: number;
  scores: (number | null)[]; // length 9
  bestCourseTotal: number | null;
  bestHoles: Record<number, number>;
  canShoot: boolean;
  isAiming: boolean;
  muted: boolean;
  cameraMode: CameraMode;
  lastEventLabel: string | null;
  lastEventTone: 'gold' | 'emerald' | 'coral' | 'slate' | null;
  isNewBestCourse: boolean;
  lastHoleStrokes: number;
  lastHolePar: number;
}
