import React from 'react';
import { Camera, Download, FileCode2, RefreshCw, X } from 'lucide-react';
import { KitSummary } from '../kit/types';
import { CharcoalStudRow } from './CharcoalStudRow';

interface BoastingCardModalProps {
  open: boolean;
  onClose: () => void;
  kit: KitSummary;
  placedCount: number;
  snapshotDataUrl: string | null;
  onRetakeSnapshot: () => void;
  onOpenExportBlueprint?: () => void;
  builderName: string;
  onChangeBuilderName: (name: string) => void;
  caption: string;
  onChangeCaption: (caption: string) => void;
}

export const BoastingCardModal: React.FC<BoastingCardModalProps> = ({
  open,
  onClose,
  kit,
  placedCount,
  snapshotDataUrl,
  onRetakeSnapshot,
  onOpenExportBlueprint,
  builderName,
  onChangeBuilderName,
  caption,
  onChangeCaption,
}) => {
  const [cardDataUrl, setCardDataUrl] = React.useState<string | null>(null);
  const [isComposing, setIsComposing] = React.useState(false);

  React.useEffect(() => {
    if (!open || !snapshotDataUrl) return;
    let cancelled = false;
    setIsComposing(true);

    const timer = window.setTimeout(() => {
      import('../utils/boastingCard')
        .then(({ composeBoastingCard }) =>
          composeBoastingCard({
            snapshotDataUrl,
            kitId: kit.id,
            kitName: kit.name,
            placedCount,
            totalPieces: kit.totalPieces,
            builderName,
            caption,
          })
        )
        .then((url) => {
          if (!cancelled) {
            setCardDataUrl(url);
            setIsComposing(false);
          }
        })
        .catch(() => {
          if (!cancelled) {
            setCardDataUrl(snapshotDataUrl);
            setIsComposing(false);
          }
        });
    }, 60);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [open, snapshotDataUrl, kit.id, kit.name, kit.totalPieces, placedCount, builderName, caption]);

  React.useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const handleDownload = () => {
    const downloadUrl = cardDataUrl ?? snapshotDataUrl;
    if (!downloadUrl) return;

    const cleanName = (builderName.trim() || 'builder')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    const fileName = `brickpop-${kit.id}-${cleanName || 'card'}.png`;

    const link = document.createElement('a');
    link.href = downloadUrl;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="boasting-card-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[760px] max-h-[92vh] flex flex-col items-stretch"
        onClick={(e) => e.stopPropagation()}
      >
        <CharcoalStudRow count={12} align="center" />
        <div className="charcoal-brick overflow-hidden flex flex-col max-h-[calc(92vh-14px)]">
          {/* Header */}
          <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-[#0d0e11]">
            <div className="flex items-center gap-2.5 min-w-0">
              <Camera className="w-4 h-4 text-amber-400 shrink-0" />
              <h2
                id="boasting-card-title"
                className="font-display text-sm font-semibold text-white truncate"
              >
                BrickPop Build Certificate
              </h2>
              <span className="text-white/20 hidden sm:inline" aria-hidden="true">
                ·
              </span>
              <span className="text-xs text-[#a1a1aa] hidden sm:inline truncate">
                {kit.name}
              </span>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close card creator"
              className="p-1.5 rounded text-[#a1a1aa] hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Content Split */}
          <div className="p-4 overflow-y-auto tray-scroll grid grid-cols-1 md:grid-cols-[1.05fr_1fr] gap-4 items-start">
            {/* Left: Live Composited Keepsake Card Preview */}
            <div className="charcoal-well p-3 flex flex-col items-center">
              <div className="w-full max-w-[320px] aspect-[1200/1420] rounded-[10px] overflow-hidden bg-[#1e1f24] border border-[#2d3039] flex items-center justify-center relative">
                {cardDataUrl ? (
                  <img
                    src={cardDataUrl}
                    alt={`${kit.name} Boasting Card preview`}
                    className="w-full h-full object-contain"
                  />
                ) : (
                  <div className="text-xs text-[#71717a]">Capturing 3D scene…</div>
                )}
              </div>
              <div className="mt-2.5 w-full flex items-center justify-between gap-2 text-[11px] text-[#9ca3af]">
                <span>Live Boasting Card Preview</span>
                <span>{isComposing ? 'Updating…' : '1200 × 1420 px'}</span>
              </div>
            </div>

            {/* Right: Builder Personalization & Download Controls */}
            <div className="flex flex-col gap-3.5">
              <div className="charcoal-well p-3 space-y-3">
                <div>
                  <label
                    htmlFor="builder-name-input"
                    className="block text-xs font-medium text-[#e4e4e7] mb-1.5"
                  >
                    Builder Name
                  </label>
                  <input
                    id="builder-name-input"
                    type="text"
                    maxLength={40}
                    autoFocus
                    value={builderName}
                    onChange={(e) => onChangeBuilderName(e.target.value)}
                    placeholder="Enter your name"
                    className="w-full px-3 py-2 rounded-[5px] bg-[#0e0f12] border border-[#343740] text-sm text-white placeholder-[#6b7280] focus:outline-none focus:border-amber-400 transition-colors"
                  />
                </div>

                <div>
                  <label
                    htmlFor="builder-caption-input"
                    className="block text-xs font-medium text-[#e4e4e7] mb-1.5"
                  >
                    Custom Caption (Optional)
                  </label>
                  <textarea
                    id="builder-caption-input"
                    rows={2}
                    maxLength={90}
                    value={caption}
                    onChange={(e) => onChangeCaption(e.target.value)}
                    placeholder="e.g. Built brick by brick for the holidays!"
                    className="w-full px-3 py-2 rounded-[5px] bg-[#0e0f12] border border-[#343740] text-xs text-white placeholder-[#6b7280] resize-none focus:outline-none focus:border-amber-400 transition-colors"
                  />
                  <div className="mt-1 flex items-center justify-between text-[11px] text-[#71717a]">
                    <span>Shown below your name</span>
                    <span className="font-mono-nums">{caption.length}/90</span>
                  </div>
                </div>
              </div>

              {/* Build Stats Summary */}
              <div className="charcoal-well px-3 py-2.5 flex items-center justify-between text-xs">
                <div>
                  <div className="text-[#9ca3af] text-[11px]">Kit & Progress</div>
                  <div className="font-medium text-[#f4f4f5] mt-0.5">{kit.name}</div>
                </div>
                <div className="text-right">
                  <div className="text-[#9ca3af] text-[11px]">Bricks Placed</div>
                  <div className="font-mono-nums font-semibold text-amber-300 mt-0.5">
                    {placedCount}/{kit.totalPieces}
                  </div>
                </div>
              </div>

              {/* Actions */}
              <div className="flex flex-col gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleDownload}
                  disabled={!cardDataUrl && !snapshotDataUrl}
                  className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-[5px] bg-amber-500 border border-amber-300/75 text-[#141518] text-xs font-semibold hover:bg-amber-400 disabled:opacity-40 transition-colors cursor-pointer whitespace-nowrap shadow-[0_2px_0_#92400e]"
                >
                  <Download className="w-4 h-4" />
                  <span>Download PNG Card</span>
                </button>

                {onOpenExportBlueprint && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenExportBlueprint();
                    }}
                    className="charcoal-tile w-full flex items-center justify-center gap-2 py-2 px-3 text-xs font-semibold text-[#f4f4f5] transition-all cursor-pointer whitespace-nowrap"
                  >
                    <FileCode2 className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                    <span>Export Blueprint (.ldr / .io)</span>
                  </button>
                )}

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={onRetakeSnapshot}
                    className="charcoal-tile flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-medium text-[#e4e4e7] transition-all cursor-pointer whitespace-nowrap"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Refresh Snapshot</span>
                  </button>
                  <button
                    type="button"
                    onClick={onClose}
                    className="charcoal-tile flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-medium text-[#d4d4d8] transition-all cursor-pointer whitespace-nowrap"
                  >
                    <span>Done</span>
                  </button>
                </div>
              </div>

              <p className="text-[11px] text-[#8c8f99] leading-snug">
                Tip: Close this dialog anytime to orbit to a new 3D camera angle, then reopen to re-capture your shot.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
