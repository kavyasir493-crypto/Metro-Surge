import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { soundEngine } from './audio';
import { CHARACTERS, LANE_WIDTH, SEGMENT_LENGTH } from './data';
import {
  CharacterRig,
  animateCharacterRig,
  buildCharacterRig,
  buildHelicopter,
  buildObstacleMesh,
  buildPalmTree,
  buildPowerUpMesh,
  buildSportsCar,
  buildStreetLamp,
  buildTrainMesh,
  buildTree,
  buildVoteMesh,
} from './models';
import {
  BASE_RUN_SPEED,
  MAX_RUN_SPEED,
  SLIDE_DURATION,
  checkRunnerCollisions,
  createInitialRunnerPhysics,
  generateTrackSegment,
  getSpeedAtDistance,
  getSupportFloorHeightAt,
  isVoteCollected,
  laneToX,
  stepVoteMagnet,
  stepRunnerPhysics,
  triggerJump,
  triggerSlide,
} from './rules';
import {
  createBillboardTexture,
  createBuildingFacadeTexture,
  createContactShadowTexture,
  createCrateTexture,
  createHazardStripeTexture,
  createTrackBedTexture,
  createNeonSignTexture,
  createSunsetSkyTexture,
} from './textures';
import {
  ActivePowerUpsState,
  BoosterType,
  GameState,
  HUDState,
  Lane,
  ObstacleBox,
  PowerUpItem,
  PowerUpType,
  QualityMode,
  RunStats,
  RunnerPhysicsState,
  TimeOfDayMode,
  VoteItem,
} from './types';

interface SegmentSlot {
  group: THREE.Group;
  z: number;
  tunnelGroup: THREE.Group;
  stationGroup: THREE.Group;
  bridgeGroup: THREE.Group;
}

interface ObstacleEntry {
  data: ObstacleBox;
  mesh: THREE.Group;
}

interface VoteEntry {
  data: VoteItem;
  mesh: THREE.Group;
}

interface PowerUpEntry {
  data: PowerUpItem;
  mesh: THREE.Group;
}

interface Particle {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  color: THREE.Color;
  scale: number;
}

export interface EngineCallbacks {
  onHudUpdate: (hud: HUDState) => void;
  onGameOver: (stats: RunStats) => void;
  onPauseRequest: () => void;
}

const SKY_DAY = new THREE.Color('#6ec6ff');
const SKY_SUNSET = new THREE.Color('#c85f8c');
const SKY_NIGHT = new THREE.Color('#13163b');

const SUN_DAY = new THREE.Color('#fff5db');
const SUN_SUNSET = new THREE.Color('#ffb870');
const SUN_NIGHT = new THREE.Color('#93c5fd');

const HEMI_SKY_DAY = new THREE.Color('#bae6fd');
const HEMI_SKY_SUNSET = new THREE.Color('#f472b6');
const HEMI_SKY_NIGHT = new THREE.Color('#312e81');

const _tmpColor = new THREE.Color();
const _tmpSunColor = new THREE.Color();
const _tmpHemiColor = new THREE.Color();
const _mat4 = new THREE.Matrix4();
const _pos = new THREE.Vector3();
const _quat = new THREE.Quaternion();
const _scale = new THREE.Vector3();

function detectSoftwareGl(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return false;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    if (!ext) return false;
    const param = ext.UNMASKED_RENDERER_WEBGL;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe/i.test(gpu);
  } catch {
    return false;
  }
}

export class RunnerEngine {
  private mountEl: HTMLElement;
  private callbacks: EngineCallbacks;
  private isSoftwareGl: boolean;

  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private sunLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private rimLight: THREE.DirectionalLight;
  private fillLight: THREE.DirectionalLight;
  private trackMat: THREE.MeshStandardMaterial | null = null;
  private skyDomeMat: THREE.MeshBasicMaterial | null = null;
  private skyDome: THREE.Mesh | null = null;
  private helicopter: THREE.Group | null = null;
  private titleTrain: THREE.Group | null = null;
  private titleShowcase: THREE.Group | null = null;
  private resizeObserver: ResizeObserver;

  private frameId = 0;
  private disposed = false;
  private lastTime = performance.now();
  private elapsed = 0;
  private hudEmitTimer = 0;

  private gameState: GameState = 'title';
  private characterId: string;
  private modiVoiceTimer: number | null = null;
  private timeOfDayMode: TimeOfDayMode = 'auto';
  private vibrationEnabled = true;
  private qualityMode: QualityMode = 'high';
  private highScore = 0;
  private powerUpDurations: Record<PowerUpType, number> = {
    magnet: 8,
    jetpack: 6,
    sneakers: 9,
    multiplier: 10,
    shield: 12,
  };

  // Simulation state
  private runnerPhysics: RunnerPhysicsState = createInitialRunnerPhysics();
  private activePowerUps: ActivePowerUpsState = {
    magnet: 0,
    jetpack: 0,
    sneakers: 0,
    multiplier: 0,
    shield: 0,
  };
  private runStats: RunStats = {
    score: 0,
    distance: 0,
    votesCollected: 0,
    jumps: 0,
    slides: 0,
    powerUpsCollected: 0,
    trainsDodged: 0,
    multiplier: 1,
    revivedUsed: false,
  };
  private speed = BASE_RUN_SPEED;
  private hitstopTimer = 0;
  private crashDelayTimer = 0;
  private slideSparkTimer = 0;
  private isCrashing = false;
  private trauma = 0;
  private cameraTargetX = 0;
  private cameraTargetY = 4.2;

  // Player 3D rig & shadow
  private runnerRig: CharacterRig;
  private contactShadow: THREE.Mesh;

  // Shared textures
  private trackTex: THREE.CanvasTexture;
  private hazardTex: THREE.CanvasTexture;
  private crateTex: THREE.CanvasTexture;
  private buildingMaterials: THREE.MeshStandardMaterial[] = [];

  // Endless world pools
  private segments: SegmentSlot[] = [];
  private nextSegmentIdx = 0;
  private obstacles: ObstacleEntry[] = [];
  private votes: VoteEntry[] = [];
  private powerUps: PowerUpEntry[] = [];
  private nextEntityId = 1;

  // Particle Ring Buffer (InstancedMesh)
  private readonly MAX_PARTICLES = 64;
  private particleMesh: THREE.InstancedMesh;
  private particles: Particle[] = [];
  private particleCursor = 0;

  // Touch swipe tracking
  private touchStartX = 0;
  private touchStartY = 0;
  private touchActive = false;
  private swipeHandled = false;

  // Active mission summary for HUD
  private activeMission: HUDState['activeMission'] = null;
  private baseMissionProgress = 0;

