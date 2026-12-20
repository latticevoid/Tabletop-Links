import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { GolfAudio } from './audio';
import { BALL_RADIUS, COURSES, CUP_RADIUS, TOTAL_HOLES } from './courses';
import {
  createBallAtTee,
  getBumperPose,
  getGatePose,
  getSpinnerAngle,
  isBallAtRest,
  launchBall,
  predictAimPath,
  resetBallToSafe,
  stepBallPhysics,
} from './physics';
import {
  buildProp,
  createFlagstick,
  createPropMaterials,
  createPutterRig,
  createWindmillRotor,
  type FlagstickRig,
  type PropMaterials,
} from './props';
import {
  applyCourseRecord,
  applyHoleRecord,
  computeScoreTotals,
  getScoreLabel,
  loadProgress,
  saveProgress,
} from './rules';
import { createTextureLibrary, type TextureLibrary } from './textures';
import type {
  BallState,
  CameraMode,
  CourseProgress,
  GamePhase,
  HoleDef,
  HudSnapshot,
  PhysicsEvent,
  SurfaceDef,
  WallDef,
} from './types';

interface Particle {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  rx: number;
  ry: number;
  rz: number;
  vrx: number;
  vry: number;
  vrz: number;
  scale: number;
  life: number;
  maxLife: number;
  gravity: number;
  drag: number;
  color: THREE.Color;
}

const PARTICLE_COUNT = 160;
const AIM_DOT_COUNT = 15;
const MAX_DRAG_WORLD = 4.6;
const DRAG_DEADZONE = 0.22;

const CONFETTI_COLORS = [
  0xe3b149, // warm brass gold
  0xc94a34, // terracotta crimson
  0xfbf4e4, // ivory
  0x3f915e, // fairway emerald
  0x3b86a8, // harbor blue
  0xf29f4b, // marigold
];

export interface EngineCallbacks {
  onHudChange: (snapshot: HudSnapshot) => void;
  onPowerRefUpdate?: (visible: boolean, power01: number) => void;
}

