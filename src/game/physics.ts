import { BALL_RADIUS, CUP_RADIUS } from './courses';
import type {
  BallState,
  BumperDef,
  DynamicBumperPose,
  DynamicGatePose,
  DynamicSpinnerPose,
  HoleDef,
  MovingGateDef,
  PhysicsEvent,
  SpinnerDef,
  SurfaceDef,
  Vec2,
  WallDef,
} from './types';

export const GRAVITY = 20.0;
export const MAX_SHOT_SPEED = 16.5;
export const MIN_SHOT_SPEED = 1.1;
export const TURF_DRAG = 1.65; // deceleration factor on turf (units/s^2 + linear blend)
export const TURF_LINEAR_DAMP = 0.62;
export const WOOD_LINEAR_DAMP = 0.45;
export const STONE_LINEAR_DAMP = 0.5;
export const SAND_LINEAR_DAMP = 3.2;
export const SAND_DECEL = 5.5;
export const REST_SPEED = 0.14;
export const REST_TIME_REQUIRED = 0.34;
export const CUP_CAPTURE_MAX_SPEED = 8.4;

export function createBallAtTee(hole: HoleDef): BallState {
  const y = hole.tee.y + BALL_RADIUS;
  return {
    x: hole.tee.x,
    y,
    z: hole.tee.z,
    vx: 0,
    vy: 0,
    vz: 0,
    safeX: hole.tee.x,
    safeY: y,
    safeZ: hole.tee.z,
    grounded: true,
    inWater: false,
    inCup: false,
    cupTimer: 0,
    restTimer: 0,
    spinX: 0,
    spinZ: 0,
    lastSurfaceKind: 'turf',
  };
}

export function isBallAtRest(ball: BallState): boolean {
  if (ball.inCup || ball.inWater) return false;
  const speedSq = ball.vx * ball.vx + ball.vz * ball.vz;
  return ball.grounded && speedSq < REST_SPEED * REST_SPEED && ball.restTimer >= REST_TIME_REQUIRED * 0.65;
}

export function launchBall(
  ball: BallState,
  dirX: number,
  dirZ: number,
  power01: number
): boolean {
  const len = Math.hypot(dirX, dirZ);
  if (len < 1e-4) return false;
  const clampedPower = Math.max(0.05, Math.min(1, power01));
  const speed = MIN_SHOT_SPEED + (MAX_SHOT_SPEED - MIN_SHOT_SPEED) * clampedPower;
  ball.vx = (dirX / len) * speed;
  ball.vz = (dirZ / len) * speed;
  ball.vy = 0;
  ball.safeX = ball.x;
  ball.safeY = ball.y;
  ball.safeZ = ball.z;
  ball.restTimer = 0;
  ball.inWater = false;
  return true;
}

export function getBumperPose(
  b: BumperDef,
  time: number
): { x: number; z: number; vx: number; vz: number } {
  if (!b.moveAxis || !b.moveRange || !b.moveSpeed) {
    return { x: b.x, z: b.z, vx: 0, vz: 0 };
  }
  const arg = time * b.moveSpeed + (b.movePhase ?? 0);
  const offset = Math.sin(arg) * b.moveRange;
  const vel = Math.cos(arg) * b.moveRange * b.moveSpeed;
  if (b.moveAxis === 'x') {
    return { x: b.x + offset, z: b.z, vx: vel, vz: 0 };
  }
  return { x: b.x, z: b.z + offset, vx: 0, vz: vel };
}

export function getGatePose(
  g: MovingGateDef,
  time: number
): { x: number; z: number; vx: number; vz: number } {
  const arg = time * g.moveSpeed + (g.movePhase ?? 0);
  const offset = Math.sin(arg) * g.moveRange;
  const vel = Math.cos(arg) * g.moveRange * g.moveSpeed;
  if (g.moveAxis === 'x') {
    return { x: g.x + offset, z: g.z, vx: vel, vz: 0 };
  }
  return { x: g.x, z: g.z + offset, vx: 0, vz: vel };
}

export function getSpinnerAngle(sp: SpinnerDef, time: number): number {
  return (sp.phase ?? 0) + time * sp.angularSpeed;
}

