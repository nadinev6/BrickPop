import React from 'react';
import {
  RotateCcw,
  Eye,
  Layers,
  Volume2,
  VolumeX,
  RefreshCw,
  Award,
  Sparkles,
  ArrowLeft,
  ChevronDown,
  Check,
  Camera,
  Download,
  Lock,
  KeyRound,
  Unlock,
} from 'lucide-react';
import {
  getCachedKitDefinition,
  getLoadedKitPieces,
  getPieceDefinition,
  KIT_META,
  KIT_ORDER,
  loadKitDefinition,
  PIECE_CATALOG,
} from './kit/inventory';
import {
  BagId,
  BuildMode,
  HoverPlacementState,
  KitDefinition,
  KitId,
  PieceKind,
  PlacedBrick,
  ToolMode,
} from './kit/types';
import { brickAudio } from './three/audio';
import { LegoSceneManager } from './three/LegoSceneManager';
import { InstructionManual } from './components/InstructionManual';
import { BottomDock } from './components/BottomDock';
import { CharcoalStudRow } from './components/CharcoalStudRow';
import { BoastingCardModal } from './components/BoastingCardModal';
import { ExportBlueprintModal } from './components/ExportBlueprintModal';
import { VoucherModal } from './components/VoucherModal';
import {
  loadUnlockedKits,
  saveUnlockedKits,
  validateKitCode,
} from './utils/kitUnlock';
import {
  createInitialSession,
  KitSessionState,
  loadBuildProgress,
  sanitizeSessionForKit,
  saveBuildProgress,
} from './utils/buildProgress';
import {
  FinalTreeIllustration,
  GingerbreadHouseIllustration,
  SakuraTreeIllustration,
  SuperEvergreenIllustration,
  SuperSakuraIllustration,
  WinterCottageIllustration,
} from './components/BrickThumbnail';