  constructor(
    mountEl: HTMLElement,
    callbacks: EngineCallbacks,
    initialCharId: string,
    initialSkinId: string
  ) {
    this.mountEl = mountEl;
    this.callbacks = callbacks;
    this.characterId = initialCharId;
    this.isSoftwareGl = detectSoftwareGl();

    this.renderer = new THREE.WebGLRenderer({
      antialias: false,
      powerPreference: 'high-performance',
      precision: 'mediump',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.setPixelRatio(
      Math.min(window.devicePixelRatio || 1, 1.5)
    );
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;

    const rect = mountEl.getBoundingClientRect();
    const w = Math.max(320, rect.width || window.innerWidth);
    const h = Math.max(240, rect.height || window.innerHeight);
    this.renderer.setSize(w, h);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    mountEl.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = SKY_SUNSET.clone();
    this.scene.fog = new THREE.FogExp2('#c85f8c', 0.0068);

    this.camera = new THREE.PerspectiveCamera(60, w / h, 0.2, 260);
    this.camera.position.set(0.2, 1.85, 5.2);
    this.camera.lookAt(0, 1.45, -10);

    // Inverted Sunset Sky Dome for iconic GTA 6 / Vice City gradient backdrop
    const skyTex = createSunsetSkyTexture();
    this.skyDomeMat = new THREE.MeshBasicMaterial({
      map: skyTex,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      color: '#ffffff',
    });
    this.skyDome = new THREE.Mesh(new THREE.SphereGeometry(210, 28, 18), this.skyDomeMat);
    this.skyDome.rotation.y = Math.PI * 0.5;
    this.scene.add(this.skyDome);

    // Studio IBL environment map
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    // Warm/cool 3-point + GTA 6 Vice-neon rim lighting rig
    this.hemiLight = new THREE.HemisphereLight(0xf472b6, 0x3b234a, 0.92);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xffb870, 1.85);
    this.sunLight.position.set(16, 26, 18);
    if (!this.isSoftwareGl) {
      this.sunLight.castShadow = true;
      this.sunLight.shadow.mapSize.set(1024, 1024);
      this.sunLight.shadow.camera.near = 2;
      this.sunLight.shadow.camera.far = 95;
      const d = 24;
      this.sunLight.shadow.camera.left = -d;
      this.sunLight.shadow.camera.right = d;
      this.sunLight.shadow.camera.top = d;
      this.sunLight.shadow.camera.bottom = -d;
      this.sunLight.shadow.bias = -0.0005;
      this.sunLight.shadow.normalBias = 0.02;
    }
    this.scene.add(this.sunLight);

    // Vice sunset-coral rim light & cyan city bounce fill (boosted in GTA 6 mode)
    this.rimLight = new THREE.DirectionalLight(0xff66b8, 1.25);
    this.rimLight.position.set(-14, 14, -18);
    this.scene.add(this.rimLight);

    this.fillLight = new THREE.DirectionalLight(0x22d3ee, 0.85);
    this.fillLight.position.set(16, 10, -14);
    this.scene.add(this.fillLight);

    // Textures
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.trackTex = createTrackBedTexture(maxAniso);
    this.hazardTex = createHazardStripeTexture(maxAniso);
    this.crateTex = createCrateTexture(maxAniso);

    // Building materials
    const buildingColors = [
      ['#2d2a4a', '#fde047'],
      ['#1e293b', '#38bdf8'],
      ['#3b2a47', '#fda4af'],
      ['#27244a', '#67e8f9'],
    ];
    for (const [wall, lit] of buildingColors) {
      const tex = createBuildingFacadeTexture(maxAniso, wall, lit);
      this.buildingMaterials.push(
        new THREE.MeshStandardMaterial({
          color: 0xffffff,
          map: tex,
          roughness: 0.65,
          metalness: 0.2,
          emissive: lit,
          emissiveMap: tex,
          emissiveIntensity: 0.35,
        })
      );
    }

    // Distant horizon apron ground so world never shows empty void
    const horizonFloor = new THREE.Mesh(
      new THREE.PlaneGeometry(460, 460),
      new THREE.MeshStandardMaterial({ color: '#1b1730', roughness: 0.92 })
    );
    horizonFloor.rotation.x = -Math.PI / 2;
    horizonFloor.position.set(0, -0.3, -120);
    this.scene.add(horizonFloor);

    // Sky Patrol Helicopter & Showcase Express Bullet Train for GTA 6 Vice vista
    this.helicopter = buildHelicopter();
    this.helicopter.position.set(5.4, 14.2, -38);
    this.helicopter.scale.setScalar(1.15);
    this.scene.add(this.helicopter);

    this.titleTrain = buildTrainMesh('express', false);
    this.titleTrain.position.set(laneToX(1), 0, -24);
    this.scene.add(this.titleTrain);

    const titleSignTex = createNeonSignTexture(
      this.renderer.capabilities.getMaxAnisotropy(),
      'METRO',
      'SURGE',
      '#ec4899'
    );
    const titleShowcase = new THREE.Group();
    const heroCar = buildSportsCar('#dc2626');
    heroCar.position.set(-5.8, 0.04, -19.5);
    heroCar.rotation.y = 0.08;
    const heroSign = new THREE.Mesh(
      new THREE.PlaneGeometry(2.6, 3.8),
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: titleSignTex,
        emissive: '#ffffff',
        emissiveMap: titleSignTex,
        emissiveIntensity: 0.95,
        roughness: 0.2,
      })
    );
    heroSign.position.set(6.2, 4.9, -21);
    heroSign.rotation.y = -0.32;
    const heroPalmL = buildPalmTree();
    heroPalmL.scale.setScalar(1.05);
    heroPalmL.position.set(-7.2, 0.16, -24);
    const heroPalmR = buildPalmTree();
    heroPalmR.scale.setScalar(1.05);
    heroPalmR.position.set(7.4, 0.16, -27);
    titleShowcase.add(heroCar, heroSign, heroPalmL, heroPalmR);
    this.titleShowcase = titleShowcase;
    this.scene.add(titleShowcase);

    // Runner Rig + Contact shadow
    this.runnerRig = this.createRigFor(initialCharId, initialSkinId);
    this.scene.add(this.runnerRig.group);

