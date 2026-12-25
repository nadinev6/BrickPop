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

  const bagRemaining = React.useMemo(() => {
    const sums: Record<BagId, number> = { 1: 0, 2: 0, 3: 0 };
    ([1, 2, 3] as BagId[]).forEach((bagId) => {
      for (const kind of kit.pieceOrderByBag[bagId]) {
        sums[bagId] += remainingCounts[kind] ?? 0;
      }
    });
    return sums;
  }, [kit, remainingCounts]);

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
      <div className="pointer-events-auto relative w-full charcoal-brick-glass">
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
            <div className="charcoal-well-glass flex items-center gap-2 overflow-x-auto tray-scroll p-2">
              {bagPieceKinds.map((kind) => {
                const def = getPieceDefinition(kind);
                const left = remainingCounts[kind] ?? 0;
                const isSelected = toolMode === 'place' && activePieceKind === kind;
                const depleted = left <= 0;

                return (
                  <button
                    key={kind}
                    type="button"
                    disabled={depleted}
                    onClick={() => onSelectPiece(kind)}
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
