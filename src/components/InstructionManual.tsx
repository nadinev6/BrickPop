import React from 'react';
import {
  ChevronLeft,
  ChevronRight,
  BookOpen,
  X,
  Check,
  Sparkles,
  Camera,
  Lock,
  KeyRound,
  Unlock,
} from 'lucide-react';
import { getPieceDefinition } from '../kit/inventory';
import { BuildMode, KitDefinition, KitId, KitSummary, PieceKind, PlacedBrick } from '../kit/types';
import {
  BrickThumbnail,
  FinalTreeIllustration,
  GingerbreadHouseIllustration,
  SakuraTreeIllustration,
  SuperEvergreenIllustration,
  SuperSakuraIllustration,
  WinterCottageIllustration,
} from './BrickThumbnail';
import { CharcoalStudRow } from './CharcoalStudRow';

interface InstructionManualProps {
  kitSummary: KitSummary;
  kit: KitDefinition | null;
  locked: boolean;
  onUnlockWithCode: (
    code: string
  ) => Promise<{ valid: boolean; kitId: KitId | null; alreadyUnlocked: boolean }>;
  open: boolean;
  onToggleOpen: () => void;
  currentStepIndex: number;
  onSelectStep: (idx: number) => void;
  placedBricks: ReadonlyArray<PlacedBrick>;
  activePieceKind: PieceKind | null;
  onPickPiece: (kind: PieceKind) => void;
  buildMode: BuildMode;
  onToggleBuildMode: (mode: BuildMode) => void;
  previewingFinal: boolean;
  onTogglePreviewFinal: () => void;
  canClaimCertificate: boolean;
  onOpenSnapshotModal: () => void;
}

