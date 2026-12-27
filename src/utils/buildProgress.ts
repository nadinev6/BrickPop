import { getLoadedKitPieces, getPieceDefinition, KIT_META, KIT_ORDER } from '../kit/inventory';
import { BagId, BuildMode, KitDefinition, KitId, PieceKind, PlacedBrick } from '../kit/types';

export const BUILD_PROGRESS_STORAGE_KEY = 'brickpop_build_progress_v1';

export interface KitSessionState {
  placedBricks: PlacedBrick[];
  activeBagId: BagId;
  openedBags: Record<BagId, boolean>;
  activePieceKind: PieceKind | null;
  currentStepIndex: number;
}

export interface PersistedBuildProgress {
  version: 1;
  activeKitId: KitId;
  buildMode: BuildMode;
  builderName: string;
  sessions: Record<KitId, KitSessionState>;
}

const VALID_KIT_IDS: ReadonlySet<string> = new Set<string>(KIT_ORDER);

export function createInitialSession(kitId: KitId): KitSessionState {
  return {
    placedBricks: [],
    activeBagId: 1,
    openedBags: { 1: true, 2: false, 3: false },
    activePieceKind: KIT_META[kitId].initialPiece,
    currentStepIndex: 0,
  };
}

export function createDefaultSessions(): Record<KitId, KitSessionState> {
  return {
    classic: createInitialSession('classic'),
    sakura: createInitialSession('sakura'),
    gingerbread: createInitialSession('gingerbread'),
    super_evergreen: createInitialSession('super_evergreen'),
    super_sakura: createInitialSession('super_sakura'),
    winter_cottage: createInitialSession('winter_cottage'),
  };
}

function isValidBagId(v: unknown): v is BagId {
  return v === 1 || v === 2 || v === 3;
}

function isValidRot(v: unknown): v is 0 | 1 | 2 | 3 {
  return v === 0 || v === 1 || v === 2 || v === 3;
}

function parsePlacedBrick(raw: unknown): PlacedBrick | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  if (
    typeof obj.instanceId !== 'string' ||
    !obj.instanceId ||
    typeof obj.kind !== 'string' ||
    !obj.kind ||
    typeof obj.gx !== 'number' ||
    !Number.isInteger(obj.gx) ||
    typeof obj.gy !== 'number' ||
    !Number.isInteger(obj.gy) ||
    obj.gy < 0 ||
    typeof obj.gz !== 'number' ||
    !Number.isInteger(obj.gz) ||
    !isValidRot(obj.rot)
  ) {
    return null;
  }

  const brick: PlacedBrick = {
    instanceId: obj.instanceId,
    kind: obj.kind as PieceKind,
    gx: obj.gx,
    gy: obj.gy,
    gz: obj.gz,
    rot: obj.rot,
  };
  if (typeof obj.stepNumber === 'number' && Number.isInteger(obj.stepNumber)) {
    brick.stepNumber = obj.stepNumber;
  }
  if (typeof obj.targetId === 'string' && obj.targetId) {
    brick.targetId = obj.targetId;
  }
  return brick;
}

function parseKitSession(kitId: KitId, raw: unknown): KitSessionState {
  const fallback = createInitialSession(kitId);
  if (!raw || typeof raw !== 'object') return fallback;
  const obj = raw as Record<string, unknown>;

  const rawBricks = Array.isArray(obj.placedBricks) ? obj.placedBricks : [];
  const seenIds = new Set<string>();
  const placedBricks: PlacedBrick[] = [];
  for (const item of rawBricks) {
    const parsed = parsePlacedBrick(item);
    if (parsed && !seenIds.has(parsed.instanceId)) {
      seenIds.add(parsed.instanceId);
      placedBricks.push(parsed);
    }
  }

  const activeBagId: BagId = isValidBagId(obj.activeBagId) ? obj.activeBagId : 1;
  const rawOpened =
    obj.openedBags && typeof obj.openedBags === 'object'
      ? (obj.openedBags as Record<string, unknown>)
      : {};
  const openedBags: Record<BagId, boolean> = {
    1: true,
    2: Boolean(rawOpened[2]) || activeBagId === 2,
    3: Boolean(rawOpened[3]) || activeBagId === 3,
  };

  const activePieceKind: PieceKind | null =
    obj.activePieceKind === null
      ? null
      : typeof obj.activePieceKind === 'string' && obj.activePieceKind
        ? (obj.activePieceKind as PieceKind)
        : fallback.activePieceKind;

  const currentStepIndex =
    typeof obj.currentStepIndex === 'number' &&
    Number.isInteger(obj.currentStepIndex) &&
    obj.currentStepIndex >= 0
      ? Math.min(11, obj.currentStepIndex)
      : 0;

  return {
    placedBricks,
    activeBagId,
    openedBags,
    activePieceKind,
    currentStepIndex,
  };
}

