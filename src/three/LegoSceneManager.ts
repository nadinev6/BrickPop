import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  canPlaceBrick,
  computeSnappedGridFromHit,
  gridToWorldCenter,
} from '../kit/gridLogic';
import { getPieceDefinition, PIECE_CATALOG, PLATE_HEIGHT } from '../kit/inventory';
import {
  BuildMode,
  HoverPlacementState,
  KitId,
  PieceKind,
  PlacedBrick,
  StepTarget,
  ToolMode,
} from '../kit/types';
import { BrickGeometryCache, buildBaseplateAndWorkbench } from './brickGeometry';
import { createMaterialLibrary, MaterialLibrary } from './materials';

// Pre-allocated scratch math helpers (zero GC in render loop)
const _pointerNdc = new THREE.Vector2();
const _hitPoint = new THREE.Vector3();
const _hitNormal = new THREE.Vector3();
const _normalMatrix = new THREE.Matrix3();
const _dummyObj = new THREE.Object3D();
const _defaultCamPos = new THREE.Vector3(14.5, 13.5, 16.5);
const _defaultTarget = new THREE.Vector3(0, 4.8, 0);

export interface SceneCallbacks {
  onPlaceBrick: (
    kind: PieceKind,
    gx: number,
    gy: number,
    gz: number,
    rot: 0 | 1 | 2 | 3,
    matchedTargetId?: string
  ) => void;
  onRemoveBrick: (instanceId: string) => void;
  onHoverStateChange?: (hover: HoverPlacementState | null) => void;
  onWebGLContextError?: (lost: boolean) => void;
}

export interface SceneSyncState {
  activeKitId: KitId;
  isDisplayMode: boolean;
  placedBricks: ReadonlyArray<PlacedBrick>;
  activePieceKind: PieceKind | null;
  activeRotation: 0 | 1 | 2 | 3;
  toolMode: ToolMode;
  buildMode: BuildMode;
  currentStepTargets: ReadonlyArray<StepTarget>;
  showGhostGuide: boolean;
  xrayMode: boolean;
  isCelebrating: boolean;
  particleColorHex: number;
}

