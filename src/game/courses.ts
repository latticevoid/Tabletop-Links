import type { HoleDef, WallDef } from './types';

export const BALL_RADIUS = 0.22;
export const CUP_RADIUS = 0.43;

const RAIL_H = 0.48;
const RAIL_T = 0.34;

/**
 * Helper to create a four-sided outer wall border enclosing a rectangular deck.
 */
function rectBorderWalls(
  cx: number,
  cz: number,
  w: number,
  l: number,
  yBottom: number,
  style: WallDef['style'] = 'wood',
  height = RAIL_H,
  thickness = RAIL_T
): WallDef[] {
  const halfW = w / 2;
  const halfL = l / 2;
  return [
    // Left wall
    {
      x: cx - halfW - thickness / 2,
      z: cz,
      width: thickness,
      length: l + thickness * 2,
      height,
      yBottom,
      style,
    },
    // Right wall
    {
      x: cx + halfW + thickness / 2,
      z: cz,
      width: thickness,
      length: l + thickness * 2,
      height,
      yBottom,
      style,
    },
    // Back wall (behind cup, -Z)
    {
      x: cx,
      z: cz - halfL - thickness / 2,
      width: w,
      length: thickness,
      height,
      yBottom,
      style,
    },
    // Front wall (behind tee, +Z)
    {
      x: cx,
      z: cz + halfL + thickness / 2,
      width: w,
      length: thickness,
      height,
      yBottom,
      style,
    },
  ];
}

/**
 * Helper to add side rails along a corridor or ramp segment.
 */
function sideRails(
  cx: number,
  cz: number,
  w: number,
  l: number,
  yBottom: number,
  style: WallDef['style'] = 'wood',
  height = RAIL_H,
  thickness = RAIL_T
): WallDef[] {
  const halfW = w / 2;
  return [
    {
      x: cx - halfW - thickness / 2,
      z: cz,
      width: thickness,
      length: l,
      height,
      yBottom,
      style,
    },
    {
      x: cx + halfW + thickness / 2,
      z: cz,
      width: thickness,
      length: l,
      height,
      yBottom,
      style,
    },
  ];
}

/**
 * Nine handcrafted tabletop diorama holes.
 * Coordinate convention: Tee near +Z, Cup toward -Z, +Y up.
 */