/**
 * Loads saved per-kit progress, last active kit, build mode, and builder name from localStorage.
 */
export function loadBuildProgress(): PersistedBuildProgress {
  const defaults: PersistedBuildProgress = {
    version: 1,
    activeKitId: 'classic',
    buildMode: 'guided',
    builderName: '',
    sessions: createDefaultSessions(),
  };

  try {
    const raw = window.localStorage.getItem(BUILD_PROGRESS_STORAGE_KEY);
    if (!raw) return defaults;
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return defaults;

    const obj = parsed as Record<string, unknown>;
    const activeKitId: KitId =
      typeof obj.activeKitId === 'string' && VALID_KIT_IDS.has(obj.activeKitId)
        ? (obj.activeKitId as KitId)
        : 'classic';

    const buildMode: BuildMode = obj.buildMode === 'sandbox' ? 'sandbox' : 'guided';
    const builderName =
      typeof obj.builderName === 'string' ? obj.builderName.slice(0, 40) : '';

    const rawSessions =
      obj.sessions && typeof obj.sessions === 'object'
        ? (obj.sessions as Record<string, unknown>)
        : {};

    const sessions = createDefaultSessions();
    for (const kitId of KIT_ORDER) {
      if (rawSessions[kitId]) {
        sessions[kitId] = parseKitSession(kitId, rawSessions[kitId]);
      }
    }

    return {
      version: 1,
      activeKitId,
      buildMode,
      builderName,
      sessions,
    };
  } catch {
    return defaults;
  }
}

/**
 * Persists build progress safely to localStorage (ignores quota/private-mode errors).
 */
export function saveBuildProgress(progress: PersistedBuildProgress): void {
  try {
    window.localStorage.setItem(BUILD_PROGRESS_STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota or restricted browsing context errors gracefully
  }
}

/**
 * Validates restored session bricks against a freshly lazy-loaded KitDefinition so
 * outdated piece IDs or out-of-range step indices never crash the 3D scene.
 * Returns the original object reference if already clean.
 */
export function sanitizeSessionForKit(
  session: KitSessionState,
  kit: KitDefinition
): KitSessionState {
  const validKinds = getLoadedKitPieces(kit);
  const usedPerKind = new Map<PieceKind, number>();
  const cleanBricks: PlacedBrick[] = [];
  let changed = false;

  for (const brick of session.placedBricks) {
    if (!validKinds.has(brick.kind)) {
      changed = true;
      continue;
    }
    const maxCount = getPieceDefinition(brick.kind).totalCount;
    const used = usedPerKind.get(brick.kind) ?? 0;
    if (used >= maxCount) {
      changed = true;
      continue;
    }
    usedPerKind.set(brick.kind, used + 1);
    cleanBricks.push(brick);
  }

  const maxStepIdx = Math.max(0, kit.steps.length - 1);
  const clampedStepIdx = Math.max(0, Math.min(maxStepIdx, session.currentStepIndex));
  if (clampedStepIdx !== session.currentStepIndex) {
    changed = true;
  }

  let nextPieceKind = session.activePieceKind;
  if (nextPieceKind !== null && !validKinds.has(nextPieceKind)) {
    const step = kit.steps[clampedStepIdx];
    const placedIds = new Set(cleanBricks.map((b) => b.targetId).filter(Boolean));
    const nextTarget = step?.targets.find((t) => !placedIds.has(t.id));
    nextPieceKind = nextTarget ? nextTarget.kind : kit.initialPiece;
    changed = true;
  }

  if (!changed) return session;

  return {
    ...session,
    placedBricks: cleanBricks,
    currentStepIndex: clampedStepIdx,
    activePieceKind: nextPieceKind,
  };
}