export interface DynamicWorldSnapshot {
  bumpers: DynamicBumperPose[];
  spinners: DynamicSpinnerPose[];
  gates: DynamicGatePose[];
}

export function sampleDynamicWorld(hole: HoleDef, time: number): DynamicWorldSnapshot {
  return {
    bumpers: hole.bumpers.map((b) => {
      const p = getBumperPose(b, time);
      return { id: b.id, x: p.x, z: p.z, radius: b.radius };
    }),
    spinners: hole.spinners.map((s) => ({
      id: s.id,
      angle: getSpinnerAngle(s, time),
    })),
    gates: hole.gates.map((g) => {
      const p = getGatePose(g, time);
      return { id: g.id, x: p.x, z: p.z };
    }),
  };
}

export interface SurfaceSample {
  found: boolean;
  isWater: boolean;
  height: number;
  nx: number;
  ny: number;
  nz: number;
  kind: SurfaceDef['kind'];
  boostDirX: number;
  boostDirZ: number;
  boostAccel: number;
}

const EDGE_EPS = 0.04;
const STEP_UP_MAX = 0.32;

export function sampleSurface(
  hole: HoleDef,
  x: number,
  z: number,
  ballBottomY: number
): SurfaceSample {
  let bestFound = false;
  let bestHeight = -Infinity;
  let bestNx = 0;
  let bestNy = 1;
  let bestNz = 0;
  let bestKind: SurfaceDef['kind'] = 'turf';
  let boostDirX = 0;
  let boostDirZ = 0;
  let boostAccel = 0;
  let overWater = false;
  let waterY = -0.3;

  for (let i = 0; i < hole.surfaces.length; i++) {
    const s = hole.surfaces[i];
    const halfW = s.width / 2 + EDGE_EPS;
    const halfL = s.length / 2 + EDGE_EPS;
    if (x < s.x - halfW || x > s.x + halfW || z < s.z - halfL || z > s.z + halfL) {
      continue;
    }

    if (s.kind === 'water') {
      overWater = true;
      waterY = Math.max(waterY, s.y);
      continue;
    }

    let h = s.y;
    let nx = 0;
    let ny = 1;
    let nz = 0;

    if (s.kind === 'ramp' && s.yMin !== undefined && s.yMax !== undefined) {
      if (s.slopeAxis === 'x') {
        const t = Math.max(0, Math.min(1, (x - (s.x - s.width / 2)) / s.width));
        h = s.yMin + (s.yMax - s.yMin) * t;
        const slope = (s.yMax - s.yMin) / s.width;
        const inv = 1 / Math.hypot(slope, 1);
        nx = -slope * inv;
        ny = inv;
      } else {
        const t = Math.max(0, Math.min(1, (z - (s.z - s.length / 2)) / s.length));
        h = s.yMin + (s.yMax - s.yMin) * t;
        const slope = (s.yMax - s.yMin) / s.length;
        const inv = 1 / Math.hypot(slope, 1);
        nz = -slope * inv;
        ny = inv;
      }
    }

    // Ignore elevated surfaces far above the ball
    if (h > ballBottomY + STEP_UP_MAX) continue;

    if (!bestFound || h > bestHeight + 1e-4) {
      bestFound = true;
      bestHeight = h;
      bestNx = nx;
      bestNy = ny;
      bestNz = nz;
      bestKind = s.kind;
      boostDirX = s.boostDirX ?? 0;
      boostDirZ = s.boostDirZ ?? 0;
      boostAccel = s.boostAccel ?? 0;
    }
  }

  if (bestFound) {
    return {
      found: true,
      isWater: false,
      height: bestHeight,
      nx: bestNx,
      ny: bestNy,
      nz: bestNz,
      kind: bestKind,
      boostDirX,
      boostDirZ,
      boostAccel,
    };
  }

  if (overWater) {
    return {
      found: false,
      isWater: true,
      height: waterY,
      nx: 0,
      ny: 1,
      nz: 0,
      kind: 'water',
      boostDirX: 0,
      boostDirZ: 0,
      boostAccel: 0,
    };
  }

  return {
    found: false,
    isWater: false,
    height: -1.5,
    nx: 0,
    ny: 1,
    nz: 0,
    kind: 'turf',
    boostDirX: 0,
    boostDirZ: 0,
    boostAccel: 0,
  };
}

