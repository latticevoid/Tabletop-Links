import * as THREE from 'three';
import type { PropDef } from './types';
import type { TextureLibrary } from './textures';

/**
 * Shared material cache for procedural diorama miniatures (varied roughness & metalness).
 */
export interface PropMaterials {
  brass: THREE.MeshStandardMaterial;
  darkBrass: THREE.MeshStandardMaterial;
  walnut: THREE.MeshStandardMaterial;
  creamPlaster: THREE.MeshStandardMaterial;
  stone: THREE.MeshStandardMaterial;
  terracotta: THREE.MeshStandardMaterial;
  crimson: THREE.MeshStandardMaterial;
  leafDark: THREE.MeshStandardMaterial;
  leafMid: THREE.MeshStandardMaterial;
  leafPine: THREE.MeshStandardMaterial;
  trunk: THREE.MeshStandardMaterial;
  warmWindow: THREE.MeshStandardMaterial;
  snow: THREE.MeshStandardMaterial;
  canvasSail: THREE.MeshStandardMaterial;
  glassDome: THREE.MeshStandardMaterial;
  lighthouse: THREE.MeshStandardMaterial;
  cactus: THREE.MeshStandardMaterial;
  dispose(): void;
}

export function createPropMaterials(textures: TextureLibrary): PropMaterials {
  const list: THREE.Material[] = [];
  const track = <T extends THREE.Material>(m: T): T => {
    list.push(m);
    return m;
  };

  return {
    brass: track(new THREE.MeshStandardMaterial({ color: 0xd9ab4c, metalness: 0.85, roughness: 0.24 })),
    darkBrass: track(new THREE.MeshStandardMaterial({ color: 0x8f6b29, metalness: 0.82, roughness: 0.34 })),
    walnut: track(new THREE.MeshStandardMaterial({ color: 0xffffff, map: textures.woodMap, bumpMap: textures.woodBump, bumpScale: 0.025, roughness: 0.72, metalness: 0.04 })),
    creamPlaster: track(new THREE.MeshStandardMaterial({ color: 0xf1e8d6, roughness: 0.88, metalness: 0.02 })),
    stone: track(new THREE.MeshStandardMaterial({ color: 0xffffff, map: textures.stoneMap, bumpMap: textures.stoneBump, bumpScale: 0.03, roughness: 0.85, metalness: 0.02 })),
    terracotta: track(new THREE.MeshStandardMaterial({ color: 0xc26542, roughness: 0.86, metalness: 0.02 })),
    crimson: track(new THREE.MeshStandardMaterial({ color: 0xb93c2b, roughness: 0.42, metalness: 0.08 })),
    leafDark: track(new THREE.MeshStandardMaterial({ color: 0x2f5e39, roughness: 0.88, metalness: 0.0 })),
    leafMid: track(new THREE.MeshStandardMaterial({ color: 0x4b8045, roughness: 0.84, metalness: 0.0 })),
    leafPine: track(new THREE.MeshStandardMaterial({ color: 0x295240, roughness: 0.9, metalness: 0.0 })),
    trunk: track(new THREE.MeshStandardMaterial({ color: 0x5c3e26, roughness: 0.92, metalness: 0.0 })),
    warmWindow: track(new THREE.MeshStandardMaterial({ color: 0xffe4a0, emissive: 0xffb94d, emissiveIntensity: 0.7, roughness: 0.2, metalness: 0.1 })),
    snow: track(new THREE.MeshStandardMaterial({ color: 0xf7f5ef, roughness: 0.92, metalness: 0.0 })),
    canvasSail: track(new THREE.MeshStandardMaterial({ color: 0xfbf4e4, roughness: 0.88, metalness: 0.0, side: THREE.DoubleSide })),
    glassDome: track(new THREE.MeshStandardMaterial({ color: 0xcde7f2, roughness: 0.12, metalness: 0.25, transparent: true, opacity: 0.72 })),
    lighthouse: track(new THREE.MeshStandardMaterial({ color: 0xffffff, map: textures.lighthouseStripeMap, roughness: 0.65, metalness: 0.05 })),
    cactus: track(new THREE.MeshStandardMaterial({ color: 0x4b7d48, roughness: 0.84, metalness: 0.0 })),
    dispose() {
      for (const m of list) m.dispose();
    },
  };
}

