import React from 'react';
import {
  ChevronDown,
  ChevronUp,
  RotateCw,
  Eraser,
  Undo2,
  PackageOpen,
  Package,
} from 'lucide-react';
import { getPieceDefinition } from '../kit/inventory';
import { BagId, KitDefinition, PieceKind, ToolMode } from '../kit/types';
import { BrickThumbnail } from './BrickThumbnail';
import { CharcoalStudRow } from './CharcoalStudRow';

interface BottomDockProps {
  kit: KitDefinition;
  collapsed: boolean;
  onToggleCollapse: () => void;
  activeBagId: BagId;
  openedBags: Record<BagId, boolean>;
  onSelectBag: (bagId: BagId) => void;
  remainingCounts: Record<PieceKind, number>;
  activePieceKind: PieceKind | null;
  activeRotation: 0 | 1 | 2 | 3;
  toolMode: ToolMode;
  canUndo: boolean;
  onSelectPiece: (kind: PieceKind) => void;
  onRotate: () => void;
  onToggleRemoveTool: () => void;
  onUndo: () => void;
}

export const BottomDock: React.FC<BottomDockProps> = ({
  kit,
  collapsed,
  onToggleCollapse,
  activeBagId,
  openedBags,
  onSelectBag,
  remainingCounts,
  activePieceKind,
  activeRotation,
  toolMode,
  canUndo,
  onSelectPiece,
  onRotate,
  onToggleRemoveTool,
  onUndo,
}) => {
  const bagPieceKinds = kit.pieceOrderByBag[activeBagId];
  const isBagOpen = openedBags[activeBagId];

  const dockRef = React.useRef<HTMLDivElement | null>(null);
  const hoveredTileRef = React.useRef<{ kind: PieceKind; el: HTMLButtonElement } | null>(null);
  const [hoveredActivePreview, setHoveredActivePreview] = React.useState<{
    kind: PieceKind;
    cardCenterX: number;
    arrowOffset: number;
  } | null>(null);

  const bagRemaining = React.useMemo(() => {
    const sums: Record<BagId, number> = { 1: 0, 2: 0, 3: 0 };
    ([1, 2, 3] as BagId[]).forEach((bagId) => {
      for (const kind of kit.pieceOrderByBag[bagId]) {
        sums[bagId] += remainingCounts[kind] ?? 0;
      }
    });
    return sums;
  }, [kit, remainingCounts]);

  const activeRemaining = activePieceKind ? (remainingCounts[activePieceKind] ?? 0) : 0;

  const computeAndShowPreview = React.useCallback(
    (kind: PieceKind, tileEl: HTMLElement) => {
      const dockEl = dockRef.current;
      if (!dockEl) return;

      const dockRect = dockEl.getBoundingClientRect();
      const tileRect = tileEl.getBoundingClientRect();
      const cardHalfWidth = 106; // 212px card width / 2
      const edgePadding = 8;

      const rawCenterX = tileRect.left + tileRect.width / 2 - dockRect.left;
      const minCenter = Math.min(dockRect.width / 2, cardHalfWidth + edgePadding);
      const maxCenter = Math.max(dockRect.width / 2, dockRect.width - cardHalfWidth - edgePadding);
      const cardCenterX = Math.max(minCenter, Math.min(maxCenter, rawCenterX));
      const arrowOffset = Math.max(
        -cardHalfWidth + 18,
        Math.min(cardHalfWidth - 18, rawCenterX - cardCenterX),
      );

      setHoveredActivePreview({ kind, cardCenterX, arrowOffset });
    },
    [],
  );

  // Sync or dismiss magnified preview when tray state, active piece, or stock changes
  React.useEffect(() => {
    if (
      collapsed ||
      !isBagOpen ||
      toolMode !== 'place' ||
      !activePieceKind ||
      activeRemaining <= 0
    ) {
      setHoveredActivePreview(null);
      return;
    }

    const hovered = hoveredTileRef.current;
    if (hovered && hovered.kind === activePieceKind && hovered.el.isConnected) {
      computeAndShowPreview(activePieceKind, hovered.el);
    } else {
      setHoveredActivePreview((prev) => (prev && prev.kind === activePieceKind ? prev : null));
    }
  }, [
    collapsed,
    isBagOpen,
    toolMode,
    activePieceKind,
    activeRemaining,
    activeBagId,
    kit.id,
    computeAndShowPreview,
  ]);

  // Clear stale hovered tile reference on kit or bag switch
  React.useEffect(() => {
    hoveredTileRef.current = null;
    setHoveredActivePreview(null);
  }, [kit.id, activeBagId]);

  const previewDef =
    hoveredActivePreview &&
    !collapsed &&
    isBagOpen &&
    toolMode === 'place' &&
    activePieceKind === hoveredActivePreview.kind &&
    activeRemaining > 0
      ? getPieceDefinition(hoveredActivePreview.kind)
      : null;

  return (
    <div
      className={`pointer-events-none fixed bottom-4 left-1/2 -translate-x-1/2 z-20 w-[min(920px,95vw)] flex flex-col items-center transition-transform duration-200 ease-out ${
        collapsed ? 'translate-y-[calc(100%-26px)]' : 'translate-y-0'
      }`}
    >
      {/* Collapse / Expand Frosted Charcoal Handle Brick */}
      <button
        type="button"
        onClick={onToggleCollapse}
        className="pointer-events-auto flex items-center gap-1.5 px-4 py-1 rounded-t-[6px] charcoal-handle-glass text-[11px] font-medium text-[#e4e4e7] hover:text-white transition-colors cursor-pointer whitespace-nowrap"
      >
        {collapsed ? (
          <>
            <ChevronUp className="w-3.5 h-3.5" />
            <span>Show Parts Tray (H)</span>
          </>
        ) : (
          <>
            <ChevronDown className="w-3.5 h-3.5" />
            <span>Hide Parts Tray (H)</span>
          </>
        )}
      </button>

      {/* Main Translucent Charcoal Brick Dock Surface */}
      <div ref={dockRef} className="pointer-events-auto relative w-full charcoal-brick-glass">
        {/* Floating Magnified Preview Card for Hovered Active Part */}
        {previewDef && hoveredActivePreview && (
          <div
            id="active-part-hover-preview"
            role="tooltip"
            className="pointer-events-none absolute bottom-full mb-7 z-30 -translate-x-1/2"
            style={{ left: `${hoveredActivePreview.cardCenterX}px` }}
          >
            <div className="active-part-preview-enter relative w-[212px] charcoal-brick">
              <CharcoalStudRow count={4} align="center" />

              <div className="p-2.5 pt-2">
                {/* Enlarged Crisp Vector Brick Stage */}
                <div className="charcoal-well flex items-center justify-center py-3 px-2 mb-2.5">
                  <BrickThumbnail kind={previewDef.kind} size={96} />
                </div>

                {/* Full Piece Name, Dimensions, and Remaining Count */}
                <div className="text-center space-y-1 px-0.5">
                  <div className="font-display text-[13px] font-semibold leading-snug text-white">
                    {previewDef.name}
                  </div>
                  <div className="font-mono-nums text-[11px] text-[#a1a1aa]">
                    {previewDef.width}×{previewDef.depth}{' '}
                    {previewDef.width * previewDef.depth === 1 ? 'stud' : 'studs'} ·{' '}
                    {previewDef.heightPlates}{' '}
                    {previewDef.heightPlates === 1 ? 'plate' : 'plates'}
                  </div>
                  <div className="font-mono-nums text-[11px] font-medium text-amber-300">
                    {activeRemaining} / {previewDef.totalCount} left
                  </div>
                </div>
              </div>

              {/* Downward Pointer Caret Aligned to Active Tile */}
              <div
                aria-hidden="true"
                className="absolute top-full -mt-[4px] left-1/2 w-2.5 h-2.5 bg-[#17181c] border-r border-b border-[#0c0d10]"
                style={{
                  transform: `translateX(calc(-50% + ${hoveredActivePreview.arrowOffset}px)) rotate(45deg)`,
                }}
              />
            </div>
          </div>
        )}

        {/* Decorative top charcoal studs flanking the handle */}
        <div className="hidden sm:flex items-end justify-between px-6 pointer-events-none">
          <CharcoalStudRow count={8} />
          <CharcoalStudRow count={8} />
        </div>

        {/* Top Row: Numbered Bags + Quick Tool Buttons */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 charcoal-bar-glass rounded-t-[5px]">
          {/* 3 Numbered Bag Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto tray-scroll">
            {kit.bags.map((bag) => {
              const rem = bagRemaining[bag.id];
              const isActive = activeBagId === bag.id;
              const opened = openedBags[bag.id];
              return (
                <button
                  key={bag.id}
                  type="button"
                  onClick={() => onSelectBag(bag.id)}
                  className={`flex items-center gap-2 px-3 py-1.5 rounded-[5px] text-xs font-medium border transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'white-tile font-semibold'
                      : 'charcoal-tile-glass text-[#e4e4e7]'
                  }`}
                >
                  {opened ? (
                    <PackageOpen className="w-3.5 h-3.5 shrink-0" />
                  ) : (
                    <Package className="w-3.5 h-3.5 shrink-0 opacity-75" />
                  )}
                  <span>
                    {bag.label} · {bag.subtitle}
                  </span>
                  <span
                    className={`font-mono-nums text-[11px] ${
                      isActive ? 'text-[#52525b]' : 'text-[#9ca3af]'
                    }`}
                  >
                    ({rem}/{bag.totalPieces})
                  </span>
                </button>
              );
            })}
          </div>

          {/* Action Tools: Rotate, Remove, Undo */}
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onRotate}
              title="Rotate Brick 90° (R)"
              className="charcoal-tile-glass flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-[#f4f4f5] transition-all cursor-pointer whitespace-nowrap"
            >
              <RotateCw className="w-3.5 h-3.5 text-amber-400" />
              <span>Rotate</span>
              <span className="font-mono-nums text-[10px] text-[#a1a1aa]">
                {activeRotation * 90}°
              </span>
            </button>

            <button
              type="button"
              onClick={onToggleRemoveTool}
              title="Click placed bricks to remove (or Right-Click anytime)"
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-[5px] border text-xs font-medium transition-all cursor-pointer whitespace-nowrap ${
                toolMode === 'remove'
                  ? 'white-tile font-semibold'
                  : 'charcoal-tile-glass text-[#f4f4f5]'
              }`}
            >
              <Eraser className="w-3.5 h-3.5" />
              <span>Remove</span>
            </button>

            <button
              type="button"
              onClick={onUndo}
              disabled={!canUndo}
              title="Return last placed piece to bag"
              className="charcoal-tile-glass flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-[#f4f4f5] disabled:opacity-35 disabled:pointer-events-none transition-all cursor-pointer whitespace-nowrap"
            >
              <Undo2 className="w-3.5 h-3.5" />
              <span>Undo</span>
            </button>
          </div>
        </div>

        {/* Bottom Row: Active Bag Pieces inside Recessed Charcoal Well */}
        <div className="px-3 py-2.5">
          {!isBagOpen ? (
            <div className="charcoal-well-glass flex items-center justify-between gap-4 py-2 px-3">
              <div className="text-xs text-[#d4d4d8]">
                <span className="font-semibold text-white">
                  {kit.bags.find((b) => b.id === activeBagId)?.label}
                </span>{' '}
                is sealed ({bagRemaining[activeBagId]} pieces inside).
              </div>
              <button
                type="button"
                onClick={() => onSelectBag(activeBagId)}
                className="px-3.5 py-1.5 rounded-[5px] bg-amber-500 border border-amber-300/60 shadow-[0_2px_0_#92400e] text-[#141518] text-xs font-semibold hover:bg-amber-400 transition-colors cursor-pointer whitespace-nowrap"
              >
                Open Bag {activeBagId}
              </button>
            </div>
          ) : (
            <div
              onScroll={() => setHoveredActivePreview(null)}
              className="charcoal-well-glass flex items-center gap-2 overflow-x-auto tray-scroll p-2"
            >
              {bagPieceKinds.map((kind) => {
                const def = getPieceDefinition(kind);
                const left = remainingCounts[kind] ?? 0;
                const isSelected = toolMode === 'place' && activePieceKind === kind;
                const depleted = left <= 0;
                const isPreviewOpen = isSelected && hoveredActivePreview?.kind === kind;

                return (
                  <button
                    key={kind}
                    type="button"
                    disabled={depleted}
                    aria-describedby={isPreviewOpen ? 'active-part-hover-preview' : undefined}
                    onClick={() => onSelectPiece(kind)}
                    onMouseEnter={(e) => {
                      hoveredTileRef.current = { kind, el: e.currentTarget };
                      if (isSelected && !depleted) {
                        computeAndShowPreview(kind, e.currentTarget);
                      }
                    }}
                    onMouseLeave={() => {
                      if (hoveredTileRef.current?.kind === kind) {
                        hoveredTileRef.current = null;
                      }
                      setHoveredActivePreview((prev) => (prev?.kind === kind ? null : prev));
                    }}
                    onFocus={(e) => {
                      if (isSelected && !depleted) {
                        computeAndShowPreview(kind, e.currentTarget);
                      }
                    }}
                    onBlur={() => {
                      setHoveredActivePreview((prev) => (prev?.kind === kind ? null : prev));
                    }}
                    className={`flex items-center gap-2.5 px-2.5 py-1.5 rounded-[5px] border text-left transition-all shrink-0 cursor-pointer ${
                      depleted
                        ? 'bg-[#101114]/70 border-[#1f2026] opacity-40 cursor-not-allowed'
                        : isSelected
                          ? 'white-tile'
                          : 'charcoal-tile-glass text-[#e4e4e7]'
                    }`}
                  >
                    <div className="w-9 h-9 shrink-0 flex items-center justify-center">
                      <BrickThumbnail kind={kind} size={36} />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-medium whitespace-nowrap">
                        {def.shortName}
                      </div>
                      <div
                        className={`font-mono-nums text-[11px] whitespace-nowrap ${
                          depleted
                            ? 'text-emerald-400'
                            : isSelected
                              ? 'text-[#52525b]'
                              : 'text-[#9ca3af]'
                        }`}
                      >
                        {depleted ? '0 left' : `${left} left`}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