/**
 * Resolves ball-vs-oriented-box collision in the XZ plane with vertical overlap check.
 */
function collideOrientedBox(
  ball: BallState,
  cx: number,
  cz: number,
  width: number,
  length: number,
  yBottom: number,
  height: number,
  angle: number,
  restitution: number,
  obsVx = 0,
  obsVz = 0
): number {
  if (ball.y + BALL_RADIUS <= yBottom || ball.y - BALL_RADIUS >= yBottom + height) {
    return 0;
  }

  const cos = Math.cos(-angle);
  const sin = Math.sin(-angle);
  const dx = ball.x - cx;
  const dz = ball.z - cz;
  // Local coordinates in box frame
  const lx = dx * cos - dz * sin;
  const lz = dx * sin + dz * cos;

  const halfW = width * 0.5;
  const halfL = length * 0.5;

  const clampedX = Math.max(-halfW, Math.min(halfW, lx));
  const clampedZ = Math.max(-halfL, Math.min(halfL, lz));

  let diffX = lx - clampedX;
  let diffZ = lz - clampedZ;
  let distSq = diffX * diffX + diffZ * diffZ;

  if (distSq >= BALL_RADIUS * BALL_RADIUS) return 0;

  let nxLocal = 0;
  let nzLocal = 0;
  let pen = 0;

  if (distSq > 1e-8) {
    const dist = Math.sqrt(distSq);
    nxLocal = diffX / dist;
    nzLocal = diffZ / dist;
    pen = BALL_RADIUS - dist;
  } else {
    // Ball center is inside the box; push out along minimum penetration axis
    const overlapX = halfW - Math.abs(lx);
    const overlapZ = halfL - Math.abs(lz);
    if (overlapX < overlapZ) {
      nxLocal = lx >= 0 ? 1 : -1;
      pen = overlapX + BALL_RADIUS;
    } else {
      nzLocal = lz >= 0 ? 1 : -1;
      pen = overlapZ + BALL_RADIUS;
    }
  }

  // Rotate normal back to world coordinates
  const wCos = Math.cos(angle);
  const wSin = Math.sin(angle);
  const nx = nxLocal * wCos - nzLocal * wSin;
  const nz = nxLocal * wSin + nzLocal * wCos;

  ball.x += nx * pen;
  ball.z += nz * pen;

  const relVx = ball.vx - obsVx;
  const relVz = ball.vz - obsVz;
  const vn = relVx * nx + relVz * nz;
  if (vn >= 0) return 0;

  const impulse = -(1 + restitution) * vn;
  ball.vx += nx * impulse;
  ball.vz += nz * impulse;

  // Add slight push from moving obstacles
  const obsPush = obsVx * nx + obsVz * nz;
  if (obsPush > 0) {
    ball.vx += nx * obsPush * 0.25;
    ball.vz += nz * obsPush * 0.25;
  }

  return Math.min(1, Math.abs(vn) / 10);
}

/**
 * Resolves ball-vs-windmill blade sweeping vertically across the arch opening in XY plane.
 * Only blocks the ball when a blade segment passes near floor Y.
 */
