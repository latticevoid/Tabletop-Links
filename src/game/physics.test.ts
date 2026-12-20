import test from 'node:test';
import assert from 'node:assert/strict';
import { BALL_RADIUS, COURSES, CUP_RADIUS, TOTAL_HOLES } from './courses';
import {
  createBallAtTee,
  getBumperPose,
  launchBall,
  predictAimPath,
  resetBallToSafe,
  sampleSurface,
  stepBallPhysics,
} from './physics';
import {
  applyCourseRecord,
  applyHoleRecord,
  computeScoreTotals,
  formatParDelta,
  getScoreLabel,
} from './rules';
import type { PhysicsEvent } from './types';

test('all 9 diorama holes have valid tee/cup surfaces and unique indices', () => {
  assert.equal(TOTAL_HOLES, 9);
  for (let i = 0; i < COURSES.length; i++) {
    const hole = COURSES[i];
    assert.equal(hole.index, i);
    assert.equal(hole.number, i + 1);
    assert.ok(hole.par >= 2 && hole.par <= 5, `Hole ${hole.number} par valid`);

    const teeSurf = sampleSurface(hole, hole.tee.x, hole.tee.z, hole.tee.y);
    assert.equal(teeSurf.found, true, `Hole ${hole.number} tee sits on solid surface`);
    assert.ok(
      Math.abs(teeSurf.height - hole.tee.y) < 0.05,
      `Hole ${hole.number} tee height matches surface (${teeSurf.height} vs ${hole.tee.y})`
    );

    const cupSurf = sampleSurface(hole, hole.cup.x, hole.cup.z, hole.cup.y);
    assert.equal(cupSurf.found, true, `Hole ${hole.number} cup sits on solid surface`);
    assert.ok(
      Math.abs(cupSurf.height - hole.cup.y) < 0.05,
      `Hole ${hole.number} cup height matches surface (${cupSurf.height} vs ${hole.cup.y})`
    );
  }
});

test('straight gentle putt on Hole 1 sinks for a Hole in One', () => {
  const hole1 = COURSES[0];
  const ball = createBallAtTee(hole1);
  const events: PhysicsEvent[] = [];

  launchBall(ball, 0, -1, 0.56);
  for (let i = 0; i < 400; i++) {
    stepBallPhysics(hole1, ball, 1 / 60, i / 60, events);
    if (ball.inCup) break;
  }

  assert.equal(ball.inCup, true, 'Ball should sink into Hole 1 cup');
  assert.ok(events.some((e) => e.type === 'cup_sink'), 'cup_sink event emitted');
});

test('ball bounces cleanly off side wall and stays inside Hole 1', () => {
  const hole1 = COURSES[0];
  const ball = createBallAtTee(hole1);
  const events: PhysicsEvent[] = [];

  launchBall(ball, 1, 0, 0.55);
  for (let i = 0; i < 120; i++) {
    stepBallPhysics(hole1, ball, 1 / 60, i / 60, events);
  }

  assert.ok(events.some((e) => e.type === 'wall'), 'Wall bounce event emitted');
  assert.ok(Math.abs(ball.x) < 2.75, 'Ball remains inside outer walls');
});

test('ramp on Hole 3 smoothly elevates the ball onto the upper terrace', () => {
  const hole3 = COURSES[2];
  const ball = createBallAtTee(hole3);
  const events: PhysicsEvent[] = [];

  launchBall(ball, 0, -1, 0.85);
  let maxY = ball.y;
  for (let i = 0; i < 180; i++) {
    stepBallPhysics(hole3, ball, 1 / 60, i / 60, events);
    if (ball.y > maxY) maxY = ball.y;
  }

  assert.ok(maxY > 1.0 + BALL_RADIUS, `Ball should climb ramp to upper terrace (maxY=${maxY.toFixed(2)})`);
});

