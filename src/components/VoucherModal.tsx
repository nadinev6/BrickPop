import React from 'react';
import { KeyRound, Unlock, X } from 'lucide-react';
import { KIT_ORDER } from '../kit/inventory';
import { KitId } from '../kit/types';
import { CharcoalStudRow } from './CharcoalStudRow';

interface VoucherModalProps {
  open: boolean;
  onClose: () => void;
  onUnlockWithCode: (
    code: string
  ) => Promise<{ valid: boolean; kitId: KitId | null; alreadyUnlocked: boolean }>;
}

export const VoucherModal: React.FC<VoucherModalProps> = ({
  open,
  onClose,
  onUnlockWithCode,
}) => {
  const [code, setCode] = React.useState('');
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);
  const [submitting, setSubmitting] = React.useState(false);

  React.useEffect(() => {
    if (!open) {
      setCode('');
      setErrorMsg(null);
      setSubmitting(false);
    }
  }, [open]);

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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim() || submitting) return;
    setSubmitting(true);
    setErrorMsg(null);
    try {
      const result = await onUnlockWithCode(code);
      if (result.valid && result.kitId) {
        onClose();
      } else {
        setErrorMsg('Voucher code not recognized. Double-check the spelling and try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="voucher-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[400px] flex flex-col items-stretch"
        onClick={(e) => e.stopPropagation()}
      >
        <CharcoalStudRow count={9} align="center" />
        <div className="charcoal-brick overflow-hidden flex flex-col">
          {/* Header */}
          <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-[#0d0e11]">
            <div className="flex items-center gap-2 min-w-0">
              <KeyRound className="w-4 h-4 text-amber-400 shrink-0" />
              <h2
                id="voucher-modal-title"
                className="font-display text-sm font-semibold text-white truncate"
              >
                Enter Kit Voucher Code
              </h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close voucher code dialog"
              className="p-1.5 rounded text-[#a1a1aa] hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="p-4 space-y-3">
            <div className="charcoal-well p-3 space-y-2.5">
              <p className="text-xs leading-relaxed text-[#b4b6c0]">
                Enter a kit voucher code to unlock interactive step-by-step and sandbox building for that kit.
              </p>

              <div>
                <label
                  htmlFor="modal-voucher-input"
                  className="block text-[11px] font-medium text-[#d4d4d8] mb-1.5"
                >
                  Voucher Code
                </label>
                <input
                  id="modal-voucher-input"
                  type="text"
                  autoFocus
                  autoComplete="off"
                  spellCheck={false}
                  value={code}
                  onChange={(e) => {
                    setCode(e.target.value);
                    if (errorMsg) setErrorMsg(null);
                  }}
                  placeholder="Enter kit voucher code"
                  className="w-full px-3 py-2 rounded-[5px] bg-[#0e0f12] border border-[#343740] font-mono-nums text-xs text-white placeholder-[#6b7280] focus:outline-none focus:border-amber-400 transition-colors"
                />
              </div>

              {errorMsg && (
                <p role="alert" className="text-[11px] text-red-400 leading-snug">
                  {errorMsg}
                </p>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="charcoal-tile flex-1 py-2 px-3 text-xs font-medium text-[#d4d4d8] transition-all cursor-pointer whitespace-nowrap"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!code.trim() || submitting}
                className="flex-[1.4] flex items-center justify-center gap-1.5 py-2 px-4 rounded-[5px] bg-amber-500 border border-amber-300/75 text-[#141518] text-xs font-semibold hover:bg-amber-400 disabled:opacity-40 disabled:pointer-events-none transition-colors cursor-pointer whitespace-nowrap shadow-[0_2px_0_#92400e]"
              >
                <Unlock className="w-3.5 h-3.5" />
                <span>{submitting ? 'Checking…' : 'Unlock Kit'}</span>
              </button>
            </div>

            <div className="text-[11px] text-[#71717a] text-center">
              Supports all {KIT_ORDER.length} BrickPop display kits
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