function collideWindmillBlade(
  ball: BallState,
  sp: SpinnerDef,
  time: number
): number {
  const angle = getSpinnerAngle(sp, time);
  const gateHalfZ = sp.thickness * 0.65;
  if (Math.abs(ball.z - sp.z) > gateHalfZ + BALL_RADIUS) return 0;

  // Windmill has 4 perpendicular sails sweeping in the XY plane around hub (x, hubY, z).
  const hubY = sp.yBottom + 1.95;
  const bladeLen = 2.02;
  const bladeHalfW = 0.24;
  let maxImpact = 0;

  for (let i = 0; i < 4; i++) {
    const a = angle + (i * Math.PI) / 2;
    const dx = Math.cos(a);
    const dy = Math.sin(a);
    // Point on blade at ball height: hubY + t * dy = ball.y
    if (Math.abs(dy) < 0.08) continue;
    const t = (ball.y - hubY) / dy;
    if (t < 0.2 || t > bladeLen) continue;
    const bx = sp.x + dx * t;
    // Check horizontal clearance
    const dist = Math.abs(ball.x - bx);
    const hitDist = bladeHalfW + BALL_RADIUS;
    if (dist < hitDist) {
      const pushZ = ball.z >= sp.z ? 1 : -1;
      const pen = gateHalfZ + BALL_RADIUS - Math.abs(ball.z - sp.z);
      ball.z += pushZ * Math.max(pen, 0.06);
      const vn = ball.vz * pushZ;
      if (vn < 0) {
        ball.vz = -ball.vz * 0.72 + pushZ * 0.6;
        maxImpact = Math.max(maxImpact, Math.min(1, Math.abs(vn) / 8 + 0.25));
      } else {
        ball.vz += pushZ * 1.4;
        maxImpact = Math.max(maxImpact, 0.35);
      }
      // Subtle lateral tap from sweeping blade motion
      ball.vx += -dy * sp.angularSpeed * 0.35;
    }
  }
  return maxImpact;
}

/**
 * Checks ball collision with a rotating horizontal spinner bar.
 */
function collideSpinner(
  ball: BallState,
  sp: SpinnerDef,
  time: number
): number {
  if (sp.isWindmill) {
    return collideWindmillBlade(ball, sp, time);
  }
  if (ball.y + BALL_RADIUS <= sp.yBottom || ball.y - BALL_RADIUS >= sp.yBottom + sp.height) {
    return 0;
  }

  const angle = getSpinnerAngle(sp, time);
  const armCount = sp.arms ?? 1;
  let maxImpact = 0;

  for (let i = 0; i < armCount; i++) {
    const a = angle + (i * Math.PI) / 2;
    const dx = ball.x - sp.x;
    const dz = ball.z - sp.z;
    const r = Math.hypot(dx, dz);
    // Tangential velocity of spinner arm at ball distance
    const tangVx = -Math.sin(a) * sp.angularSpeed * r * Math.sign(Math.cos(a) * dx + Math.sin(a) * dz || 1);
    const tangVz = Math.cos(a) * sp.angularSpeed * r * Math.sign(Math.cos(a) * dx + Math.sin(a) * dz || 1);

    const imp = collideOrientedBox(
      ball,
      sp.x,
      sp.z,
      sp.length,
      sp.thickness,
      sp.yBottom,
      sp.height,
      -a,
      0.88,
      tangVx * 0.45,
      tangVz * 0.45
    );
    if (imp > maxImpact) maxImpact = imp;
  }
  return maxImpact;
}

/**
 * Advances ball physics by dt (with internal substepping for zero tunneling).
 */