    const shadowTex = createContactShadowTexture();
    this.contactShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(1.5, 1.5),
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        opacity: 0.55,
        depthWrite: false,
      })
    );
    this.contactShadow.rotation.x = -Math.PI / 2;
    this.contactShadow.position.y = 0.02;
    this.scene.add(this.contactShadow);

    // Particle Ring Buffer
    const pGeo = new THREE.OctahedronGeometry(0.14, 0);
    const pMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    this.particleMesh = new THREE.InstancedMesh(pGeo, pMat, this.MAX_PARTICLES);
    this.particleMesh.frustumCulled = false;
    this.scene.add(this.particleMesh);
    for (let i = 0; i < this.MAX_PARTICLES; i++) {
      this.particles.push({
        active: false,
        x: 0,
        y: -100,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        life: 0,
        maxLife: 1,
        color: new THREE.Color('#fbbf24'),
        scale: 1,
      });
      _mat4.makeScale(0, 0, 0);
      this.particleMesh.setMatrixAt(i, _mat4);
      this.particleMesh.setColorAt(i, new THREE.Color('#fbbf24'));
    }

    // Build initial 7 track segments
    this.initSegments();
    this.applyQualityPreset(this.qualityMode);
    this.resetWorldObjects();

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    // Event bindings
    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(mountEl);

    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('blur', this.onWindowBlur);
    const dom = this.renderer.domElement;
    dom.addEventListener('touchstart', this.onTouchStart, { passive: true });
    dom.addEventListener('touchmove', this.onTouchMove, { passive: false });
    dom.addEventListener('touchend', this.onTouchEnd, { passive: true });
    dom.addEventListener('mousedown', this.onMouseDown);
    window.addEventListener('mousemove', this.onMouseMove);
    window.addEventListener('mouseup', this.onMouseUp);

    this.lastTime = performance.now();
    this.scheduleNextFrame();
  }

  private createRigFor(charId: string, skinId: string): CharacterRig {
    const charDef = CHARACTERS.find((c) => c.id === charId) ?? CHARACTERS[0];
    const skin = charDef.skins.find((s) => s.id === skinId) ?? charDef.skins[0];
    return buildCharacterRig(charDef, skin);
  }

  public setCharacter(charId: string, skinId: string): void {
    this.characterId = charId;
    const pos = this.runnerRig.group.position.clone();
    this.scene.remove(this.runnerRig.group);
    this.runnerRig = this.createRigFor(charId, skinId);
    this.runnerRig.group.position.copy(pos);
    this.scene.add(this.runnerRig.group);
  }

  public setMetaConfig(config: {
    highScore: number;
    timeOfDay: TimeOfDayMode;
    vibrationEnabled: boolean;
    quality: QualityMode;
    powerUpDurations: Record<PowerUpType, number>;
    activeMission: HUDState['activeMission'];
    activeMissionProgress: number;
  }): void {
    this.highScore = config.highScore;
    this.timeOfDayMode = config.timeOfDay;
    this.vibrationEnabled = config.vibrationEnabled;
    if (this.qualityMode !== config.quality) {
      this.qualityMode = config.quality;
      this.applyQualityPreset(config.quality);
    }
    this.powerUpDurations = config.powerUpDurations;
    this.activeMission = config.activeMission;
    this.baseMissionProgress = config.activeMissionProgress;
  }

  private applyQualityPreset(quality: QualityMode): void {
    const isHigh = quality === 'high';
    const maxDpr = isHigh ? 1.5 : 1;
    this.renderer.setPixelRatio(
      Math.min(window.devicePixelRatio || 1, this.isSoftwareGl ? Math.min(maxDpr, 1.25) : maxDpr)
    );
    this.renderer.shadowMap.enabled = !this.isSoftwareGl && isHigh;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.toneMappingExposure = isHigh ? 1.12 : 1.02;
    this.scene.environmentIntensity = isHigh ? 1.0 : 0.72;
    this.rimLight.intensity = isHigh ? 0.28 : 0;
    this.fillLight.intensity = isHigh ? 0.2 : 0;

    if (this.trackMat) {
      this.trackMat.roughness = isHigh ? 0.55 : 0.85;
      this.trackMat.metalness = isHigh ? 0.15 : 0.1;
      this.trackMat.envMapIntensity = isHigh ? 1.2 : 1.0;
      this.trackMat.needsUpdate = true;
    }

    const nextFov = 60;
    if (this.camera.fov !== nextFov) {
      this.camera.fov = nextFov;
      this.camera.updateProjectionMatrix();
    }
  }

  private vibrate(ms: number | number[]): void {
    if (!this.vibrationEnabled) return;
    try {
      navigator.vibrate?.(ms);
    } catch {
      // Ignore environments without vibration API
    }
  }

  private initSegments(): void {
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    const trackGeo = new THREE.PlaneGeometry(11.4, SEGMENT_LENGTH);
    this.trackMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: this.trackTex,
      roughness: this.qualityMode === 'high' ? 0.55 : 0.85,
      metalness: this.qualityMode === 'high' ? 0.15 : 0.1,
      envMapIntensity: this.qualityMode === 'high' ? 1.2 : 1.0,
    });
    const trackMat = this.trackMat;

    const sidewalkMat = new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.88 });
    const concreteMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.85 });
    const steelMat = new THREE.MeshStandardMaterial({
      color: '#64748b',
      roughness: 0.4,
      metalness: 0.7,
    });
    const platformYellowMat = new THREE.MeshStandardMaterial({
      color: '#eab308',
      roughness: 0.5,
    });
    const tunnelWallMat = new THREE.MeshStandardMaterial({
      color: '#1e293b',
      roughness: 0.85,
      side: THREE.DoubleSide,
    });
    const tunnelLampMat = new THREE.MeshBasicMaterial({ color: '#fef08a' });

    const billboards = [
      createBillboardTexture(maxAniso, 'METRO SURGE VI', 'RAIL RUNNER', '#4a1259', '#ec4899'),
      createBillboardTexture(maxAniso, 'METRO EXPRESS', 'SUNSET CORRIDOR', '#7c2d12', '#f59e0b'),
      createBillboardTexture(maxAniso, 'MIAMI METRO', 'NEON OCEAN LINE', '#0e7490', '#f472b6'),
    ];
    const neonTex = createNeonSignTexture(maxAniso, 'METRO', 'SURGE', '#ec4899');
    const neonMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: neonTex,
      emissive: '#ffffff',
      emissiveMap: neonTex,
      emissiveIntensity: 0.85,
      roughness: 0.22,
    });

    for (let i = 0; i < 7; i++) {
      const z = -i * SEGMENT_LENGTH;
      const segGroup = new THREE.Group();
      segGroup.position.z = z;

      // Track bed at y = 0
      const bed = new THREE.Mesh(trackGeo, trackMat);
      bed.rotation.x = -Math.PI / 2;
      bed.receiveShadow = true;
      segGroup.add(bed);

      // Left & right curved-edge concrete sidewalks + adjacent coastal boulevard strip
      const swShape = new THREE.Shape();
      swShape.moveTo(-2.75, -0.1);
      swShape.lineTo(2.6, -0.1);
      swShape.quadraticCurveTo(2.75, -0.1, 2.75, 0.05);
      swShape.lineTo(2.65, 0.16);
      swShape.lineTo(-2.75, 0.16);
      swShape.closePath();
      const swGeo = new THREE.ExtrudeGeometry(swShape, {
        depth: SEGMENT_LENGTH,
        bevelEnabled: false,
      });
      swGeo.translate(0, 0, -SEGMENT_LENGTH * 0.5);
      const swL = new THREE.Mesh(swGeo, sidewalkMat);
      swL.position.set(-8.45, 0.02, 0);
      swL.receiveShadow = true;
      const swR = swL.clone();
      swR.scale.x = -1;
      swR.position.x = 8.45;
      segGroup.add(swL, swR);

      // Wet boulevard road flanking the station curb
      const blvdMat = new THREE.MeshStandardMaterial({
        color: '#282338',
        roughness: 0.28,
        metalness: 0.25,
      });
      const blvdGeo = new THREE.PlaneGeometry(5.6, SEGMENT_LENGTH);
      const blvdL = new THREE.Mesh(blvdGeo, blvdMat);
      blvdL.rotation.x = -Math.PI / 2;
      blvdL.position.set(-11.4, 0.03, 0);
      const blvdR = blvdL.clone();
      blvdR.position.x = 11.4;
      segGroup.add(blvdL, blvdR);

      // Curved steel arch catenary gantries (2 per segment)
      for (const gz of [-11, -33]) {
        const archCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(-6.0, 0, gz),
          new THREE.Vector3(-6.0, 5.2, gz),
          new THREE.Vector3(-4.5, 6.2, gz),
          new THREE.Vector3(0, 6.45, gz),
          new THREE.Vector3(4.5, 6.2, gz),
          new THREE.Vector3(6.0, 5.2, gz),
          new THREE.Vector3(6.0, 0, gz),
        ]);
        const gantryArch = new THREE.Mesh(
          new THREE.TubeGeometry(archCurve, 24, 0.12, 10, false),
          steelMat
        );
        segGroup.add(gantryArch);
      }

      // Varied architectural skyscrapers (cylindrical, octagonal, stepped art-deco)
      for (let b = 0; b < 3; b++) {
        const bz = -7 - b * 14.5;
        for (const side of [-1, 1] as const) {
          const bH = 16 + ((i * 7 + b * 5 + (side > 0 ? 3 : 0)) % 20);
          const bR = 4.6 + ((i + b) % 3) * 0.85;
          const bMat =
            this.buildingMaterials[(i + b + (side > 0 ? 1 : 0)) % this.buildingMaterials.length];
          const archStyle = (i + b + (side > 0 ? 1 : 0)) % 3;
          const bx = side * (18.2 + bR);

          if (archStyle === 0) {
            const tower = new THREE.Mesh(
              new THREE.CylinderGeometry(bR * 0.92, bR, bH, 18),
              bMat
            );
            tower.position.set(bx, bH * 0.5 - 0.2, bz);
            const dome = new THREE.Mesh(
              new THREE.SphereGeometry(bR * 0.72, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.5),
              steelMat
            );
            dome.position.set(bx, bH - 0.2, bz);
            const mast = new THREE.Mesh(
              new THREE.CylinderGeometry(0.08, 0.18, 3.8, 8),
              steelMat
            );
            mast.position.set(bx, bH + bR * 0.65, bz);
            segGroup.add(tower, dome, mast);
          } else if (archStyle === 1) {
            const lower = new THREE.Mesh(
              new THREE.CylinderGeometry(bR * 1.05, bR * 1.12, bH * 0.68, 8),
              bMat
            );
            lower.rotation.y = Math.PI / 8;
            lower.position.set(bx, bH * 0.34 - 0.2, bz);
            const upper = new THREE.Mesh(
              new THREE.CylinderGeometry(bR * 0.74, bR * 0.84, bH * 0.36, 8),
              bMat
            );
            upper.rotation.y = Math.PI / 8;
            upper.position.set(bx, bH * 0.82 - 0.2, bz);
            const crown = new THREE.Mesh(
              new THREE.ConeGeometry(bR * 0.52, 3.2, 8),
              steelMat
            );
            crown.position.set(bx, bH + 1.2, bz);
            segGroup.add(lower, upper, crown);
          } else {
            const shaft = new THREE.Mesh(
              new THREE.CylinderGeometry(bR * 0.96, bR * 1.04, bH, 6),
              bMat
            );
            shaft.position.set(bx, bH * 0.5 - 0.2, bz);
            const rim = new THREE.Mesh(
              new THREE.CylinderGeometry(bR * 1.04, bR * 0.96, 1.1, 6),
              steelMat
            );
            rim.position.set(bx, bH + 0.25, bz);
            segGroup.add(shaft, rim);
          }

          // Street lamp on sidewalk edge
          const lamp = buildStreetLamp();
          lamp.position.set(side * 6.8, 0.16, bz);
          if (side > 0) lamp.rotation.y = Math.PI;
          segGroup.add(lamp);

          // Tropical Palm Trees flanking the boulevard & tracks (plus occasional lush canopy tree)
          const palm = b % 2 === 0 ? buildPalmTree() : buildTree();
          const s = b % 2 === 0 ? 1.05 + ((i + b) % 3) * 0.15 : 0.85 + ((i + b) % 3) * 0.12;
          palm.scale.setScalar(s);
          palm.position.set(side * (b % 2 === 0 ? 9.2 : 12.6), 0.16, bz + 5.5);
          segGroup.add(palm);
        }
      }

      // Red Vice City Sports Car along the left boulevard
      if (i % 2 === 0) {
        const car = buildSportsCar(i % 4 === 0 ? '#dc2626' : '#ec4899');
        car.position.set(-10.8, 0.04, -18);
        segGroup.add(car);
      }

      // Vertical Glowing Neon Sign along the right facade
      if (i % 2 === 0) {
        const neonSign = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 4.8), neonMat);
        neonSign.position.set(11.8, 6.8, -14);
        neonSign.rotation.y = -0.35;
        segGroup.add(neonSign);
      }

      // Rounded beveled billboard overlooking tracks
      const bbTex = billboards[i % billboards.length];
      const bbGroup = new THREE.Group();
      const bbPole = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 6.5, 12), steelMat);
      bbPole.position.y = 3.25;
      const bbFrameShape = new THREE.Shape();
      bbFrameShape.moveTo(-3.4, -1.6);
      bbFrameShape.lineTo(3.4, -1.6);
      bbFrameShape.quadraticCurveTo(3.7, -1.6, 3.7, -1.3);
      bbFrameShape.lineTo(3.7, 1.3);
      bbFrameShape.quadraticCurveTo(3.7, 1.6, 3.4, 1.6);
      bbFrameShape.lineTo(-3.4, 1.6);
      bbFrameShape.quadraticCurveTo(-3.7, 1.6, -3.7, 1.3);
      bbFrameShape.lineTo(-3.7, -1.3);
      bbFrameShape.quadraticCurveTo(-3.7, -1.6, -3.4, -1.6);
      const bbBacking = new THREE.Mesh(
        new THREE.ExtrudeGeometry(bbFrameShape, {
          depth: 0.24,
          bevelEnabled: true,
          bevelThickness: 0.05,
          bevelSize: 0.05,
          bevelSegments: 2,
        }),
        steelMat
      );
      bbBacking.position.set(0, 7.4, -0.14);
      const bbBoard = new THREE.Mesh(
        new THREE.PlaneGeometry(6.8, 3.0),
        new THREE.MeshStandardMaterial({
          color: 0xffffff,
          map: bbTex,
          emissive: 0xffffff,
          emissiveMap: bbTex,
          emissiveIntensity: 0.35,
          roughness: 0.35,
        })
      );
      bbBoard.position.set(0, 7.4, 0.17);
      bbGroup.add(bbPole, bbBacking, bbBoard);
      const bbSide = i % 2 === 0 ? -1 : 1;
      bbGroup.position.set(bbSide * 12.6, 0.1, -24);
      bbGroup.rotation.y = bbSide * -0.42;
      segGroup.add(bbGroup);

      // Station Platform Group with curved barrel-vault canopies
      const stationGroup = new THREE.Group();
      for (const side of [-1, 1] as const) {
        const deck = new THREE.Mesh(
          new THREE.CapsuleGeometry(1.9, SEGMENT_LENGTH * 0.78, 6, 12),
          concreteMat
        );
        deck.rotation.x = Math.PI / 2;
        deck.scale.set(1.1, 1, 0.24);
        deck.position.set(side * 7.8, 0.45, -SEGMENT_LENGTH * 0.5 + 2);

        const safetyEdge = new THREE.Mesh(
          new THREE.CapsuleGeometry(0.14, SEGMENT_LENGTH * 0.78, 4, 10),
          platformYellowMat
        );
        safetyEdge.rotation.x = Math.PI / 2;
        safetyEdge.position.set(side * 5.88, 0.85, -SEGMENT_LENGTH * 0.5 + 2);

        const canopy = new THREE.Mesh(
          new THREE.CylinderGeometry(2.3, 2.3, SEGMENT_LENGTH * 0.8, 16, 1, false, -Math.PI * 0.42, Math.PI * 0.84),
          steelMat
        );
        canopy.rotation.x = -Math.PI / 2;
        canopy.scale.set(1.05, 1, 0.35);
        canopy.position.set(side * 7.6, 4.15, -SEGMENT_LENGTH * 0.5 + 2);

        const pillarA = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 3.6, 12), steelMat);
        pillarA.position.set(side * 7.8, 2.6, -10);
        const pillarB = pillarA.clone();
        pillarB.position.z = -32;
        stationGroup.add(deck, safetyEdge, canopy, pillarA, pillarB);
      }
      stationGroup.visible = false;
      segGroup.add(stationGroup);

      // Arched Overpass Bridge Group
      const bridgeGroup = new THREE.Group();
      const archBridgeShape = new THREE.Shape();
      archBridgeShape.moveTo(-14, 7.6);
      archBridgeShape.lineTo(-7.2, 7.6);
      archBridgeShape.quadraticCurveTo(0, 9.5, 7.2, 7.6);
      archBridgeShape.lineTo(14, 7.6);
      archBridgeShape.lineTo(14, 10.2);
      archBridgeShape.lineTo(-14, 10.2);
      archBridgeShape.closePath();
      const bridgeDeck = new THREE.Mesh(
        new THREE.ExtrudeGeometry(archBridgeShape, {
          depth: 4.8,
          bevelEnabled: true,
          bevelThickness: 0.08,
          bevelSize: 0.08,
          bevelSegments: 2,
        }),
        concreteMat
      );
      bridgeDeck.position.set(0, 0, -24.4);
      const bridgeRailL = new THREE.Mesh(
        new THREE.CylinderGeometry(0.12, 0.12, 28, 10),
        steelMat
      );
      bridgeRailL.rotation.z = Math.PI / 2;
      bridgeRailL.position.set(0, 10.65, -19.7);
      const bridgeRailR = bridgeRailL.clone();
      bridgeRailR.position.z = -24.3;
      bridgeGroup.add(bridgeDeck, bridgeRailL, bridgeRailR);
      bridgeGroup.visible = false;
      segGroup.add(bridgeGroup);

      // Curved Semi-Cylindrical Vaulted Subway Tunnel
      const tunnelGroup = new THREE.Group();
      const tunnelVault = new THREE.Mesh(
        new THREE.CylinderGeometry(
          6.5,
          6.5,
          SEGMENT_LENGTH,
          24,
          1,
          true,
          -Math.PI * 0.5,
          Math.PI
        ),
        tunnelWallMat
      );
      tunnelVault.rotation.x = -Math.PI / 2;
      tunnelVault.scale.set(1.0, 1.0, 1.25);
      tunnelVault.position.set(0, 0.2, -SEGMENT_LENGTH * 0.5);
      tunnelGroup.add(tunnelVault);

      for (const rz of [-8, -22, -36]) {
        const rib = new THREE.Mesh(
          new THREE.TorusGeometry(6.35, 0.22, 8, 24, Math.PI),
          steelMat
        );
        rib.scale.set(1, 1.24, 1);
        rib.position.set(0, 0.2, rz);
        const lamp = new THREE.Mesh(
          new THREE.CapsuleGeometry(0.12, 2.6, 6, 10),
          tunnelLampMat
        );
        lamp.rotation.z = Math.PI / 2;
        lamp.position.set(0, 7.65, rz);
        tunnelGroup.add(rib, lamp);
      }
      tunnelGroup.visible = false;
      segGroup.add(tunnelGroup);

      this.scene.add(segGroup);
      this.segments.push({
        group: segGroup,
        z,
        tunnelGroup,
        stationGroup,
        bridgeGroup,
      });
    }
  }

  private clearDynamicEntities(): void {
    for (const o of this.obstacles) this.scene.remove(o.mesh);
    for (const c of this.votes) this.scene.remove(c.mesh);
    for (const p of this.powerUps) this.scene.remove(p.mesh);
    this.obstacles = [];
    this.votes = [];
    this.powerUps = [];
  }

  private populateSegment(slot: SegmentSlot, segIdx: number, worldZ: number): void {
    const bp = generateTrackSegment(segIdx, segIdx * SEGMENT_LENGTH);
    slot.tunnelGroup.visible = bp.hasTunnel;
    slot.stationGroup.visible = bp.hasStation;
    slot.bridgeGroup.visible = bp.hasBridge || (this.gameState === 'title' && segIdx === 1);

    for (const obsBp of bp.obstacles) {
      const id = this.nextEntityId++;
      const data: ObstacleBox = { ...obsBp, id, z: worldZ + obsBp.z };
      let mesh: THREE.Group;

      if (data.type === 'train_static' || data.type === 'train_moving') {
        const variant =
          data.type === 'train_moving'
            ? 'express'
            : segIdx % 3 === 0
              ? 'freight'
              : 'commuter';
        mesh = buildTrainMesh(variant, Boolean(data.hasRamp));
      } else {
        mesh = buildObstacleMesh(data.type, this.hazardTex, this.crateTex);
      }

      mesh.position.set(laneToX(data.lane), 0, data.z);
      this.scene.add(mesh);
      this.obstacles.push({ data, mesh });
    }

    for (const voteBp of bp.votes) {
      if (this.gameState === 'title' && segIdx < 2) continue;
      const id = this.nextEntityId++;
      const data: VoteItem = { ...voteBp, id, z: worldZ + voteBp.z };
      const mesh = buildVoteMesh();
      mesh.position.set(data.x, data.y, data.z);
      this.scene.add(mesh);
      this.votes.push({ data, mesh });
    }

    for (const puBp of bp.powerUps) {
      const id = this.nextEntityId++;
      const data: PowerUpItem = { ...puBp, id, z: worldZ + puBp.z };
      const mesh = buildPowerUpMesh(data.type);
      mesh.position.set(data.x, data.y, data.z);
      this.scene.add(mesh);
      this.powerUps.push({ data, mesh });
    }
  }

  private resetWorldObjects(): void {
    this.clearDynamicEntities();
    this.nextSegmentIdx = 0;
    for (let i = 0; i < this.segments.length; i++) {
      const z = -i * SEGMENT_LENGTH + SEGMENT_LENGTH * 0.5;
      this.segments[i].z = z;
      this.segments[i].group.position.z = z;
      this.populateSegment(this.segments[i], this.nextSegmentIdx++, z);
    }
  }

  public startNewRun(startBoosters: BoosterType[] = []): void {
    this.runnerPhysics = createInitialRunnerPhysics();
    this.activePowerUps = { magnet: 0, jetpack: 0, sneakers: 0, multiplier: 0, shield: 0 };
    if (startBoosters.includes('shield_start')) {
      this.activePowerUps.shield = this.powerUpDurations.shield;
    }
    if (startBoosters.includes('speed_headstart')) {
      this.activePowerUps.jetpack = this.powerUpDurations.jetpack;
    }
    if (startBoosters.includes('vote_frenzy')) {
      this.activePowerUps.multiplier = this.powerUpDurations.multiplier;
    }

    this.runStats = {
      score: 0,
      distance: 0,
      votesCollected: 0,
      jumps: 0,
      slides: 0,
      powerUpsCollected: 0,
      trainsDodged: 0,
      multiplier: this.activePowerUps.multiplier > 0 ? 2 : 1,
      revivedUsed: false,
    };
    this.speed = getSpeedAtDistance(0);
    this.hitstopTimer = 0;
    this.crashDelayTimer = 0;
    this.isCrashing = false;
    this.trauma = 0;
    this.runnerRig.group.position.set(0, 0, 0);
    this.runnerRig.group.rotation.set(0, 0, 0);

    this.resetWorldObjects();
    if (this.titleTrain) this.titleTrain.visible = false;
    this.gameState = 'playing';
    document.body.dataset.state = 'playing';
    soundEngine.unlock();
    soundEngine.startMusic();
    if (this.characterId === 'modi') {
      if (this.modiVoiceTimer !== null) window.clearTimeout(this.modiVoiceTimer);
      this.modiVoiceTimer = window.setTimeout(() => {
        if (this.gameState === 'playing') {
          soundEngine.playModiVoice();
        }
      }, 3000);
    }
    this.emitHud(true);
  }

  public reviveRun(): void {
    this.isCrashing = false;
    this.crashDelayTimer = 0;
    this.hitstopTimer = 0;
    this.runStats.revivedUsed = true;
    this.runnerPhysics.invulnerableTimer = 2.6;
    this.runnerPhysics.y = Math.max(0, this.runnerPhysics.y);
    this.runnerPhysics.vy = 0;
    this.runnerPhysics.slideTimer = 0;

    // Clear nearby obstacles so player spawns safely
    for (let i = this.obstacles.length - 1; i >= 0; i--) {
      if (this.obstacles[i].data.z > -26 && this.obstacles[i].data.z < 12) {
        this.scene.remove(this.obstacles[i].mesh);
        this.obstacles.splice(i, 1);
      }
    }

    this.spawnBurst(this.runnerPhysics.x, 1.2, 0, '#22d3ee', 20);
    this.gameState = 'playing';
    document.body.dataset.state = 'playing';
    soundEngine.playPowerUp('shield');
    soundEngine.startMusic();
    this.emitHud(true);
  }

  public setPaused(paused: boolean): void {
    if (this.gameState !== 'playing' && this.gameState !== 'paused') return;
    this.gameState = paused ? 'paused' : 'playing';
    document.body.dataset.state = this.gameState;
    if (paused) {
      soundEngine.stopMusic();
    } else {
      this.lastTime = performance.now();
      soundEngine.startMusic();
    }
  }

  public returnToTitle(): void {
    this.gameState = 'title';
    this.isCrashing = false;
    document.body.dataset.state = 'title';
    soundEngine.stopMusic();
    if (this.modiVoiceTimer !== null) {
      window.clearTimeout(this.modiVoiceTimer);
      this.modiVoiceTimer = null;
    }
    soundEngine.stopModiVoice();
    this.runnerPhysics = createInitialRunnerPhysics();
    this.activePowerUps = { magnet: 0, jetpack: 0, sneakers: 0, multiplier: 0, shield: 0 };
    this.runnerRig.group.position.set(0, 0, 0);
    this.runnerRig.group.rotation.set(0, 0, 0);
    if (this.titleTrain) this.titleTrain.visible = true;
    this.resetWorldObjects();
  }

  private spawnBurst(x: number, y: number, z: number, hex: string, count: number): void {
    for (let i = 0; i < count; i++) {
      const p = this.particles[this.particleCursor];
      this.particleCursor = (this.particleCursor + 1) % this.MAX_PARTICLES;
      p.active = true;
      p.x = x;
      p.y = y;
      p.z = z;
      p.vx = (Math.random() - 0.5) * 8;
      p.vy = 2.5 + Math.random() * 6;
      p.vz = (Math.random() - 0.5) * 6;
      p.life = 0;
      p.maxLife = 0.35 + Math.random() * 0.3;
      p.color.set(hex);
      p.scale = 0.8 + Math.random() * 0.8;
    }
  }

  private spawnSlideSparks(x: number, y: number, z: number, count: number): void {
    for (let i = 0; i < count; i++) {
      const p = this.particles[this.particleCursor];
      this.particleCursor = (this.particleCursor + 1) % this.MAX_PARTICLES;
      p.active = true;
      p.x = x + (Math.random() - 0.5) * 0.45;
      p.y = y + Math.random() * 0.14;
      p.z = z + Math.random() * 0.3;
      p.vx = (Math.random() - 0.5) * 3.8;
      p.vy = 1.4 + Math.random() * 2.8;
      p.vz = 7.5 + Math.random() * 6.5; // Shoot backward along track
      p.life = 0;
      p.maxLife = 0.22 + Math.random() * 0.18;
      p.color.set(
        Math.random() > 0.55 ? '#fde047' : Math.random() > 0.35 ? '#fb923c' : '#ffffff'
      );
      p.scale = 0.24 + Math.random() * 0.22;
    }
  }

  private updateParticles(dt: number): void {
    for (let i = 0; i < this.MAX_PARTICLES; i++) {
      const p = this.particles[i];
      if (!p.active) continue;
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.active = false;
        _mat4.makeScale(0, 0, 0);
        this.particleMesh.setMatrixAt(i, _mat4);
        continue;
      }
      p.vy -= 18 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      const t = 1 - p.life / p.maxLife;
      _pos.set(p.x, p.y, p.z);
      _scale.setScalar(p.scale * t);
      _mat4.compose(_pos, _quat, _scale);
      this.particleMesh.setMatrixAt(i, _mat4);
      this.particleMesh.setColorAt(i, p.color);
    }
    this.particleMesh.instanceMatrix.needsUpdate = true;
    if (this.particleMesh.instanceColor) {
      this.particleMesh.instanceColor.needsUpdate = true;
    }
  }

  private updateEnvironmentCycle(dt: number): string {
    let phase = 0; // 0 = Vice Sunset, 1 = Neon Night, 2 = Tropical Day
    if (this.timeOfDayMode === 'sunset') phase = 0;
    else if (this.timeOfDayMode === 'night') phase = 1;
    else if (this.timeOfDayMode === 'day') phase = 2;
    else {
      // Smooth continuous cycle starting on Vice Sunset at 0m (450m per phase)
      phase = (this.runStats.distance / 450) % 3;
    }

    let skyA = SKY_SUNSET;
    let skyB = SKY_NIGHT;
    let sunA = SUN_SUNSET;
    let sunB = SUN_NIGHT;
    let hemiA = HEMI_SKY_SUNSET;
    let hemiB = HEMI_SKY_NIGHT;
    let t = 0;
    let label = 'Sunset Sky';
    let nightFactor = 0;

    if (phase < 1) {
      t = phase;
      skyA = SKY_SUNSET;
      skyB = SKY_NIGHT;
      sunA = SUN_SUNSET;
      sunB = SUN_NIGHT;
      hemiA = HEMI_SKY_SUNSET;
      hemiB = HEMI_SKY_NIGHT;
      label = t > 0.55 ? 'Neon Night' : 'Sunset Sky';
      nightFactor = t;
    } else if (phase < 2) {
      t = phase - 1;
      skyA = SKY_NIGHT;
      skyB = SKY_DAY;
      sunA = SUN_NIGHT;
      sunB = SUN_DAY;
      hemiA = HEMI_SKY_NIGHT;
      hemiB = HEMI_SKY_DAY;
      label = t > 0.5 ? 'Tropical Day' : 'Neon Night';
      nightFactor = 1 - t;
    } else {
      t = phase - 2;
      skyA = SKY_DAY;
      skyB = SKY_SUNSET;
      sunA = SUN_DAY;
      sunB = SUN_SUNSET;
      hemiA = HEMI_SKY_DAY;
      hemiB = HEMI_SKY_SUNSET;
      label = t > 0.45 ? 'Sunset Sky' : 'Tropical Day';
      nightFactor = 0;
    }

    _tmpColor.copy(skyA).lerp(skyB, t);
    _tmpSunColor.copy(sunA).lerp(sunB, t);
    _tmpHemiColor.copy(hemiA).lerp(hemiB, t);

    const bg = this.scene.background as THREE.Color;
    const damp = 1 - Math.exp(-4 * dt);
    bg.lerp(_tmpColor, damp);
    if (this.scene.fog instanceof THREE.FogExp2) {
      this.scene.fog.color.copy(bg);
    }
    if (this.skyDomeMat) {
      // Darken sunset dome slightly at night while keeping rich Vice sunset vibrance
      const skyTint = 1 - nightFactor * 0.62;
      this.skyDomeMat.color.setRGB(skyTint, skyTint * (1 - nightFactor * 0.15), 1 - nightFactor * 0.35);
    }
    this.sunLight.color.lerp(_tmpSunColor, damp);
    this.sunLight.intensity = THREE.MathUtils.lerp(
      this.sunLight.intensity,
      1.85 - nightFactor * 0.85,
      damp
    );
    this.hemiLight.color.lerp(_tmpHemiColor, damp);
    this.hemiLight.intensity = THREE.MathUtils.lerp(
      this.hemiLight.intensity,
      0.92 - nightFactor * 0.32,
      damp
    );

    const isHigh = this.qualityMode === 'high';
    const windowGlow = (isHigh ? 0.35 : 0.15) + nightFactor * (isHigh ? 0.95 : 0.85);
    for (const mat of this.buildingMaterials) {
      mat.emissiveIntensity = windowGlow;
    }

    return label;
  }

  private moveLane(delta: -1 | 1): void {
    if (this.gameState !== 'playing' || this.isCrashing) return;
    const next = THREE.MathUtils.clamp(this.runnerPhysics.lane + delta, -1, 1) as Lane;
    if (next !== this.runnerPhysics.lane) {
      this.runnerPhysics.lane = next;
      soundEngine.playLaneSwitch();
      this.vibrate(12);
    }
  }

  private doJump(): void {
    if (this.gameState !== 'playing' || this.isCrashing) return;
    const jumped = triggerJump(this.runnerPhysics, this.activePowerUps);
    if (jumped) {
      this.runStats.jumps++;
      soundEngine.playJump(this.activePowerUps.sneakers > 0);
      this.vibrate(16);
      this.spawnBurst(this.runnerPhysics.x, this.runnerPhysics.y + 0.15, 0.1, '#cbd5e1', 5);
    }
  }

  private doSlide(): void {
    if (this.gameState !== 'playing' || this.isCrashing) return;
    if (triggerSlide(this.runnerPhysics, this.activePowerUps)) {
      this.runStats.slides++;
      this.slideSparkTimer = 0;
      soundEngine.playSlide();
      this.vibrate(14);
      this.spawnSlideSparks(this.runnerPhysics.x, this.runnerPhysics.y + 0.12, 0.2, 8);
    }
  }

  private onKeyDown = (e: KeyboardEvent): void => {
    if (e.repeat) return;
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
      this.moveLane(-1);
    } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
      this.moveLane(1);
    } else if (e.code === 'ArrowUp' || e.code === 'KeyW' || e.code === 'Space') {
      if (this.gameState === 'playing') {
        e.preventDefault();
        this.doJump();
      }
    } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
      if (this.gameState === 'playing') {
        e.preventDefault();
        this.doSlide();
      }
    } else if (e.code === 'Escape' || e.code === 'KeyP') {
      if (this.gameState === 'playing' || this.gameState === 'paused') {
        this.callbacks.onPauseRequest();
      }
    }
  };

  private onWindowBlur = (): void => {
    this.touchActive = false;
  };

  private onTouchStart = (e: TouchEvent): void => {
    if (e.touches.length === 0) return;
    this.touchStartX = e.touches[0].clientX;
    this.touchStartY = e.touches[0].clientY;
    this.touchActive = true;
    this.swipeHandled = false;
  };

  private onTouchMove = (e: TouchEvent): void => {
    if (!this.touchActive || this.swipeHandled || e.touches.length === 0) return;
    if (this.gameState !== 'playing') return;
    e.preventDefault();
    const dx = e.touches[0].clientX - this.touchStartX;
    const dy = e.touches[0].clientY - this.touchStartY;
    this.evaluateSwipe(dx, dy);
  };

  private onTouchEnd = (): void => {
    this.touchActive = false;
    this.swipeHandled = false;
  };

  private onMouseDown = (e: MouseEvent): void => {
    if (this.gameState !== 'playing') return;
    this.touchStartX = e.clientX;
    this.touchStartY = e.clientY;
    this.touchActive = true;
    this.swipeHandled = false;
  };

  private onMouseMove = (e: MouseEvent): void => {
    if (!this.touchActive || this.swipeHandled || this.gameState !== 'playing') return;
    this.evaluateSwipe(e.clientX - this.touchStartX, e.clientY - this.touchStartY);
  };

  private onMouseUp = (): void => {
    this.touchActive = false;
    this.swipeHandled = false;
  };

  private evaluateSwipe(dx: number, dy: number): void {
    const threshold = 26;
    if (Math.abs(dx) < threshold && Math.abs(dy) < threshold) return;
    this.swipeHandled = true;
    if (Math.abs(dx) > Math.abs(dy)) {
      this.moveLane(dx > 0 ? 1 : -1);
    } else {
      if (dy < 0) this.doJump();
      else this.doSlide();
    }
  }

  private handleResize(): void {
    if (this.disposed) return;
    const rect = this.mountEl.getBoundingClientRect();
    const w = Math.max(320, rect.width || window.innerWidth);
    const h = Math.max(240, rect.height || window.innerHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    this.renderer.render(this.scene, this.camera);
  }

  private emitHud(force: boolean = false): void {
    if (!force && this.hudEmitTimer < 0.08) return;
    this.hudEmitTimer = 0;
    const label = this.updateEnvironmentCycle(0.016);
    const activeMissionProgress = this.activeMission
      ? Math.min(
          this.activeMission.target,
          this.baseMissionProgress +
            (this.activeMission.metric === 'votes'
              ? this.runStats.votesCollected
              : this.activeMission.metric === 'distance'
                ? Math.floor(this.runStats.distance)
                : this.activeMission.metric === 'runs'
                  ? 0
                  : this.activeMission.metric === 'jumps'
                    ? this.runStats.jumps
                    : this.activeMission.metric === 'slides'
                      ? this.runStats.slides
                      : this.activeMission.metric === 'powerups'
                        ? this.runStats.powerUpsCollected
                        : this.activeMission.metric === 'trains_dodged'
                          ? this.runStats.trainsDodged
                          : Math.floor(this.runStats.score))
        )
      : 0;

    this.callbacks.onHudUpdate({
      score: Math.floor(this.runStats.score),
      highScore: Math.max(this.highScore, Math.floor(this.runStats.score)),
      distance: Math.floor(this.runStats.distance),
      votes: this.runStats.votesCollected,
      multiplier: this.runStats.multiplier,
      speed: Math.round(this.speed),
      activePowerUps: { ...this.activePowerUps },
      powerUpMaxDurations: { ...this.powerUpDurations },
      activeMission: this.activeMission,
      activeMissionProgress,
      timeOfDayLabel: label,
    });
  }

  private stepSimulation(dt: number): void {
    this.elapsed += dt;
    this.updateParticles(dt);

    // Keep sky dome anchored on camera & animate coastal helicopter patrol
    if (this.skyDome) {
      this.skyDome.position.set(this.camera.position.x, 0, this.camera.position.z);
    }
    if (this.helicopter) {
      const rotor = this.helicopter.userData.rotor as THREE.Object3D | undefined;
      if (rotor) rotor.rotation.y += dt * 18;
      const isTitle = this.gameState === 'title';
      const baseX = isTitle ? 4.8 : 11.5;
      const ampX = isTitle ? 1.8 : 5.0;
      this.helicopter.position.x = baseX + Math.sin(this.elapsed * 0.35) * ampX;
      this.helicopter.position.y = (isTitle ? 14.0 : 18.2) + Math.cos(this.elapsed * 0.85) * 0.65;
      this.helicopter.position.z = isTitle ? -38 : -48;
      this.helicopter.rotation.z = Math.cos(this.elapsed * 0.35) * -0.12;
      this.helicopter.rotation.y = Math.sin(this.elapsed * 0.35) * 0.25 - 0.55;
    }

    if (this.titleShowcase) {
      this.titleShowcase.visible = this.gameState === 'title';
    }

    if (this.trauma > 0) {
      this.trauma = Math.max(0, this.trauma - dt * 1.9);
    }

    if (this.gameState === 'title') {
      // Live world background animation & centered hero showcase camera matching GTA 6 Vice layout
      const idleSpeed = 8.5;
      for (const slot of this.segments) {
        slot.z += idleSpeed * dt;
        if (slot.z > SEGMENT_LENGTH * 1.5) {
          let minZ = Infinity;
          for (const s of this.segments) minZ = Math.min(minZ, s.z);
          slot.z = minZ - SEGMENT_LENGTH;
        }
        slot.group.position.z = slot.z;
      }
      if (this.titleTrain) {
        this.titleTrain.visible = true;
        this.titleTrain.position.x = laneToX(1);
        this.titleTrain.position.z += 6.0 * dt;
        if (this.titleTrain.position.z > -12) {
          this.titleTrain.position.z = -52;
        }
      }
      this.updateEnvironmentCycle(dt);
      animateCharacterRig(this.runnerRig, {
        runDistance: this.elapsed * 6,
        speed: 0,
        y: 0,
        vy: 0,
        isGrounded: true,
        isSliding: false,
        hasJetpack: false,
        hasShield: false,
        hasSneakers: false,
        isCrashed: false,
        isIdle: true,
        elapsed: this.elapsed,
      });

      // Frame active runner tall and centered on the wet steel tracks (wider FOV on narrow portrait)
      this.runnerRig.group.rotation.y = Math.PI * 0.96 + Math.sin(this.elapsed * 0.45) * 0.1;
      const orbitX = 0.12 + Math.sin(this.elapsed * 0.4) * 0.14;
      const orbitY = 1.62 + Math.cos(this.elapsed * 0.35) * 0.06;
      this.camera.position.set(orbitX, orbitY, 5.15);
      this.camera.lookAt(0, 1.38, -8.5);
      const targetTitleFov = this.camera.aspect < 0.78 ? 60 : 54;
      this.camera.fov = THREE.MathUtils.lerp(this.camera.fov, targetTitleFov, 1 - Math.exp(-5 * dt));
      this.camera.updateProjectionMatrix();
      return;
    }

    if (this.gameState === 'paused' || this.gameState === 'gameover') {
      return;
    }

    // Playing state
    if (this.isCrashing) {
      this.crashDelayTimer -= dt;
      animateCharacterRig(this.runnerRig, {
        runDistance: this.runStats.distance,
        speed: 0,
        y: this.runnerPhysics.y,
        vy: 0,
        isGrounded: true,
        isSliding: false,
        hasJetpack: false,
        hasShield: false,
        hasSneakers: false,
        isCrashed: true,
        isIdle: false,
        elapsed: this.elapsed,
      });
      // Apply trauma camera shake
      const shake = this.trauma * this.trauma;
      this.camera.position.set(
        this.cameraTargetX + (Math.random() - 0.5) * shake * 0.9,
        this.cameraTargetY + (Math.random() - 0.5) * shake * 0.6,
        8.6
      );
      this.camera.lookAt(this.runnerPhysics.x * 0.6, this.runnerPhysics.y + 1.2, -9);

      if (this.crashDelayTimer <= 0) {
        this.gameState = 'gameover';
        document.body.dataset.state = 'gameover';
        soundEngine.stopMusic();
        this.callbacks.onGameOver({ ...this.runStats });
      }
      return;
    }

    if (this.hitstopTimer > 0) {
      this.hitstopTimer -= dt;
      return;
    }

    // Decrement active power-up timers
    (Object.keys(this.activePowerUps) as PowerUpType[]).forEach((k) => {
      if (this.activePowerUps[k] > 0) {
        this.activePowerUps[k] = Math.max(0, this.activePowerUps[k] - dt);
      }
    });

    this.speed = getSpeedAtDistance(this.runStats.distance);
    const activeSpeed =
      this.activePowerUps.jetpack > 0 ? this.speed * 1.45 : this.speed;
    const distDelta = activeSpeed * dt;
    this.runStats.distance += distDelta;
    this.runStats.multiplier = this.activePowerUps.multiplier > 0 ? 2 : 1;
    this.runStats.score += distDelta * 2.5 * this.runStats.multiplier;

    // Scroll track segments and recycle passed ones
    for (const slot of this.segments) {
      slot.z += distDelta;
      if (slot.z > SEGMENT_LENGTH * 1.35) {
        let minZ = Infinity;
        for (const s of this.segments) minZ = Math.min(minZ, s.z);
        slot.z = minZ - SEGMENT_LENGTH;
        this.populateSegment(slot, this.nextSegmentIdx++, slot.z);
      }
      slot.group.position.z = slot.z;
    }

    // Scroll obstacles
    const obsBoxes: ObstacleBox[] = [];
    for (let i = this.obstacles.length - 1; i >= 0; i--) {
      const entry = this.obstacles[i];
      const o = entry.data;
      o.z += (activeSpeed + o.speedOffset) * dt;
      if (o.type === 'moving_cart') {
        entry.mesh.position.z = o.z;
      } else {
        entry.mesh.position.z = o.z;
      }

      if (!o.passed && o.z > 2 && (o.type === 'train_static' || o.type === 'train_moving')) {
        o.passed = true;
        this.runStats.trainsDodged++;
      }

      if (o.z > 26) {
        this.scene.remove(entry.mesh);
        this.obstacles.splice(i, 1);
      } else {
        obsBoxes.push(o);
      }
    }

    // Runner physics
    const supportY = getSupportFloorHeightAt(
      this.runnerPhysics.x,
      this.runnerPhysics.y,
      obsBoxes
    );
    stepRunnerPhysics(this.runnerPhysics, dt, this.activePowerUps, supportY);

    // Scroll votes & magnet attraction
    const voteItems: VoteItem[] = [];
    for (let i = this.votes.length - 1; i >= 0; i--) {
      const entry = this.votes[i];
      entry.data.z += distDelta;
      voteItems.push(entry.data);
      if (entry.data.z > 16 || entry.data.collected) {
        this.scene.remove(entry.mesh);
        this.votes.splice(i, 1);
      }
    }

    stepVoteMagnet(
      voteItems,
      this.runnerPhysics.x,
      this.runnerPhysics.y,
      this.activePowerUps.magnet > 0,
      dt
    );

    const isSliding = this.runnerPhysics.slideTimer > 0;
    for (const entry of this.votes) {
      const v = entry.data;
      entry.mesh.position.set(v.x, v.y + Math.sin(this.elapsed * 5 + v.id) * 0.08, v.z);
      entry.mesh.rotation.y = this.elapsed * 4 + v.id * 0.4;

      if (isVoteCollected(v, this.runnerPhysics.x, this.runnerPhysics.y, isSliding)) {
        v.collected = true;
        const voteGain = this.activePowerUps.multiplier > 0 ? 2 : 1;
        this.runStats.votesCollected += voteGain;
        this.runStats.score += 15 * this.runStats.multiplier;
        soundEngine.playVote(this.runStats.votesCollected);
        this.spawnBurst(v.x, v.y, 0, '#fbbf24', 5);
      }
    }

    // Scroll & collect power-ups
    for (let i = this.powerUps.length - 1; i >= 0; i--) {
      const entry = this.powerUps[i];
      const p = entry.data;
      p.z += distDelta;
      entry.mesh.position.set(p.x, p.y + Math.sin(this.elapsed * 4 + p.id) * 0.14, p.z);
      entry.mesh.rotation.y = this.elapsed * 2.5;

      const dx = p.x - this.runnerPhysics.x;
      const dy = p.y - (this.runnerPhysics.y + 1.0);
      if (dx * dx + dy * dy + p.z * p.z < 1.55 * 1.55) {
        p.collected = true;
        this.activePowerUps[p.type] = this.powerUpDurations[p.type];
        this.runStats.powerUpsCollected++;
        soundEngine.playPowerUp(p.type);
        this.vibrate(25);
        this.spawnBurst(p.x, p.y, 0, '#38bdf8', 14);
        this.scene.remove(entry.mesh);
        this.powerUps.splice(i, 1);
        continue;
      }

      if (p.z > 16) {
        this.scene.remove(entry.mesh);
        this.powerUps.splice(i, 1);
      }
    }

    // Check collisions
    const collision = checkRunnerCollisions(
      this.runnerPhysics,
      obsBoxes,
      this.activePowerUps
    );
    if (collision.type === 'shield_absorb') {
      this.activePowerUps.shield = 0;
      this.runnerPhysics.invulnerableTimer = 1.4;
      this.hitstopTimer = 0.05;
      this.trauma = 0.7;
      soundEngine.playShieldBreak();
      this.vibrate([40, 30, 40]);
      this.spawnBurst(this.runnerPhysics.x, this.runnerPhysics.y + 1.1, 0, '#22d3ee', 24);
      // Remove obstacle that was smashed
      const idx = this.obstacles.findIndex((o) => o.data.id === collision.obstacle.id);
      if (idx >= 0) {
        this.scene.remove(this.obstacles[idx].mesh);
        this.obstacles.splice(idx, 1);
      }
    } else if (collision.type === 'crash') {
      this.isCrashing = true;
      this.crashDelayTimer = 0.55;
      this.hitstopTimer = 0.06;
      this.trauma = 1.0;
      soundEngine.playCrash();
      this.vibrate([80, 40, 120]);
      this.spawnBurst(this.runnerPhysics.x, this.runnerPhysics.y + 1.0, 0, '#ef4444', 26);
    }

    // Update runner mesh position & animation
    this.runnerRig.group.position.set(this.runnerPhysics.x, this.runnerPhysics.y, 0);
    // Slight banking lean on lane changes
    const targetTilt = (this.runnerPhysics.x - laneToX(this.runnerPhysics.lane)) * 0.08;
    this.runnerRig.group.rotation.z = THREE.MathUtils.lerp(
      this.runnerRig.group.rotation.z,
      targetTilt,
      1 - Math.exp(-14 * dt)
    );
    // Blink visibility while invulnerable
    this.runnerRig.group.visible =
      this.runnerPhysics.invulnerableTimer <= 0 || Math.floor(this.elapsed * 18) % 2 === 0;

    // Continuous fine rail-slide sparks while grounded and sliding
    if (isSliding && this.runnerPhysics.isGrounded) {
      this.slideSparkTimer -= dt;
      if (this.slideSparkTimer <= 0) {
        this.slideSparkTimer = 0.03;
        this.spawnSlideSparks(this.runnerPhysics.x, this.runnerPhysics.y + 0.08, 0.35, 3);
      }
    }

    const slideProgress = isSliding
      ? 1 - Math.max(0, Math.min(1, this.runnerPhysics.slideTimer / SLIDE_DURATION))
      : 0;

    animateCharacterRig(this.runnerRig, {
      runDistance: this.runStats.distance,
      speed: activeSpeed,
      y: this.runnerPhysics.y,
      vy: this.runnerPhysics.vy,
      isGrounded: this.runnerPhysics.isGrounded,
      isSliding,
      slideProgress,
      dt,
      hasJetpack: this.activePowerUps.jetpack > 0,
      hasShield: this.activePowerUps.shield > 0,
      hasSneakers: this.activePowerUps.sneakers > 0,
      isCrashed: false,
      isIdle: false,
      elapsed: this.elapsed,
    });

    // Contact shadow grounding
    const heightAboveSupport = Math.max(0, this.runnerPhysics.y - supportY);
    const shadowScale = Math.max(0.4, 1 - heightAboveSupport * 0.1);
    this.contactShadow.position.set(this.runnerPhysics.x, supportY + 0.025, 0);
    this.contactShadow.scale.setScalar(shadowScale);
    (this.contactShadow.material as THREE.MeshBasicMaterial).opacity = Math.max(
      0.15,
      0.55 - heightAboveSupport * 0.06
    );

    // Smooth camera follow + dynamic 3/4 slide crouch peek + FOV speed punch
    const camDamp = 1 - Math.exp(-11 * dt);
    const slideCamOffset = isSliding ? -0.74 : 0;
    const slideCamPeekX = isSliding ? -0.45 : 0;
    this.cameraTargetX = THREE.MathUtils.lerp(
      this.cameraTargetX,
      this.runnerPhysics.x * 0.72 + slideCamPeekX,
      camDamp
    );
    this.cameraTargetY = THREE.MathUtils.lerp(
      this.cameraTargetY,
      3.85 + this.runnerPhysics.y * 0.68 + slideCamOffset,
      camDamp
    );

    const shake = this.trauma * this.trauma;
    this.camera.position.set(
      this.cameraTargetX + (Math.random() - 0.5) * shake * 0.5,
      this.cameraTargetY + (Math.random() - 0.5) * shake * 0.35,
      8.2
    );
    this.camera.lookAt(
      this.runnerPhysics.x * 0.55,
      1.5 + this.runnerPhysics.y * 0.65 + slideCamOffset * 0.45,
      -12
    );

    const baseFov = 58;
    const targetFov =
      baseFov +
      ((activeSpeed - BASE_RUN_SPEED) / Math.max(1, MAX_RUN_SPEED - BASE_RUN_SPEED)) * 8 +
      (this.activePowerUps.jetpack > 0 ? 6 : 0) +
      (isSliding ? 4.5 : 0);
    this.camera.fov = THREE.MathUtils.lerp(this.camera.fov, targetFov, 1 - Math.exp(-7 * dt));
    this.camera.updateProjectionMatrix();

    this.updateEnvironmentCycle(dt);

    this.hudEmitTimer += dt;
    this.emitHud(false);
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || typeof gl.fenceSync !== 'function') {
      this.frameId = window.setTimeout(cb, 75);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 75);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private scheduleNextFrame(): void {
    if (this.disposed) return;
    this.frameId = requestAnimationFrame(this.tick);
  }

  private tick = (): void => {
    if (this.disposed) return;
    const now = performance.now();
    const rawDt = (now - this.lastTime) / 1000;
    this.lastTime = now;
    const dt = Math.min(Math.max(rawDt, 0.001), 0.05);

    this.stepSimulation(dt);
    this.renderer.render(this.scene, this.camera);

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    this.resizeObserver.disconnect();
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('blur', this.onWindowBlur);
    const dom = this.renderer.domElement;
    dom.removeEventListener('touchstart', this.onTouchStart);
    dom.removeEventListener('touchmove', this.onTouchMove);
    dom.removeEventListener('touchend', this.onTouchEnd);
    dom.removeEventListener('mousedown', this.onMouseDown);
    window.removeEventListener('mousemove', this.onMouseMove);
    window.removeEventListener('mouseup', this.onMouseUp);
    soundEngine.stopMusic();
    if (this.modiVoiceTimer !== null) {
      window.clearTimeout(this.modiVoiceTimer);
      this.modiVoiceTimer = null;
    }
    soundEngine.stopModiVoice();
    this.renderer.dispose();
    if (dom.parentElement === this.mountEl) {
      this.mountEl.removeChild(dom);
    }
  }
}