function enableShadows(obj: THREE.Object3D, cast = true, receive = true) {
  obj.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      child.castShadow = cast;
      child.receiveShadow = receive;
    }
  });
}

/**
 * Builds composite 3-12 part miniature diorama props, pivoted at bottom-center (y = 0).
 */
export function buildProp(def: PropDef, mats: PropMaterials): THREE.Group {
  const g = new THREE.Group();
  g.position.set(def.x, def.y, def.z);
  g.rotation.y = def.rotY ?? 0;
  g.scale.setScalar(def.scale ?? 1);

  switch (def.kind) {
    case 'cypress': {
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 0.55, 8), mats.trunk);
      trunk.position.y = 0.275;
      const tier1 = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.15, 9), mats.leafDark);
      tier1.position.y = 0.92;
      const tier2 = new THREE.Mesh(new THREE.ConeGeometry(0.32, 1.05, 9), mats.leafMid);
      tier2.position.y = 1.48;
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.65, 8), mats.leafDark);
      tip.position.y = 1.98;
      const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.24, 0.24, 10), mats.terracotta);
      pot.position.y = 0.12;
      g.add(pot, trunk, tier1, tier2, tip);
      break;
    }

    case 'oak': {
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.16, 0.85, 8), mats.trunk);
      trunk.position.y = 0.425;
      const crownA = new THREE.Mesh(new THREE.DodecahedronGeometry(0.56, 1), mats.leafMid);
      crownA.position.set(0, 1.18, 0);
      crownA.scale.set(1.05, 0.88, 1.0);
      const crownB = new THREE.Mesh(new THREE.DodecahedronGeometry(0.38, 1), mats.leafDark);
      crownB.position.set(0.32, 1.05, 0.18);
      const crownC = new THREE.Mesh(new THREE.DodecahedronGeometry(0.35, 1), mats.leafDark);
      crownC.position.set(-0.3, 1.12, -0.18);
      g.add(trunk, crownA, crownB, crownC);
      break;
    }

    case 'pine': {
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.14, 0.6, 8), mats.trunk);
      trunk.position.y = 0.3;
      const t1 = new THREE.Mesh(new THREE.ConeGeometry(0.62, 0.85, 8), mats.leafPine);
      t1.position.y = 0.88;
      const t2 = new THREE.Mesh(new THREE.ConeGeometry(0.48, 0.78, 8), mats.leafPine);
      t2.position.y = 1.38;
      const t3 = new THREE.Mesh(new THREE.ConeGeometry(0.33, 0.68, 8), mats.leafPine);
      t3.position.y = 1.84;
      const snowCap = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.28, 8), mats.snow);
      snowCap.position.y = 2.08;
      g.add(trunk, t1, t2, t3, snowCap);
      break;
    }

    case 'windmill_tower': {
      // Sits over the archway cheeks (left/right walls at ±2.0), creating a grand central miniature windmill
      const lintel = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.52, 1.24), mats.stone);
      lintel.position.set(0, 1.6, 0);
      const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.98, 1.68, 8), mats.creamPlaster);
      upper.position.set(0, 2.7, 0);
      const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.86, 0.86, 0.16, 8), mats.walnut);
      collar.position.set(0, 3.56, 0);
      const roof = new THREE.Mesh(new THREE.ConeGeometry(0.98, 1.0, 8), mats.crimson);
      roof.position.set(0, 4.14, 0);
      const finial = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), mats.brass);
      finial.position.set(0, 4.68, 0);
      const windowMesh = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.46, 0.12), mats.warmWindow);
      windowMesh.position.set(0, 3.05, 0.78);
      // Decorative timber arch trim over passage
      const trim = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.14, 1.32), mats.brass);
      trim.position.set(0, 1.36, 0);
      // Projecting horizontal brass axle shaft supporting rotor sails cleanly clear of gate cheeks
      const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 1.15, 10), mats.darkBrass);
      axle.rotation.x = Math.PI / 2;
      axle.position.set(0, 2.02, 0.58);
      g.add(lintel, upper, collar, roof, finial, windowMesh, trim, axle);
      break;
    }

    case 'birdhouse': {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 1.15, 8), mats.walnut);
      post.position.y = 0.575;
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.08, 0.56), mats.walnut);
      base.position.y = 1.16;
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.42, 0.44), mats.creamPlaster);
      body.position.y = 1.4;
      const roof = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.34, 4), mats.crimson);
      roof.position.y = 1.78;
      roof.rotation.y = Math.PI / 4;
      const hole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.06, 12), mats.darkBrass);
      hole.rotation.x = Math.PI / 2;
      hole.position.set(0, 1.42, 0.22);
      const perch = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.18, 6), mats.brass);
      perch.rotation.x = Math.PI / 2;
      perch.position.set(0, 1.28, 0.28);
      g.add(post, base, body, roof, hole, perch);
      break;
    }

    case 'lantern': {
      const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 0.14, 8), mats.darkBrass);
      foot.position.y = 0.07;
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.92, 8), mats.darkBrass);
      pole.position.y = 0.6;
      const cageBase = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.12, 0.08, 6), mats.brass);
      cageBase.position.y = 1.08;
      const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.26, 6), mats.warmWindow);
      glass.position.y = 1.24;
      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.18, 6), mats.darkBrass);
      cap.position.y = 1.45;
      g.add(foot, pole, cageBase, glass, cap);
      break;
    }

    case 'bench': {
      const legL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.34, 0.36), mats.darkBrass);
      legL.position.set(-0.48, 0.17, 0);
      const legR = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.34, 0.36), mats.darkBrass);
      legR.position.set(0.48, 0.17, 0);
      const seat = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.07, 0.4), mats.walnut);
      seat.position.set(0, 0.36, 0);
      const back = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.34, 0.07), mats.walnut);
      back.position.set(0, 0.6, -0.17);
      back.rotation.x = -0.12;
      g.add(legL, legR, seat, back);
      break;
    }

    case 'bollard': {
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.14, 12), mats.stone);
      base.position.y = 0.07;
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.15, 0.56, 12), mats.darkBrass);
      body.position.y = 0.42;
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.025, 8, 16), mats.brass);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 0.62;
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.125, 12, 10), mats.brass);
      cap.position.y = 0.7;
      g.add(base, body, ring, cap);
      break;
    }

    case 'hedge': {
      const planter = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.24, 0.62), mats.stone);
      planter.position.y = 0.12;
      const bush = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.52, 0.52), mats.leafDark);
      bush.position.y = 0.48;
      const top = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.18, 0.42), mats.leafMid);
      top.position.y = 0.76;
      g.add(planter, bush, top);
      break;
    }

    case 'rock': {
      const r1 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.45, 0), mats.stone);
      r1.scale.set(1.2, 0.78, 1.0);
      r1.position.set(0, 0.28, 0);
      const r2 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.28, 0), mats.terracotta);
      r2.scale.set(1.0, 0.85, 0.9);
      r2.position.set(0.32, 0.18, 0.2);
      g.add(r1, r2);
      break;
    }

    case 'lilypad': {
      const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.04, 14, 1, false, 0.25, Math.PI * 1.85), mats.leafMid);
      pad.position.y = 0.02;
      const flower = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.16, 6), mats.creamPlaster);
      flower.position.set(0.08, 0.09, -0.05);
      flower.rotation.x = Math.PI;
      const center = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 8), mats.brass);
      center.position.set(0.08, 0.11, -0.05);
      g.add(pad, flower, center);
      break;
    }

    case 'lighthouse': {
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.78, 0.45, 10), mats.stone);
      base.position.y = 0.225;
      const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.56, 2.35, 14), mats.lighthouse);
      tower.position.y = 1.6;
      const deck = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.42, 0.16, 12), mats.darkBrass);
      deck.position.y = 2.84;
      const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.31, 0.31, 0.48, 12), mats.warmWindow);
      glass.position.y = 3.16;
      const roof = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.45, 12), mats.crimson);
      roof.position.y = 3.6;
      const spire = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), mats.brass);
      spire.position.y = 3.86;
      g.add(base, tower, deck, glass, roof, spire);
      break;
    }

    case 'cactus': {
      const stem = new THREE.Mesh(new THREE.CapsuleGeometry(0.15, 1.05, 6, 10), mats.cactus);
      stem.position.y = 0.68;
      const armL = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.42, 5, 8), mats.cactus);
      armL.position.set(-0.28, 0.85, 0);
      armL.rotation.z = 0.2;
      const jointL = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.16, 0.16), mats.cactus);
      jointL.position.set(-0.16, 0.65, 0);
      const armR = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.34, 5, 8), mats.cactus);
      armR.position.set(0.26, 0.96, 0);
      const jointR = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.15, 0.15), mats.cactus);
      jointR.position.set(0.14, 0.78, 0);
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 0.12, 8), mats.terracotta);
      base.position.y = 0.06;
      g.add(base, stem, armL, jointL, armR, jointR);
      break;
    }

    case 'mesa_arch': {
      const colL = new THREE.Mesh(new THREE.BoxGeometry(0.75, 2.2, 0.9), mats.terracotta);
      colL.position.set(-1.65, 1.1, 0);
      const colR = new THREE.Mesh(new THREE.BoxGeometry(0.75, 2.2, 0.9), mats.terracotta);
      colR.position.set(1.65, 1.1, 0);
      const span = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.65, 1.05), mats.terracotta);
      span.position.set(0, 2.38, 0);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.32, 0.85), mats.stone);
      cap.position.set(0, 2.84, 0);
      g.add(colL, colR, span, cap);
      break;
    }

    case 'cabin': {
      const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.25, 1.45), mats.stone);
      plinth.position.y = 0.125;
      const walls = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.95, 1.25), mats.walnut);
      walls.position.y = 0.72;
      const roof = new THREE.Mesh(new THREE.ConeGeometry(1.22, 0.88, 4), mats.snow);
      roof.position.y = 1.6;
      roof.rotation.y = Math.PI / 4;
      roof.scale.set(1.15, 1.0, 1.0);
      const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.75, 0.28), mats.stone);
      chimney.position.set(0.45, 1.65, -0.2);
      const win = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.36, 0.08), mats.warmWindow);
      win.position.set(0, 0.78, 0.64);
      const door = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.56, 0.08), mats.crimson);
      door.position.set(0.42, 0.53, 0.64);
      g.add(plinth, walls, roof, chimney, win, door);
      break;
    }

    case 'observatory': {
      const stepBase = new THREE.Mesh(new THREE.CylinderGeometry(1.68, 1.85, 0.35, 16), mats.stone);
      stepBase.position.y = 0.175;
      const drum = new THREE.Mesh(new THREE.CylinderGeometry(1.38, 1.42, 1.85, 18), mats.creamPlaster);
      drum.position.y = 1.25;
      const cornice = new THREE.Mesh(new THREE.CylinderGeometry(1.52, 1.44, 0.22, 18), mats.brass);
      cornice.position.y = 2.24;
      const dome = new THREE.Mesh(new THREE.SphereGeometry(1.32, 20, 14, 0, Math.PI * 2, 0, Math.PI / 2), mats.darkBrass);
      dome.position.y = 2.32;
      const band = new THREE.Mesh(new THREE.TorusGeometry(1.32, 0.06, 8, 24), mats.brass);
      band.rotation.x = Math.PI / 2;
      band.position.y = 2.34;
      // Peeking brass telescope tube
      const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 1.35, 12), mats.brass);
      tube.rotation.x = Math.PI * 0.32;
      tube.position.set(0, 3.05, 0.92);
      const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.08, 12), mats.glassDome);
      lens.rotation.x = Math.PI * 0.32;
      lens.position.set(0, 3.4, 1.48);
      const door = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.88, 0.14), mats.walnut);
      door.position.set(0, 0.78, 1.4);
      const finial = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), mats.brass);
      finial.position.y = 3.72;
      g.add(stepBase, drum, cornice, dome, band, tube, lens, door, finial);
      break;
    }

    default:
      break;
  }

  enableShadows(g, true, true);
  return g;
}