export function stepBallPhysics(
  hole: HoleDef,
  ball: BallState,
  dt: number,
  simTime: number,
  events: PhysicsEvent[]
): void {
  if (ball.inCup) {
    ball.cupTimer += dt;
    // Gently spiral/settle to cup bottom
    ball.x += (hole.cup.x - ball.x) * Math.min(1, dt * 10);
    ball.z += (hole.cup.z - ball.z) * Math.min(1, dt * 10);
    const targetY = hole.cup.y - BALL_RADIUS * 1.15;
    ball.y += (targetY - ball.y) * Math.min(1, dt * 9);
    ball.vx = 0;
    ball.vy = 0;
    ball.vz = 0;
    return;
  }

  if (ball.inWater) {
    return;
  }

  const clampedDt = Math.min(Math.max(dt, 0), 0.05);
  const substeps = 4;
  const subDt = clampedDt / substeps;

  let wallEventCooldown = 0;
  let boostEventCooldown = 0;

  for (let s = 0; s < substeps; s++) {
    const t = simTime + subDt * s;
    const prevX = ball.x;
    const prevZ = ball.z;

    // Sample surface directly under the ball
    const surf = sampleSurface(hole, ball.x, ball.z, ball.y - BALL_RADIUS);

    if (surf.found) {
      ball.lastSurfaceKind = surf.kind;
      const targetY = surf.height + BALL_RADIUS;

      if (ball.y <= targetY + 0.09 && ball.vy <= 1.2) {
        ball.y = targetY;
        ball.vy = 0;
        ball.grounded = true;
      } else {
        ball.grounded = false;
      }

      if (ball.grounded) {
        // Apply slope gravity projected onto surface tangent
        const gDotN = -GRAVITY * surf.ny;
        const slopeAx = -gDotN * surf.nx;
        const slopeAz = -gDotN * surf.nz;
        ball.vx += slopeAx * subDt;
        ball.vz += slopeAz * subDt;

        // Boost strip acceleration
        if (surf.kind === 'boost' && surf.boostAccel > 0) {
          ball.vx += surf.boostDirX * surf.boostAccel * subDt;
          ball.vz += surf.boostDirZ * surf.boostAccel * subDt;
          if (boostEventCooldown <= 0) {
            events.push({
              type: 'boost',
              x: ball.x,
              y: ball.y,
              z: ball.z,
              intensity: 0.7,
            });
            boostEventCooldown = 0.25;
          }
        }

        // Rolling friction based on surface material
        const speed = Math.hypot(ball.vx, ball.vz);
        if (speed > 1e-4) {
          let linDamp = TURF_LINEAR_DAMP;
          let coulomb = TURF_DRAG;
          if (surf.kind === 'sand') {
            linDamp = SAND_LINEAR_DAMP;
            coulomb = SAND_DECEL;
          } else if (surf.kind === 'wood') {
            linDamp = WOOD_LINEAR_DAMP;
            coulomb = 1.2;
          } else if (surf.kind === 'stone' || surf.kind === 'ramp') {
            linDamp = STONE_LINEAR_DAMP;
            coulomb = 1.15;
          }
          const dampFactor = Math.exp(-linDamp * subDt);
          let newSpeed = speed * dampFactor - coulomb * subDt;
          // Only stop on flat surfaces; let slopes roll!
          if (newSpeed < 0) newSpeed = 0;
          const scale = newSpeed / speed;
          ball.vx *= scale;
          ball.vz *= scale;
        }
      } else {
        ball.vy -= GRAVITY * subDt;
      }
    } else if (surf.isWater) {
      ball.grounded = false;
      ball.vy -= GRAVITY * subDt;
      if (ball.y - BALL_RADIUS <= surf.height + 0.08) {
        ball.inWater = true;
        ball.vx = 0;
        ball.vy = 0;
        ball.vz = 0;
        events.push({
          type: 'water',
          x: ball.x,
          y: surf.height,
          z: ball.z,
          intensity: 0.9,
        });
        return;
      }
    } else {
      // Ball left the plinth edge — treat as water/out-of-bounds recovery
      ball.grounded = false;
      ball.vy -= GRAVITY * subDt;
      if (ball.y < hole.plinthBottomY - 0.6) {
        ball.inWater = true;
        ball.vx = 0;
        ball.vy = 0;
        ball.vz = 0;
        events.push({
          type: 'water',
          x: ball.x,
          y: ball.y,
          z: ball.z,
          intensity: 0.85,
        });
        return;
      }
    }

    // Clamp max velocity for stability
    const spd = Math.hypot(ball.vx, ball.vz);
    if (spd > 24) {
      const k = 24 / spd;
      ball.vx *= k;
      ball.vz *= k;
    }

    // Integrate position
    ball.x += ball.vx * subDt;
    ball.y += ball.vy * subDt;
    ball.z += ball.vz * subDt;

    // Roll spin accumulator for realistic ball rotation visuals
    ball.spinX += (ball.z - prevZ) / BALL_RADIUS;
    ball.spinZ -= (ball.x - prevX) / BALL_RADIUS;

    // Snap down onto ramp when transitioning from high to low smoothly
    if (ball.grounded) {
      const afterSurf = sampleSurface(hole, ball.x, ball.z, ball.y - BALL_RADIUS + 0.14);
      if (afterSurf.found && Math.abs(afterSurf.height + BALL_RADIUS - ball.y) < 0.16) {
        ball.y = afterSurf.height + BALL_RADIUS;
      }
    }

    // 1. Static walls
    for (let i = 0; i < hole.walls.length; i++) {
      const w: WallDef = hole.walls[i];
      const imp = collideOrientedBox(
        ball,
        w.x,
        w.z,
        w.width,
        w.length,
        w.yBottom,
        w.height,
        w.angle ?? 0,
        w.restitution ?? 0.72
      );
      if (imp > 0.08 && wallEventCooldown <= 0) {
        events.push({ type: 'wall', x: ball.x, y: ball.y, z: ball.z, intensity: imp });
        wallEventCooldown = 0.08;
      }
    }

    // 2. Moving gates
    for (let i = 0; i < hole.gates.length; i++) {
      const g = hole.gates[i];
      const pose = getGatePose(g, t);
      const imp = collideOrientedBox(
        ball,
        pose.x,
        pose.z,
        g.width,
        g.length,
        g.yBottom,
        g.height,
        0,
        g.restitution ?? 0.9,
        pose.vx,
        pose.vz
      );
      if (imp > 0.06) {
        events.push({ type: 'gate', x: ball.x, y: ball.y, z: ball.z, intensity: imp });
      }
    }

    // 3. Static & moving bumpers
    for (let i = 0; i < hole.bumpers.length; i++) {
      const b = hole.bumpers[i];
      if (ball.y + BALL_RADIUS <= b.yBottom || ball.y - BALL_RADIUS >= b.yBottom + b.height) {
        continue;
      }
      const pose = getBumperPose(b, t);
      const dx = ball.x - pose.x;
      const dz = ball.z - pose.z;
      const minDist = b.radius + BALL_RADIUS;
      const distSq = dx * dx + dz * dz;
      if (distSq < minDist * minDist && distSq > 1e-8) {
        const dist = Math.sqrt(distSq);
        const nx = dx / dist;
        const nz = dz / dist;
        ball.x = pose.x + nx * minDist;
        ball.z = pose.z + nz * minDist;
        const relVx = ball.vx - pose.vx;
        const relVz = ball.vz - pose.vz;
        const vn = relVx * nx + relVz * nz;
        if (vn < 0) {
          const impulse = -(1 + b.restitution) * vn;
          ball.vx += nx * impulse;
          ball.vz += nz * impulse;
        }
        if (b.kickSpeed && b.kickSpeed > 0) {
          const curOut = ball.vx * nx + ball.vz * nz;
          if (curOut < b.kickSpeed + 2.2) {
            ball.vx += nx * (b.kickSpeed * 0.65);
            ball.vz += nz * (b.kickSpeed * 0.65);
          }
        }
        const intensity = Math.min(1, Math.max(0.35, Math.abs(vn) / 8 + 0.3));
        events.push({
          type: 'bumper',
          x: pose.x + nx * b.radius,
          y: ball.y,
          z: pose.z + nz * b.radius,
          intensity,
        });
      }
    }

    // 4. Rotating spinners / windmill blades
    for (let i = 0; i < hole.spinners.length; i++) {
      const sp = hole.spinners[i];
      const imp = collideSpinner(ball, sp, t);
      if (imp > 0.08) {
        events.push({ type: 'spinner', x: ball.x, y: ball.y, z: ball.z, intensity: imp });
      }
    }

    // 5. Cup rim & capture check
    const cdx = hole.cup.x - ball.x;
    const cdz = hole.cup.z - ball.z;
    const cDist = Math.hypot(cdx, cdz);
    const dyCup = Math.abs(ball.y - (hole.cup.y + BALL_RADIUS));
    if (cDist < CUP_RADIUS * 1.25 && dyCup < 0.35) {
      const speed = Math.hypot(ball.vx, ball.vz);
      if (cDist < CUP_RADIUS * 0.85 && speed <= CUP_CAPTURE_MAX_SPEED) {
        // Sink!
        ball.inCup = true;
        ball.cupTimer = 0;
        events.push({
          type: 'cup_sink',
          x: hole.cup.x,
          y: hole.cup.y,
          z: hole.cup.z,
          intensity: 1,
        });
        return;
      } else if (cDist < CUP_RADIUS * 0.96 && speed > CUP_CAPTURE_MAX_SPEED) {
        // Rim rattle on overly fast shot
        if (Math.random() < 0.35) {
          events.push({
            type: 'cup_rim',
            x: hole.cup.x,
            y: hole.cup.y + 0.05,
            z: hole.cup.z,
            intensity: 0.5,
          });
        }
      } else if (cDist > 1e-4) {
        // Gentle cup lip gravity funnel
        const pull = (1 - cDist / (CUP_RADIUS * 1.25)) * 12.5;
        ball.vx += (cdx / cDist) * pull * subDt;
        ball.vz += (cdz / cDist) * pull * subDt;
      }
    }

    wallEventCooldown = Math.max(0, wallEventCooldown - subDt);
    boostEventCooldown = Math.max(0, boostEventCooldown - subDt);
  }

  // Update rest timer
  const finalSpeed = Math.hypot(ball.vx, ball.vz);
  if (ball.grounded && finalSpeed < REST_SPEED) {
    ball.restTimer += clampedDt;
    if (ball.restTimer >= REST_TIME_REQUIRED) {
      ball.vx = 0;
      ball.vz = 0;
    }
  } else {
    ball.restTimer = 0;
  }
}