function detectSoftwareGl(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function createSnowflakeTexture(): THREE.CanvasTexture {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 2, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.4, 'rgba(240,248,255,0.85)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSnapshotSkyTexture(kitId: KitId): THREE.CanvasTexture {
  const w = 1024;
  const h = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const isSakura = kitId === 'sakura' || kitId === 'super_sakura';
  const isGingerbread = kitId === 'gingerbread';
  const isSuperEvergreen = kitId === 'super_evergreen';
  const isWinterCottage = kitId === 'winter_cottage';
  const skyGrad = ctx.createLinearGradient(0, 0, 0, h);
  if (isSakura) {
    skyGrad.addColorStop(0, '#4c3575');
    skyGrad.addColorStop(0.42, '#9a609c');
    skyGrad.addColorStop(0.76, '#f4b8cb');
    skyGrad.addColorStop(1, '#ffe8f0');
  } else if (isGingerbread) {
    skyGrad.addColorStop(0, '#2c2246');
    skyGrad.addColorStop(0.4, '#6b3e5e');
    skyGrad.addColorStop(0.76, '#e59a7a');
    skyGrad.addColorStop(1, '#fff0d4');
  } else if (isSuperEvergreen) {
    skyGrad.addColorStop(0, '#13314c');
    skyGrad.addColorStop(0.38, '#1e6070');
    skyGrad.addColorStop(0.74, '#6db8a8');
    skyGrad.addColorStop(1, '#fbe8c2');
  } else if (isWinterCottage) {
    skyGrad.addColorStop(0, '#1a2e55');
    skyGrad.addColorStop(0.4, '#3d6b9e');
    skyGrad.addColorStop(0.76, '#9dc6e5');
    skyGrad.addColorStop(1, '#f7ebcf');
  } else {
    skyGrad.addColorStop(0, '#1e4268');
    skyGrad.addColorStop(0.42, '#3a6f97');
    skyGrad.addColorStop(0.76, '#8fc0d6');
    skyGrad.addColorStop(1, '#fae5ba');
  }
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, w, h);

  // Soft twilight halo glow behind center build
  const halo = ctx.createRadialGradient(w / 2, h * 0.56, 30, w / 2, h * 0.56, 480);
  halo.addColorStop(
    0,
    isSakura
      ? 'rgba(255, 232, 244, 0.48)'
      : isGingerbread
        ? 'rgba(255, 236, 198, 0.5)'
        : isSuperEvergreen
          ? 'rgba(220, 252, 238, 0.44)'
          : isWinterCottage
            ? 'rgba(232, 246, 255, 0.48)'
            : 'rgba(255, 244, 214, 0.45)'
  );
  halo.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, w, h);

  // Gentle pastel bokeh orbs (deterministic pattern so snapshots look crisp)
  for (let i = 0; i < 34; i++) {
    const px = ((i * 239 + 71) % 980) + 22;
    const py = ((i * 173 + 45) % 860) + 24;
    const radius = 14 + (i % 5) * 11;
    const orb = ctx.createRadialGradient(px, py, 0, px, py, radius);
    orb.addColorStop(
      0,
      isSakura
        ? 'rgba(255, 240, 248, 0.34)'
        : isGingerbread
          ? 'rgba(255, 238, 210, 0.34)'
          : isSuperEvergreen
            ? 'rgba(224, 255, 242, 0.32)'
            : isWinterCottage
              ? 'rgba(240, 249, 255, 0.36)'
              : 'rgba(255, 250, 224, 0.32)'
    );
    orb.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = orb;
    ctx.beginPath();
    ctx.arc(px, py, radius, 0, Math.PI * 2);
    ctx.fill();
  }

  // Crisp 4-point twinkling star sparkles across the sky
  for (let i = 0; i < 28; i++) {
    const sx = ((i * 317 + 113) % 960) + 32;
    const sy = ((i * 197 + 29) % 720) + 24;
    const arm = 5 + (i % 4) * 3.5;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.fillStyle =
      i % 3 === 0
        ? 'rgba(255, 248, 210, 0.92)'
        : 'rgba(255, 255, 255, 0.85)';
    ctx.beginPath();
    ctx.moveTo(0, -arm);
    ctx.quadraticCurveTo(0, 0, arm, 0);
    ctx.quadraticCurveTo(0, 0, 0, arm);
    ctx.quadraticCurveTo(0, 0, -arm, 0);
    ctx.quadraticCurveTo(0, 0, 0, -arm);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

interface PlacedVisual {
  mesh: THREE.Mesh;
  kind: PieceKind;
  dropProgress: number; // 0..1 bounce-in animation
  targetY: number;
}

export class LegoSceneManager {
  private container: HTMLElement;
  private callbacks: SceneCallbacks;
  private isSoftwareGl: boolean;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private materials: MaterialLibrary;
  private geoCache: BrickGeometryCache;
  private raycaster = new THREE.Raycaster();

  private placedGroup = new THREE.Group();
  private displayGroup = new THREE.Group();
  private displayInstances: THREE.InstancedMesh[] = [];
  private lastDisplaySignature = '';
  private ghostGroup = new THREE.Group();
  private previewMesh: THREE.Mesh | null = null;
  private benchMesh: THREE.Mesh;
  private shadowMesh: THREE.Mesh;
  private baseplateHitMesh: THREE.Mesh;
  private staticDisposables: THREE.BufferGeometry[] = [];
  private snapshotSkyTexture: THREE.CanvasTexture | null = null;
  private snapshotSkyKitId: KitId | null = null;

  private placedVisuals = new Map<string, PlacedVisual>();
  private state: SceneSyncState = {
    activeKitId: 'classic',
    isDisplayMode: true,
    placedBricks: [],
    activePieceKind: null,
    activeRotation: 0,
    toolMode: 'place',
    buildMode: 'guided',
    currentStepTargets: [],
    showGhostGuide: true,
    xrayMode: false,
    isCelebrating: false,
    particleColorHex: 0xffffff,
  };

  private hoveredRemoveId: string | null = null;
  private lastHoverState: HoverPlacementState | null = null;
  private pointerDownPos = { x: 0, y: 0 };
  private pointerDownButton = 0;
  private pointerInside = false;
  private lastRaycastMs = 0;

  // Camera smooth reset damping state
  private cameraTransitionActive = false;
  private desiredCamPos = _defaultCamPos.clone();
  private desiredTarget = _defaultTarget.clone();

  // Celebration snow & ornament lights
  private snowPoints: THREE.Points | null = null;
  private snowTex: THREE.CanvasTexture | null = null;
  private snowVelocities: Float32Array | null = null;
  private snowCount = 260;

  // Render loop scheduling
  private disposed = false;
  private frameId = 0;
  private renderBusy = false;
  private renderDirty = false;
  private continuousActive = false;
  private lastTimeMs = performance.now();
  private elapsedSeconds = 0;

  constructor(container: HTMLElement, callbacks: SceneCallbacks) {
    this.container = container;
    this.callbacks = callbacks;
    this.isSoftwareGl = detectSoftwareGl();

    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: true,
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(width, height);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    const bgHex = 0x1b1917;
    this.scene.background = new THREE.Color(bgHex);
    this.scene.fog = new THREE.FogExp2(bgHex, 0.015);

    // Mandatory studio environment map for crisp metallic gold & glass ornament reflections
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 180);
    this.camera.position.copy(_defaultCamPos);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.target.copy(_defaultTarget);
    this.controls.enableDamping = !this.isSoftwareGl;
    this.controls.dampingFactor = 0.07;
    this.controls.minDistance = 8;
    this.controls.maxDistance = 52;
    this.controls.maxPolarAngle = Math.PI / 2 - 0.05; // keep above tabletop
    this.controls.minPolarAngle = 0.12;
    this.controls.enablePan = true;
    this.controls.update();

    this.controls.addEventListener('start', () => {
      this.cameraTransitionActive = false;
    });
    this.controls.addEventListener('change', () => {
      this.requestRender();
    });

    // Studio 3-point warm/cool lighting rig
    const hemiLight = new THREE.HemisphereLight(0xcbd9f5, 0x3b2d22, 0.72);
    this.scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff1dc, 2.25);
    keyLight.position.set(14, 28, 16);
    keyLight.castShadow = !this.isSoftwareGl;
    keyLight.shadow.mapSize.width = 2048;
    keyLight.shadow.mapSize.height = 2048;
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 70;
    keyLight.shadow.camera.left = -14;
    keyLight.shadow.camera.right = 14;
    keyLight.shadow.camera.top = 26;
    keyLight.shadow.camera.bottom = -10;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    this.scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xd6e6ff, 0.85);
    rimLight.position.set(-16, 12, -14);
    this.scene.add(rimLight);

    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.materials = createMaterialLibrary(this.isSoftwareGl, maxAniso);
    this.geoCache = new BrickGeometryCache();

    const { workbenchGroup, benchMesh, shadowMesh, baseplateHitMesh, disposables } =
      buildBaseplateAndWorkbench(this.materials);
    this.benchMesh = benchMesh;
    this.shadowMesh = shadowMesh;
    this.baseplateHitMesh = baseplateHitMesh;
    this.staticDisposables = disposables;
    this.scene.add(workbenchGroup);
    this.scene.add(this.displayGroup);
    this.scene.add(this.placedGroup);
    this.scene.add(this.ghostGroup);

    this.initSnowSystem();

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.bindEvents();
    this.requestRender();
  }

  private initSnowSystem(): void {
    this.snowTex = createSnowflakeTexture();
    const positions = new Float32Array(this.snowCount * 3);
    this.snowVelocities = new Float32Array(this.snowCount);

    for (let i = 0; i < this.snowCount; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 28;
      positions[i * 3 + 1] = Math.random() * 27 + 1;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 28;
      this.snowVelocities[i] = 1.1 + Math.random() * 1.4;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      size: 0.34,
      map: this.snowTex,
      transparent: true,
      opacity: 0.88,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.snowPoints = new THREE.Points(geo, mat);
    this.snowPoints.visible = false;
    this.snowPoints.frustumCulled = false;
    this.scene.add(this.snowPoints);
  }

  private bindEvents(): void {
    const dom = this.renderer.domElement;
    dom.addEventListener('pointerdown', this.onPointerDown);
    dom.addEventListener('pointermove', this.onPointerMove);
    dom.addEventListener('pointerup', this.onPointerUp);
    dom.addEventListener('pointerleave', this.onPointerLeave);
    dom.addEventListener('contextmenu', this.onContextMenu);
    dom.addEventListener('webglcontextlost', this.onContextLost);
    dom.addEventListener('webglcontextrestored', this.onContextRestored);
    window.addEventListener('resize', this.onResize);
    document.addEventListener('visibilitychange', this.onVisibilityChange);
  }

  private unbindEvents(): void {
    const dom = this.renderer.domElement;
    dom.removeEventListener('pointerdown', this.onPointerDown);
    dom.removeEventListener('pointermove', this.onPointerMove);
    dom.removeEventListener('pointerup', this.onPointerUp);
    dom.removeEventListener('pointerleave', this.onPointerLeave);
    dom.removeEventListener('contextmenu', this.onContextMenu);
    dom.removeEventListener('webglcontextlost', this.onContextLost);
    dom.removeEventListener('webglcontextrestored', this.onContextRestored);
    window.removeEventListener('resize', this.onResize);
    document.removeEventListener('visibilitychange', this.onVisibilityChange);
  }

  private onVisibilityChange = (): void => {
    if (this.disposed) return;
    if (document.hidden) {
      cancelAnimationFrame(this.frameId);
      clearTimeout(this.frameId);
      this.continuousActive = false;
    } else if (this.state.isCelebrating || this.cameraTransitionActive) {
      this.ensureContinuousLoop();
    } else {
      this.requestRender();
    }
  };

  private onContextMenu = (e: MouseEvent): void => {
    e.preventDefault();
  };

  private onContextLost = (e: Event): void => {
    e.preventDefault();
    this.callbacks.onWebGLContextError?.(true);
  };

  private onContextRestored = (): void => {
    this.callbacks.onWebGLContextError?.(false);
    this.requestRender();
  };

  private onResize = (): void => {
    if (this.disposed) return;
    const width = Math.max(1, this.container.clientWidth);
    const height = Math.max(1, this.container.clientHeight);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.requestRender();
  };

  private updatePointerNdc(e: PointerEvent): void {
    const rect = this.renderer.domElement.getBoundingClientRect();
    _pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    _pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  }

  private onPointerDown = (e: PointerEvent): void => {
    this.pointerDownPos = { x: e.clientX, y: e.clientY };
    this.pointerDownButton = e.button;
  };

  private onPointerLeave = (): void => {
    this.pointerInside = false;
    const previewChanged = this.clearPreview();
    const hadHoverRemove = this.hoveredRemoveId !== null;
    this.setHoveredRemove(null);
    if (this.lastHoverState !== null) {
      this.lastHoverState = null;
      this.callbacks.onHoverStateChange?.(null);
    }
    if (previewChanged || hadHoverRemove) {
      this.requestRender();
    }
  };

  private onPointerMove = (e: PointerEvent): void => {
    this.pointerInside = true;
    if (
      this.state.isDisplayMode ||
      (!this.state.activePieceKind && this.state.toolMode === 'place')
    ) {
      return;
    }
    const now = performance.now();
    if (now - this.lastRaycastMs < 24) return;
    this.lastRaycastMs = now;
    this.updatePointerNdc(e);
    this.evaluateHover();
  };

  private onPointerUp = (e: PointerEvent): void => {
    const dx = e.clientX - this.pointerDownPos.x;
    const dy = e.clientY - this.pointerDownPos.y;
    if (Math.hypot(dx, dy) > 6) {
      // User was dragging/orbiting
      return;
    }

    this.updatePointerNdc(e);

    // Right-click OR Remove tool left-click -> remove brick under cursor
    if (this.pointerDownButton === 2 || (this.pointerDownButton === 0 && this.state.toolMode === 'remove')) {
      const hitBrickId = this.raycastPlacedBrickId();
      if (hitBrickId) {
        this.callbacks.onRemoveBrick(hitBrickId);
      }
      return;
    }

    // Left-click in place mode -> snap brick
    if (
      this.pointerDownButton === 0 &&
      this.state.toolMode === 'place' &&
      this.state.activePieceKind &&
      PIECE_CATALOG[this.state.activePieceKind]
    ) {
      this.evaluateHover();
      if (this.lastHoverState && this.lastHoverState.valid) {
        this.callbacks.onPlaceBrick(
          this.state.activePieceKind,
          this.lastHoverState.gx,
          this.lastHoverState.gy,
          this.lastHoverState.gz,
          this.lastHoverState.rot,
          this.lastHoverState.matchedTargetId
        );
      }
    }
  };

  private raycastPlacedBrickId(): string | null {
    this.raycaster.setFromCamera(_pointerNdc, this.camera);
    const meshes = Array.from(this.placedVisuals.values()).map((v) => v.mesh);
    const hits = this.raycaster.intersectObjects(meshes, false);
    if (hits.length > 0) {
      return (hits[0].object.userData.instanceId as string) ?? null;
    }
    return null;
  }

  private setHoveredRemove(instanceId: string | null): void {
    if (this.hoveredRemoveId === instanceId) return;
    if (this.hoveredRemoveId) {
      const prev = this.placedVisuals.get(this.hoveredRemoveId);
      if (prev) {
        this.applyBrickMaterial(prev.mesh, prev.kind);
      }
    }
    this.hoveredRemoveId = instanceId;
    if (instanceId) {
      const next = this.placedVisuals.get(instanceId);
      if (next) {
        next.mesh.material = this.materials.removeHighlightMat;
      }
    }
  }

  private evaluateHover(): void {
    if (!this.pointerInside) return;

    if (this.state.toolMode === 'remove') {
      this.clearPreview();
      const hitId = this.raycastPlacedBrickId();
      this.setHoveredRemove(hitId);
      this.renderer.domElement.style.cursor = hitId ? 'pointer' : 'default';
      this.requestRender();
      return;
    }

    this.setHoveredRemove(null);

    const kind = this.state.activePieceKind;
    if (!kind || !PIECE_CATALOG[kind]) {
      this.clearPreview();
      if (this.lastHoverState !== null) {
        this.lastHoverState = null;
        this.callbacks.onHoverStateChange?.(null);
      }
      this.renderer.domElement.style.cursor = 'grab';
      return;
    }

    this.raycaster.setFromCamera(_pointerNdc, this.camera);
    const ghostMeshes =
      this.state.buildMode === 'guided' && this.state.showGhostGuide
        ? this.ghostGroup.children
        : [];
    const targets: THREE.Object3D[] = [
      ...ghostMeshes,
      this.baseplateHitMesh,
      ...Array.from(this.placedVisuals.values()).map((v) => v.mesh),
    ];
    const hits = this.raycaster.intersectObjects(targets, false);

    if (hits.length === 0) {
      this.clearPreview();
      this.lastHoverState = null;
      this.callbacks.onHoverStateChange?.(null);
      this.renderer.domElement.style.cursor = 'grab';
      this.requestRender();
      return;
    }

    const placedTargetIds = new Set(
      this.state.placedBricks.map((b) => b.targetId).filter(Boolean)
    );
    const remainingStepTargets =
      this.state.buildMode === 'guided'
        ? this.state.currentStepTargets.filter((t) => !placedTargetIds.has(t.id))
        : [];

    // Check if cursor directly hit a matching ghost guide mesh
    let directGhostTarget: StepTarget | null = null;
    for (const h of hits) {
      const t = h.object.userData?.ghostTarget as StepTarget | undefined;
      if (t && t.kind === kind) {
        directGhostTarget = t;
        break;
      }
    }

    let snapped: {
      gx: number;
      gy: number;
      gz: number;
      rot: 0 | 1 | 2 | 3;
      matchedTargetId?: string;
    };

    if (directGhostTarget) {
      snapped = {
        gx: directGhostTarget.gx,
        gy: directGhostTarget.gy,
        gz: directGhostTarget.gz,
        rot: directGhostTarget.rot,
        matchedTargetId: directGhostTarget.id,
      };
    } else {
      // Pick first non-ghost physical surface hit for spatial snapping
      const surfaceHit = hits.find((h) => !h.object.userData?.ghostTarget) ?? hits[0];
      _hitPoint.copy(surfaceHit.point);
      if (surfaceHit.face) {
        _normalMatrix.getNormalMatrix(surfaceHit.object.matrixWorld);
        _hitNormal.copy(surfaceHit.face.normal).applyMatrix3(_normalMatrix).normalize();
      } else {
        _hitNormal.set(0, 1, 0);
      }

      snapped = computeSnappedGridFromHit(
        kind,
        _hitPoint,
        _hitNormal,
        this.state.activeRotation,
        this.state.placedBricks,
        remainingStepTargets
      );
    }

    const physicallyValid = canPlaceBrick(
      kind,
      snapped.gx,
      snapped.gy,
      snapped.gz,
      snapped.rot,
      this.state.placedBricks
    );
    const valid =
      physicallyValid &&
      (this.state.buildMode === 'sandbox' || Boolean(snapped.matchedTargetId));

    this.lastHoverState = {
      valid,
      gx: snapped.gx,
      gy: snapped.gy,
      gz: snapped.gz,
      rot: snapped.rot,
      matchedTargetId: snapped.matchedTargetId,
    };
    this.callbacks.onHoverStateChange?.(this.lastHoverState);

    this.updatePreviewMesh(
      kind,
      snapped.gx,
      snapped.gy,
      snapped.gz,
      snapped.rot,
      valid,
      snapped.matchedTargetId
    );
    this.renderer.domElement.style.cursor = valid ? 'crosshair' : 'not-allowed';
    this.requestRender();
  }

  private updatePreviewMesh(
    kind: PieceKind,
    gx: number,
    gy: number,
    gz: number,
    rot: 0 | 1 | 2 | 3,
    valid: boolean,
    matchedTargetId?: string
  ): void {
    // Hide the matched solid 3D ghost mesh under the hover preview to prevent Z-fighting
    for (const child of this.ghostGroup.children) {
      const t = child.userData?.ghostTarget as StepTarget | undefined;
      child.visible = !(matchedTargetId && t?.id === matchedTargetId);
    }

    const geo = this.geoCache.getGeometry(kind);
    const mat = valid ? this.materials.previewValidMat : this.materials.previewInvalidMat;
    if (!this.previewMesh) {
      this.previewMesh = new THREE.Mesh(geo, mat);
      this.previewMesh.renderOrder = 5;
      this.scene.add(this.previewMesh);
    } else {
      if (this.previewMesh.geometry !== geo) {
        this.previewMesh.geometry = geo;
      }
      this.previewMesh.material = mat;
    }
    const world = gridToWorldCenter(kind, gx, gy, gz, rot);
    this.previewMesh.position.set(world.x, world.y, world.z);
    this.previewMesh.rotation.set(0, rot * (Math.PI / 2), 0);
    this.previewMesh.visible = true;
  }

  private clearPreview(): boolean {
    let changed = false;
    if (this.previewMesh && this.previewMesh.visible) {
      this.previewMesh.visible = false;
      changed = true;
    }
    for (const child of this.ghostGroup.children) {
      if (!child.visible) {
        child.visible = true;
        changed = true;
      }
    }
    return changed;
  }

  private clearDisplayInstances(): void {
    for (const inst of this.displayInstances) {
      this.displayGroup.remove(inst);
      inst.dispose();
    }
    this.displayInstances = [];
    this.lastDisplaySignature = '';
  }

  private clearPlacedVisuals(): void {
    for (const visual of this.placedVisuals.values()) {
      this.placedGroup.remove(visual.mesh);
    }
    this.placedVisuals.clear();
  }

  private rebuildDisplayInstances(bricks: ReadonlyArray<PlacedBrick>, xrayMode: boolean): void {
    this.clearDisplayInstances();
    if (bricks.length === 0) return;

    const buckets = new Map<
      string,
      { geo: THREE.BufferGeometry; mat: THREE.Material; bricks: PlacedBrick[] }
    >();

    for (const brick of bricks) {
      const def = getPieceDefinition(brick.kind);
      const geoKey = this.geoCache.getCanonicalKey(brick.kind);
      const bucketKey = `${geoKey}|${def.material}`;
      let bucket = buckets.get(bucketKey);
      if (!bucket) {
        bucket = {
          geo: this.geoCache.getGeometry(brick.kind),
          mat: xrayMode
            ? this.materials.bricksXray[def.material]
            : this.materials.bricks[def.material],
          bricks: [],
        };
        buckets.set(bucketKey, bucket);
      }
      bucket.bricks.push(brick);
    }

    for (const bucket of buckets.values()) {
      const inst = new THREE.InstancedMesh(bucket.geo, bucket.mat, bucket.bricks.length);
      inst.castShadow = !this.isSoftwareGl;
      inst.receiveShadow = true;

      for (let i = 0; i < bucket.bricks.length; i++) {
        const b = bucket.bricks[i];
        const world = gridToWorldCenter(b.kind, b.gx, b.gy, b.gz, b.rot);
        _dummyObj.position.set(world.x, world.y, world.z);
        _dummyObj.rotation.set(0, b.rot * (Math.PI / 2), 0);
        _dummyObj.scale.set(1, 1, 1);
        _dummyObj.updateMatrix();
        inst.setMatrixAt(i, _dummyObj.matrix);
      }
      inst.instanceMatrix.needsUpdate = true;
      inst.computeBoundingSphere();

      this.displayGroup.add(inst);
      this.displayInstances.push(inst);
    }
  }

  public retainKitGeometries(activeKinds: Iterable<PieceKind>): void {
    this.geoCache.retainOnlyKinds(activeKinds);
  }

  private applyBrickMaterial(mesh: THREE.Mesh, kind: PieceKind): void {
    const def = getPieceDefinition(kind);
    mesh.material = this.state.xrayMode
      ? this.materials.bricksXray[def.material]
      : this.materials.bricks[def.material];
  }

  public syncState(next: SceneSyncState): void {
    const prevXray = this.state.xrayMode;
    const prevCelebration = this.state.isCelebrating;
    this.state = next;

    let hasDropAnim = false;

    if (next.isDisplayMode) {
      // Static Display Mode / Final Example: render via InstancedMesh (up to 20x fewer draw calls)
      this.clearPlacedVisuals();
      this.placedGroup.visible = false;
      this.displayGroup.visible = true;
      this.setHoveredRemove(null);
      this.clearPreview();
      this.rebuildGhostGuides();

      const firstId = next.placedBricks[0]?.instanceId ?? '';
      const sig = `${next.activeKitId}|${next.xrayMode}|${next.placedBricks.length}|${firstId}`;
      if (sig !== this.lastDisplaySignature) {
        this.rebuildDisplayInstances(next.placedBricks, next.xrayMode);
        this.lastDisplaySignature = sig;
      }
    } else {
      // Interactive Build Mode: individual placed meshes for snapping, bounce & raycast removal
      if (this.displayInstances.length > 0) {
        this.clearDisplayInstances();
      }
      this.displayGroup.visible = false;
      this.placedGroup.visible = true;

      const nextIds = new Set(next.placedBricks.map((b) => b.instanceId));

      // Remove deleted bricks
      for (const [id, visual] of this.placedVisuals.entries()) {
        if (!nextIds.has(id)) {
          this.placedGroup.remove(visual.mesh);
          this.placedVisuals.delete(id);
        }
      }

      // Add newly placed bricks
      for (const brick of next.placedBricks) {
        const existing = this.placedVisuals.get(brick.instanceId);
        if (!existing) {
          const geo = this.geoCache.getGeometry(brick.kind);
          const def = getPieceDefinition(brick.kind);
          const mat = next.xrayMode
            ? this.materials.bricksXray[def.material]
            : this.materials.bricks[def.material];
          const mesh = new THREE.Mesh(geo, mat);
          mesh.castShadow = !this.isSoftwareGl;
          mesh.receiveShadow = true;
          mesh.userData = { instanceId: brick.instanceId, kind: brick.kind };

          const world = gridToWorldCenter(brick.kind, brick.gx, brick.gy, brick.gz, brick.rot);
          mesh.position.set(world.x, world.y + 0.35, world.z);
          mesh.rotation.set(0, brick.rot * (Math.PI / 2), 0);
          this.placedGroup.add(mesh);

          this.placedVisuals.set(brick.instanceId, {
            mesh,
            kind: brick.kind,
            dropProgress: 0,
            targetY: world.y,
          });
          hasDropAnim = true;
        } else if (prevXray !== next.xrayMode && this.hoveredRemoveId !== brick.instanceId) {
          this.applyBrickMaterial(existing.mesh, existing.kind);
        }
      }

      // 2. Sync Ghost Guides for current guided step
      this.rebuildGhostGuides();

      // 3. Refresh hover preview if piece/rotation/mode changed
      if (this.pointerInside) {
        this.evaluateHover();
      } else {
        this.clearPreview();
      }
    }

    // 4. Celebration snow / sakura petals & twinkling lights (active ONLY when completed!)
    if (this.snowPoints) {
      this.snowPoints.visible = next.isCelebrating;
      const snowMat = this.snowPoints.material as THREE.PointsMaterial;
      snowMat.color.setHex(next.particleColorHex);
    }
    if (!next.isCelebrating && prevCelebration) {
      // Reset ornament/star emissive intensities
      this.materials.bricks.trans_red.emissiveIntensity = 0.14;
      this.materials.bricks.trans_gold.emissiveIntensity = 0.16;
      this.materials.bricks.trans_blue.emissiveIntensity = 0.14;
      this.materials.bricks.trans_sakura_pink.emissiveIntensity = 0.16;
      this.materials.bricks.trans_jade.emissiveIntensity = 0.15;
      this.materials.bricks.trans_amber_glow.emissiveIntensity = 0.34;
      this.materials.bricks.trans_berry_candy.emissiveIntensity = 0.18;
      this.materials.bricks.trans_yellow_star.emissiveIntensity = 0.28;
      this.materials.bricks.trans_emerald.emissiveIntensity = 0.22;
      this.materials.bricks.trans_frost_ice.emissiveIntensity = 0.22;
    }

    if ((next.isCelebrating || hasDropAnim) && !document.hidden) {
      this.ensureContinuousLoop();
    } else {
      this.requestRender();
    }
  }

  private rebuildGhostGuides(): void {
    while (this.ghostGroup.children.length > 0) {
      this.ghostGroup.remove(this.ghostGroup.children[0]);
    }

    if (this.state.isDisplayMode || !this.state.showGhostGuide || this.state.buildMode !== 'guided') {
      return;
    }

    const placedTargetIds = new Set(
      this.state.placedBricks.map((b) => b.targetId).filter(Boolean)
    );

    for (const target of this.state.currentStepTargets) {
      if (placedTargetIds.has(target.id)) continue;

      const geo = this.geoCache.getGeometry(target.kind);
      const edgeGeo = this.geoCache.getEdgesGeometry(target.kind);

      const ghostMesh = new THREE.Mesh(geo, this.materials.ghostGuideMat);
      ghostMesh.receiveShadow = true;
      ghostMesh.userData = { ghostTarget: target };
      const world = gridToWorldCenter(target.kind, target.gx, target.gy, target.gz, target.rot);
      ghostMesh.position.set(world.x, world.y, world.z);
      ghostMesh.rotation.set(0, target.rot * (Math.PI / 2), 0);
      ghostMesh.renderOrder = 3;

      const lines = new THREE.LineSegments(edgeGeo, this.materials.ghostLineMat);
      ghostMesh.add(lines);
      this.ghostGroup.add(ghostMesh);
    }
  }

  public focusStepHeight(stepTargets: ReadonlyArray<StepTarget>): void {
    if (stepTargets.length === 0) return;
    let avgGy = 0;
    for (const t of stepTargets) {
      avgGy += t.gy;
    }
    avgGy /= stepTargets.length;
    const focusY = Math.max(2.5, Math.min(19.5, avgGy * PLATE_HEIGHT + 1.2));
    this.desiredTarget.set(0, focusY, 0);
    // Keep current horizontal camera direction, gently adjust Y target
    this.desiredCamPos.copy(this.camera.position);
    this.cameraTransitionActive = true;
    this.ensureContinuousLoop();
  }

  public resetView(kitId?: KitId): void {
    if (kitId === 'super_evergreen') {
      this.desiredCamPos.set(18.5, 16.5, 21.0);
      this.desiredTarget.set(0, 7.2, 0);
    } else if (kitId === 'super_sakura') {
      this.desiredCamPos.set(19.5, 15.8, 21.8);
      this.desiredTarget.set(0, 7.6, 0);
    } else if (kitId === 'winter_cottage') {
      this.desiredCamPos.set(19.5, 15.0, 22.2);
      this.desiredTarget.set(0, 5.8, 0);
    } else {
      this.desiredCamPos.copy(_defaultCamPos);
      this.desiredTarget.copy(_defaultTarget);
    }
    this.cameraTransitionActive = true;
    this.ensureContinuousLoop();
  }

  private ensureContinuousLoop(): void {
    if (this.continuousActive || this.disposed) return;
    this.continuousActive = true;
    this.lastTimeMs = performance.now();
    this.scheduleNextTick();
  }

  private scheduleNextTick(): void {
    if (this.disposed) return;
    if (this.isSoftwareGl) {
      this.afterDraw(() => this.tick());
    } else {
      this.frameId = requestAnimationFrame(() => this.tick());
    }
  }

  private tick(): void {
    if (this.disposed) return;
    const now = performance.now();
    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTimeMs) / 1000));
    this.lastTimeMs = now;
    this.elapsedSeconds += dt;

    let stillAnimating = false;

    // 1. Brick snap drop-in bounce
    for (const visual of this.placedVisuals.values()) {
      if (visual.dropProgress < 1) {
        visual.dropProgress = Math.min(1, visual.dropProgress + dt * 7.5);
        const eased = 1 - Math.pow(1 - visual.dropProgress, 3);
        visual.mesh.position.y = visual.targetY + (1 - eased) * 0.35;
        stillAnimating = true;
      }
    }

    // 2. Smooth camera damping
    if (this.cameraTransitionActive) {
      const k = 6.5;
      this.camera.position.x = THREE.MathUtils.damp(
        this.camera.position.x,
        this.desiredCamPos.x,
        k,
        dt
      );
      this.camera.position.y = THREE.MathUtils.damp(
        this.camera.position.y,
        this.desiredCamPos.y,
        k,
        dt
      );
      this.camera.position.z = THREE.MathUtils.damp(
        this.camera.position.z,
        this.desiredCamPos.z,
        k,
        dt
      );
      this.controls.target.x = THREE.MathUtils.damp(
        this.controls.target.x,
        this.desiredTarget.x,
        k,
        dt
      );
      this.controls.target.y = THREE.MathUtils.damp(
        this.controls.target.y,
        this.desiredTarget.y,
        k,
        dt
      );
      this.controls.target.z = THREE.MathUtils.damp(
        this.controls.target.z,
        this.desiredTarget.z,
        k,
        dt
      );

      const posDone = this.camera.position.distanceTo(this.desiredCamPos) < 0.04;
      const tgtDone = this.controls.target.distanceTo(this.desiredTarget) < 0.04;
      if (posDone && tgtDone) {
        this.camera.position.copy(this.desiredCamPos);
        this.controls.target.copy(this.desiredTarget);
        this.cameraTransitionActive = false;
      } else {
        stillAnimating = true;
      }
    }

    // 3. Celebration snow + twinkling ornament/star lights
    if (this.state.isCelebrating) {
      stillAnimating = true;
      if (this.snowPoints && this.snowVelocities) {
        const posAttr = this.snowPoints.geometry.getAttribute('position') as THREE.BufferAttribute;
        const arr = posAttr.array as Float32Array;
        for (let i = 0; i < this.snowCount; i++) {
          arr[i * 3 + 1] -= this.snowVelocities[i] * dt;
          arr[i * 3] += Math.sin(this.elapsedSeconds * 0.9 + i) * 0.35 * dt;
          if (arr[i * 3 + 1] < 0) {
            arr[i * 3 + 1] = 27 + Math.random() * 3;
            arr[i * 3] = (Math.random() - 0.5) * 28;
            arr[i * 3 + 2] = (Math.random() - 0.5) * 28;
          }
        }
        posAttr.needsUpdate = true;
      }

      // Gentle twinkle across ornaments & star
      const t = this.elapsedSeconds;
      this.materials.bricks.trans_red.emissiveIntensity = 0.32 + Math.sin(t * 2.8) * 0.22;
      this.materials.bricks.trans_gold.emissiveIntensity = 0.36 + Math.sin(t * 2.8 + 2.1) * 0.24;
      this.materials.bricks.trans_blue.emissiveIntensity = 0.32 + Math.sin(t * 2.8 + 4.2) * 0.22;
      this.materials.bricks.trans_sakura_pink.emissiveIntensity = 0.35 + Math.sin(t * 2.8) * 0.24;
      this.materials.bricks.trans_jade.emissiveIntensity = 0.32 + Math.sin(t * 2.8 + 4.2) * 0.22;
      this.materials.bricks.trans_amber_glow.emissiveIntensity = 0.48 + Math.sin(t * 2.4) * 0.2;
      this.materials.bricks.trans_berry_candy.emissiveIntensity = 0.34 + Math.sin(t * 2.8 + 1.4) * 0.22;
      this.materials.bricks.trans_yellow_star.emissiveIntensity = 0.55 + Math.sin(t * 3.5) * 0.25;
      this.materials.bricks.trans_emerald.emissiveIntensity = 0.32 + Math.sin(t * 2.2 + 0.8) * 0.16;
      this.materials.bricks.trans_frost_ice.emissiveIntensity = 0.34 + Math.sin(t * 2.2 + 3.1) * 0.16;
    }

    this.controls.update();
    this.renderer.render(this.scene, this.camera);

    if (stillAnimating) {
      this.scheduleNextTick();
    } else {
      this.continuousActive = false;
    }
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  public requestRender(): void {
    if (this.disposed || this.continuousActive) return;
    if (this.renderBusy) {
      this.renderDirty = true;
      return;
    }
    this.renderBusy = true;
    this.frameId = requestAnimationFrame(() => {
      if (this.disposed) return;
      this.renderDirty = false;
      const needsMoreDamping = this.controls.update();
      this.renderer.render(this.scene, this.camera);
      const done = () => {
        this.renderBusy = false;
        if (this.renderDirty || (needsMoreDamping && !this.isSoftwareGl)) {
          this.requestRender();
        }
      };
      if (this.isSoftwareGl) {
        this.afterDraw(done);
      } else {
        done();
      }
    });
  }

  private getSnapshotSkyTexture(kitId: KitId): THREE.CanvasTexture {
    if (this.snapshotSkyKitId !== kitId || !this.snapshotSkyTexture) {
      this.snapshotSkyTexture?.dispose();
      this.snapshotSkyTexture = createSnapshotSkyTexture(kitId);
      this.snapshotSkyKitId = kitId;
    }
    return this.snapshotSkyTexture;
  }

  public captureSnapshot(kitId: KitId = 'classic'): string | null {
    if (this.disposed) return null;

    const prevGhostVisible = this.ghostGroup.visible;
    const prevPreviewVisible = this.previewMesh ? this.previewMesh.visible : false;
    const prevHoveredId = this.hoveredRemoveId;
    const prevBg = this.scene.background;
    const prevFog = this.scene.fog;
    const prevBenchVisible = this.benchMesh.visible;
    const prevShadowVisible = this.shadowMesh.visible;
    const prevCamPos = this.camera.position.clone();
    const prevTarget = this.controls.target.clone();
    const prevDamping = this.controls.enableDamping;

    // Hide editing guides & dark tabletop horizon so the tree sits cleanly in twilight sky
    this.ghostGroup.visible = false;
    if (this.previewMesh) {
      this.previewMesh.visible = false;
    }
    if (prevHoveredId) {
      const hoveredVisual = this.placedVisuals.get(prevHoveredId);
      if (hoveredVisual) {
        this.applyBrickMaterial(hoveredVisual.mesh, hoveredVisual.kind);
      }
    }
    this.benchMesh.visible = false;
    this.shadowMesh.visible = false;
    this.scene.fog = null;
    this.scene.background = this.getSnapshotSkyTexture(kitId);

    // Frame slightly wider & higher so full baseplate + tree + star topper have generous breathing room
    const horizDist = Math.hypot(prevCamPos.x - prevTarget.x, prevCamPos.z - prevTarget.z);
    const azimuth =
      horizDist > 0.5
        ? Math.atan2(prevCamPos.x - prevTarget.x, prevCamPos.z - prevTarget.z)
        : Math.atan2(_defaultCamPos.x, _defaultCamPos.z);
    const isSuperEvergreen = kitId === 'super_evergreen';
    const isSuperSakura = kitId === 'super_sakura';
    const isWinterCottage = kitId === 'winter_cottage';
    const snapshotRadius = isSuperEvergreen
      ? 35.5
      : isSuperSakura
        ? 34.5
        : isWinterCottage
          ? 33.5
          : 29.5;
    const snapshotTargetY = isSuperEvergreen
      ? 9.6
      : isSuperSakura
        ? 9.0
        : isWinterCottage
          ? 6.0
          : 7.4;
    const snapshotCamY = isSuperEvergreen
      ? 18.2
      : isSuperSakura
        ? 17.4
        : isWinterCottage
          ? 15.6
          : 14.8;

    this.controls.enableDamping = false;
    this.controls.target.set(0, snapshotTargetY, 0);
    this.camera.position.set(
      Math.sin(azimuth) * snapshotRadius,
      snapshotCamY,
      Math.cos(azimuth) * snapshotRadius
    );
    this.controls.update();

    this.renderer.render(this.scene, this.camera);
    const dataUrl = this.renderer.domElement.toDataURL('image/png');

    // Restore interactive workbench state
    this.scene.background = prevBg;
    this.scene.fog = prevFog;
    this.benchMesh.visible = prevBenchVisible;
    this.shadowMesh.visible = prevShadowVisible;
    this.camera.position.copy(prevCamPos);
    this.controls.target.copy(prevTarget);
    this.controls.enableDamping = prevDamping;
    this.controls.update();

    this.ghostGroup.visible = prevGhostVisible;
    if (this.previewMesh) {
      this.previewMesh.visible = prevPreviewVisible;
    }
    if (prevHoveredId) {
      const hoveredVisual = this.placedVisuals.get(prevHoveredId);
      if (hoveredVisual) {
        hoveredVisual.mesh.material = this.materials.removeHighlightMat;
      }
    }
    this.requestRender();

    return dataUrl;
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    this.unbindEvents();
    this.clearDisplayInstances();
    this.controls.dispose();
    this.geoCache.dispose();
    this.materials.dispose();
    this.staticDisposables.forEach((g) => g.dispose());
    this.snapshotSkyTexture?.dispose();
    if (this.snowPoints) {
      this.snowPoints.geometry.dispose();
      (this.snowPoints.material as THREE.Material).dispose();
    }
    if (this.snowTex) {
      this.snowTex.dispose();
    }
    if (this.scene.environment) {
      this.scene.environment.dispose();
    }
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