/**
 * Builds the 4-sail rotating windmill rotor mounted in front of the Hole 2 windmill arch.
 */
export function createWindmillRotor(mats: PropMaterials): THREE.Group {
  const rotor = new THREE.Group();
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.38, 12), mats.brass);
  hub.rotation.x = Math.PI / 2;
  rotor.add(hub);

  const bladeLen = 2.02;
  for (let i = 0; i < 4; i++) {
    const arm = new THREE.Group();
    arm.rotation.z = (i * Math.PI) / 2;
    const spar = new THREE.Mesh(new THREE.BoxGeometry(0.09, bladeLen, 0.08), mats.walnut);
    spar.position.y = bladeLen * 0.5;
    const sail = new THREE.Mesh(new THREE.BoxGeometry(0.46, bladeLen * 0.78, 0.04), mats.canvasSail);
    sail.position.set(0.23, bladeLen * 0.56, 0.03);
    const tip = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.12, 0.06), mats.crimson);
    tip.position.set(0.23, bladeLen * 0.94, 0.03);
    arm.add(spar, sail, tip);
    rotor.add(arm);
  }
  enableShadows(rotor, true, false);
  return rotor;
}

export interface FlagstickRig {
  group: THREE.Group;
  pennant: THREE.Mesh;
  basePositions: Float32Array;
  cupRing: THREE.Mesh;
}