export function resetBallToSafe(ball: BallState): void {
  ball.x = ball.safeX;
  ball.y = ball.safeY;
  ball.z = ball.safeZ;
  ball.vx = 0;
  ball.vy = 0;
  ball.vz = 0;
  ball.grounded = true;
  ball.inWater = false;
  ball.inCup = false;
  ball.restTimer = REST_TIME_REQUIRED;
}

/**
 * Predicts a short dotted aim trajectory (with up to 1 wall reflection)
 * so the player gets immediate visual feedback when pulling back to aim.
 */
export function predictAimPath(
  hole: HoleDef,
  startX: number,
  startY: number,
  startZ: number,
  dirX: number,
  dirZ: number,
  power01: number,
  pointCount = 14
): Vec2[] {
  const len = Math.hypot(dirX, dirZ);
  if (len < 1e-4) return [];

  let x = startX;
  let z = startZ;
  let vx = dirX / len;
  let vz = dirZ / len;

  const totalDist = 1.6 + Math.max(0, Math.min(1, power01)) * 5.6;
  const stepDist = totalDist / pointCount;
  const subStep = stepDist / 4;
  const pts: Vec2[] = [];
  let bounced = false;

  for (let i = 0; i < pointCount; i++) {
    for (let k = 0; k < 4; k++) {
      x += vx * subStep;
      z += vz * subStep;
      if (!bounced) {
        for (let w = 0; w < hole.walls.length; w++) {
          const wall = hole.walls[w];
          if (startY + BALL_RADIUS <= wall.yBottom || startY - BALL_RADIUS >= wall.yBottom + wall.height) {
            continue;
          }
          const angle = wall.angle ?? 0;
          const cos = Math.cos(-angle);
          const sin = Math.sin(-angle);
          const dx = x - wall.x;
          const dz = z - wall.z;
          const lx = dx * cos - dz * sin;
          const lz = dx * sin + dz * cos;
          const hw = wall.width * 0.5;
          const hl = wall.length * 0.5;
          const cx = Math.max(-hw, Math.min(hw, lx));
          const cz = Math.max(-hl, Math.min(hl, lz));
          const ddx = lx - cx;
          const ddz = lz - cz;
          const dsq = ddx * ddx + ddz * ddz;
          if (dsq < BALL_RADIUS * BALL_RADIUS && dsq > 1e-8) {
            const d = Math.sqrt(dsq);
            const nxl = ddx / d;
            const nzl = ddz / d;
            const wCos = Math.cos(angle);
            const wSin = Math.sin(angle);
            const nx = nxl * wCos - nzl * wSin;
            const nz = nxl * wSin + nzl * wCos;
            x += nx * (BALL_RADIUS - d);
            z += nz * (BALL_RADIUS - d);
            const vn = vx * nx + vz * nz;
            if (vn < 0) {
              vx -= 2 * vn * nx;
              vz -= 2 * vn * nz;
              bounced = true;
              break;
            }
          }
        }
      }
    }
    pts.push({ x, z });
  }
  return pts;
}