export const InstructionManual: React.FC<InstructionManualProps> = ({
  kitSummary,
  kit,
  locked,
  onUnlockWithCode,
  open,
  onToggleOpen,
  currentStepIndex,
  onSelectStep,
  placedBricks,
  activePieceKind,
  onPickPiece,
  buildMode,
  onToggleBuildMode,
  previewingFinal,
  onTogglePreviewFinal,
  canClaimCertificate,
  onOpenSnapshotModal,
}) => {
  const [voucherCode, setVoucherCode] = React.useState('');
  const [unlockError, setUnlockError] = React.useState<string | null>(null);
  const [unlocking, setUnlocking] = React.useState(false);

  React.useEffect(() => {
    setVoucherCode('');
    setUnlockError(null);
    setUnlocking(false);
  }, [kitSummary.id, locked]);

  const step = kit?.steps[currentStepIndex] ?? null;

  // Summarize parts required for this step
  const stepPartsSummary = React.useMemo(() => {
    if (!step) return [];
    const placedTargetIds = new Set(
      placedBricks.map((b) => b.targetId).filter(Boolean)
    );
    const counts = new Map<PieceKind, { required: number; placed: number }>();
    for (const target of step.targets) {
      const entry = counts.get(target.kind) ?? { required: 0, placed: 0 };
      entry.required += 1;
      if (placedTargetIds.has(target.id)) {
        entry.placed += 1;
      }
      counts.set(target.kind, entry);
    }
    return Array.from(counts.entries()).map(([kind, stats]) => ({
      kind,
      def: getPieceDefinition(kind),
      required: stats.required,
      placed: stats.placed,
      done: stats.placed >= stats.required,
    }));
  }, [step, placedBricks]);

  const stepTotal = step ? step.targets.length : 0;
  const stepPlaced = stepPartsSummary.reduce((sum, item) => sum + item.placed, 0);
  const stepComplete = stepTotal > 0 && stepPlaced >= stepTotal;

  const handleUnlockSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!voucherCode.trim() || unlocking) return;
    setUnlocking(true);
    setUnlockError(null);
    try {
      const result = await onUnlockWithCode(voucherCode);
      if (!result.valid) {
        setUnlockError('Code not recognized. Check your voucher code and try again.');
      } else {
        setVoucherCode('');
      }
    } finally {
      setUnlocking(false);
    }
  };

  if (!open) {
    return (
      <div className="pointer-events-auto flex flex-col items-start">
        <CharcoalStudRow count={5} />
        <button
          type="button"
          onClick={onToggleOpen}
          className="charcoal-brick flex items-center gap-2.5 px-3.5 py-2 text-xs font-medium text-[#f4f4f5] hover:brightness-110 transition-all cursor-pointer whitespace-nowrap"
        >
          {locked ? (
            <>
              <Lock className="w-3.5 h-3.5 text-amber-400" />
              <span>Display Mode · Unlock Kit</span>
            </>
          ) : (
            <>
              <BookOpen className="w-3.5 h-3.5 text-amber-400" />
              <span>{step ? `Manual · Step ${step.stepNumber}/12` : 'Loading Manual…'}</span>
            </>
          )}
        </button>
      </div>
    );
  }

  if (locked) {
    return (
      <div className="pointer-events-auto flex flex-col items-start w-[328px] max-w-[calc(100vw-2rem)]">
        <CharcoalStudRow count={9} align="center" className="self-stretch" />
        <aside
          aria-label="Locked Kit Display Mode"
          className="charcoal-brick w-full overflow-hidden flex flex-col"
        >
          {/* Header */}
          <div className="flex items-center justify-between px-3.5 py-2.5 border-b border-[#0d0e11]">
            <div className="flex items-center gap-2 text-xs text-[#a1a1aa]">
              <Lock className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span className="font-semibold text-[#f4f4f5]">Display Mode</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-nums">{kitSummary.totalPieces} pieces</span>
            </div>
            <button
              type="button"
              onClick={onToggleOpen}
              title="Collapse Panel"
              className="p-1 rounded text-[#a1a1aa] hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="p-3.5 space-y-3">
            {/* Completed 3D Preview Info */}
            <div className="charcoal-well flex items-center gap-3 p-2.5">
              <div className="w-11 h-12 shrink-0 flex items-center justify-center rounded bg-[#0c0d10] border border-[#2a2c33]">
                {kitSummary.id === 'sakura' ? (
                  <SakuraTreeIllustration className="w-10 h-11" />
                ) : kitSummary.id === 'gingerbread' ? (
                  <GingerbreadHouseIllustration className="w-10 h-11" />
                ) : kitSummary.id === 'super_evergreen' ? (
                  <SuperEvergreenIllustration className="w-10 h-11" />
                ) : kitSummary.id === 'super_sakura' ? (
                  <SuperSakuraIllustration className="w-10 h-11" />
                ) : kitSummary.id === 'winter_cottage' ? (
                  <WinterCottageIllustration className="w-10 h-11" />
                ) : (
                  <FinalTreeIllustration className="w-10 h-11" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="font-display text-xs font-semibold text-[#f4f4f5] truncate">
                  {kitSummary.name}
                </div>
                <p className="mt-0.5 text-[11px] leading-snug text-[#a1a1aa]">
                  360° Display Example active · Orbit and zoom to inspect every brick.
                </p>
              </div>
            </div>

            {/* Unlock Card */}
            <form onSubmit={handleUnlockSubmit} className="charcoal-well p-3 space-y-2.5">
              <div className="flex items-start gap-2">
                <KeyRound className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                <div className="min-w-0">
                  <h2 className="font-display text-xs font-semibold text-white leading-tight">
                    Have a Kit Code? Unlock to Build
                  </h2>
                  <p className="mt-1 text-[11px] leading-relaxed text-[#a1a1aa]">
                    Enter your voucher code to unlock interactive step-by-step and sandbox building.
                  </p>
                </div>
              </div>

              <div>
                <label htmlFor="kit-voucher-code-input" className="sr-only">
                  Kit Voucher Code
                </label>
                <input
                  id="kit-voucher-code-input"
                  type="text"
                  autoComplete="off"
                  spellCheck={false}
                  value={voucherCode}
                  onChange={(e) => {
                    setVoucherCode(e.target.value);
                    if (unlockError) setUnlockError(null);
                  }}
                  placeholder="Enter kit voucher code"
                  className="w-full px-3 py-2 rounded-[5px] bg-[#0e0f12] border border-[#343740] font-mono-nums text-xs text-white placeholder-[#6b7280] focus:outline-none focus:border-amber-400 transition-colors"
                />
              </div>

              {unlockError && (
                <p role="alert" className="text-[11px] text-red-400 leading-snug">
                  {unlockError}
                </p>
              )}

              <button
                type="submit"
                disabled={!voucherCode.trim() || unlocking}
                className="w-full flex items-center justify-center gap-1.5 py-2 px-4 rounded-[5px] bg-amber-500 border border-amber-300/75 text-[#141518] text-xs font-semibold hover:bg-amber-400 disabled:opacity-40 disabled:pointer-events-none transition-colors cursor-pointer whitespace-nowrap shadow-[0_2px_0_#92400e]"
              >
                <Unlock className="w-3.5 h-3.5" />
                <span>{unlocking ? 'Validating…' : 'Unlock to Build'}</span>
              </button>
            </form>
          </div>
        </aside>
      </div>
    );
  }

  if (!kit || !step) {
    return (
      <div className="pointer-events-auto flex flex-col items-start w-[328px] max-w-[calc(100vw-2rem)]">
        <CharcoalStudRow count={9} align="center" className="self-stretch" />
        <aside
          aria-label="Loading Build Instruction Manual"
          className="charcoal-brick w-full overflow-hidden flex flex-col p-3.5"
        >
          <div className="charcoal-well p-3 text-xs text-[#d4d4d8]">
            Loading {kitSummary.name} ({kitSummary.totalPieces} pieces)…
          </div>
        </aside>
      </div>
    );
  }

  return (
    <div className="pointer-events-auto flex flex-col items-start w-[328px] max-w-[calc(100vw-2rem)]">
      <CharcoalStudRow count={9} align="center" className="self-stretch" />
      <aside
        aria-label="Build Instruction Manual"
        className="charcoal-brick w-full overflow-hidden flex flex-col"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-3.5 py-2.5 border-b border-[#0d0e11]">
          <div className="flex items-center gap-2 text-xs text-[#a1a1aa]">
            <BookOpen className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            <span className="font-mono-nums font-semibold text-[#f4f4f5]">
              Step {step.stepNumber} / 12
            </span>
            <span aria-hidden="true">·</span>
            <span>Bag {step.bagId}</span>
          </div>
          <button
            type="button"
            onClick={onToggleOpen}
            title="Collapse Manual"
            className="p-1 rounded text-[#a1a1aa] hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Final Build Example & Snapshot Cards */}
        <div className="px-3.5 pt-2.5 space-y-2">
          <button
            type="button"
            onClick={onTogglePreviewFinal}
            className={`w-full flex items-center gap-3 p-2 rounded-[5px] border text-left transition-all cursor-pointer ${
              previewingFinal
                ? 'white-tile'
                : 'charcoal-well hover:border-[#4c505c]'
            }`}
          >
            <div className="w-11 h-12 shrink-0 flex items-center justify-center rounded bg-[#0c0d10] border border-[#2a2c33]">
              {kit.id === 'sakura' ? (
                <SakuraTreeIllustration className="w-10 h-11" />
              ) : kit.id === 'gingerbread' ? (
                <GingerbreadHouseIllustration className="w-10 h-11" />
              ) : kit.id === 'super_evergreen' ? (
                <SuperEvergreenIllustration className="w-10 h-11" />
              ) : kit.id === 'super_sakura' ? (
                <SuperSakuraIllustration className="w-10 h-11" />
              ) : kit.id === 'winter_cottage' ? (
                <WinterCottageIllustration className="w-10 h-11" />
              ) : (
                <FinalTreeIllustration className="w-10 h-11" />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <div
                className={`flex items-center gap-1.5 text-xs font-semibold ${
                  previewingFinal ? 'text-[#141518]' : 'text-[#f4f4f5]'
                }`}
              >
                <Sparkles
                  className={`w-3 h-3 shrink-0 ${
                    previewingFinal ? 'text-amber-600' : 'text-amber-400'
                  }`}
                />
                <span className="truncate">Final Build Example</span>
              </div>
              <div
                className={`mt-0.5 text-[11px] leading-snug ${
                  previewingFinal ? 'text-[#52525b]' : 'text-[#a1a1aa]'
                }`}
              >
                {previewingFinal
                  ? 'Inspecting 3D kit · Click to resume'
                  : `Click to preview finished ${kit.totalPieces}-piece build`}
              </div>
            </div>
          </button>

          {canClaimCertificate ? (
            <button
              type="button"
              onClick={onOpenSnapshotModal}
              className="w-full flex items-center justify-between gap-2 px-3 py-1.5 rounded-[5px] bg-amber-500 border border-amber-300/75 text-[#141518] text-xs font-semibold hover:bg-amber-400 transition-colors cursor-pointer whitespace-nowrap shadow-[0_2px_0_#92400e]"
            >
              <span className="inline-flex items-center gap-1.5">
                <Camera className="w-3.5 h-3.5 shrink-0" />
                <span>Claim Build Certificate</span>
              </span>
              <span className="text-[10px] font-bold">PNG</span>
            </button>
          ) : (
            <div
              title="Place every piece manually to unlock your personalized Build Certificate"
              className="charcoal-well w-full flex items-center justify-between gap-2 px-3 py-1.5 text-xs text-[#8c8f99] select-none"
            >
              <span className="inline-flex items-center gap-1.5 min-w-0">
                <Lock className="w-3 h-3 text-[#71717a] shrink-0" />
                <span className="truncate">Build Certificate</span>
              </span>
              <span className="font-mono-nums text-[10px] text-[#a1a1aa] shrink-0">
                {placedBricks.length}/{kit.totalPieces} to unlock
              </span>
            </div>
          )}
        </div>

        {/* Mode Switcher */}
        <div className="px-3.5 pt-2.5">
          <div className="charcoal-well grid grid-cols-2 gap-1 p-1">
            <button
              type="button"
              onClick={() => onToggleBuildMode('guided')}
              className={`py-1.5 px-2 text-xs font-medium rounded-[4px] transition-all cursor-pointer whitespace-nowrap ${
                buildMode === 'guided'
                  ? 'white-tile font-semibold'
                  : 'text-[#a1a1aa] hover:text-white'
              }`}
            >
              Guided Build
            </button>
            <button
              type="button"
              onClick={() => onToggleBuildMode('sandbox')}
              className={`py-1.5 px-2 text-xs font-medium rounded-[4px] transition-all cursor-pointer whitespace-nowrap ${
                buildMode === 'sandbox'
                  ? 'white-tile font-semibold'
                  : 'text-[#a1a1aa] hover:text-white'
              }`}
            >
              Sandbox Mode
            </button>
          </div>
        </div>

        {/* Step Description */}
        <div className="px-3.5 pt-2.5 pb-2">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-sm font-semibold text-[#f4f4f5] leading-tight">
              {step.title}
            </h2>
            <span className="font-mono-nums text-[11px] text-[#a1a1aa] shrink-0">
              {stepPlaced}/{stepTotal}
            </span>
          </div>
          <p className="mt-1 text-xs leading-relaxed text-[#a1a1aa]">
            {buildMode === 'sandbox'
              ? 'Free build active: place any piece from any bag onto any open stud.'
              : step.instruction}
          </p>
        </div>

        {/* Parts Callout Box */}
        <div className="px-3.5 pb-2.5">
          <div className="charcoal-well p-2.5">
            <div className="flex items-center justify-between text-[11px] text-[#8c8f99] mb-2">
              <span>Parts Callout</span>
              {stepComplete && (
                <span className="inline-flex items-center gap-1 text-emerald-400 font-medium">
                  <Check className="w-3 h-3" /> Complete
                </span>
              )}
            </div>
            <div className="space-y-1.5 max-h-[154px] overflow-y-auto tray-scroll pr-0.5">
              {stepPartsSummary.map((item) => {
                const isSelected = activePieceKind === item.kind;
                return (
                  <button
                    key={item.kind}
                    type="button"
                    onClick={() => onPickPiece(item.kind)}
                    className={`w-full flex items-center gap-2.5 px-2 py-1.5 rounded-[4px] border text-left transition-all cursor-pointer ${
                      isSelected
                        ? 'white-tile'
                        : item.done
                          ? 'bg-emerald-950/35 border-emerald-500/25 text-[#9eb5a6]'
                          : 'charcoal-tile text-[#e4e4e7]'
                    }`}
                  >
                    <div className="w-8 h-8 shrink-0 flex items-center justify-center">
                      <BrickThumbnail kind={item.kind} size={32} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-medium truncate">
                        {item.required}× {item.def.shortName}
                      </div>
                      <div
                        className={`font-mono-nums text-[11px] ${
                          isSelected ? 'text-[#52525b]' : 'text-[#9ca3af]'
                        }`}
                      >
                        {item.placed}/{item.required} placed
                      </div>
                    </div>
                    {item.done && (
                      <Check
                        className={`w-3.5 h-3.5 shrink-0 ${
                          isSelected ? 'text-emerald-600' : 'text-emerald-400'
                        }`}
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Step Navigation */}
        <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 border-t border-[#0d0e11] bg-[#16171b]">
          <button
            type="button"
            onClick={() => onSelectStep(Math.max(0, currentStepIndex - 1))}
            disabled={currentStepIndex === 0}
            className="charcoal-tile flex-1 flex items-center justify-center gap-1 py-1.5 px-2.5 text-xs font-medium text-[#f4f4f5] disabled:opacity-35 disabled:pointer-events-none transition-all cursor-pointer whitespace-nowrap"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            <span>Previous</span>
          </button>
          <button
            type="button"
            onClick={() =>
              onSelectStep(Math.min(kit.steps.length - 1, currentStepIndex + 1))
            }
            disabled={currentStepIndex === kit.steps.length - 1}
            className="charcoal-tile flex-1 flex items-center justify-center gap-1 py-1.5 px-2.5 text-xs font-medium text-[#f4f4f5] disabled:opacity-35 disabled:pointer-events-none transition-all cursor-pointer whitespace-nowrap"
          >
            <span>Next Step</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </aside>
    </div>
  );
};