/**
 * Builds the brass cup rim, deep dark well, tapered flagstick, and animated cloth pennant.
 */
export function createFlagstick(
  cupRadius: number,
  accentHex: string,
  mats: PropMaterials
): FlagstickRig {
  const group = new THREE.Group();

  // Dark inner cup well (slightly raised to avoid Z-fighting)
  const wellMat = new THREE.MeshStandardMaterial({ color: 0x161210, roughness: 0.95, metalness: 0.0 });
  const well = new THREE.Mesh(new THREE.CircleGeometry(cupRadius * 0.94, 24), wellMat);
  well.rotation.x = -Math.PI / 2;
  well.position.y = 0.012;
  group.add(well);

  // Inner cup wall lining for depth cue
  const liner = new THREE.Mesh(
    new THREE.CylinderGeometry(cupRadius * 0.96, cupRadius * 0.88, 0.45, 24, 1, true),
    new THREE.MeshStandardMaterial({ color: 0x241d17, side: THREE.BackSide, roughness: 0.9 })
  );
  liner.position.y = -0.22;
  group.add(liner);

  // Polished brass cup rim collar
  const cupRing = new THREE.Mesh(
    new THREE.TorusGeometry(cupRadius * 0.98, 0.048, 10, 28),
    mats.brass
  );
  cupRing.rotation.x = Math.PI / 2;
  cupRing.position.y = 0.022;
  cupRing.receiveShadow = true;
  group.add(cupRing);

  // Subtle brass flagstick pole
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.042, 2.35, 10), mats.brass);
  pole.position.y = 1.18;
  pole.castShadow = true;
  group.add(pole);

  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 10), mats.brass);
  finial.position.y = 2.38;
  group.add(finial);

  // Subdivided pennant triangle for smooth fluttering breeze animation
  const segX = 6;
  const pennantGeo = new THREE.PlaneGeometry(0.95, 0.56, segX, 2);
  const pos = pennantGeo.attributes.position as THREE.BufferAttribute;
  // Taper right edge to a swallow/pennant point and shift pivot to left edge
  for (let i = 0; i < pos.count; i++) {
    const px = pos.getX(i) + 0.475; // 0..0.95
    const t = px / 0.95;
    const py = pos.getY(i) * (1 - t * 0.85);
    pos.setX(i, px);
    pos.setY(i, py);
  }
  pennantGeo.computeVertexNormals();
  const basePositions = new Float32Array(pos.array as Float32Array);

  const pennantMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(accentHex),
    roughness: 0.78,
    metalness: 0.04,
    side: THREE.DoubleSide,
  });
  const pennant = new THREE.Mesh(pennantGeo, pennantMat);
  pennant.position.set(0.02, 2.02, 0);
  pennant.castShadow = true;
  group.add(pennant);

  return { group, pennant, basePositions, cupRing };
}

/**
 * Builds the composite miniature walnut-and-brass mallet putter club used for pullback aiming.
 */
export function createPutterRig(mats: PropMaterials): THREE.Group {
  const putter = new THREE.Group();
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.22, 0.24), mats.walnut);
  head.position.set(0, 0.14, 0.16);
  const sole = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.05, 0.26), mats.brass);
  sole.position.set(0, 0.04, 0.16);
  const face = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.16, 0.04), mats.brass);
  face.position.set(0, 0.14, 0.03);
  const hosel = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 0.18, 8), mats.brass);
  hosel.position.set(0.18, 0.3, 0.18);
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.032, 1.35, 8), mats.darkBrass);
  shaft.position.set(0.32, 0.96, 0.18);
  shaft.rotation.z = -0.22;
  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.038, 0.34, 8), mats.crimson);
  grip.position.set(0.47, 1.62, 0.18);
  grip.rotation.z = -0.22;
  putter.add(head, sole, face, hosel, shaft, grip);
  enableShadows(putter, true, false);
  return putter;
}