export default function App() {
  const canvasMountRef = React.useRef<HTMLDivElement | null>(null);
  const sceneManagerRef = React.useRef<LegoSceneManager | null>(null);
  const kitMenuRef = React.useRef<HTMLDivElement | null>(null);
  const initialProgressRef = React.useRef<ReturnType<typeof loadBuildProgress> | null>(null);
  if (initialProgressRef.current === null) {
    initialProgressRef.current = loadBuildProgress();
  }
  const initialProgress = initialProgressRef.current;

  const [activeKitId, setActiveKitId] = React.useState<KitId>(initialProgress.activeKitId);
  const [loadedKits, setLoadedKits] = React.useState<Partial<Record<KitId, KitDefinition>>>({});
  const [loadingKitId, setLoadingKitId] = React.useState<KitId | null>(null);
  const [kitMenuOpen, setKitMenuOpen] = React.useState(false);

  const [sessions, setSessions] = React.useState<Record<KitId, KitSessionState>>(
    initialProgress.sessions
  );

  const activeKitSummary = KIT_META[activeKitId];
  const activeKit = loadedKits[activeKitId] ?? null;
  const session = sessions[activeKitId];
  const {
    placedBricks,
    activeBagId,
    openedBags,
    activePieceKind,
    currentStepIndex,
  } = session;

  const updateActiveSession = React.useCallback(
    (
      kitId: KitId,
      updater: (prev: KitSessionState) => KitSessionState
    ) => {
      setSessions((prev) => ({
        ...prev,
        [kitId]: updater(prev[kitId]),
      }));
    },
    []
  );

  const [activeRotation, setActiveRotation] = React.useState<0 | 1 | 2 | 3>(0);
  const [toolMode, setToolMode] = React.useState<ToolMode>('place');
  const [buildMode, setBuildMode] = React.useState<BuildMode>(initialProgress.buildMode);

  const [manualOpen, setManualOpen] = React.useState(true);
  const [dockCollapsed, setDockCollapsed] = React.useState(false);
  const [showGhostGuide, setShowGhostGuide] = React.useState(true);
  const [xrayMode, setXrayMode] = React.useState(false);
  const [muted, setMuted] = React.useState(false);
  const [contextLost, setContextLost] = React.useState(false);
  const [hoverInfo, setHoverInfo] = React.useState<HoverPlacementState | null>(null);
  const [previewingFinal, setPreviewingFinal] = React.useState(false);

  const [unlockedKits, setUnlockedKits] = React.useState<KitId[]>(() => loadUnlockedKits());
  const [voucherModalOpen, setVoucherModalOpen] = React.useState(false);
  const [unlockToast, setUnlockToast] = React.useState<string | null>(null);

  const [snapshotModalOpen, setSnapshotModalOpen] = React.useState(false);
  const [exportModalOpen, setExportModalOpen] = React.useState(false);
  const [snapshotDataUrl, setSnapshotDataUrl] = React.useState<string | null>(null);
  const [builderName, setBuilderName] = React.useState(initialProgress.builderName);
  const [cardCaption, setCardCaption] = React.useState('');

  // Auto-save build progress to localStorage whenever pieces, active kit, mode, or name change
  React.useEffect(() => {
    saveBuildProgress({
      version: 1,
      activeKitId,
      buildMode,
      builderName,
      sessions,
    });
  }, [activeKitId, buildMode, builderName, sessions]);

  const isActiveKitLocked = !unlockedKits.includes(activeKitId);
  const effectivePreviewFinal = isActiveKitLocked || previewingFinal;

  // Close kit switcher menu on outside click
  React.useEffect(() => {
    if (!kitMenuOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      if (kitMenuRef.current && !kitMenuRef.current.contains(e.target as Node)) {
        setKitMenuOpen(false);
      }
    };
    window.addEventListener('pointerdown', onPointerDown);
    return () => window.removeEventListener('pointerdown', onPointerDown);
  }, [kitMenuOpen]);

  // Auto-dismiss unlock confirmation toast
  React.useEffect(() => {
    if (!unlockToast) return;
    const timer = window.setTimeout(() => setUnlockToast(null), 4000);
    return () => window.clearTimeout(timer);
  }, [unlockToast]);

  const requestLoadKit = React.useCallback(async (kitId: KitId): Promise<KitDefinition> => {
    const cached = getCachedKitDefinition(kitId);
    if (cached) {
      setLoadedKits((prev) => (prev[kitId] ? prev : { ...prev, [kitId]: cached }));
      setSessions((prev) => {
        const sanitized = sanitizeSessionForKit(prev[kitId], cached);
        return sanitized === prev[kitId] ? prev : { ...prev, [kitId]: sanitized };
      });
      sceneManagerRef.current?.retainKitGeometries(getLoadedKitPieces(cached));
      setLoadingKitId((cur) => (cur === kitId ? null : cur));
      return cached;
    }

    setLoadingKitId(kitId);
    try {
      const kitDef = await loadKitDefinition(kitId);
      setLoadedKits((prev) => ({ ...prev, [kitId]: kitDef }));
      setSessions((prev) => {
        const sanitized = sanitizeSessionForKit(prev[kitId], kitDef);
        return sanitized === prev[kitId] ? prev : { ...prev, [kitId]: sanitized };
      });
      sceneManagerRef.current?.retainKitGeometries(getLoadedKitPieces(kitDef));
      return kitDef;
    } finally {
      setLoadingKitId((cur) => (cur === kitId ? null : cur));
    }
  }, []);

  const handleUnlockWithCode = React.useCallback(
    async (rawCode: string) => {
      const kitId = await validateKitCode(rawCode);
      if (!kitId) {
        return { valid: false, kitId: null, alreadyUnlocked: false };
      }

      let alreadyUnlocked = false;
      setUnlockedKits((prev) => {
        alreadyUnlocked = prev.includes(kitId);
        if (alreadyUnlocked) return prev;
        const next = [...prev, kitId];
        saveUnlockedKits(next);
        return next;
      });

      setActiveKitId(kitId);
      setPreviewingFinal(false);
      setHoverInfo(null);
      setToolMode('place');
      setActiveRotation(0);
      setKitMenuOpen(false);
      brickAudio.playStepComplete();
      sceneManagerRef.current?.resetView(kitId);
      setUnlockToast(`${KIT_META[kitId].name} unlocked for building!`);
      void requestLoadKit(kitId);
      return { valid: true, kitId, alreadyUnlocked };
    },
    [requestLoadKit]
  );

  // Boot: resolve optional ?unlock=CODE before fetching only the single requested/resumed kit
  React.useEffect(() => {
    let cancelled = false;
    const bootKitId = initialProgressRef.current?.activeKitId ?? 'classic';
    const boot = async () => {
      const url = new URL(window.location.href);
      const unlockCode = url.searchParams.get('unlock');
      if (unlockCode) {
        url.searchParams.delete('unlock');
        const cleanedSearch = url.searchParams.toString();
        const cleanedUrl = `${url.pathname}${cleanedSearch ? `?${cleanedSearch}` : ''}${url.hash}`;
        window.history.replaceState({}, '', cleanedUrl);

        const res = await handleUnlockWithCode(unlockCode);
        if (!cancelled && !res.valid) {
          sceneManagerRef.current?.resetView(bootKitId);
          void requestLoadKit(bootKitId);
        }
        return;
      }
      if (!cancelled) {
        sceneManagerRef.current?.resetView(bootKitId);
        void requestLoadKit(bootKitId);
      }
    };
    void boot();
    return () => {
      cancelled = true;
    };
  }, [handleUnlockWithCode, requestLoadKit]);

  // Real-time remaining counts scoped strictly to the active loaded kit
  const remainingCounts = React.useMemo(() => {
    const counts = {} as Record<PieceKind, number>;
    if (!activeKit) return counts;
    ([1, 2, 3] as BagId[]).forEach((bagId) => {
      for (const k of activeKit.pieceOrderByBag[bagId]) {
        counts[k] = getPieceDefinition(k).totalCount;
      }
    });
    for (const brick of placedBricks) {
      counts[brick.kind] = Math.max(0, (counts[brick.kind] ?? 0) - 1);
    }
    return counts;
  }, [activeKit, placedBricks]);

  const totalPlaced = placedBricks.length;
  const hasStarTopper = React.useMemo(
    () => placedBricks.some((b) => b.kind === activeKitSummary.starPieceKind),
    [placedBricks, activeKitSummary.starPieceKind]
  );
  const isCelebrating =
    !isActiveKitLocked &&
    totalPlaced === activeKitSummary.totalPieces &&
    hasStarTopper;
  const canClaimCertificate = isCelebrating;

  React.useEffect(() => {
    if (!canClaimCertificate) {
      if (snapshotModalOpen) setSnapshotModalOpen(false);
      if (exportModalOpen) setExportModalOpen(false);
    }
  }, [canClaimCertificate, snapshotModalOpen, exportModalOpen]);

  // Refs for stable callbacks passed to imperative Three.js manager
  const stateRef = React.useRef({
    activeKitId,
    activeKit,
    remainingCounts,
    currentStepIndex,
    buildMode,
    placedBricks,
    previewingFinal: effectivePreviewFinal,
    isLocked: isActiveKitLocked,
  });
  stateRef.current = {
    activeKitId,
    activeKit,
    remainingCounts,
    currentStepIndex,
    buildMode,
    placedBricks,
    previewingFinal: effectivePreviewFinal,
    isLocked: isActiveKitLocked,
  };

  const handlePlaceBrick = React.useCallback(
    (
      kind: PieceKind,
      gx: number,
      gy: number,
      gz: number,
      rot: 0 | 1 | 2 | 3,
      matchedTargetId?: string
    ) => {
      const {
        activeKitId: kitId,
        activeKit: kit,
        remainingCounts: rem,
        currentStepIndex: stepIdx,
        placedBricks: cur,
        previewingFinal: isPreview,
        buildMode: mode,
      } = stateRef.current;

      if (!kit || isPreview) return;
      if ((rem[kind] ?? 0) <= 0) return;

      const def = getPieceDefinition(kind);
      brickAudio.playSnap(def.width === 1 && def.depth === 1);

      const newBrick: PlacedBrick = {
        instanceId: `b_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        kind,
        gx,
        gy,
        gz,
        rot,
        stepNumber: kit.steps[stepIdx].stepNumber,
        targetId: matchedTargetId,
      };

      const nextBricks = [...cur, newBrick];
      const nextRemaining = (rem[kind] ?? 0) - 1;

      const nextHasStar =
        kind === kit.starPieceKind ||
        nextBricks.some((b) => b.kind === kit.starPieceKind);
      if (nextBricks.length === kit.totalPieces && nextHasStar) {
        brickAudio.playCelebration();
      }

      if (mode === 'guided') {
        const step = kit.steps[stepIdx];
        const placedIds = new Set(
          nextBricks.map((b) => b.targetId).filter(Boolean)
        );
        const remainingStepTargets = step.targets.filter(
          (t) => !placedIds.has(t.id)
        );

        if (remainingStepTargets.length === 0) {
          brickAudio.playStepComplete();
          if (stepIdx < kit.steps.length - 1) {
            const nextStep = kit.steps[stepIdx + 1];
            updateActiveSession(kitId, (prev) => ({
              ...prev,
              placedBricks: nextBricks,
              currentStepIndex: stepIdx + 1,
              activeBagId: nextStep.bagId,
              openedBags: { ...prev.openedBags, [nextStep.bagId]: true },
              activePieceKind: nextStep.targets[0]?.kind ?? null,
            }));
            setActiveRotation(0);
            sceneManagerRef.current?.focusStepHeight(nextStep.targets);
            return;
          }
          updateActiveSession(kitId, (prev) => ({
            ...prev,
            placedBricks: nextBricks,
            activePieceKind: null,
          }));
          return;
        }

        const moreOfSameInStep = remainingStepTargets.some(
          (t) => t.kind === kind
        );
        const nextKind =
          !moreOfSameInStep || nextRemaining <= 0
            ? remainingStepTargets[0].kind
            : kind;

        updateActiveSession(kitId, (prev) => ({
          ...prev,
          placedBricks: nextBricks,
          activePieceKind: nextKind,
        }));
      } else {
        updateActiveSession(kitId, (prev) => ({
          ...prev,
          placedBricks: nextBricks,
          activePieceKind: nextRemaining <= 0 ? null : kind,
        }));
      }
    },
    [updateActiveSession]
  );

  const handleRemoveBrick = React.useCallback(
    (instanceId: string) => {
      const { activeKitId: kitId, previewingFinal: isPreview } = stateRef.current;
      if (isPreview) return;
      updateActiveSession(kitId, (prev) => {
        const target = prev.placedBricks.find((b) => b.instanceId === instanceId);
        if (!target || !PIECE_CATALOG[target.kind]) return prev;
        brickAudio.playRemove();
        const bagId = getPieceDefinition(target.kind).bagId;
        return {
          ...prev,
          placedBricks: prev.placedBricks.filter((b) => b.instanceId !== instanceId),
          activePieceKind: target.kind,
          activeBagId: bagId,
          openedBags: { ...prev.openedBags, [bagId]: true },
        };
      });
    },
    [updateActiveSession]
  );

  // Mount Three.js scene once in stable ref container
  React.useEffect(() => {
    const mountEl = canvasMountRef.current;
    if (!mountEl) return;

    const manager = new LegoSceneManager(mountEl, {
      onPlaceBrick: handlePlaceBrick,
      onRemoveBrick: handleRemoveBrick,
      onHoverStateChange: setHoverInfo,
      onWebGLContextError: setContextLost,
    });
    sceneManagerRef.current = manager;

    return () => {
      manager.dispose();
      sceneManagerRef.current = null;
    };
  }, [handlePlaceBrick, handleRemoveBrick]);

  // Sync React state -> Three.js scene
  React.useEffect(() => {
    const manager = sceneManagerRef.current;
    if (!manager) return;
    const safeActivePieceKind =
      activeKit &&
      !effectivePreviewFinal &&
      activePieceKind &&
      PIECE_CATALOG[activePieceKind]
        ? activePieceKind
        : null;

    manager.syncState({
      activeKitId,
      isDisplayMode: effectivePreviewFinal,
      placedBricks: activeKit
        ? effectivePreviewFinal
          ? activeKit.finalBricks
          : placedBricks
        : [],
      activePieceKind: safeActivePieceKind,
      activeRotation,
      toolMode: effectivePreviewFinal || !activeKit ? 'place' : toolMode,
      buildMode,
      currentStepTargets: activeKit
        ? activeKit.steps[currentStepIndex].targets
        : [],
      showGhostGuide: !activeKit || effectivePreviewFinal ? false : showGhostGuide,
      xrayMode,
      isCelebrating,
      particleColorHex: activeKitSummary.particleColorHex,
    });
  }, [
    activeKitId,
    activeKitSummary.particleColorHex,
    activeKit,
    placedBricks,
    activePieceKind,
    activeRotation,
    toolMode,
    buildMode,
    currentStepIndex,
    showGhostGuide,
    xrayMode,
    isCelebrating,
    effectivePreviewFinal,
  ]);

  // Keyboard shortcuts
  React.useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        snapshotModalOpen ||
        exportModalOpen ||
        voucherModalOpen ||
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }
      if (!stateRef.current.isLocked && (e.key === 'r' || e.key === 'R')) {
        e.preventDefault();
        setActiveRotation((prev) => ((prev + 1) % 4) as 0 | 1 | 2 | 3);
        brickAudio.playRotate();
      } else if (!stateRef.current.isLocked && (e.key === 'h' || e.key === 'H')) {
        e.preventDefault();
        setDockCollapsed((prev) => !prev);
      } else if (e.key === 'Escape') {
        if (kitMenuOpen) {
          setKitMenuOpen(false);
        } else if (!stateRef.current.isLocked && stateRef.current.previewingFinal) {
          setPreviewingFinal(false);
        } else if (!stateRef.current.isLocked) {
          setToolMode('place');
          updateActiveSession(stateRef.current.activeKitId, (prev) => ({
            ...prev,
            activePieceKind: null,
          }));
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [kitMenuOpen, snapshotModalOpen, exportModalOpen, voucherModalOpen, updateActiveSession]);

  const handleSelectKit = (kitId: KitId) => {
    setActiveKitId(kitId);
    setKitMenuOpen(false);
    setPreviewingFinal(false);
    setHoverInfo(null);
    setToolMode('place');
    setActiveRotation(0);
    brickAudio.playRotate();
    sceneManagerRef.current?.resetView(kitId);
    void requestLoadKit(kitId);
  };

  const handleTogglePreviewFinal = () => {
    setPreviewingFinal((prev) => {
      const next = !prev;
      if (next) {
        sceneManagerRef.current?.resetView(activeKitId);
      }
      return next;
    });
  };

  const handleSelectBag = (bagId: BagId) => {
    setPreviewingFinal(false);
    updateActiveSession(activeKitId, (prev) => ({
      ...prev,
      activeBagId: bagId,
      openedBags: { ...prev.openedBags, [bagId]: true },
    }));
  };

  const handleSelectStep = (idx: number) => {
    if (!activeKit) return;
    const step = activeKit.steps[idx];
    setPreviewingFinal(false);
    setToolMode('place');

    const placedIds = new Set(placedBricks.map((b) => b.targetId).filter(Boolean));
    const nextUnplaced = step.targets.find((t) => !placedIds.has(t.id));

    updateActiveSession(activeKitId, (prev) => ({
      ...prev,
      currentStepIndex: idx,
      activeBagId: step.bagId,
      openedBags: { ...prev.openedBags, [step.bagId]: true },
      activePieceKind:
        nextUnplaced && (remainingCounts[nextUnplaced.kind] ?? 0) > 0
          ? nextUnplaced.kind
          : prev.activePieceKind,
    }));
    sceneManagerRef.current?.focusStepHeight(step.targets);
  };

  const handlePickPiece = (kind: PieceKind) => {
    if (!PIECE_CATALOG[kind]) return;
    setPreviewingFinal(false);
    const bagId = getPieceDefinition(kind).bagId;
    setToolMode('place');
    updateActiveSession(activeKitId, (prev) => ({
      ...prev,
      activeBagId: bagId,
      openedBags: { ...prev.openedBags, [bagId]: true },
      activePieceKind: kind,
    }));
  };

  const handleUndo = () => {
    setPreviewingFinal(false);
    setToolMode('place');
    updateActiveSession(activeKitId, (prev) => {
      if (prev.placedBricks.length === 0) return prev;
      const last = prev.placedBricks[prev.placedBricks.length - 1];
      if (!PIECE_CATALOG[last.kind]) return prev;
      brickAudio.playRemove();
      const bagId = getPieceDefinition(last.kind).bagId;
      return {
        ...prev,
        placedBricks: prev.placedBricks.slice(0, -1),
        activePieceKind: last.kind,
        activeBagId: bagId,
        openedBags: { ...prev.openedBags, [bagId]: true },
      };
    });
  };

  const handleResetKit = () => {
    setPreviewingFinal(false);
    setToolMode('place');
    setActiveRotation(0);
    updateActiveSession(activeKitId, () => createInitialSession(activeKitId));
    sceneManagerRef.current?.resetView(activeKitId);
  };

  const handleToggleMute = () => {
    const next = !muted;
    setMuted(next);
    brickAudio.setMuted(next);
  };

  const handleOpenSnapshotModal = () => {
    if (!canClaimCertificate) return;
    if (previewingFinal) {
      setPreviewingFinal(false);
    }
    const capture = sceneManagerRef.current?.captureSnapshot(activeKitId) ?? null;
    setSnapshotDataUrl(capture);
    setSnapshotModalOpen(true);
  };

  const handleRetakeSnapshot = () => {
    if (!canClaimCertificate) return;
    const capture = sceneManagerRef.current?.captureSnapshot(activeKitId) ?? null;
    if (capture) {
      setSnapshotDataUrl(capture);
    }
  };

  const handleOpenExportBlueprint = () => {
    if (!canClaimCertificate || !activeKit) return;
    setExportModalOpen(true);
  };

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#161719]">
      {/* Full-bleed WebGL Canvas Container */}
      <div
        ref={canvasMountRef}
        className="absolute inset-0 w-full h-full"
        aria-label="BrickPop 3D Christmas Tree Workbench"
      />

      {contextLost && (
        <div className="absolute inset-0 z-40 flex items-center justify-center bg-[#161719]/95 p-6">
          <div className="charcoal-brick max-w-sm p-5 text-center">
            <h2 className="font-display text-base font-semibold text-white">
              3D Viewport Paused
            </h2>
            <p className="mt-1.5 text-xs text-[#a1a1aa]">
              WebGL context was interrupted. Reload or restore graphics context to continue building.
            </p>
          </div>
        </div>
      )}

      {/* Top Overlay Bar: Title / Build Kit Menu Brick (Top-Left) & View Controls Brick (Top-Right) */}
      <header className="pointer-events-none fixed top-3.5 left-4 right-4 z-20 flex items-start justify-between gap-4">
        {/* Top-Left: BrickPop Kit Switcher + Instruction Manual */}
        <div className="flex flex-col items-start gap-3">
          <div
            ref={kitMenuRef}
            className="pointer-events-auto relative flex flex-col items-start w-[328px] max-w-[calc(100vw-2rem)]"
          >
            <CharcoalStudRow count={9} align="center" className="self-stretch" />
            <button
              type="button"
              onClick={() => setKitMenuOpen((o) => !o)}
              aria-expanded={kitMenuOpen}
              aria-haspopup="menu"
              className="charcoal-brick w-full flex items-center justify-between gap-2 px-3.5 py-2 hover:brightness-110 transition-all cursor-pointer"
            >
              <div className="flex items-center gap-2 min-w-0">
                <h1 className="font-display text-sm font-semibold tracking-tight text-[#f4f4f5] whitespace-nowrap">
                  BrickPop
                </h1>
                <span className="text-white/20" aria-hidden="true">
                  ·
                </span>
                {isActiveKitLocked && (
                  <Lock className="w-3 h-3 shrink-0 text-amber-400" aria-hidden="true" />
                )}
                <span className="text-xs font-medium text-[#d4d4d8] truncate">
                  {activeKitSummary.name}
                </span>
                <span className="text-white/20" aria-hidden="true">
                  ·
                </span>
                <span className="font-mono-nums text-xs text-amber-300 whitespace-nowrap">
                  {isActiveKitLocked
                    ? `${activeKitSummary.totalPieces} pcs`
                    : `${totalPlaced}/${activeKitSummary.totalPieces}`}
                </span>
              </div>
              <ChevronDown
                className={`w-3.5 h-3.5 shrink-0 text-[#a1a1aa] transition-transform ${
                  kitMenuOpen ? 'rotate-180 text-white' : ''
                }`}
              />
            </button>

            {/* Build Options Charcoal Brick Menu */}
            {kitMenuOpen && (
              <div
                role="menu"
                aria-label="Choose Build Kit"
                className="absolute top-full left-0 mt-2.5 z-30 w-full"
              >
                <CharcoalStudRow count={9} align="center" className="self-stretch" />
                <div className="charcoal-brick p-2.5">
                  <div className="px-1 pb-2 text-[11px] font-medium text-[#9ca3af] border-b border-[#0d0e11]">
                    Select Build Kit
                  </div>
                  <div className="mt-2 space-y-1.5 max-h-[58vh] overflow-y-auto tray-scroll pr-0.5">
                    {KIT_ORDER.map((kitId) => {
                      const kit = KIT_META[kitId];
                      const kitPlaced = sessions[kitId].placedBricks.length;
                      const isSelected = kitId === activeKitId;
                      const isUnlocked = unlockedKits.includes(kitId);

                      return (
                        <button
                          key={kitId}
                          type="button"
                          role="menuitem"
                          onClick={() => handleSelectKit(kitId)}
                          className={`w-full flex items-center gap-3 p-2 rounded-[5px] border text-left transition-all cursor-pointer ${
                            isSelected
                              ? 'white-tile'
                              : 'charcoal-tile text-[#e4e4e7]'
                          }`}
                        >
                          <div className="w-11 h-12 shrink-0 flex items-center justify-center rounded bg-[#0c0d10] border border-[#2a2c33]">
                            {kitId === 'sakura' ? (
                              <SakuraTreeIllustration className="w-10 h-11" />
                            ) : kitId === 'gingerbread' ? (
                              <GingerbreadHouseIllustration className="w-10 h-11" />
                            ) : kitId === 'super_evergreen' ? (
                              <SuperEvergreenIllustration className="w-10 h-11" />
                            ) : kitId === 'super_sakura' ? (
                              <SuperSakuraIllustration className="w-10 h-11" />
                            ) : kitId === 'winter_cottage' ? (
                              <WinterCottageIllustration className="w-10 h-11" />
                            ) : (
                              <FinalTreeIllustration className="w-10 h-11" />
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-display text-xs font-semibold truncate">
                                {kit.name}
                              </span>
                              {isUnlocked ? (
                                <span
                                  className={`inline-flex items-center gap-1 text-[10px] font-semibold shrink-0 whitespace-nowrap ${
                                    isSelected ? 'text-emerald-700' : 'text-emerald-400'
                                  }`}
                                >
                                  <Check className="w-3 h-3" />
                                  <span>Unlocked</span>
                                </span>
                              ) : (
                                <Lock
                                  className={`w-3.5 h-3.5 shrink-0 ${
                                    isSelected ? 'text-amber-700' : 'text-amber-400'
                                  }`}
                                  aria-label="Locked"
                                />
                              )}
                            </div>
                            <p
                              className={`mt-0.5 text-[11px] leading-snug ${
                                isSelected ? 'text-[#52525b]' : 'text-[#a1a1aa]'
                              }`}
                            >
                              {kit.tagline}
                            </p>
                            <div
                              className={`mt-1 font-mono-nums text-[10px] ${
                                isSelected ? 'text-[#141518] font-semibold' : 'text-amber-300'
                              }`}
                            >
                              {isUnlocked
                                ? `${kitPlaced}/${kit.totalPieces} pieces built · 3 Bags`
                                : `${kit.totalPieces} pieces · 3 Bags · Display Only`}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {/* Enter Voucher Code Action */}
                  <div className="mt-2.5 pt-2 border-t border-[#0d0e11]">
                    <button
                      type="button"
                      onClick={() => {
                        setKitMenuOpen(false);
                        setVoucherModalOpen(true);
                      }}
                      className="charcoal-tile w-full flex items-center justify-center gap-2 py-2 px-3 text-xs font-semibold text-amber-300 hover:text-amber-200 transition-all cursor-pointer whitespace-nowrap"
                    >
                      <KeyRound className="w-3.5 h-3.5 shrink-0" />
                      <span>Enter Voucher Code</span>
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

          <InstructionManual
            kitSummary={activeKitSummary}
            kit={activeKit}
            locked={isActiveKitLocked}
            onUnlockWithCode={handleUnlockWithCode}
            open={manualOpen}
            onToggleOpen={() => setManualOpen((o) => !o)}
            currentStepIndex={currentStepIndex}
            onSelectStep={handleSelectStep}
            placedBricks={placedBricks}
            activePieceKind={activePieceKind}
            onPickPiece={handlePickPiece}
            buildMode={buildMode}
            onToggleBuildMode={(mode) => {
              setPreviewingFinal(false);
              setBuildMode(mode);
              setToolMode('place');
            }}
            previewingFinal={previewingFinal}
            onTogglePreviewFinal={handleTogglePreviewFinal}
            canClaimCertificate={canClaimCertificate}
            onOpenSnapshotModal={handleOpenSnapshotModal}
          />
        </div>

        {/* Top-Right: Compact Charcoal Brick View & Example Controls */}
        <div className="pointer-events-auto flex flex-col items-end">
          <CharcoalStudRow count={isActiveKitLocked ? 5 : canClaimCertificate ? 11 : 9} align="center" className="self-stretch" />
          <div className="charcoal-brick flex items-center gap-1.5 p-1.5">
            {!isActiveKitLocked && (
              <button
                type="button"
                onClick={handleTogglePreviewFinal}
                title={`Preview what the finished ${activeKitSummary.totalPieces}-piece build looks like`}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-[5px] border text-xs font-medium transition-all cursor-pointer whitespace-nowrap ${
                  previewingFinal
                    ? 'white-tile font-semibold'
                    : 'charcoal-tile text-[#f4f4f5]'
                }`}
              >
                {previewingFinal ? (
                  <ArrowLeft className="w-3.5 h-3.5" />
                ) : (
                  <Sparkles className="w-3.5 h-3.5" />
                )}
                <span className="hidden sm:inline">
                  {previewingFinal ? 'Back to Build' : 'Final Example'}
                </span>
              </button>
            )}

            {canClaimCertificate && (
              <>
                <button
                  type="button"
                  onClick={handleOpenSnapshotModal}
                  title="Claim Your Downloadable Build Certificate"
                  className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-[5px] bg-amber-500 border border-amber-300/75 text-[#141518] text-xs font-semibold hover:bg-amber-400 transition-colors cursor-pointer whitespace-nowrap shadow-[0_2px_0_#92400e]"
                >
                  <Camera className="w-3.5 h-3.5" />
                  <span className="hidden md:inline">Certificate</span>
                </button>

                <button
                  type="button"
                  onClick={handleOpenExportBlueprint}
                  title="Export Final Kit Blueprint to LDraw (.ldr) or BrickLink Studio (.io)"
                  className="charcoal-tile flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-[#f4f4f5] transition-all cursor-pointer whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5 text-amber-400" />
                  <span className="hidden md:inline">Export</span>
                </button>
              </>
            )}

            <button
              type="button"
              onClick={() => sceneManagerRef.current?.resetView(activeKitId)}
              title="Reset Camera View"
              className="charcoal-tile flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-[#f4f4f5] transition-all cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Reset View</span>
            </button>

            {!isActiveKitLocked && (
              <button
                type="button"
                onClick={() => setShowGhostGuide((g) => !g)}
                title="Toggle Ghost Step Guide"
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-[5px] border text-xs font-medium transition-all cursor-pointer whitespace-nowrap ${
                  showGhostGuide
                    ? 'white-tile font-semibold'
                    : 'charcoal-tile text-[#a1a1aa]'
                }`}
              >
                <Eye className="w-3.5 h-3.5" />
                <span className="hidden lg:inline">Ghost Guide</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setXrayMode((x) => !x)}
              title="Toggle X-Ray Transparency"
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-[5px] border text-xs font-medium transition-all cursor-pointer whitespace-nowrap ${
                xrayMode
                  ? 'white-tile font-semibold'
                  : 'charcoal-tile text-[#a1a1aa]'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span className="hidden lg:inline">X-Ray</span>
            </button>

            <button
              type="button"
              onClick={handleToggleMute}
              title={muted ? 'Unmute Brick Sounds' : 'Mute Brick Sounds'}
              className="charcoal-tile p-1.5 text-[#f4f4f5] transition-all cursor-pointer"
            >
              {muted ? (
                <VolumeX className="w-3.5 h-3.5 text-red-400" />
              ) : (
                <Volume2 className="w-3.5 h-3.5 text-emerald-400" />
              )}
            </button>

            {!isActiveKitLocked && totalPlaced > 0 && (
              <button
                type="button"
                onClick={handleResetKit}
                title="Clear Baseplate & Start Over"
                className="charcoal-tile flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#e4e4e7] hover:text-red-200 transition-all cursor-pointer whitespace-nowrap"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span className="hidden md:inline">Clear</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Lightweight Kit Model Loading Indicator */}
      {loadingKitId === activeKitId && !activeKit && (
        <div className="pointer-events-none fixed top-16 left-1/2 -translate-x-1/2 z-30">
          <div className="charcoal-brick-glass flex items-center gap-2 px-4 py-2">
            <span className="text-xs font-medium text-[#e4e4e7] whitespace-nowrap">
              Loading {activeKitSummary.name} ({activeKitSummary.totalPieces} pieces)…
            </span>
          </div>
        </div>
      )}

      {/* Unlock Confirmation Toast */}
      {unlockToast && (
        <div className="pointer-events-none fixed top-16 left-1/2 -translate-x-1/2 z-30">
          <div className="charcoal-brick-glass flex items-center gap-2 px-4 py-2 border-emerald-400/60">
            <Unlock className="w-4 h-4 text-emerald-400 shrink-0" />
            <span className="text-xs font-medium text-white whitespace-nowrap">
              {unlockToast}
            </span>
          </div>
        </div>
      )}

      {/* Final Build Example Floating Toast (Frosted Translucent Charcoal Glass) */}
      {!isActiveKitLocked && previewingFinal && !isCelebrating && !unlockToast && (
        <div className="pointer-events-none fixed top-16 left-1/2 -translate-x-1/2 z-20">
          <div className="pointer-events-auto flex flex-col items-center">
            <CharcoalStudRow count={7} align="center" />
            <div className="charcoal-brick-glass flex items-center gap-3 px-4 py-2">
              <div>
                <div className="font-display text-xs font-semibold text-white whitespace-nowrap">
                  {activeKitSummary.name} · Final Build Example ({activeKitSummary.totalPieces}/{activeKitSummary.totalPieces})
                </div>
                <div className="text-[11px] text-[#d4d4d8] whitespace-nowrap">
                  Orbit 360° to inspect · Your progress ({totalPlaced}/{activeKitSummary.totalPieces}) is saved
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPreviewingFinal(false)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-[5px] bg-amber-500 border border-amber-300/70 text-[#141518] text-xs font-semibold hover:bg-amber-400 transition-colors cursor-pointer whitespace-nowrap"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back to Build</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Celebration Banner when all kit pieces & Star Topper are placed */}
      {isCelebrating && (
        <div className="pointer-events-none fixed top-16 left-1/2 -translate-x-1/2 z-20">
          <div className="pointer-events-auto flex flex-col items-center">
            <CharcoalStudRow count={10} align="center" />
            <div className="charcoal-brick flex flex-wrap sm:flex-nowrap items-center gap-3 px-4 py-2.5 border-amber-400/60">
              <Award className="w-5 h-5 text-amber-300 shrink-0" />
              <div>
                <div className="font-display text-sm font-semibold text-white whitespace-nowrap">
                  Kit Complete! {activeKitSummary.totalPieces}/{activeKitSummary.totalPieces} Pieces
                </div>
                <div className="text-[11px] text-emerald-300 whitespace-nowrap">
                  {activeKitSummary.name} · Orbit freely to admire your build
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleOpenSnapshotModal}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-[5px] bg-amber-500 border border-amber-300/75 text-[#141518] text-xs font-semibold hover:bg-amber-400 transition-colors cursor-pointer whitespace-nowrap shadow-[0_2px_0_#92400e]"
                >
                  <Camera className="w-3.5 h-3.5" />
                  <span>Claim Build Certificate</span>
                </button>
                <button
                  type="button"
                  onClick={handleOpenExportBlueprint}
                  className="charcoal-tile flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#f4f4f5] transition-all cursor-pointer whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5 text-amber-400" />
                  <span>Export Blueprint</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Subtle Placement Coordinate Helper above Bottom Dock when actively hovering */}
      {!isActiveKitLocked &&
        activeKit &&
        !previewingFinal &&
        !isCelebrating &&
        hoverInfo &&
        activePieceKind &&
        PIECE_CATALOG[activePieceKind] &&
        toolMode === 'place' &&
        !dockCollapsed && (
          <div className="pointer-events-none fixed bottom-[144px] left-1/2 -translate-x-1/2 z-10 hidden sm:flex items-center gap-2 px-3 py-1 charcoal-brick-glass text-[11px] text-[#e4e4e7]">
            <span>{getPieceDefinition(activePieceKind).shortName}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-nums">
              Stud ({hoverInfo.gx}, {hoverInfo.gz}) · L{hoverInfo.gy}
            </span>
            <span aria-hidden="true">·</span>
            <span className={hoverInfo.valid ? 'text-emerald-400' : 'text-red-400'}>
              {hoverInfo.valid ? 'Click to snap' : 'Blocked'}
            </span>
          </div>
        )}

      {/* Collapsible Charcoal Brick Bottom Dock (Numbered Bags + Piece Tray + Tools) */}
      {!isActiveKitLocked && activeKit && (
        <BottomDock
          kit={activeKit}
          collapsed={dockCollapsed}
          onToggleCollapse={() => setDockCollapsed((c) => !c)}
          activeBagId={activeBagId}
          openedBags={openedBags}
          onSelectBag={handleSelectBag}
          remainingCounts={remainingCounts}
          activePieceKind={activePieceKind}
          activeRotation={activeRotation}
          toolMode={toolMode}
          canUndo={placedBricks.length > 0}
          onSelectPiece={handlePickPiece}
          onRotate={() => {
            setActiveRotation((prev) => ((prev + 1) % 4) as 0 | 1 | 2 | 3);
            brickAudio.playRotate();
          }}
          onToggleRemoveTool={() => {
            setPreviewingFinal(false);
            setToolMode((m) => (m === 'remove' ? 'place' : 'remove'));
          }}
          onUndo={handleUndo}
        />
      )}

      {/* Downloadable Final Build Certificate Creator (unlocked only at 100% manual completion) */}
      <BoastingCardModal
        open={snapshotModalOpen && canClaimCertificate}
        onClose={() => setSnapshotModalOpen(false)}
        kit={activeKitSummary}
        placedCount={totalPlaced}
        snapshotDataUrl={snapshotDataUrl}
        onRetakeSnapshot={handleRetakeSnapshot}
        onOpenExportBlueprint={handleOpenExportBlueprint}
        builderName={builderName}
        onChangeBuilderName={setBuilderName}
        caption={cardCaption}
        onChangeCaption={setCardCaption}
      />

      {/* Export Final Kit Blueprints to LDraw (.ldr) or BrickLink Studio (.io) (unlocked only at 100% manual completion) */}
      <ExportBlueprintModal
        open={exportModalOpen && canClaimCertificate}
        onClose={() => setExportModalOpen(false)}
        kit={activeKit}
        onCaptureThumbnail={() => sceneManagerRef.current?.captureSnapshot(activeKitId) ?? null}
      />

      {/* Voucher Code Entry Dialog */}
      <VoucherModal
        open={voucherModalOpen}
        onClose={() => setVoucherModalOpen(false)}
        onUnlockWithCode={handleUnlockWithCode}
      />
    </div>
  );
}