export const COURSES: HoleDef[] = [
  // =========================================================================
  // HOLE 1: Meadow Welcome (Par 2)
  // =========================================================================
  {
    index: 0,
    number: 1,
    name: 'Meadow Welcome',
    par: 2,
    theme: 'meadow',
    tee: { x: 0, y: 0, z: 4.5 },
    cup: { x: 0, y: 0, z: -4.4 },
    plinthWidth: 8.6,
    plinthLength: 14.8,
    plinthBottomY: -1.1,
    plinthTopY: -0.02,
    plinthColor: '#694429',
    turfColorA: '#2f7a3c',
    turfColorB: '#3a8b48',
    trimColor: '#c7963e',
    accentColor: '#c84b31',
    skyTint: '#e5dac6',
    surfaces: [
      {
        id: 'h1-main',
        kind: 'turf',
        x: 0,
        z: 0,
        width: 5.4,
        length: 11.8,
        y: 0,
      },
    ],
    walls: [
      ...rectBorderWalls(0, 0, 5.4, 11.8, 0, 'wood'),
      // Angled back corners tucked flush inside the outer frame
      {
        x: -2.18,
        z: -5.38,
        width: 1.48,
        length: 0.34,
        height: RAIL_H,
        yBottom: 0,
        angle: Math.PI / 4,
        style: 'wood',
      },
      {
        x: 2.18,
        z: -5.38,
        width: 1.48,
        length: 0.34,
        height: RAIL_H,
        yBottom: 0,
        angle: -Math.PI / 4,
        style: 'wood',
      },
    ],
    bumpers: [
      // Flanking brass bumper pegs leaving a crisp straight ace lane down center
      {
        id: 'h1-b1',
        x: -1.45,
        z: -0.4,
        yBottom: 0,
        radius: 0.36,
        height: 0.56,
        restitution: 1.05,
        kickSpeed: 1.2,
        style: 'brass',
      },
      {
        id: 'h1-b2',
        x: 1.45,
        z: -0.4,
        yBottom: 0,
        radius: 0.36,
        height: 0.56,
        restitution: 1.05,
        kickSpeed: 1.2,
        style: 'brass',
      },
    ],
    spinners: [],
    gates: [],
    props: [
      { kind: 'cypress', x: -3.55, y: 0, z: -4.2, scale: 1.05 },
      { kind: 'cypress', x: 3.55, y: 0, z: -2.8, scale: 0.92 },
      { kind: 'oak', x: 3.5, y: 0, z: 3.4, scale: 0.95 },
      { kind: 'oak', x: -3.55, y: 0, z: 2.2, scale: 0.85 },
      { kind: 'birdhouse', x: -3.4, y: 0, z: -0.6, scale: 1.0, rotY: Math.PI * 0.45 },
      { kind: 'bench', x: 3.45, y: 0, z: 0.4, scale: 0.95, rotY: -Math.PI / 2 },
      { kind: 'lantern', x: -2.95, y: 0, z: 5.5, scale: 0.9 },
      { kind: 'lantern', x: 2.95, y: 0, z: 5.5, scale: 0.9 },
    ],
  },

  // =========================================================================
  // HOLE 2: The Windmill Gate (Par 3)
  // =========================================================================
  {
    index: 1,
    number: 2,
    name: 'The Windmill Gate',
    par: 3,
    theme: 'windmill',
    tee: { x: 0, y: 0, z: 5.4 },
    cup: { x: 0, y: 0, z: -5.2 },
    plinthWidth: 9.2,
    plinthLength: 16.8,
    plinthBottomY: -1.1,
    plinthTopY: -0.02,
    plinthColor: '#5c3b23',
    turfColorA: '#2c763a',
    turfColorB: '#388a47',
    trimColor: '#c9963c',
    accentColor: '#b93f2d',
    skyTint: '#e2d7c2',
    surfaces: [
      {
        id: 'h2-main',
        kind: 'turf',
        x: 0,
        z: 0,
        width: 5.8,
        length: 13.8,
        y: 0,
      },
      {
        id: 'h2-sand',
        kind: 'sand',
        x: 1.8,
        z: -2.6,
        width: 1.75,
        length: 2.7,
        y: 0.015,
      },
      {
        id: 'h2-sand-2',
        kind: 'sand',
        x: -1.85,
        z: 2.8,
        width: 1.65,
        length: 2.4,
        y: 0.015,
      },
    ],
    walls: [
      ...rectBorderWalls(0, 0, 5.8, 13.8, 0, 'wood'),
      // Windmill stone gate cheeks narrowing the center passage to 2.2 units
      {
        x: -2.0,
        z: 0.2,
        width: 1.8,
        length: 1.2,
        height: 1.35,
        yBottom: 0,
        style: 'stone',
      },
      {
        x: 2.0,
        z: 0.2,
        width: 1.8,
        length: 1.2,
        height: 1.35,
        yBottom: 0,
        style: 'stone',
      },
    ],
    bumpers: [],
    spinners: [
      // Rotating windmill blocker sweeping cleanly in front of the center arch opening
      {
        id: 'h2-windmill-blade',
        x: 0,
        z: 1.26,
        yBottom: 0,
        length: 2.3,
        thickness: 0.24,
        height: 0.56,
        angularSpeed: 1.35,
        phase: 0.3,
        arms: 1,
        style: 'crimson',
        isWindmill: true,
        gateMode: true,
      },
    ],
    gates: [],
    props: [
      { kind: 'windmill_tower', x: 0, y: 0, z: 0.2, scale: 1.0 },
      { kind: 'cypress', x: -3.7, y: 0, z: -4.8, scale: 1.1 },
      { kind: 'cypress', x: -3.7, y: 0, z: -3.4, scale: 0.85 },
      { kind: 'oak', x: 3.7, y: 0, z: -4.1, scale: 1.0 },
      { kind: 'oak', x: -3.75, y: 0, z: 4.5, scale: 0.9 },
      { kind: 'hedge', x: 3.65, y: 0, z: 3.2, scale: 1.0, rotY: Math.PI / 2 },
      { kind: 'lantern', x: -2.9, y: 0, z: -6.4, scale: 0.9 },
      { kind: 'lantern', x: 2.9, y: 0, z: -6.4, scale: 0.9 },
    ],
  },

  // =========================================================================
  // HOLE 3: Twin Terrace (Par 3)
  // =========================================================================
  {
    index: 2,
    number: 3,
    name: 'Twin Terrace',
    par: 3,
    theme: 'terrace',
    tee: { x: 0, y: 0, z: 6.2 },
    cup: { x: 0, y: 1.15, z: -4.8 },
    plinthWidth: 9.2,
    plinthLength: 17.6,
    plinthBottomY: -1.1,
    plinthTopY: -0.02,
    plinthColor: '#754e32',
    turfColorA: '#3f8f53',
    turfColorB: '#4ea261',
    trimColor: '#d0a24c',
    accentColor: '#2e6f7e',
    skyTint: '#ebe5d8',
    surfaces: [
      {
        id: 'h3-lower',
        kind: 'turf',
        x: 0,
        z: 4.9,
        width: 5.8,
        length: 5.8,
        y: 0,
      },
      {
        id: 'h3-ramp',
        kind: 'ramp',
        x: 0,
        z: 0.25,
        width: 3.8,
        length: 3.5,
        y: 0,
        slopeAxis: 'z',
        yMin: 1.15, // top at -Z edge (-1.5)
        yMax: 0, // bottom at +Z edge (+2.0)
      },
      {
        id: 'h3-upper',
        kind: 'turf',
        x: 0,
        z: -4.4,
        width: 5.8,
        length: 5.8,
        y: 1.15,
      },
    ],
    walls: [
      // Lower deck outer walls (leaving ramp opening in front)
      { x: -3.07, z: 4.9, width: RAIL_T, length: 6.14, height: RAIL_H, yBottom: 0, style: 'wood' },
      { x: 3.07, z: 4.9, width: RAIL_T, length: 6.14, height: RAIL_H, yBottom: 0, style: 'wood' },
      { x: 0, z: 7.97, width: 5.8, length: RAIL_T, height: RAIL_H, yBottom: 0, style: 'wood' },
      // Wing walls channeling onto the ramp
      { x: -2.4, z: 1.83, width: 1.1, length: RAIL_T, height: RAIL_H, yBottom: 0, style: 'stone' },
      { x: 2.4, z: 1.83, width: 1.1, length: RAIL_T, height: RAIL_H, yBottom: 0, style: 'stone' },
      // Ramp side guard rails (tall enough to cover top edge)
      ...sideRails(0, 0.25, 3.8, 3.65, 0, 'brass', 1.62, 0.3),
      // Upper deck border walls
      { x: -3.07, z: -4.4, width: RAIL_T, length: 6.14, height: RAIL_H, yBottom: 1.15, style: 'wood' },
      { x: 3.07, z: -4.4, width: RAIL_T, length: 6.14, height: RAIL_H, yBottom: 1.15, style: 'wood' },
      { x: 0, z: -7.47, width: 5.8, length: RAIL_T, height: RAIL_H, yBottom: 1.15, style: 'wood' },
      // Front upper edge flanks beside the ramp top
      { x: -2.4, z: -1.33, width: 1.1, length: RAIL_T, height: RAIL_H, yBottom: 1.15, style: 'stone' },
      { x: 2.4, z: -1.33, width: 1.1, length: RAIL_T, height: RAIL_H, yBottom: 1.15, style: 'stone' },
      // Funnel corner banks behind the cup on the upper terrace
      {
        x: -2.2,
        z: -6.65,
        width: 1.75,
        length: 0.34,
        height: RAIL_H,
        yBottom: 1.15,
        angle: Math.PI / 4,
        style: 'brass',
      },
      {
        x: 2.2,
        z: -6.65,
        width: 1.75,
        length: 0.34,
        height: RAIL_H,
        yBottom: 1.15,
        angle: -Math.PI / 4,
        style: 'brass',
      },
    ],
    bumpers: [
      {
        id: 'h3-b1',
        x: -1.35,
        z: -3.1,
        yBottom: 1.15,
        radius: 0.36,
        height: 0.56,
        restitution: 1.1,
        kickSpeed: 1.4,
        style: 'brass',
      },
      {
        id: 'h3-b2',
        x: 1.35,
        z: -3.1,
        yBottom: 1.15,
        radius: 0.36,
        height: 0.56,
        restitution: 1.1,
        kickSpeed: 1.4,
        style: 'brass',
      },
    ],
    spinners: [],
    gates: [],
    props: [
      { kind: 'lantern', x: -2.45, y: 0, z: 2.5, scale: 0.9 },
      { kind: 'lantern', x: 2.45, y: 0, z: 2.5, scale: 0.9 },
      { kind: 'lantern', x: -2.45, y: 1.15, z: -2.0, scale: 0.9 },
      { kind: 'lantern', x: 2.45, y: 1.15, z: -2.0, scale: 0.9 },
      { kind: 'cypress', x: -3.75, y: 0, z: 4.5, scale: 1.0 },
      { kind: 'cypress', x: 3.75, y: 0, z: 4.5, scale: 1.0 },
      { kind: 'oak', x: -3.8, y: 0, z: -4.2, scale: 1.15 },
      { kind: 'oak', x: 3.8, y: 0, z: -4.2, scale: 1.1 },
      { kind: 'bench', x: 3.6, y: 0, z: 0.2, scale: 0.95, rotY: -Math.PI / 2 },
    ],
  },

  // =========================================================================
  // HOLE 4: Pinball Bumper Court (Par 3)
  // =========================================================================
  {
    index: 3,
    number: 4,
    name: 'Bumper Court',
    par: 3,
    theme: 'pinball',
    tee: { x: 0, y: 0, z: 5.5 },
    cup: { x: 0, y: 0, z: -5.4 },
    plinthWidth: 10.4,
    plinthLength: 16.8,
    plinthBottomY: -1.1,
    plinthTopY: -0.02,
    plinthColor: '#5c3c28',
    turfColorA: '#2f7f56',
    turfColorB: '#3a9163',
    trimColor: '#d9a441',
    accentColor: '#d4453c',
    skyTint: '#e7e0d2',
    surfaces: [
      {
        id: 'h4-main',
        kind: 'turf',
        x: 0,
        z: 0,
        width: 7.4,
        length: 13.8,
        y: 0,
      },
    ],
    walls: [
      ...rectBorderWalls(0, 0, 7.4, 13.8, 0, 'brass'),
      // Octagonal rubber corner bounce pads
      {
        x: -2.95,
        z: -6.15,
        width: 2.1,
        length: 0.36,
        height: RAIL_H,
        yBottom: 0,
        angle: Math.PI / 4,
        restitution: 0.95,
        style: 'rubber',
      },
      {
        x: 2.95,
        z: -6.15,
        width: 2.1,
        length: 0.36,
        height: RAIL_H,
        yBottom: 0,
        angle: -Math.PI / 4,
        restitution: 0.95,
        style: 'rubber',
      },
      {
        x: -2.95,
        z: 6.15,
        width: 2.1,
        length: 0.36,
        height: RAIL_H,
        yBottom: 0,
        angle: -Math.PI / 4,
        restitution: 0.95,
        style: 'rubber',
      },
      {
        x: 2.95,
        z: 6.15,
        width: 2.1,
        length: 0.36,
        height: RAIL_H,
        yBottom: 0,
        angle: Math.PI / 4,
        restitution: 0.95,
        style: 'rubber',
      },
    ],
    bumpers: [
      // Three lively moving crimson-and-brass bumpers patrolling the court
      {
        id: 'h4-m1',
        x: 0,
        z: 2.1,
        yBottom: 0,
        radius: 0.56,
        height: 0.62,
        restitution: 1.25,
        kickSpeed: 3.4,
        moveAxis: 'x',
        moveRange: 2.3,
        moveSpeed: 1.45,
        movePhase: 0,
        style: 'crimson',
      },
      {
        id: 'h4-m2',
        x: 0,
        z: -0.5,
        yBottom: 0,
        radius: 0.56,
        height: 0.62,
        restitution: 1.25,
        kickSpeed: 3.4,
        moveAxis: 'x',
        moveRange: 2.3,
        moveSpeed: 1.85,
        movePhase: Math.PI,
        style: 'brass',
      },
      {
        id: 'h4-m3',
        x: 0,
        z: -3.1,
        yBottom: 0,
        radius: 0.5,
        height: 0.62,
        restitution: 1.25,
        kickSpeed: 3.2,
        moveAxis: 'x',
        moveRange: 2.1,
        moveSpeed: 2.15,
        movePhase: Math.PI * 0.5,
        style: 'crimson',
      },
      // Static corner bumpers
      {
        id: 'h4-s1',
        x: -2.45,
        z: 3.9,
        yBottom: 0,
        radius: 0.42,
        height: 0.56,
        restitution: 1.15,
        kickSpeed: 2.4,
        style: 'brass',
      },
      {
        id: 'h4-s2',
        x: 2.45,
        z: 3.9,
        yBottom: 0,
        radius: 0.42,
        height: 0.56,
        restitution: 1.15,
        kickSpeed: 2.4,
        style: 'brass',
      },
    ],
    spinners: [],
    gates: [],
    props: [
      { kind: 'bollard', x: -4.45, y: 0, z: 5.5, scale: 1.0 },
      { kind: 'bollard', x: -4.45, y: 0, z: 0, scale: 1.0 },
      { kind: 'bollard', x: -4.45, y: 0, z: -5.5, scale: 1.0 },
      { kind: 'bollard', x: 4.45, y: 0, z: 5.5, scale: 1.0 },
      { kind: 'bollard', x: 4.45, y: 0, z: 0, scale: 1.0 },
      { kind: 'bollard', x: 4.45, y: 0, z: -5.5, scale: 1.0 },
      { kind: 'hedge', x: -4.5, y: 0, z: 2.8, scale: 0.9, rotY: Math.PI / 2 },
      { kind: 'hedge', x: 4.5, y: 0, z: -2.8, scale: 0.9, rotY: Math.PI / 2 },
    ],
  },

  // =========================================================================
  // HOLE 5: Split Bridge & Pond (Par 3)
  // =========================================================================
  {
    index: 4,
    number: 5,
    name: 'Harbor Bridges',
    par: 3,
    theme: 'harbor',
    tee: { x: 0, y: 0, z: 5.8 },
    cup: { x: -1.4, y: 0, z: -5.0 },
    plinthWidth: 9.8,
    plinthLength: 17.2,
    plinthBottomY: -1.1,
    plinthTopY: -0.42,
    plinthColor: '#664a35',
    turfColorA: '#3d8b58',
    turfColorB: '#4a9e67',
    trimColor: '#c9a15a',
    accentColor: '#2d7fa3',
    skyTint: '#e1eae8',
    surfaces: [
      // Start island
      { id: 'h5-start', kind: 'turf', x: 0, z: 5.3, width: 6.4, length: 4.2, y: 0 },
      // End green island
      { id: 'h5-end', kind: 'turf', x: 0, z: -4.7, width: 6.4, length: 4.6, y: 0 },
      // Water basin underneath bridges
      { id: 'h5-water', kind: 'water', x: 0, z: 0.4, width: 6.4, length: 5.6, y: -0.28 },
      // Narrow left express bridge with boost strip
      { id: 'h5-bridge-l', kind: 'wood', x: -1.8, z: 0.4, width: 1.55, length: 5.6, y: 0 },
      {
        id: 'h5-boost',
        kind: 'boost',
        x: -1.8,
        z: 0.4,
        width: 1.1,
        length: 2.0,
        y: 0.02,
        boostDirX: 0,
        boostDirZ: -1,
        boostAccel: 18,
      },
      // Wider right safe boardwalk
      { id: 'h5-bridge-r', kind: 'wood', x: 1.8, z: 0.4, width: 2.1, length: 5.6, y: 0 },
    ],
    walls: [
      // Start island perimeter (front + left/right)
      { x: 0, z: 7.57, width: 6.4, length: RAIL_T, height: RAIL_H, yBottom: 0, style: 'wood' },
      { x: -3.37, z: 5.3, width: RAIL_T, length: 4.54, height: RAIL_H, yBottom: 0, style: 'wood' },
      { x: 3.37, z: 5.3, width: RAIL_T, length: 4.54, height: RAIL_H, yBottom: 0, style: 'wood' },
      // End island perimeter (back + left/right)
      { x: 0, z: -7.17, width: 6.4, length: RAIL_T, height: RAIL_H, yBottom: 0, style: 'wood' },
      { x: -3.37, z: -4.7, width: RAIL_T, length: 4.94, height: RAIL_H, yBottom: 0, style: 'wood' },
      { x: 3.37, z: -4.7, width: RAIL_T, length: 4.94, height: RAIL_H, yBottom: 0, style: 'wood' },
      // Left outer rail (bridge stays open to water on inside!)
      { x: -2.72, z: 0.4, width: 0.28, length: 5.6, height: 0.4, yBottom: 0, style: 'rail' },
      // Right outer rail
      { x: 2.98, z: 0.4, width: 0.28, length: 5.6, height: 0.4, yBottom: 0, style: 'rail' },
      // Corner funnel on far island
      {
        x: 2.55,
        z: -6.35,
        width: 1.9,
        length: 0.34,
        height: RAIL_H,
        yBottom: 0,
        angle: -Math.PI / 4,
        style: 'wood',
      },
    ],
    bumpers: [
      {
        id: 'h5-b1',
        x: 0.1,
        z: 3.85,
        yBottom: 0,
        radius: 0.44,
        height: 0.56,
        restitution: 1.05,
        kickSpeed: 1.5,
        style: 'brass',
      },
      {
        id: 'h5-b2',
        x: 1.8,
        z: -3.5,
        yBottom: 0,
        radius: 0.46,
        height: 0.56,
        restitution: 1.1,
        kickSpeed: 1.8,
        style: 'crimson',
      },
    ],
    spinners: [],
    gates: [],
    props: [
      { kind: 'lighthouse', x: -3.95, y: -0.42, z: -5.4, scale: 0.95 },
      { kind: 'lilypad', x: 0.0, y: -0.25, z: 1.6, scale: 1.05 },
      { kind: 'lilypad', x: -0.35, y: -0.25, z: -0.7, scale: 0.85 },
      { kind: 'lilypad', x: 0.25, y: -0.25, z: 0.3, scale: 0.72 },
      { kind: 'pine', x: 4.0, y: -0.42, z: 5.6, scale: 0.95 },
      { kind: 'pine', x: 4.05, y: -0.42, z: -5.6, scale: 1.05 },
      { kind: 'bollard', x: -3.9, y: -0.42, z: 3.2, scale: 0.9 },
      { kind: 'bollard', x: 3.9, y: -0.42, z: 3.2, scale: 0.9 },
    ],
  },

  // =========================================================================
  // HOLE 6: Canyon Switchback (Par 4)
  // =========================================================================
  {
    index: 5,
    number: 6,
    name: 'Canyon Switchback',
    par: 4,
    theme: 'canyon',
    tee: { x: -1.9, y: 0, z: 5.8 },
    cup: { x: -1.9, y: 0.85, z: -5.5 },
    plinthWidth: 10.6,
    plinthLength: 17.6,
    plinthBottomY: -1.1,
    plinthTopY: -0.02,
    plinthColor: '#8c4b2d',
    turfColorA: '#4e8a47',
    turfColorB: '#5b9b52',
    trimColor: '#d18e4d',
    accentColor: '#c95c33',
    skyTint: '#f2e0c9',
    surfaces: [
      // Lower canyon floor
      { id: 'h6-lower', kind: 'turf', x: 0, z: 2.2, width: 7.4, length: 10.4, y: 0 },
      // Desert sand bunker on right turn
      { id: 'h6-sand', kind: 'sand', x: 2.1, z: 0.5, width: 2.2, length: 3.6, y: 0.015 },
      // Ramp up left side into upper cliff green
      {
        id: 'h6-ramp',
        kind: 'ramp',
        x: -1.9,
        z: -1.8,
        width: 3.2,
        length: 2.8,
        y: 0,
        slopeAxis: 'z',
        yMin: 0.85,
        yMax: 0,
      },
      // Upper cliff green
      { id: 'h6-upper', kind: 'turf', x: -1.9, z: -5.2, width: 3.6, length: 4.0, y: 0.85 },
      // Connecting stone terrace beside upper green
      { id: 'h6-stone', kind: 'stone', x: 1.8, z: -5.2, width: 3.8, length: 4.0, y: 0 },
      // Small connecting back ledge from right side to ramp entry
      { id: 'h6-back', kind: 'stone', x: 1.8, z: -2.1, width: 3.8, length: 2.2, y: 0 },
    ],
    walls: [
      // Outer canyon walls
      { x: -3.87, z: 2.2, width: RAIL_T, length: 10.74, height: RAIL_H, yBottom: 0, style: 'terracotta' },
      { x: 3.87, z: 0.1, width: RAIL_T, length: 14.94, height: RAIL_H, yBottom: 0, style: 'terracotta' },
      { x: 0, z: 7.57, width: 7.4, length: RAIL_T, height: RAIL_H, yBottom: 0, style: 'terracotta' },
      { x: 1.8, z: -7.37, width: 4.14, length: RAIL_T, height: RAIL_H, yBottom: 0, style: 'terracotta' },
      // Central terracotta canyon divider forcing S-bend
      { x: -1.1, z: 2.4, width: 4.6, length: 0.56, height: 0.72, yBottom: 0, style: 'terracotta' },
      // Divider between ramp/upper green and right lane
      { x: -0.1, z: -3.7, width: 0.36, length: 6.9, height: 1.25, yBottom: 0, style: 'terracotta' },
      // Upper cliff green border
      { x: -3.87, z: -5.2, width: RAIL_T, length: 4.34, height: RAIL_H, yBottom: 0.85, style: 'terracotta' },
      { x: -1.9, z: -7.37, width: 3.94, length: RAIL_T, height: RAIL_H, yBottom: 0.85, style: 'terracotta' },
      // Funnel angled walls on lower right corner
      {
        x: 3.05,
        z: 6.75,
        width: 1.9,
        length: 0.34,
        height: RAIL_H,
        yBottom: 0,
        angle: -Math.PI / 4,
        style: 'terracotta',
      },
      // Angled bounce wall steering ball from right lane toward ramp entry
      {
        x: 2.85,
        z: -6.35,
        width: 2.1,
        length: 0.36,
        height: RAIL_H,
        yBottom: 0,
        angle: -Math.PI / 4,
        style: 'brass',
      },
      // Small lip guard guiding ball around the central corner into the ramp
      { x: -0.1, z: 0.0, width: 0.34, length: 1.6, height: 0.56, yBottom: 0, style: 'terracotta' },
    ],
    bumpers: [
      {
        id: 'h6-b1',
        x: 1.75,
        z: -4.2,
        yBottom: 0,
        radius: 0.45,
        height: 0.56,
        restitution: 1.15,
        kickSpeed: 2.0,
        style: 'brass',
      },
    ],
    spinners: [],
    gates: [
      // Moving canyon sliding block across the lower right pass
      {
        id: 'h6-gate1',
        x: 2.0,
        z: 4.1,
        yBottom: 0,
        width: 1.75,
        length: 0.42,
        height: 0.68,
        moveAxis: 'x',
        moveRange: 0.9,
        moveSpeed: 1.35,
        movePhase: 0,
        restitution: 0.9,
        style: 'terracotta',
      },
    ],
    props: [
      { kind: 'cactus', x: -4.45, y: 0, z: 4.2, scale: 1.05 },
      { kind: 'cactus', x: 4.5, y: 0, z: 1.5, scale: 0.9 },
      { kind: 'cactus', x: 4.4, y: 0, z: -4.8, scale: 1.15 },
      { kind: 'rock', x: -4.4, y: 0, z: -1.5, scale: 1.1 },
      { kind: 'rock', x: 4.45, y: 0, z: 5.8, scale: 0.85 },
      { kind: 'mesa_arch', x: -1.9, y: 0.85, z: -7.1, scale: 0.95 },
    ],
  },

  // =========================================================================
  // HOLE 7: Clockwork Courtyard (Par 4)
  // =========================================================================
  {
    index: 6,
    number: 7,
    name: 'Clockwork Courtyard',
    par: 4,
    theme: 'clockwork',
    tee: { x: 0, y: 0, z: 6.2 },
    cup: { x: 0, y: 0, z: -6.1 },
    plinthWidth: 10.6,
    plinthLength: 18.2,
    plinthBottomY: -1.1,
    plinthTopY: -0.02,
    plinthColor: '#4f3a2c',
    turfColorA: '#3f7f62',
    turfColorB: '#4b9172',
    trimColor: '#d9b155',
    accentColor: '#3f5f8a',
    skyTint: '#e5e2db',
    surfaces: [
      { id: 'h7-main', kind: 'stone', x: 0, z: 0, width: 7.4, length: 15.0, y: 0 },
      { id: 'h7-turf-tee', kind: 'turf', x: 0, z: 5.5, width: 4.2, length: 3.6, y: 0.015 },
      { id: 'h7-turf-cup', kind: 'turf', x: 0, z: -5.4, width: 4.6, length: 3.8, y: 0.015 },
      { id: 'h7-boost-l', kind: 'boost', x: -2.65, z: 0, width: 1.25, length: 2.6, y: 0.02, boostDirX: 0, boostDirZ: -1, boostAccel: 16 },
      { id: 'h7-boost-r', kind: 'boost', x: 2.65, z: 0, width: 1.25, length: 2.6, y: 0.02, boostDirX: 0, boostDirZ: -1, boostAccel: 16 },
    ],
    walls: [
      ...rectBorderWalls(0, 0, 7.4, 15.0, 0, 'stone'),
      // Angled brass corner deflectors
      { x: -2.95, z: -6.75, width: 2.0, length: 0.36, height: RAIL_H, yBottom: 0, angle: Math.PI / 4, style: 'brass' },
      { x: 2.95, z: -6.75, width: 2.0, length: 0.36, height: RAIL_H, yBottom: 0, angle: -Math.PI / 4, style: 'brass' },
      // Central low clockwork island dividers
      { x: -1.65, z: 0, width: 0.34, length: 2.4, height: RAIL_H, yBottom: 0, style: 'brass' },
      { x: 1.65, z: 0, width: 0.34, length: 2.4, height: RAIL_H, yBottom: 0, style: 'brass' },
    ],
    bumpers: [
      {
        id: 'h7-b1',
        x: 0,
        z: 0,
        yBottom: 0,
        radius: 0.56,
        height: 0.65,
        restitution: 1.2,
        kickSpeed: 2.6,
        style: 'brass',
      },
    ],
    spinners: [
      {
        id: 'h7-sp1',
        x: 0,
        z: 2.85,
        yBottom: 0,
        length: 4.5,
        thickness: 0.28,
        height: 0.54,
        angularSpeed: 1.2,
        phase: 0.2,
        arms: 2,
        style: 'brass',
      },
      {
        id: 'h7-sp2',
        x: 0,
        z: -2.85,
        yBottom: 0,
        length: 4.5,
        thickness: 0.28,
        height: 0.54,
        angularSpeed: -1.35,
        phase: 0.85,
        arms: 2,
        style: 'crimson',
      },
    ],
    gates: [],
    props: [
      { kind: 'hedge', x: -4.45, y: 0, z: 4.0, scale: 1.0, rotY: Math.PI / 2 },
      { kind: 'hedge', x: -4.45, y: 0, z: -4.0, scale: 1.0, rotY: Math.PI / 2 },
      { kind: 'hedge', x: 4.45, y: 0, z: 4.0, scale: 1.0, rotY: Math.PI / 2 },
      { kind: 'hedge', x: 4.45, y: 0, z: -4.0, scale: 1.0, rotY: Math.PI / 2 },
      { kind: 'lantern', x: -4.4, y: 0, z: 0, scale: 1.05 },
      { kind: 'lantern', x: 4.4, y: 0, z: 0, scale: 1.05 },
      { kind: 'bollard', x: -4.4, y: 0, z: 6.9, scale: 0.9 },
      { kind: 'bollard', x: 4.4, y: 0, z: 6.9, scale: 0.9 },
    ],
  },

  // =========================================================================
  // HOLE 8: Alpine Roller (Par 4)
  // =========================================================================
  {
    index: 7,
    number: 8,
    name: 'Alpine Roller',
    par: 4,
    theme: 'alpine',
    tee: { x: -1.4, y: 0.95, z: 6.2 },
    cup: { x: 1.4, y: 0.55, z: -7.1 },
    plinthWidth: 10.0,
    plinthLength: 19.6,
    plinthBottomY: -1.1,
    plinthTopY: -0.02,
    plinthColor: '#594233',
    turfColorA: '#357852',
    turfColorB: '#418c62',
    trimColor: '#c9a66b',
    accentColor: '#9e3a32',
    skyTint: '#dfe8ef',
    surfaces: [
      // Start high terrace
      { id: 'h8-start', kind: 'turf', x: 0, z: 5.5, width: 6.4, length: 4.4, y: 0.95 },
      // Long downhill roller ramp
      {
        id: 'h8-ramp-down',
        kind: 'ramp',
        x: 0,
        z: 1.5,
        width: 5.0,
        length: 3.6,
        y: 0,
        slopeAxis: 'z',
        yMin: 0,
        yMax: 0.95,
      },
      // Mid valley
      { id: 'h8-valley', kind: 'turf', x: 0, z: -2.0, width: 6.4, length: 3.4, y: 0 },
      // Sand drift on left edge of valley
      { id: 'h8-sand', kind: 'sand', x: -2.15, z: -2.0, width: 1.8, length: 2.6, y: 0.015 },
      // Uphill approach ramp
      {
        id: 'h8-ramp-up',
        kind: 'ramp',
        x: 0,
        z: -4.7,
        width: 4.6,
        length: 2.0,
        y: 0,
        slopeAxis: 'z',
        yMin: 0.55,
        yMax: 0,
      },
      // Final upper cabin green
      { id: 'h8-end', kind: 'turf', x: 0, z: -7.1, width: 6.4, length: 2.8, y: 0.55 },
    ],
    walls: [
      // Start terrace walls
      { x: 0, z: 7.87, width: 6.4, length: RAIL_T, height: RAIL_H, yBottom: 0.95, style: 'wood' },
      { x: -3.37, z: 5.5, width: RAIL_T, length: 4.74, height: RAIL_H, yBottom: 0.95, style: 'wood' },
      { x: 3.37, z: 5.5, width: RAIL_T, length: 4.74, height: RAIL_H, yBottom: 0.95, style: 'wood' },
      { x: -2.85, z: 3.13, width: 0.72, length: RAIL_T, height: RAIL_H, yBottom: 0.95, style: 'wood' },
      { x: 2.85, z: 3.13, width: 0.72, length: RAIL_T, height: RAIL_H, yBottom: 0.95, style: 'wood' },
      // Downhill ramp side rails
      ...sideRails(0, 1.5, 5.0, 3.8, 0, 'wood', 1.45, 0.3),
      // Mid valley side walls
      { x: -3.37, z: -2.0, width: RAIL_T, length: 3.8, height: RAIL_H, yBottom: 0, style: 'stone' },
      { x: 3.37, z: -2.0, width: RAIL_T, length: 3.8, height: RAIL_H, yBottom: 0, style: 'stone' },
      // Uphill ramp side rails
      ...sideRails(0, -4.7, 4.6, 2.2, 0, 'wood', 1.05, 0.3),
      // End green perimeter
      { x: 0, z: -8.67, width: 6.4, length: RAIL_T, height: RAIL_H, yBottom: 0.55, style: 'wood' },
      { x: -3.37, z: -7.1, width: RAIL_T, length: 3.14, height: RAIL_H, yBottom: 0.55, style: 'wood' },
      { x: 3.37, z: -7.1, width: RAIL_T, length: 3.14, height: RAIL_H, yBottom: 0.55, style: 'wood' },
      { x: -2.75, z: -5.53, width: 0.92, length: RAIL_T, height: RAIL_H, yBottom: 0.55, style: 'wood' },
      { x: 2.75, z: -5.53, width: 0.92, length: RAIL_T, height: RAIL_H, yBottom: 0.55, style: 'wood' },
      // Subtle angled corner bank behind tee-line
      { x: 2.55, z: -7.95, width: 1.55, length: 0.34, height: RAIL_H, yBottom: 0.55, angle: -Math.PI / 4, style: 'brass' },
    ],
    bumpers: [
      {
        id: 'h8-b1',
        x: 0.4,
        z: 5.1,
        yBottom: 0.95,
        radius: 0.42,
        height: 0.55,
        restitution: 1.1,
        kickSpeed: 1.8,
        style: 'wood',
      },
    ],
    spinners: [],
    gates: [
      {
        id: 'h8-gate',
        x: 0,
        z: -2.0,
        yBottom: 0,
        width: 2.1,
        length: 0.48,
        height: 0.65,
        moveAxis: 'x',
        moveRange: 1.9,
        moveSpeed: 1.55,
        movePhase: 0.4,
        restitution: 0.95,
        style: 'wood',
      },
    ],
    props: [
      { kind: 'cabin', x: -3.55, y: 0, z: -6.8, scale: 0.95, rotY: Math.PI * 0.4 },
      { kind: 'pine', x: 3.95, y: 0, z: -7.2, scale: 1.2 },
      { kind: 'pine', x: 4.15, y: 0, z: -5.2, scale: 0.9 },
      { kind: 'pine', x: -4.1, y: 0, z: 1.4, scale: 1.15 },
      { kind: 'pine', x: 4.1, y: 0, z: 2.6, scale: 1.05 },
      { kind: 'pine', x: -4.0, y: 0, z: 5.8, scale: 0.92 },
      { kind: 'rock', x: 3.95, y: 0, z: -1.8, scale: 1.0 },
      { kind: 'lantern', x: -2.85, y: 0.95, z: 7.0, scale: 0.85 },
      { kind: 'lantern', x: 2.85, y: 0.95, z: 7.0, scale: 0.85 },
    ],
  },

  // =========================================================================
  // HOLE 9: Grand Observatory (Par 5)
  // =========================================================================
  {
    index: 8,
    number: 9,
    name: 'Grand Observatory',
    par: 5,
    theme: 'observatory',
    tee: { x: 0, y: 0, z: 7.2 },
    cup: { x: 0, y: 1.25, z: -6.9 },
    plinthWidth: 11.4,
    plinthLength: 20.6,
    plinthBottomY: -1.15,
    plinthTopY: -0.34,
    plinthColor: '#45352b',
    turfColorA: '#327858',
    turfColorB: '#3e8c68',
    trimColor: '#dfb458',
    accentColor: '#c94c38',
    skyTint: '#e8e2d3',
    surfaces: [
      // Opening tee plaza
      { id: 'h9-tee', kind: 'turf', x: 0, z: 6.7, width: 7.2, length: 4.0, y: 0 },
      // Opening boost pad aiming straight onto the first ramp
      {
        id: 'h9-boost',
        kind: 'boost',
        x: 0,
        z: 5.3,
        width: 1.4,
        length: 1.6,
        y: 0.02,
        boostDirX: 0,
        boostDirZ: -1,
        boostAccel: 19,
      },
      // First ramp rising to mid observatory bridge
      {
        id: 'h9-ramp1',
        kind: 'ramp',
        x: 0,
        z: 3.3,
        width: 5.0,
        length: 2.8,
        y: 0,
        slopeAxis: 'z',
        yMin: 0.6,
        yMax: 0,
      },
      // Decorative water basins flanking the mid courtyard
      { id: 'h9-water-l', kind: 'water', x: -3.2, z: -0.35, width: 1.6, length: 4.5, y: -0.18 },
      { id: 'h9-water-r', kind: 'water', x: 3.2, z: -0.35, width: 1.6, length: 4.5, y: -0.18 },
      // Central raised courtyard bridge between water basins
      { id: 'h9-mid', kind: 'stone', x: 0, z: -0.35, width: 4.8, length: 4.5, y: 0.6 },
      // Final ramp climbing up to the crown green
      {
        id: 'h9-ramp2',
        kind: 'ramp',
        x: 0,
        z: -3.6,
        width: 4.2,
        length: 2.0,
        y: 0,
        slopeAxis: 'z',
        yMin: 1.25,
        yMax: 0.6,
      },
      // Grand Observatory crown green
      { id: 'h9-crown', kind: 'turf', x: 0, z: -6.7, width: 6.8, length: 4.2, y: 1.25 },
    ],
    walls: [
      // Tee plaza border
      { x: 0, z: 8.87, width: 7.2, length: RAIL_T, height: RAIL_H, yBottom: 0, style: 'brass' },
      { x: -3.77, z: 6.7, width: RAIL_T, length: 4.34, height: RAIL_H, yBottom: 0, style: 'brass' },
      { x: 3.77, z: 6.7, width: RAIL_T, length: 4.34, height: RAIL_H, yBottom: 0, style: 'brass' },
      { x: -3.15, z: 4.53, width: 1.24, length: RAIL_T, height: RAIL_H, yBottom: 0, style: 'brass' },
      { x: 3.15, z: 4.53, width: 1.24, length: RAIL_T, height: RAIL_H, yBottom: 0, style: 'brass' },
      // First ramp side rails
      ...sideRails(0, 3.3, 5.0, 2.95, 0, 'brass', 1.1, 0.3),
      // Mid courtyard leaves edges low/open over flanking water basins with short corner bollards
      // Final ramp side rails
      ...sideRails(0, -3.6, 4.2, 2.15, 0.6, 'brass', 1.15, 0.3),
      // Crown green walls
      { x: 0, z: -8.97, width: 6.8, length: RAIL_T, height: RAIL_H, yBottom: 1.25, style: 'brass' },
      { x: -3.57, z: -6.7, width: RAIL_T, length: 4.54, height: RAIL_H, yBottom: 1.25, style: 'brass' },
      { x: 3.57, z: -6.7, width: RAIL_T, length: 4.54, height: RAIL_H, yBottom: 1.25, style: 'brass' },
      { x: -2.85, z: -4.43, width: 1.44, length: RAIL_T, height: RAIL_H, yBottom: 1.25, style: 'brass' },
      { x: 2.85, z: -4.43, width: 1.44, length: RAIL_T, height: RAIL_H, yBottom: 1.25, style: 'brass' },
      // Funnel back corners on crown green
      { x: -2.65, z: -8.05, width: 1.85, length: 0.34, height: RAIL_H, yBottom: 1.25, angle: Math.PI / 4, style: 'brass' },
      { x: 2.65, z: -8.05, width: 1.85, length: 0.34, height: RAIL_H, yBottom: 1.25, angle: -Math.PI / 4, style: 'brass' },
    ],
    bumpers: [
      {
        id: 'h9-b1',
        x: -1.45,
        z: 1.1,
        yBottom: 0.6,
        radius: 0.42,
        height: 0.56,
        restitution: 1.2,
        kickSpeed: 2.4,
        moveAxis: 'x',
        moveRange: 0.65,
        moveSpeed: 1.5,
        movePhase: 0,
        style: 'crimson',
      },
      {
        id: 'h9-b2',
        x: 1.45,
        z: 1.1,
        yBottom: 0.6,
        radius: 0.42,
        height: 0.56,
        restitution: 1.2,
        kickSpeed: 2.4,
        moveAxis: 'x',
        moveRange: 0.65,
        moveSpeed: 1.5,
        movePhase: Math.PI,
        style: 'crimson',
      },
    ],
    spinners: [
      {
        id: 'h9-spinner',
        x: 0,
        z: -0.9,
        yBottom: 0.6,
        length: 3.3,
        thickness: 0.25,
        height: 0.52,
        angularSpeed: 1.45,
        phase: 0.5,
        arms: 1,
        style: 'brass',
      },
    ],
    gates: [],
    props: [
      { kind: 'observatory', x: 0, y: 1.25, z: -9.55, scale: 1.05 },
      { kind: 'cypress', x: -4.45, y: -0.34, z: -6.8, scale: 1.15 },
      { kind: 'cypress', x: 4.45, y: -0.34, z: -6.8, scale: 1.15 },
      { kind: 'lantern', x: -4.3, y: -0.34, z: 6.8, scale: 0.98 },
      { kind: 'lantern', x: 4.3, y: -0.34, z: 6.8, scale: 0.98 },
      { kind: 'lantern', x: -4.3, y: -0.34, z: -0.35, scale: 0.98 },
      { kind: 'lantern', x: 4.3, y: -0.34, z: -0.35, scale: 0.98 },
      { kind: 'oak', x: -4.5, y: -0.34, z: 3.4, scale: 0.95 },
      { kind: 'oak', x: 4.5, y: -0.34, z: 3.4, scale: 0.95 },
      { kind: 'lilypad', x: -3.2, y: -0.15, z: -0.4, scale: 0.78 },
      { kind: 'lilypad', x: 3.2, y: -0.15, z: 0.5, scale: 0.82 },
    ],
  },
];

export const TOTAL_HOLES = COURSES.length;