test('moving bumper oscillates along its axis and emits bumper bounce event', () => {
  const hole4 = COURSES[3];
  const movingBumper = hole4.bumpers[0];
  const p0 = getBumperPose(movingBumper, 0);
  const p1 = getBumperPose(movingBumper, 1.0);
  assert.notEqual(p0.x, p1.x, 'Moving bumper translates over time');

  const ball = createBallAtTee(hole4);
  ball.x = p0.x;
  ball.z = p0.z + movingBumper.radius + 0.6;
  const events: PhysicsEvent[] = [];
  launchBall(ball, 0, -1, 0.5);
  for (let i = 0; i < 30; i++) {
    stepBallPhysics(hole4, ball, 1 / 60, 0, events);
  }
  assert.ok(events.some((e) => e.type === 'bumper'), 'Bumper hit event fired');
});

test('water hazard on Hole 5 detects splash and recovers ball to safe position', () => {
  const hole5 = COURSES[4];
  const ball = createBallAtTee(hole5);
  // Drop ball straight into central pond gap between left & right bridges
  ball.x = 0;
  ball.z = 0.4;
  ball.y = 0.0;
  ball.grounded = false;
  const events: PhysicsEvent[] = [];

  for (let i = 0; i < 40; i++) {
    stepBallPhysics(hole5, ball, 1 / 60, i / 60, events);
    if (ball.inWater) break;
  }

  assert.equal(ball.inWater, true, 'Ball triggers water splash inside pond gap');
  assert.ok(events.some((e) => e.type === 'water'), 'water event emitted');

  resetBallToSafe(ball);
  assert.equal(ball.inWater, false);
  assert.equal(ball.x, hole5.tee.x);
  assert.equal(ball.z, hole5.tee.z);
});

test('bridge slab on Hole 5 safely supports ball above water pond', () => {
  const hole5 = COURSES[4];
  const leftBridge = sampleSurface(hole5, -1.8, 0.4, 0);
  assert.equal(leftBridge.found, true);
  assert.equal(leftBridge.isWater, false);
  assert.ok(leftBridge.kind === 'wood' || leftBridge.kind === 'boost');

  const pondGap = sampleSurface(hole5, 0, 0.4, 0);
  assert.equal(pondGap.found, false);
  assert.equal(pondGap.isWater, true);
});

test('aim preview ray bounces off wall when pointed directly sideways', () => {
  const hole1 = COURSES[0];
  const pts = predictAimPath(hole1, 0, 0.22, 4.5, 1, 0, 0.75, 16);
  assert.equal(pts.length, 16);
  // After bouncing off +X wall near x=2.7, final points move back left
  assert.ok(pts[15].x < pts[8].x || pts[15].x <= 2.7 - BALL_RADIUS + 0.05);
});

test('golf scoring labels, par delta formatting, and scorecard totals work correctly', () => {
  assert.equal(getScoreLabel(1, 3).label, 'Hole in One!');
  assert.equal(getScoreLabel(1, 3).isHoleInOne, true);
  assert.equal(getScoreLabel(2, 4).label, 'Eagle');
  assert.equal(getScoreLabel(2, 3).label, 'Birdie');
  assert.equal(getScoreLabel(3, 3).label, 'Par');
  assert.equal(getScoreLabel(4, 3).label, 'Bogey');
  assert.equal(formatParDelta(10, 10), 'E');
  assert.equal(formatParDelta(8, 10), '-2');
  assert.equal(formatParDelta(13, 10), '+3');

  const totals = computeScoreTotals([2, 3, 2, null, null, null, null, null, null], COURSES);
  assert.equal(totals.totalStrokes, 7);
  assert.equal(totals.totalParCompleted, 8);
  assert.equal(totals.completedCount, 3);
  assert.equal(totals.isAllComplete, false);
  assert.ok(CUP_RADIUS > BALL_RADIUS);

  const rec1 = applyHoleRecord({ bestCourseTotal: null, bestHoles: {} }, 1, 3);
  const rec2 = applyHoleRecord(rec1, 1, 2);
  assert.equal(rec2.bestHoles[1], 2);
  const courseRes = applyCourseRecord(rec2, 29);
  assert.equal(courseRes.isNewBest, true);
  assert.equal(courseRes.progress.bestCourseTotal, 29);
  const worseRes = applyCourseRecord(courseRes.progress, 34);
  assert.equal(worseRes.isNewBest, false);
  assert.equal(worseRes.progress.bestCourseTotal, 29);
});