function detectSoftwareGl(): boolean {
  try {
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2') || probe.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

export class TabletopGolfEngine {
  private container: HTMLElement;
  private callbacks: EngineCallbacks;
  private isSoftwareGl: boolean;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private textures: TextureLibrary;
  private propMats: PropMaterials;
  private audio = new GolfAudio();

  // Persistent scene objects
  private holeGroup = new THREE.Group();
  private ballMesh: THREE.Mesh;
  private ballShadow: THREE.Mesh;
  private putterRig: THREE.Group;
  private aimDots: THREE.InstancedMesh;
  private aimRing: THREE.Mesh;
  private particleMesh: THREE.InstancedMesh;
  private particles: Particle[] = [];
  private studioTable: THREE.Mesh;
  private keyLight: THREE.DirectionalLight;
  private flagRig: FlagstickRig | null = null;
  private windmillRotor: THREE.Group | null = null;
  private waterMeshes: THREE.Mesh[] = [];
  private boostMeshes: { mesh: THREE.Mesh; tex: THREE.Texture }[] = [];
  private bumperMeshes = new Map<string, { group: THREE.Group; flash: number; mat: THREE.MeshStandardMaterial }>();
  private spinnerMeshes = new Map<string, THREE.Group>();
  private gateMeshes = new Map<string, THREE.Group>();

  // Hole-scoped disposable resources
  private holeGeos: THREE.BufferGeometry[] = [];
  private holeMats: THREE.Material[] = [];

  // Pre-allocated math helpers (zero GC inside animation loop)
  private _dummy = new THREE.Object3D();
  private _vec3 = new THREE.Vector3();
  private _vec3B = new THREE.Vector3();
  private _camTargetPos = new THREE.Vector3(0, 9, 14);
  private _camTargetLook = new THREE.Vector3(0, 0, 0);
  private _camCurrentPos = new THREE.Vector3(0, 9, 14);
  private _camCurrentLook = new THREE.Vector3(0, 0, 0);
  private _raycaster = new THREE.Raycaster();
  private _pointerNdc = new THREE.Vector2();
  private _dragPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  private _dragHit = new THREE.Vector3();
  private _colorScratch = new THREE.Color();

  // Game state
  private phase: GamePhase = 'title';
  private holeIndex = 0; // Active playing hole (0..8)
  private visualHoleIndex = 1; // Hole 2 Windmill showcased during title orbit!
  private ball: BallState = createBallAtTee(COURSES[0]);
  private strokes = 0;
  private scores: (number | null)[] = new Array(TOTAL_HOLES).fill(null);
  private progress: CourseProgress = loadProgress();
  private lastEventLabel: string | null = null;
  private lastEventTone: HudSnapshot['lastEventTone'] = null;
  private isNewBestCourse = false;
  private lastHoleStrokes = 0;
  private lastHolePar = 2;

  // Timing & feel
  private simTime = 0;
  private lastFrameTime = 0;
  private frameId = 0;
  private disposed = false;
  private hitstopTimer = 0;
  private trauma = 0;
  private waterResetTimer = 0;
  private holeCompleteTimer = 0;
  private puttSwingTimer = 0;
  private puttSwingDirX = 0;
  private puttSwingDirZ = -1;
  private puttSwingPower = 0;
  private celebrationBurstTimer = 0;

  // Camera & input state
  private cameraMode: CameraMode = 'follow';
  private camYaw = 0; // offset radians around ball
  private camZoom = 1.0;
  private isDraggingShot = false;
  private isOrbitDragging = false;
  private dragStartWorld = new THREE.Vector3();
  private dragStartScreenX = 0;
  private dragStartScreenY = 0;
  private orbitLastX = 0;
  private aimDirX = 0;
  private aimDirZ = -1;
  private aimPower = 0;
  private kbAimActive = false;
  private kbAimAngle = 0; // 0 = -Z forward
  private kbAimPower = 0.52;
  private heldKeys = new Set<string>();
  private pointerId: number | null = null;
  private physicsEvents: PhysicsEvent[] = [];
  private resizeObserver: ResizeObserver;
  private lastCanShoot = false;
  private lastHudPushTime = 0;

  constructor(container: HTMLElement, callbacks: EngineCallbacks) {
    this.container = container;
    this.callbacks = callbacks;
    this.isSoftwareGl = detectSoftwareGl();

    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 240);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.94;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(width, height);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.setAttribute('data-testid', 'golf-canvas');
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xe2d7c2);
    this.scene.fog = new THREE.FogExp2(0xe2d7c2, 0.0175);

    // Zero-dependency procedural studio environment reflections (calibrated so wood/felt keep rich contrast)
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    (this.scene as THREE.Scene & { environmentIntensity?: number }).environmentIntensity = 0.42;
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 140);

    // Balanced studio warm/cool 3-point lighting rig
    const hemi = new THREE.HemisphereLight(0xcde0f2, 0x7c6449, 0.44);
    hemi.position.set(0, 30, 0);
    this.scene.add(hemi);

    this.keyLight = new THREE.DirectionalLight(0xfff0d0, 1.48);
    this.keyLight.position.set(11, 19, 12);
    this.keyLight.castShadow = !this.isSoftwareGl;
    this.keyLight.shadow.mapSize.set(1024, 1024);
    this.keyLight.shadow.camera.near = 2;
    this.keyLight.shadow.camera.far = 48;
    const d = 14;
    this.keyLight.shadow.camera.left = -d;
    this.keyLight.shadow.camera.right = d;
    this.keyLight.shadow.camera.top = d;
    this.keyLight.shadow.camera.bottom = -d;
    this.keyLight.shadow.bias = -0.0005;
    this.keyLight.shadow.normalBias = 0.02;
    this.scene.add(this.keyLight);

    const rimLight = new THREE.DirectionalLight(0xbed7f0, 0.36);
    rimLight.position.set(-12, 10, -14);
    this.scene.add(rimLight);

    // Procedural textures & shared materials
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.textures = createTextureLibrary(maxAniso);
    this.propMats = createPropMaterials(this.textures);

    // Sunlit drafting studio table stretching under the diorama plinth to horizon fog
    const tableGeo = new THREE.PlaneGeometry(160, 160);
    const tableMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: this.textures.studioTableMap,
      roughness: 0.94,
      metalness: 0.0,
    });
    this.studioTable = new THREE.Mesh(tableGeo, tableMat);
    this.studioTable.rotation.x = -Math.PI / 2;
    this.studioTable.position.y = -1.12;
    this.studioTable.receiveShadow = true;
    this.scene.add(this.studioTable);

    // Diorama container group
    this.scene.add(this.holeGroup);

    // Golf ball (dimpled pearlescent clearcoat)
    const ballGeo = new THREE.SphereGeometry(BALL_RADIUS, 24, 24);
    const ballMat = new THREE.MeshPhysicalMaterial({
      color: 0xfbf8f1,
      roughness: 0.22,
      metalness: 0.02,
      clearcoat: 0.85,
      clearcoatRoughness: 0.14,
      bumpMap: this.textures.ballDimpleBump,
      bumpScale: 0.012,
    });
    this.ballMesh = new THREE.Mesh(ballGeo, ballMat);
    this.ballMesh.castShadow = true;
    this.ballMesh.receiveShadow = true;
    this.scene.add(this.ballMesh);

    // Soft radial contact shadow disc under the ball
    const shGeo = new THREE.CircleGeometry(BALL_RADIUS * 1.48, 20);
    const shMat = new THREE.MeshBasicMaterial({
      map: this.textures.contactShadowMap,
      transparent: true,
      depthWrite: false,
      opacity: 0.72,
    });
    this.ballShadow = new THREE.Mesh(shGeo, shMat);
    this.ballShadow.rotation.x = -Math.PI / 2;
    this.scene.add(this.ballShadow);

    // Composite mallet putter rig for pullback & swing feel
    this.putterRig = createPutterRig(this.propMats);
    this.putterRig.visible = false;
    this.scene.add(this.putterRig);

    // Instanced dotted aim trajectory preview
    const dotGeo = new THREE.SphereGeometry(0.085, 10, 10);
    const dotMat = new THREE.MeshBasicMaterial({
      color: 0xfff8e6,
      transparent: true,
      opacity: 0.92,
    });
    this.aimDots = new THREE.InstancedMesh(dotGeo, dotMat, AIM_DOT_COUNT);
    this.aimDots.frustumCulled = false;
    this.aimDots.visible = false;
    this.scene.add(this.aimDots);

    // Grounded aim power ring circling the ball
    const ringGeo = new THREE.RingGeometry(BALL_RADIUS + 0.12, BALL_RADIUS + 0.22, 32);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xe3b149,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
    });
    this.aimRing = new THREE.Mesh(ringGeo, ringMat);
    this.aimRing.rotation.x = -Math.PI / 2;
    this.aimRing.visible = false;
    this.scene.add(this.aimRing);

    // Pooled zero-GC InstancedMesh particle system (confetti, sparkles, water drops)
    const pGeo = new THREE.BoxGeometry(0.11, 0.11, 0.035);
    const pMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    this.particleMesh = new THREE.InstancedMesh(pGeo, pMat, PARTICLE_COUNT);
    this.particleMesh.frustumCulled = false;
    this.particleMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      this.particles.push({
        active: false,
        x: 0,
        y: -50,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        rx: 0,
        ry: 0,
        rz: 0,
        vrx: 0,
        vry: 0,
        vrz: 0,
        scale: 0,
        life: 0,
        maxLife: 1,
        gravity: 9.8,
        drag: 1.5,
        color: new THREE.Color(0xffffff),
      });
      this._dummy.position.set(0, -50, 0);
      this._dummy.scale.setScalar(0);
      this._dummy.updateMatrix();
      this.particleMesh.setMatrixAt(i, this._dummy.matrix);
      this.particleMesh.setColorAt(i, this._colorScratch.setHex(0xffffff));
    }
    this.particleMesh.instanceMatrix.needsUpdate = true;
    if (this.particleMesh.instanceColor) this.particleMesh.instanceColor.needsUpdate = true;
    this.scene.add(this.particleMesh);

    // Build initial title tour diorama (Hole 2 Windmill Gate looks fantastic alive!)
    this.buildHoleScene(this.visualHoleIndex);
    this.ball = createBallAtTee(COURSES[this.visualHoleIndex]);
    this.syncBallVisual();
    this.snapCameraForState();

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.bindEvents();

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(container);

    // Check URL autostart query param (do not call AudioContext.unlock before user gesture)
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      this.startCourse(false);
    } else {
      this.syncBodyDataset();
      this.emitHud(true);
    }

    this.lastFrameTime = performance.now();
    this.scheduleNextFrame();
  }

  private scheduleNextFrame(): void {
    if (this.disposed) return;
    if (this.isSoftwareGl) {
      this.afterDraw(() => this.tick());
    } else {
      this.frameId = requestAnimationFrame(() => this.tick());
    }
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || typeof gl.fenceSync !== 'function') {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private syncBodyDataset(): void {
    let stateAttr = 'title';
    if (this.phase === 'title') stateAttr = 'title';
    else if (this.phase === 'paused') stateAttr = 'paused';
    else if (this.phase === 'course_complete') stateAttr = 'gameover';
    else stateAttr = 'playing'; // playing & hole_complete
    document.body.dataset.state = stateAttr;
    document.body.dataset.phase = this.phase;
    document.body.dataset.hole = String(COURSES[this.holeIndex].number);
    document.body.dataset.strokes = String(this.strokes);
  }

  private emitHud(force = false): void {
    const now = performance.now();
    if (!force && now - this.lastHudPushTime < 100) return;
    this.lastHudPushTime = now;

    const hole = COURSES[this.holeIndex];
    const totals = computeScoreTotals(this.scores, COURSES);
    this.callbacks.onHudChange({
      phase: this.phase,
      holeIndex: this.holeIndex,
      holeNumber: hole.number,
      holeName: hole.name,
      par: hole.par,
      strokes: this.strokes,
      totalStrokes: totals.totalStrokes,
      totalParSoFar: totals.totalParCompleted,
      scores: [...this.scores],
      bestCourseTotal: this.progress.bestCourseTotal,
      bestHoles: { ...this.progress.bestHoles },
      canShoot: this.canPlayerShoot(),
      isAiming: this.isDraggingShot || this.kbAimActive,
      muted: this.audio.isMuted(),
      cameraMode: this.cameraMode,
      lastEventLabel: this.lastEventLabel,
      lastEventTone: this.lastEventTone,
      isNewBestCourse: this.isNewBestCourse,
      lastHoleStrokes: this.lastHoleStrokes,
      lastHolePar: this.lastHolePar,
    });
  }

  private canPlayerShoot(): boolean {
    return (
      this.phase === 'playing' &&
      !this.ball.inCup &&
      !this.ball.inWater &&
      this.puttSwingTimer <= 0 &&
      isBallAtRest(this.ball)
    );
  }

  // ================= PUBLIC ACTIONS =================

  public startCourse(unlockAudio = true): void {
    if (unlockAudio) this.audio.unlock();
    this.scores = new Array(TOTAL_HOLES).fill(null);
    this.isNewBestCourse = false;
    this.loadHole(0, 'playing');
  }

  public selectHole(index: number): void {
    this.audio.unlock();
    const clamped = Math.max(0, Math.min(TOTAL_HOLES - 1, index));
    this.loadHole(clamped, 'playing');
  }

  public nextHole(): void {
    this.audio.unlock();
    if (this.holeIndex < TOTAL_HOLES - 1) {
      this.loadHole(this.holeIndex + 1, 'playing');
    } else {
      this.finishCourse();
    }
  }

  public restartHole(): void {
    this.audio.unlock();
    this.loadHole(this.holeIndex, 'playing');
  }

  public returnToTitle(): void {
    this.phase = 'title';
    this.isDraggingShot = false;
    this.kbAimActive = false;
    this.heldKeys.clear();
    this.visualHoleIndex = 1;
    this.buildHoleScene(this.visualHoleIndex);
    this.ball = createBallAtTee(COURSES[this.visualHoleIndex]);
    this.syncBallVisual();
    this.callbacks.onPowerRefUpdate?.(false, 0);
    this.syncBodyDataset();
    this.emitHud(true);
  }

  public togglePause(): void {
    if (this.phase === 'playing') {
      this.phase = 'paused';
      this.isDraggingShot = false;
      this.kbAimActive = false;
      this.heldKeys.clear();
      this.callbacks.onPowerRefUpdate?.(false, 0);
    } else if (this.phase === 'paused') {
      this.phase = 'playing';
    }
    this.syncBodyDataset();
    this.emitHud(true);
  }

  public resumeGame(): void {
    if (this.phase === 'paused') {
      this.phase = 'playing';
      this.syncBodyDataset();
      this.emitHud(true);
    }
  }

  public toggleMute(): void {
    this.audio.unlock();
    this.audio.toggleMute();
    this.emitHud(true);
  }

  public cycleCameraMode(): void {
    if (this.cameraMode === 'follow') this.cameraMode = 'overview';
    else if (this.cameraMode === 'overview') this.cameraMode = 'low';
    else this.cameraMode = 'follow';
    this.emitHud(true);
  }

  public resetBallManual(): void {
    if (this.phase !== 'playing' && this.phase !== 'paused') return;
    this.restartHole();
  }

  private loadHole(index: number, nextPhase: GamePhase): void {
    this.holeIndex = index;
    this.visualHoleIndex = index;
    this.phase = nextPhase;
    this.strokes = 0;
    this.lastEventLabel = null;
    this.lastEventTone = null;
    this.isDraggingShot = false;
    this.kbAimActive = false;
    this.aimPower = 0;
    this.camYaw = 0;
    this.camZoom = 1.0;
    this.waterResetTimer = 0;
    this.holeCompleteTimer = 0;
    this.puttSwingTimer = 0;
    this.celebrationBurstTimer = 0;
    this.hitstopTimer = 0;
    this.trauma = 0;
    this.heldKeys.clear();

    const hole = COURSES[index];
    this.buildHoleScene(index);
    this.ball = createBallAtTee(hole);
    this.ball.restTimer = 1.0; // immediately ready to shoot!
    // Aim keyboard fallback straight from tee toward cup
    this.kbAimAngle = Math.atan2(-(hole.cup.x - hole.tee.x), -(hole.cup.z - hole.tee.z));
    this.syncBallVisual();
    this.snapCameraForState();
    this.callbacks.onPowerRefUpdate?.(false, 0);
    this.syncBodyDataset();
    this.emitHud(true);
  }

  private finishCourse(): void {
    const totals = computeScoreTotals(this.scores, COURSES);
    const { progress, isNewBest } = applyCourseRecord(this.progress, totals.totalStrokes);
    this.progress = progress;
    this.isNewBestCourse = isNewBest;
    saveProgress(progress);
    this.phase = 'course_complete';
    this.spawnCelebrationBurst(COURSES[this.holeIndex].cup, 120);
    this.audio.playCelebration(true, true);
    this.syncBodyDataset();
    this.emitHud(true);
  }

  // ================= DIORAMA SCENE BUILDER =================

  private clearHoleScene(): void {
    while (this.holeGroup.children.length > 0) {
      this.holeGroup.remove(this.holeGroup.children[0]);
    }
    for (const g of this.holeGeos) g.dispose();
    for (const m of this.holeMats) m.dispose();
    this.holeGeos = [];
    this.holeMats = [];
    this.bumperMeshes.clear();
    this.spinnerMeshes.clear();
    this.gateMeshes.clear();
    this.waterMeshes = [];
    this.boostMeshes = [];
    this.flagRig = null;
    this.windmillRotor = null;
  }

  private trackGeo<T extends THREE.BufferGeometry>(g: T): T {
    this.holeGeos.push(g);
    return g;
  }

  private trackMat<T extends THREE.Material>(m: T): T {
    this.holeMats.push(m);
    return m;
  }

  private buildHoleScene(index: number): void {
    this.clearHoleScene();
    const hole = COURSES[index];

    // Match studio sky/fog tint gently to the diorama mood
    const skyColor = new THREE.Color(hole.skyTint);
    this.scene.background = skyColor;
    if (this.scene.fog instanceof THREE.FogExp2) {
      this.scene.fog.color.copy(skyColor);
    }

    // 1. Sculpted architectural wooden plinth with brass corner brackets
    const plinthH = hole.plinthTopY - hole.plinthBottomY;
    const plinthGeo = this.trackGeo(
      new THREE.BoxGeometry(hole.plinthWidth, plinthH, hole.plinthLength)
    );
    const plinthMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: new THREE.Color(hole.plinthColor),
        map: this.textures.woodMap,
        bumpMap: this.textures.woodBump,
        bumpScale: 0.03,
        roughness: 0.72,
        metalness: 0.04,
      })
    );
    const plinth = new THREE.Mesh(plinthGeo, plinthMat);
    plinth.position.y = (hole.plinthTopY + hole.plinthBottomY) * 0.5;
    plinth.receiveShadow = true;
    plinth.castShadow = true;
    this.holeGroup.add(plinth);

    // Subtle tabletop plinth drop shadow card
    const pShadowGeo = this.trackGeo(
      new THREE.PlaneGeometry(hole.plinthWidth + 2.6, hole.plinthLength + 2.6)
    );
    const pShadowMat = this.trackMat(
      new THREE.MeshBasicMaterial({
        map: this.textures.contactShadowMap,
        transparent: true,
        depthWrite: false,
        opacity: 0.52,
      })
    );
    const pShadow = new THREE.Mesh(pShadowGeo, pShadowMat);
    pShadow.rotation.x = -Math.PI / 2;
    pShadow.position.y = -1.105;
    this.holeGroup.add(pShadow);

    // Brass rim band hugging the upper edge of the walnut plinth
    const rimGeo = this.trackGeo(
      new THREE.BoxGeometry(hole.plinthWidth + 0.14, 0.11, hole.plinthLength + 0.14)
    );
    const trimMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: new THREE.Color(hole.trimColor),
        metalness: 0.84,
        roughness: 0.28,
      })
    );
    const rim = new THREE.Mesh(rimGeo, trimMat);
    rim.position.y = hole.plinthTopY - 0.06;
    rim.receiveShadow = true;
    this.holeGroup.add(rim);

    // Brass corner rivets
    const capGeo = this.trackGeo(new THREE.BoxGeometry(0.45, plinthH + 0.08, 0.45));
    const hw = hole.plinthWidth * 0.5;
    const hl = hole.plinthLength * 0.5;
    [
      [-hw, -hl],
      [hw, -hl],
      [-hw, hl],
      [hw, hl],
    ].forEach(([cx, cz]) => {
      const corner = new THREE.Mesh(capGeo, trimMat);
      corner.position.set(cx, (hole.plinthTopY + hole.plinthBottomY) * 0.5, cz);
      corner.castShadow = true;
      this.holeGroup.add(corner);
    });

    // 2. Floor surfaces (turf, ramps, wood bridges, stone terraces, sand, boost, water)
    const turfTex = this.textures.makeTurfMap(hole.turfColorA, hole.turfColorB, 1, 2);
    for (const s of hole.surfaces) {
      this.buildSurfaceMesh(s, turfTex, hole.plinthTopY);
    }

    // 3. Outer & internal walls / rails
    for (const w of hole.walls) {
      this.buildWallMesh(w);
    }

    // 4. Static & moving bumpers
    for (const b of hole.bumpers) {
      const group = new THREE.Group();
      const baseRing = new THREE.Mesh(
        this.trackGeo(new THREE.CylinderGeometry(b.radius * 1.04, b.radius * 1.08, 0.12, 20)),
        this.propMats.darkBrass
      );
      baseRing.position.y = 0.06;
      const bodyColor =
        b.style === 'crimson'
          ? 0xc43f2f
          : b.style === 'wood'
            ? 0x8d5b34
            : 0xd9a848;
      const bodyMat = this.trackMat(
        new THREE.MeshStandardMaterial({
          color: bodyColor,
          roughness: b.style === 'brass' ? 0.25 : 0.42,
          metalness: b.style === 'brass' ? 0.8 : 0.18,
          emissive: 0x000000,
        })
      );
      const body = new THREE.Mesh(
        this.trackGeo(new THREE.CylinderGeometry(b.radius * 0.88, b.radius * 0.98, b.height * 0.72, 20)),
        bodyMat
      );
      body.position.y = 0.12 + b.height * 0.36;
      const collar = new THREE.Mesh(
        this.trackGeo(new THREE.TorusGeometry(b.radius * 0.86, 0.05, 8, 20)),
        this.propMats.brass
      );
      collar.rotation.x = Math.PI / 2;
      collar.position.y = 0.12 + b.height * 0.72;
      const dome = new THREE.Mesh(
        this.trackGeo(new THREE.SphereGeometry(b.radius * 0.86, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2)),
        this.propMats.brass
      );
      dome.position.y = 0.12 + b.height * 0.72;
      dome.scale.y = 0.36;
      group.add(baseRing, body, collar, dome);
      group.traverse((c) => {
        if ((c as THREE.Mesh).isMesh) {
          c.castShadow = true;
          c.receiveShadow = true;
        }
      });
      group.position.set(b.x, b.yBottom, b.z);
      this.holeGroup.add(group);
      this.bumperMeshes.set(b.id, { group, flash: 0, mat: bodyMat });

      // Track groove beneath moving bumpers for clear telegraphing
      if (b.moveAxis && b.moveRange) {
        const trackLen = b.moveRange * 2 + b.radius * 0.9;
        const trackGeo = this.trackGeo(
          new THREE.BoxGeometry(
            b.moveAxis === 'x' ? trackLen : 0.18,
            0.03,
            b.moveAxis === 'z' ? trackLen : 0.18
          )
        );
        const trackMesh = new THREE.Mesh(trackGeo, this.propMats.darkBrass);
        trackMesh.position.set(b.x, b.yBottom + 0.015, b.z);
        this.holeGroup.add(trackMesh);
      }
    }

    // 5. Rotating spinners & windmill sails
    for (const sp of hole.spinners) {
      if (sp.isWindmill) {
        const rotor = createWindmillRotor(this.propMats);
        rotor.position.set(sp.x, sp.yBottom + 2.02, sp.z);
        this.holeGroup.add(rotor);
        this.windmillRotor = rotor;
        continue;
      }
      const group = new THREE.Group();
      group.position.set(sp.x, sp.yBottom, sp.z);
      const hub = new THREE.Mesh(
        this.trackGeo(new THREE.CylinderGeometry(0.28, 0.34, sp.height + 0.2, 14)),
        this.propMats.brass
      );
      hub.position.y = (sp.height + 0.2) * 0.5;
      hub.castShadow = true;
      group.add(hub);

      const armMat = sp.style === 'crimson' ? this.propMats.crimson : this.propMats.darkBrass;
      const armCount = sp.arms ?? 1;
      for (let i = 0; i < armCount; i++) {
        const arm = new THREE.Mesh(
          this.trackGeo(new THREE.BoxGeometry(sp.length, sp.height * 0.85, sp.thickness)),
          armMat
        );
        arm.position.y = sp.height * 0.5;
        arm.rotation.y = (i * Math.PI) / 2;
        arm.castShadow = true;
        arm.receiveShadow = true;
        group.add(arm);

        // Brass end caps on each spinning arm
        const capGeo = this.trackGeo(new THREE.CylinderGeometry(sp.thickness * 0.62, sp.thickness * 0.62, sp.height * 0.92, 10));
        [-sp.length * 0.49, sp.length * 0.49].forEach((offsetX) => {
          const cap = new THREE.Mesh(capGeo, this.propMats.brass);
          cap.position.set(
            Math.cos((i * Math.PI) / 2) * offsetX,
            sp.height * 0.5,
            -Math.sin((i * Math.PI) / 2) * offsetX
          );
          cap.castShadow = true;
          group.add(cap);
        });
      }
      this.holeGroup.add(group);
      this.spinnerMeshes.set(sp.id, group);
    }

    // 6. Moving gates / blocks
    for (const g of hole.gates) {
      const group = new THREE.Group();
      const gateMat =
        g.style === 'terracotta'
          ? this.propMats.terracotta
          : g.style === 'brass'
            ? this.propMats.brass
            : this.propMats.walnut;
      const block = new THREE.Mesh(
        this.trackGeo(new THREE.BoxGeometry(g.width, g.height, g.length)),
        gateMat
      );
      block.position.y = g.height * 0.5;
      block.castShadow = true;
      block.receiveShadow = true;
      const cap = new THREE.Mesh(
        this.trackGeo(new THREE.BoxGeometry(g.width + 0.08, 0.08, g.length + 0.08)),
        this.propMats.brass
      );
      cap.position.y = g.height + 0.03;
      group.add(block, cap);
      group.position.set(g.x, g.yBottom, g.z);
      this.holeGroup.add(group);
      this.gateMeshes.set(g.id, group);

      // Subtle slot track telegraphing slide range
      const slotW = g.moveAxis === 'x' ? g.moveRange * 2 + g.width * 0.5 : 0.16;
      const slotL = g.moveAxis === 'z' ? g.moveRange * 2 + g.length * 0.5 : 0.16;
      const slot = new THREE.Mesh(
        this.trackGeo(new THREE.BoxGeometry(slotW, 0.03, slotL)),
        this.propMats.darkBrass
      );
      slot.position.set(g.x, g.yBottom + 0.015, g.z);
      this.holeGroup.add(slot);
    }

    // 7. Tee pad marker
    const teePad = new THREE.Mesh(
      this.trackGeo(new THREE.CircleGeometry(0.42, 20)),
      this.trackMat(new THREE.MeshStandardMaterial({ color: 0xf0eadb, roughness: 0.78 }))
    );
    teePad.rotation.x = -Math.PI / 2;
    teePad.position.set(hole.tee.x, hole.tee.y + 0.012, hole.tee.z);
    teePad.receiveShadow = true;
    this.holeGroup.add(teePad);
    [-0.55, 0.55].forEach((tx) => {
      const peg = new THREE.Mesh(
        this.trackGeo(new THREE.SphereGeometry(0.085, 10, 10)),
        this.propMats.brass
      );
      peg.position.set(hole.tee.x + tx, hole.tee.y + 0.085, hole.tee.z);
      peg.castShadow = true;
      this.holeGroup.add(peg);
    });

    // 8. Cup & fluttering flagstick
    this.flagRig = createFlagstick(CUP_RADIUS, hole.accentColor, this.propMats);
    this.flagRig.group.position.set(hole.cup.x, hole.cup.y, hole.cup.z);
    this.holeGroup.add(this.flagRig.group);

    // 9. Handcrafted miniature diorama props
    for (const p of hole.props) {
      const propGroup = buildProp(p, this.propMats);
      this.holeGroup.add(propGroup);
    }
  }

  private buildSurfaceMesh(s: SurfaceDef, turfTex: THREE.CanvasTexture, plinthTopY: number): void {
    if (s.kind === 'ramp' && s.yMin !== undefined && s.yMax !== undefined) {
      // Solid extruded wedge geometry so ramps feel grounded from every angle
      const shape = new THREE.Shape();
      const baseLocalY = Math.min(plinthTopY, Math.min(s.yMin, s.yMax) - 0.12);
      if (s.slopeAxis === 'x') {
        const hw = s.width * 0.5;
        shape.moveTo(-hw, baseLocalY);
        shape.lineTo(hw, baseLocalY);
        shape.lineTo(hw, s.yMax);
        shape.lineTo(-hw, s.yMin);
        shape.closePath();
        const geo = this.trackGeo(
          new THREE.ExtrudeGeometry(shape, { depth: s.length, bevelEnabled: false })
        );
        geo.translate(0, 0, -s.length * 0.5);
        const mat = this.trackMat(
          new THREE.MeshStandardMaterial({
            color: 0xffffff,
            map: this.textures.boardwalkMap,
            bumpMap: this.textures.woodBump,
            bumpScale: 0.02,
            roughness: 0.68,
            metalness: 0.04,
          })
        );
        const mesh = new THREE.Mesh(geo, mat);
        mesh.position.set(s.x, 0, s.z);
        mesh.receiveShadow = true;
        mesh.castShadow = true;
        this.holeGroup.add(mesh);
      } else {
        // Z-axis slope: extrude profile in local XY, then rotate -90° around Y (so +X -> +Z)
        const hl = s.length * 0.5;
        shape.moveTo(-hl, baseLocalY);
        shape.lineTo(hl, baseLocalY);
        shape.lineTo(hl, s.yMax);
        shape.lineTo(-hl, s.yMin);
        shape.closePath();
        const geo = this.trackGeo(
          new THREE.ExtrudeGeometry(shape, { depth: s.width, bevelEnabled: false })
        );
        geo.translate(0, 0, -s.width * 0.5);
        geo.rotateY(-Math.PI / 2);
        const mat = this.trackMat(
          new THREE.MeshStandardMaterial({
            color: 0xffffff,
            map: this.textures.boardwalkMap,
            bumpMap: this.textures.woodBump,
            bumpScale: 0.02,
            roughness: 0.68,
            metalness: 0.04,
          })
        );
        const mesh = new THREE.Mesh(geo, mat);
        mesh.position.set(s.x, 0, s.z);
        mesh.receiveShadow = true;
        mesh.castShadow = true;
        this.holeGroup.add(mesh);
      }
      return;
    }

    if (s.kind === 'water') {
      const geo = this.trackGeo(new THREE.BoxGeometry(s.width, 0.22, s.length));
      const mat = this.trackMat(
        new THREE.MeshPhysicalMaterial({
          color: 0x2c7fa8,
          roughness: 0.14,
          metalness: 0.12,
          clearcoat: 1.0,
          clearcoatRoughness: 0.1,
          transparent: true,
          opacity: 0.88,
        })
      );
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(s.x, s.y - 0.11, s.z);
      mesh.receiveShadow = true;
      this.holeGroup.add(mesh);
      this.waterMeshes.push(mesh);
      return;
    }

    if (s.kind === 'boost') {
      const tex = this.textures.boostMap.clone();
      tex.needsUpdate = true;
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      const geo = this.trackGeo(new THREE.PlaneGeometry(s.width, s.length));
      const mat = this.trackMat(
        new THREE.MeshStandardMaterial({
          color: 0xffffff,
          map: tex,
          roughness: 0.35,
          metalness: 0.2,
          polygonOffset: true,
          polygonOffsetFactor: -2,
        })
      );
      const mesh = new THREE.Mesh(geo, mat);
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.set(s.x, s.y + 0.014, s.z);
      mesh.receiveShadow = true;
      this.holeGroup.add(mesh);
      this.boostMeshes.push({ mesh, tex });
      return;
    }

    // Standard flat solid slab extending down to plinthTopY so elevated decks look chunky & solid
    const slabH = Math.max(0.14, s.y - plinthTopY);
    const geo = this.trackGeo(new THREE.BoxGeometry(s.width, slabH, s.length));
    let mat: THREE.MeshStandardMaterial;

    if (s.kind === 'sand') {
      mat = this.trackMat(
        new THREE.MeshStandardMaterial({
          color: 0xffffff,
          map: this.textures.sandMap,
          bumpMap: this.textures.sandBump,
          bumpScale: 0.03,
          roughness: 0.96,
          metalness: 0.0,
          polygonOffset: true,
          polygonOffsetFactor: -1,
        })
      );
    } else if (s.kind === 'wood') {
      mat = this.trackMat(
        new THREE.MeshStandardMaterial({
          color: 0xffffff,
          map: this.textures.boardwalkMap,
          bumpMap: this.textures.woodBump,
          bumpScale: 0.025,
          roughness: 0.72,
          metalness: 0.04,
        })
      );
    } else if (s.kind === 'stone') {
      mat = this.trackMat(
        new THREE.MeshStandardMaterial({
          color: 0xffffff,
          map: this.textures.stoneMap,
          bumpMap: this.textures.stoneBump,
          bumpScale: 0.03,
          roughness: 0.85,
          metalness: 0.02,
        })
      );
    } else {
      mat = this.trackMat(
        new THREE.MeshStandardMaterial({
          color: 0xffffff,
          map: turfTex,
          bumpMap: this.textures.turfBump,
          bumpScale: 0.022,
          roughness: 0.92,
          metalness: 0.0,
        })
      );
    }

    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(s.x, s.y - slabH * 0.5, s.z);
    mesh.receiveShadow = true;
    mesh.castShadow = s.y > 0.2;
    this.holeGroup.add(mesh);
  }

  private buildWallMesh(w: WallDef): void {
    const geo = this.trackGeo(new THREE.BoxGeometry(w.width, w.height, w.length));
    let mat: THREE.Material;
    switch (w.style) {
      case 'brass':
        mat = this.propMats.darkBrass;
        break;
      case 'stone':
        mat = this.propMats.stone;
        break;
      case 'rubber':
        mat = this.propMats.crimson;
        break;
      case 'terracotta':
        mat = this.propMats.terracotta;
        break;
      case 'rail':
      case 'wood':
      default:
        mat = this.propMats.walnut;
        break;
    }
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(w.x, w.yBottom + w.height * 0.5, w.z);
    mesh.rotation.y = w.angle ?? 0;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    this.holeGroup.add(mesh);

    // Subtle brushed brass cap trim along top of wooden/stone rails for luxury tabletop finish
    if (w.style === 'wood' || w.style === 'brass' || w.style === 'rubber') {
      const capGeo = this.trackGeo(
        new THREE.BoxGeometry(w.width + 0.02, 0.045, w.length + 0.02)
      );
      const cap = new THREE.Mesh(capGeo, this.propMats.brass);
      cap.position.set(w.x, w.yBottom + w.height + 0.02, w.z);
      cap.rotation.y = w.angle ?? 0;
      cap.receiveShadow = true;
      this.holeGroup.add(cap);
    }
  }

  // ================= PARTICLE SYSTEM =================

  private spawnBurst(
    x: number,
    y: number,
    z: number,
    count: number,
    colors: number[],
    speedMin: number,
    speedMax: number,
    upBias: number,
    gravity: number,
    lifeMin: number,
    lifeMax: number,
    scale = 1
  ): void {
    let spawned = 0;
    for (let i = 0; i < this.particles.length && spawned < count; i++) {
      const p = this.particles[i];
      if (p.active) continue;
      p.active = true;
      const angle = Math.random() * Math.PI * 2;
      const spd = speedMin + Math.random() * (speedMax - speedMin);
      p.x = x + (Math.random() - 0.5) * 0.25;
      p.y = y + Math.random() * 0.2;
      p.z = z + (Math.random() - 0.5) * 0.25;
      p.vx = Math.cos(angle) * spd;
      p.vz = Math.sin(angle) * spd;
      p.vy = upBias + Math.random() * speedMax * 0.8;
      p.rx = Math.random() * Math.PI;
      p.ry = Math.random() * Math.PI;
      p.rz = Math.random() * Math.PI;
      p.vrx = (Math.random() - 0.5) * 12;
      p.vry = (Math.random() - 0.5) * 12;
      p.vrz = (Math.random() - 0.5) * 12;
      p.scale = scale * (0.75 + Math.random() * 0.65);
      p.life = 0;
      p.maxLife = lifeMin + Math.random() * (lifeMax - lifeMin);
      p.gravity = gravity;
      p.drag = 1.4;
      p.color.setHex(colors[spawned % colors.length]);
      spawned++;
    }
  }

  private spawnCelebrationBurst(cup: { x: number; y: number; z: number }, count: number): void {
    this.spawnBurst(
      cup.x,
      cup.y + 0.35,
      cup.z,
      count,
      CONFETTI_COLORS,
      2.2,
      5.8,
      6.8,
      9.2,
      1.1,
      2.2,
      1.45
    );
  }

  private updateParticles(dt: number): void {
    let anyDirty = false;
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      if (!p.active) continue;
      anyDirty = true;
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.active = false;
        this._dummy.position.set(0, -50, 0);
        this._dummy.scale.setScalar(0);
        this._dummy.updateMatrix();
        this.particleMesh.setMatrixAt(i, this._dummy.matrix);
        continue;
      }
      const damp = Math.exp(-p.drag * dt);
      p.vx *= damp;
      p.vz *= damp;
      p.vy -= p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      p.rx += p.vrx * dt;
      p.ry += p.vry * dt;
      p.rz += p.vrz * dt;

      const t = p.life / p.maxLife;
      const s = p.scale * (t > 0.7 ? (1 - t) / 0.3 : 1);
      this._dummy.position.set(p.x, p.y, p.z);
      this._dummy.rotation.set(p.rx, p.ry, p.rz);
      this._dummy.scale.setScalar(Math.max(0.001, s));
      this._dummy.updateMatrix();
      this.particleMesh.setMatrixAt(i, this._dummy.matrix);
      this.particleMesh.setColorAt(i, p.color);
    }
    if (anyDirty) {
      this.particleMesh.instanceMatrix.needsUpdate = true;
      if (this.particleMesh.instanceColor) this.particleMesh.instanceColor.needsUpdate = true;
    }
  }

  // ================= INPUT & AIMING =================

  private getPointerNdc(clientX: number, clientY: number): void {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this._pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this._pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
  }

  private intersectBallPlane(clientX: number, clientY: number, out: THREE.Vector3): boolean {
    this.getPointerNdc(clientX, clientY);
    this._raycaster.setFromCamera(this._pointerNdc, this.camera);
    this._dragPlane.set(this._vec3.set(0, 1, 0), -this.ball.y);
    return this._raycaster.ray.intersectPlane(this._dragPlane, out) !== null;
  }

  private onPointerDown = (e: PointerEvent) => {
    this.audio.unlock();
    if (this.phase !== 'playing') return;

    // Right-click or Shift+drag orbits camera
    if (e.button === 2 || e.shiftKey) {
      this.isOrbitDragging = true;
      this.orbitLastX = e.clientX;
      this.pointerId = e.pointerId;
      return;
    }

    if (e.button !== 0 || !this.canPlayerShoot()) return;
    if (this.intersectBallPlane(e.clientX, e.clientY, this._dragHit)) {
      this.isDraggingShot = true;
      this.kbAimActive = false;
      this.pointerId = e.pointerId;
      this.dragStartWorld.copy(this._dragHit);
      this.dragStartScreenX = e.clientX;
      this.dragStartScreenY = e.clientY;
      this.aimPower = 0;
      this.aimDirX = 0;
      this.aimDirZ = -1;
      try {
        this.renderer.domElement.setPointerCapture(e.pointerId);
      } catch {
        // Ignore capture failures in synthetic environments
      }
      this.callbacks.onPowerRefUpdate?.(true, 0);
      this.emitHud(true);
    }
  };

  private onPointerMove = (e: PointerEvent) => {
    if (this.isOrbitDragging && this.pointerId === e.pointerId) {
      const dx = e.clientX - this.orbitLastX;
      this.orbitLastX = e.clientX;
      this.camYaw -= dx * 0.008;
      return;
    }
    if (!this.isDraggingShot || this.pointerId !== e.pointerId) return;

    if (this.intersectBallPlane(e.clientX, e.clientY, this._dragHit)) {
      const dx = this.dragStartWorld.x - this._dragHit.x;
      const dz = this.dragStartWorld.z - this._dragHit.z;
      const dist = Math.hypot(dx, dz);
      if (dist > DRAG_DEADZONE) {
        this.aimDirX = dx / dist;
        this.aimDirZ = dz / dist;
        this.aimPower = Math.min(1, (dist - DRAG_DEADZONE) / (MAX_DRAG_WORLD - DRAG_DEADZONE));
      } else {
        this.aimPower = 0;
      }
      this.callbacks.onPowerRefUpdate?.(true, this.aimPower);
    }
  };

  private onPointerUp = (e: PointerEvent) => {
    if (this.pointerId !== e.pointerId) return;
    if (this.isOrbitDragging) {
      this.isOrbitDragging = false;
      this.pointerId = null;
      return;
    }
    if (!this.isDraggingShot) return;

    this.isDraggingShot = false;
    this.pointerId = null;
    try {
      this.renderer.domElement.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore
    }
    this.callbacks.onPowerRefUpdate?.(false, 0);

    const movedPx = Math.hypot(e.clientX - this.dragStartScreenX, e.clientY - this.dragStartScreenY);
    if (this.aimPower >= 0.06 && movedPx > 8) {
      this.firePutt(this.aimDirX, this.aimDirZ, this.aimPower);
    }
    this.aimPower = 0;
    this.emitHud(true);
  };

  private onWheel = (e: WheelEvent) => {
    if (this.phase !== 'playing') return;
    this.camZoom = Math.max(0.68, Math.min(1.55, this.camZoom + e.deltaY * 0.0008));
  };

  private onContextMenu = (e: MouseEvent) => {
    e.preventDefault();
  };

  private onKeyDown = (e: KeyboardEvent) => {
    const code = e.code;
    this.heldKeys.add(code);

    if (this.phase === 'playing') {
      if (code === 'ArrowLeft' || code === 'ArrowRight' || code === 'KeyA' || code === 'KeyD') {
        if (this.canPlayerShoot() && !this.isDraggingShot) {
          this.kbAimActive = true;
          this.callbacks.onPowerRefUpdate?.(true, this.kbAimPower);
        }
      }
      if (code === 'ArrowUp' || code === 'ArrowDown' || code === 'KeyW' || code === 'KeyS') {
        if (this.canPlayerShoot() && !this.isDraggingShot) {
          this.kbAimActive = true;
          this.callbacks.onPowerRefUpdate?.(true, this.kbAimPower);
        }
      }
      if (code === 'Space' && this.kbAimActive && this.canPlayerShoot()) {
        e.preventDefault();
        const dx = -Math.sin(this.kbAimAngle);
        const dz = -Math.cos(this.kbAimAngle);
        this.kbAimActive = false;
        this.callbacks.onPowerRefUpdate?.(false, 0);
        this.firePutt(dx, dz, this.kbAimPower);
      }
      if (code === 'KeyC') {
        this.cycleCameraMode();
      }
      if (code === 'Escape' && this.isDraggingShot) {
        this.isDraggingShot = false;
        this.aimPower = 0;
        this.callbacks.onPowerRefUpdate?.(false, 0);
        e.stopPropagation();
      }
    }
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.heldKeys.delete(e.code);
  };

  private onBlur = () => {
    this.heldKeys.clear();
    this.isDraggingShot = false;
    this.isOrbitDragging = false;
    this.pointerId = null;
    this.aimPower = 0;
    this.callbacks.onPowerRefUpdate?.(false, 0);
  };

  private firePutt(dirX: number, dirZ: number, power01: number): void {
    if (!this.canPlayerShoot()) return;
    this.audio.unlock();
    this.puttSwingDirX = dirX;
    this.puttSwingDirZ = dirZ;
    this.puttSwingPower = Math.max(0.08, Math.min(1, power01));
    this.puttSwingTimer = 0.14; // brief snappy putter swing follow-through
    this.strokes += 1;
    this.syncBodyDataset();
    this.emitHud(true);
  }

  private bindEvents(): void {
    const dom = this.renderer.domElement;
    dom.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
    window.addEventListener('pointercancel', this.onPointerUp);
    dom.addEventListener('wheel', this.onWheel, { passive: true });
    dom.addEventListener('contextmenu', this.onContextMenu);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
    document.addEventListener('visibilitychange', this.onBlur);
  }

  private unbindEvents(): void {
    const dom = this.renderer.domElement;
    dom.removeEventListener('pointerdown', this.onPointerDown);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
    window.removeEventListener('pointercancel', this.onPointerUp);
    dom.removeEventListener('wheel', this.onWheel);
    dom.removeEventListener('contextmenu', this.onContextMenu);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onBlur);
    document.removeEventListener('visibilitychange', this.onBlur);
  }

  private handleResize(): void {
    if (this.disposed) return;
    const width = Math.max(this.container.clientWidth, 320);
    const height = Math.max(this.container.clientHeight, 240);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  }

  // ================= SIMULATION & RENDER LOOP =================

  private tick(): void {
    if (this.disposed) return;
    const now = performance.now();
    const rawDt = (now - this.lastFrameTime) / 1000;
    this.lastFrameTime = now;
    const dt = Math.min(Math.max(rawDt, 0.001), 0.05);

    if (this.phase !== 'paused') {
      if (this.hitstopTimer > 0) {
        this.hitstopTimer -= dt;
      } else {
        this.updateSimulation(dt);
      }
      this.updateParticles(dt);
    }

    this.updateCamera(dt);
    this.renderer.render(this.scene, this.camera);
    this.scheduleNextFrame();
  }

  private updateSimulation(dt: number): void {
    this.simTime += dt;
    const hole = COURSES[this.visualHoleIndex];

    // Smooth camera orbit keys (Q / E)
    if (this.phase === 'playing') {
      if (this.heldKeys.has('KeyQ')) this.camYaw += dt * 1.45;
      if (this.heldKeys.has('KeyE')) this.camYaw -= dt * 1.45;

      // Keyboard aim adjustments
      if (this.kbAimActive && this.canPlayerShoot()) {
        if (this.heldKeys.has('ArrowLeft') || this.heldKeys.has('KeyA')) {
          this.kbAimAngle += dt * 1.65;
        }
        if (this.heldKeys.has('ArrowRight') || this.heldKeys.has('KeyD')) {
          this.kbAimAngle -= dt * 1.65;
        }
        if (this.heldKeys.has('ArrowUp') || this.heldKeys.has('KeyW')) {
          this.kbAimPower = Math.min(1, this.kbAimPower + dt * 0.72);
          this.callbacks.onPowerRefUpdate?.(true, this.kbAimPower);
        }
        if (this.heldKeys.has('ArrowDown') || this.heldKeys.has('KeyS')) {
          this.kbAimPower = Math.max(0.12, this.kbAimPower - dt * 0.72);
          this.callbacks.onPowerRefUpdate?.(true, this.kbAimPower);
        }
      }
    }

    // Animate moving bumpers, rotating spinners, windmill sails & sliding gates
    for (const b of hole.bumpers) {
      const entry = this.bumperMeshes.get(b.id);
      if (entry) {
        const pose = getBumperPose(b, this.simTime);
        entry.group.position.set(pose.x, b.yBottom, pose.z);
        if (entry.flash > 0) {
          entry.flash = Math.max(0, entry.flash - dt * 6);
          entry.mat.emissive.setHex(0xffe199);
          entry.mat.emissiveIntensity = entry.flash * 0.9;
          const bumpScale = 1 + entry.flash * 0.14;
          entry.group.scale.set(bumpScale, 1 - entry.flash * 0.08, bumpScale);
        } else {
          entry.mat.emissiveIntensity = 0;
          entry.group.scale.setScalar(1);
        }
      }
    }

    for (const sp of hole.spinners) {
      const angle = getSpinnerAngle(sp, this.simTime);
      if (sp.isWindmill && this.windmillRotor) {
        this.windmillRotor.rotation.z = angle;
      } else {
        const grp = this.spinnerMeshes.get(sp.id);
        if (grp) grp.rotation.y = angle;
      }
    }

    for (const g of hole.gates) {
      const grp = this.gateMeshes.get(g.id);
      if (grp) {
        const pose = getGatePose(g, this.simTime);
        grp.position.set(pose.x, g.yBottom, pose.z);
      }
    }

    // Animate boost arrows scrolling forward
    for (const bm of this.boostMeshes) {
      bm.tex.offset.y = -(this.simTime * 1.45) % 1;
    }

    // Subtle pond water shimmer
    for (let i = 0; i < this.waterMeshes.length; i++) {
      const wm = this.waterMeshes[i];
      wm.position.y = (hole.surfaces.find((s) => s.kind === 'water')?.y ?? -0.25) - 0.11 + Math.sin(this.simTime * 2.1 + i) * 0.012;
    }

    // Fluttering cloth pennant breeze animation
    if (this.flagRig) {
      const pos = this.flagRig.pennant.geometry.attributes.position as THREE.BufferAttribute;
      const base = this.flagRig.basePositions;
      for (let i = 0; i < pos.count; i++) {
        const bx = base[i * 3];
        const by = base[i * 3 + 1];
        const wave = Math.sin(this.simTime * 4.2 - bx * 4.5) * 0.08 * (bx / 0.95);
        pos.setZ(i, wave);
        pos.setY(i, by + Math.sin(this.simTime * 2.7 - bx * 3.0) * 0.018 * (bx / 0.95));
      }
      pos.needsUpdate = true;
    }

    // Advance putter swing release -> launch ball!
    if (this.puttSwingTimer > 0) {
      const prev = this.puttSwingTimer;
      this.puttSwingTimer -= dt;
      if (prev > 0.06 && this.puttSwingTimer <= 0.06) {
        launchBall(this.ball, this.puttSwingDirX, this.puttSwingDirZ, this.puttSwingPower);
        this.audio.playPutt(this.puttSwingPower);
        this.spawnBurst(
          this.ball.x,
          this.ball.y,
          this.ball.z,
          6,
          [0xfbf4e4, 0xd8c398],
          0.8,
          2.2,
          1.4,
          6.0,
          0.25,
          0.45,
          0.65
        );
      }
    }

    // Advance active golf ball physics
    if (this.phase === 'playing' || this.phase === 'hole_complete') {
      this.physicsEvents.length = 0;
      stepBallPhysics(hole, this.ball, dt, this.simTime, this.physicsEvents);

      for (const ev of this.physicsEvents) {
        this.handlePhysicsEvent(hole, ev);
      }

      // Water hazard recovery delay
      if (this.ball.inWater) {
        this.waterResetTimer += dt;
        if (this.waterResetTimer >= 0.85) {
          this.waterResetTimer = 0;
          resetBallToSafe(this.ball);
          this.strokes += 1;
          this.lastEventLabel = 'Water Hazard (+1)';
          this.lastEventTone = 'coral';
          this.syncBodyDataset();
          this.emitHud(true);
        }
      }

      // Celebration secondary burst for Hole-in-One!
      if (this.phase === 'hole_complete') {
        this.holeCompleteTimer += dt;
        if (this.celebrationBurstTimer > 0) {
          this.celebrationBurstTimer -= dt;
          if (Math.random() < dt * 3.5) {
            this.spawnCelebrationBurst(hole.cup, 24);
          }
        }
      }
    }

    this.syncBallVisual();
    this.syncAimVisuals();

    // Update decaying trauma shake
    this.trauma = Math.max(0, this.trauma - dt * 1.9);

    const canShootNow = this.canPlayerShoot();
    if (canShootNow !== this.lastCanShoot) {
      this.lastCanShoot = canShootNow;
      this.emitHud(true);
    }
  }

  private handlePhysicsEvent(hole: HoleDef, ev: PhysicsEvent): void {
    switch (ev.type) {
      case 'wall':
      case 'gate':
        this.audio.playWallHit(ev.intensity);
        this.trauma = Math.max(this.trauma, ev.intensity * 0.22);
        this.spawnBurst(ev.x, ev.y, ev.z, 4, [0xe6d3a7, 0xffffff], 0.8, 2.5, 1.5, 8.0, 0.2, 0.4, 0.55);
        break;
      case 'bumper':
      case 'spinner': {
        this.audio.playBumper(ev.intensity);
        this.trauma = Math.max(this.trauma, 0.35);
        this.hitstopTimer = Math.max(this.hitstopTimer, 0.035);
        this.spawnBurst(ev.x, ev.y, ev.z, 10, [0xe3b149, 0xc94a34, 0xfff5d6], 1.6, 4.2, 2.4, 9.0, 0.28, 0.55, 0.85);
        // Flash nearest bumper visually
        for (const b of hole.bumpers) {
          const entry = this.bumperMeshes.get(b.id);
          if (entry && Math.hypot(entry.group.position.x - ev.x, entry.group.position.z - ev.z) < b.radius + 0.35) {
            entry.flash = 1;
          }
        }
        break;
      }
      case 'boost':
        this.audio.playBoost();
        this.spawnBurst(ev.x, ev.y, ev.z, 6, [0xf2c96b, 0x2c8b94], 1.2, 3.0, 1.4, 3.5, 0.2, 0.4, 0.7);
        break;
      case 'water':
        this.audio.playWaterSplash();
        this.trauma = Math.max(this.trauma, 0.32);
        this.spawnBurst(ev.x, ev.y + 0.1, ev.z, 22, [0x4ea3cc, 0xd8effa, 0x2a769c], 1.4, 3.8, 4.4, 12.0, 0.45, 0.85, 0.9);
        break;
      case 'cup_rim':
        this.audio.playCupRim();
        break;
      case 'cup_sink': {
        this.audio.playCupSink();
        const strokesOnHole = Math.max(1, this.strokes);
        this.scores[this.holeIndex] = strokesOnHole;
        this.progress = applyHoleRecord(this.progress, hole.number, strokesOnHole);
        saveProgress(this.progress);
        const info = getScoreLabel(strokesOnHole, hole.par);
        this.lastEventLabel = info.label;
        this.lastEventTone = info.tone;
        this.lastHoleStrokes = strokesOnHole;
        this.lastHolePar = hole.par;
        this.phase = 'hole_complete';
        this.holeCompleteTimer = 0;
        this.isDraggingShot = false;
        this.kbAimActive = false;
        this.callbacks.onPowerRefUpdate?.(false, 0);

        const burstCount = info.isHoleInOne ? 110 : info.isCelebration ? 64 : 32;
        this.spawnCelebrationBurst(hole.cup, burstCount);
        if (info.isHoleInOne) {
          this.celebrationBurstTimer = 1.65;
          this.trauma = 0.52;
        } else if (info.isCelebration) {
          this.celebrationBurstTimer = 0.75;
          this.trauma = 0.28;
        }
        this.audio.playCelebration(info.isHoleInOne, info.isCelebration);
        this.syncBodyDataset();
        this.emitHud(true);
        break;
      }
    }
  }

  private syncBallVisual(): void {
    this.ballMesh.visible = !this.ball.inWater;
    this.ballMesh.position.set(this.ball.x, this.ball.y, this.ball.z);
    this.ballMesh.rotation.set(this.ball.spinX, 0, this.ball.spinZ);

    this.ballShadow.visible = !this.ball.inWater && !this.ball.inCup;
    this.ballShadow.position.set(this.ball.x, this.ball.y - BALL_RADIUS + 0.015, this.ball.z);
  }

  private syncAimVisuals(): void {
    const hole = COURSES[this.visualHoleIndex];
    const showAim =
      this.phase === 'playing' &&
      ((this.isDraggingShot && this.aimPower > 0.04) || (this.kbAimActive && this.canPlayerShoot()));

    if (showAim) {
      const dirX = this.isDraggingShot ? this.aimDirX : -Math.sin(this.kbAimAngle);
      const dirZ = this.isDraggingShot ? this.aimDirZ : -Math.cos(this.kbAimAngle);
      const power = this.isDraggingShot ? this.aimPower : this.kbAimPower;

      const pts = predictAimPath(hole, this.ball.x, this.ball.y, this.ball.z, dirX, dirZ, power, AIM_DOT_COUNT);
      this.aimDots.visible = true;
      for (let i = 0; i < AIM_DOT_COUNT; i++) {
        if (i < pts.length) {
          const p = pts[i];
          const fade = 1 - (i / AIM_DOT_COUNT) * 0.58;
          const pulse = 1 + Math.sin(this.simTime * 7 - i * 0.6) * 0.12;
          this._dummy.position.set(p.x, this.ball.y + 0.02, p.z);
          this._dummy.scale.setScalar(fade * pulse * (0.75 + power * 0.5));
          this._dummy.rotation.set(0, 0, 0);
        } else {
          this._dummy.scale.setScalar(0);
        }
        this._dummy.updateMatrix();
        this.aimDots.setMatrixAt(i, this._dummy.matrix);
      }
      this.aimDots.instanceMatrix.needsUpdate = true;

      // Color-graded ground ring showing shot power
      this.aimRing.visible = true;
      this.aimRing.position.set(this.ball.x, this.ball.y - BALL_RADIUS + 0.022, this.ball.z);
      const ringScale = 1 + power * 0.55;
      this.aimRing.scale.setScalar(ringScale);
      const rm = this.aimRing.material as THREE.MeshBasicMaterial;
      if (power < 0.45) rm.color.setHex(0x6eb878);
      else if (power < 0.78) rm.color.setHex(0xe8b647);
      else rm.color.setHex(0xd4523b);

      // Composite putter clubhead pulling back proportionally behind ball
      this.putterRig.visible = true;
      const pullBack = 0.25 + power * 1.15;
      const angle = Math.atan2(-dirX, -dirZ);
      this.putterRig.position.set(
        this.ball.x - dirX * pullBack,
        this.ball.y - BALL_RADIUS,
        this.ball.z - dirZ * pullBack
      );
      this.putterRig.rotation.y = angle;
    } else if (this.puttSwingTimer > 0) {
      this.aimDots.visible = false;
      this.aimRing.visible = false;
      this.putterRig.visible = true;
      const progress = 1 - this.puttSwingTimer / 0.14;
      const offset = (0.35 + this.puttSwingPower * 0.8) * (1 - progress * 1.6);
      this.putterRig.position.set(
        this.ball.x - this.puttSwingDirX * offset,
        this.ball.y - BALL_RADIUS,
        this.ball.z - this.puttSwingDirZ * offset
      );
      this.putterRig.rotation.y = Math.atan2(-this.puttSwingDirX, -this.puttSwingDirZ);
    } else {
      this.aimDots.visible = false;
      this.aimRing.visible = false;
      this.putterRig.visible = false;
    }
  }

  private computeDesiredCamera(outPos: THREE.Vector3, outLook: THREE.Vector3): void {
    const hole = COURSES[this.visualHoleIndex];

    if (this.phase === 'title') {
      // Serene architectural turntable orbit around the Windmill Gate diorama
      const radius = 15.8;
      const ang = this.simTime * 0.22 + 0.55;
      outPos.set(Math.sin(ang) * radius, 8.8, Math.cos(ang) * radius);
      // Offset look slightly left so the diorama occupies the right 60% and leaves calm negative space on the left for the SVG title lockup!
      outLook.set(-1.6, 0.7, -0.2);
      return;
    }

    if (this.phase === 'course_complete') {
      const ang = this.simTime * 0.35;
      outPos.set(Math.sin(ang) * 14.5, 9.5, Math.cos(ang) * 14.5);
      outLook.set(hole.cup.x, hole.cup.y + 0.5, hole.cup.z);
      return;
    }

    if (this.cameraMode === 'overview') {
      outPos.set(
        Math.sin(this.camYaw) * 13 * this.camZoom,
        18.5 * this.camZoom,
        Math.cos(this.camYaw) * 13.5 * this.camZoom
      );
      outLook.set(0, 0.2, 0);
      return;
    }

    if (this.cameraMode === 'low') {
      const dist = 6.2 * this.camZoom;
      outPos.set(
        this.ball.x + Math.sin(this.camYaw) * dist,
        this.ball.y + 2.8 * this.camZoom,
        this.ball.z + Math.cos(this.camYaw) * dist
      );
      outLook.set(
        THREE.MathUtils.lerp(this.ball.x, hole.cup.x, 0.55),
        this.ball.y + 0.35,
        THREE.MathUtils.lerp(this.ball.z, hole.cup.z, 0.55)
      );
      return;
    }

    // Default 'follow' tabletop diorama angle: clear view down the fairway toward the cup
    const baseDist = 11.4 * this.camZoom;
    const baseHeight = 8.9 * this.camZoom;
    const targetX = THREE.MathUtils.lerp(this.ball.x, hole.cup.x, 0.42);
    const targetZ = THREE.MathUtils.lerp(this.ball.z, hole.cup.z, 0.42);
    outPos.set(
      targetX + Math.sin(this.camYaw) * baseDist * 0.72,
      Math.max(this.ball.y, hole.cup.y) + baseHeight,
      this.ball.z + Math.cos(this.camYaw) * baseDist * 0.85
    );
    outLook.set(targetX, (this.ball.y + hole.cup.y) * 0.35, targetZ - 0.8);
  }

  private snapCameraForState(): void {
    this.computeDesiredCamera(this._camCurrentPos, this._camCurrentLook);
    this.camera.position.copy(this._camCurrentPos);
    this.camera.lookAt(this._camCurrentLook);
  }

  private updateCamera(dt: number): void {
    this.computeDesiredCamera(this._camTargetPos, this._camTargetLook);
    const k = 1 - Math.exp(-5.5 * dt);
    this._camCurrentPos.lerp(this._camTargetPos, k);
    this._camCurrentLook.lerp(this._camTargetLook, k);

    this.camera.position.copy(this._camCurrentPos);

    // Decaying trauma*trauma camera shake on bumper impacts & celebrations
    if (this.trauma > 0.005) {
      const shake = this.trauma * this.trauma * 0.38;
      this.camera.position.x += (Math.random() - 0.5) * shake;
      this.camera.position.y += (Math.random() - 0.5) * shake * 0.7;
    }

    this.camera.lookAt(this._camCurrentLook);
    // Keep shadow frustum loosely centered
    this._vec3B.copy(this._camCurrentLook);
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    this.resizeObserver.disconnect();
    this.unbindEvents();
    this.clearHoleScene();
    this.textures.dispose();
    this.propMats.dispose();
    this.ballMesh.geometry.dispose();
    (this.ballMesh.material as THREE.Material).dispose();
    this.ballShadow.geometry.dispose();
    (this.ballShadow.material as THREE.Material).dispose();
    this.aimDots.geometry.dispose();
    (this.aimDots.material as THREE.Material).dispose();
    this.aimRing.geometry.dispose();
    (this.aimRing.material as THREE.Material).dispose();
    this.particleMesh.geometry.dispose();
    (this.particleMesh.material as THREE.Material).dispose();
    this.studioTable.geometry.dispose();
    (this.studioTable.material as THREE.Material).dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentElement === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
