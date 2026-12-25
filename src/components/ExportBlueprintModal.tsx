import React from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  FileCode2,
  Package,
  X,
} from 'lucide-react';
import { KitDefinition } from '../kit/types';
import type { GeneratedKitBlueprint } from '../utils/blueprintExport';
import { CharcoalStudRow } from './CharcoalStudRow';

interface ExportBlueprintModalProps {
  open: boolean;
  onClose: () => void;
  kit: KitDefinition | null;
  onCaptureThumbnail: () => string | null;
}

export const ExportBlueprintModal: React.FC<ExportBlueprintModalProps> = ({
  open,
  onClose,
  kit,
  onCaptureThumbnail,
}) => {
  const [blueprint, setBlueprint] = React.useState<GeneratedKitBlueprint | null>(null);
  const [exportModule, setExportModule] = React.useState<
    typeof import('../utils/blueprintExport') | null
  >(null);
  const [partsExpanded, setPartsExpanded] = React.useState(true);
  const [downloadedFormat, setDownloadedFormat] = React.useState<'ldr' | 'io' | null>(null);
  const [exportingFormat, setExportingFormat] = React.useState<'ldr' | 'io' | null>(null);
  const [copiedParts, setCopiedParts] = React.useState(false);

  // Lazily load serializer and compute official final blueprint when modal opens
  React.useEffect(() => {
    if (!open || !kit) return;
    let cancelled = false;

    import('../utils/blueprintExport').then((mod) => {
      if (cancelled) return;
      setExportModule(mod);
      setBlueprint(mod.buildKitBlueprint(kit));
    });

    return () => {
      cancelled = true;
    };
  }, [open, kit]);

  // Reset transient feedback when closed or kit changes
  React.useEffect(() => {
    if (!open) {
      setDownloadedFormat(null);
      setExportingFormat(null);
      setCopiedParts(false);
    }
  }, [open, kit?.id]);

  // Close on Escape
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

  if (!open || !kit) return null;

  const handleDownloadLdr = () => {
    if (!blueprint || !exportModule || exportingFormat) return;
    setExportingFormat('ldr');
    try {
      const blob = exportModule.createLdrBlob(blueprint);
      exportModule.triggerBlobDownload(blob, `${blueprint.baseFileName}.ldr`);
      setDownloadedFormat('ldr');
      window.setTimeout(() => {
        setDownloadedFormat((cur) => (cur === 'ldr' ? null : cur));
      }, 2400);
    } finally {
      setExportingFormat(null);
    }
  };

  const handleDownloadStudioIo = () => {
    if (!blueprint || !exportModule || exportingFormat) return;
    setExportingFormat('io');
    try {
      const thumb = onCaptureThumbnail();
      const blob = exportModule.createStudioIoBlob(blueprint, thumb);
      exportModule.triggerBlobDownload(blob, `${blueprint.baseFileName}.io`);
      setDownloadedFormat('io');
      window.setTimeout(() => {
        setDownloadedFormat((cur) => (cur === 'io' ? null : cur));
      }, 2400);
    } finally {
      setExportingFormat(null);
    }
  };

  const handleCopyPartsList = async () => {
    if (!blueprint || !exportModule) return;
    const text = exportModule.formatPartsSummaryText(blueprint);
    try {
      await navigator.clipboard.writeText(text);
      setCopiedParts(true);
      window.setTimeout(() => setCopiedParts(false), 2000);
    } catch {
      // Fallback for restricted clipboard contexts
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopiedParts(true);
      window.setTimeout(() => setCopiedParts(false), 2000);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="export-blueprint-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[700px] max-h-[90vh] flex flex-col items-stretch"
        onClick={(e) => e.stopPropagation()}
      >
        <CharcoalStudRow count={11} align="center" />
        {/* Mostly opaque solid charcoal brick modal for high-contrast scanning */}
        <div className="charcoal-brick overflow-hidden flex flex-col max-h-[calc(90vh-14px)]">
          {/* Header */}
          <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-[#0d0e11]">
            <div className="min-w-0">
              <div className="flex items-center gap-2 min-w-0">
                <Download className="w-4 h-4 text-amber-400 shrink-0" />
                <h2
                  id="export-blueprint-title"
                  className="font-display text-sm font-semibold text-white truncate"
                >
                  Export Kit Blueprint
                </h2>
                <span className="text-white/20 hidden sm:inline" aria-hidden="true">
                  ·
                </span>
                <span className="text-xs text-[#d4d4d8] hidden sm:inline truncate">
                  {kit.name}
                </span>
              </div>
              <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-[#9ca3af] font-mono-nums">
                <span>{kit.totalPieces} bricks + 16×16 baseplate</span>
                <span aria-hidden="true">·</span>
                <span>{kit.steps.length} official build steps</span>
                {blueprint && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{blueprint.partsSummary.length} unique parts</span>
                  </>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close blueprint exporter"
              className="p-1.5 rounded text-[#a1a1aa] hover:text-white hover:bg-white/10 transition-colors cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Scrollable Body */}
          <div className="p-4 overflow-y-auto tray-scroll space-y-4">
            <p className="text-xs leading-relaxed text-[#a1a1aa]">
              Download the completed final build design of <span className="text-[#f4f4f5] font-medium">{kit.name}</span> with all {kit.steps.length} step markers and the 16×16 baseplate mapped to official LDraw part and color IDs.
            </p>

            {/* Two Format Download Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* BrickLink Studio (.io) */}
              <div className="charcoal-well p-3.5 flex flex-col justify-between gap-3">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <Package className="w-4 h-4 text-amber-400 shrink-0" />
                      <h3 className="font-display text-xs font-semibold text-white truncate">
                        BrickLink Studio (.io)
                      </h3>
                    </div>
                    <span className="font-mono-nums text-[11px] text-[#9ca3af] shrink-0">
                      Studio 2.0
                    </span>
                  </div>
                  <p className="mt-1.5 text-[11px] leading-relaxed text-[#a1a1aa]">
                    Packaged Studio archive containing the 12-step model, metadata, and a live 3D thumbnail ready for BrickLink Studio.
                  </p>
                  {blueprint && (
                    <div className="mt-2 font-mono-nums text-[11px] text-[#71717a] truncate">
                      {blueprint.baseFileName}.io
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={handleDownloadStudioIo}
                  disabled={!blueprint || exportingFormat !== null}
                  className="w-full flex items-center justify-center gap-2 py-2 px-4 rounded-[5px] bg-amber-500 border border-amber-300/75 text-[#141518] text-xs font-semibold hover:bg-amber-400 disabled:opacity-40 transition-colors cursor-pointer whitespace-nowrap shadow-[0_2px_0_#92400e]"
                >
                  {downloadedFormat === 'io' ? (
                    <>
                      <Check className="w-3.5 h-3.5 shrink-0" />
                      <span>Downloaded .io</span>
                    </>
                  ) : (
                    <>
                      <Download className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        {exportingFormat === 'io' ? 'Packaging…' : 'Download .io'}
                      </span>
                    </>
                  )}
                </button>
              </div>

              {/* LDraw (.ldr) */}
              <div className="charcoal-well p-3.5 flex flex-col justify-between gap-3">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <FileCode2 className="w-4 h-4 text-[#d4d4d8] shrink-0" />
                      <h3 className="font-display text-xs font-semibold text-white truncate">
                        LDraw Blueprint (.ldr)
                      </h3>
                    </div>
                    <span className="font-mono-nums text-[11px] text-[#9ca3af] shrink-0">
                      Open Standard
                    </span>
                  </div>
                  <p className="mt-1.5 text-[11px] leading-relaxed text-[#a1a1aa]">
                    Universal plain-text LDraw file with official part IDs and step markers. Opens directly in BrickLink Studio, LeoCAD, and LDCad.
                  </p>
                  {blueprint && (
                    <div className="mt-2 font-mono-nums text-[11px] text-[#71717a] truncate">
                      {blueprint.baseFileName}.ldr
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={handleDownloadLdr}
                  disabled={!blueprint || exportingFormat !== null}
                  className="charcoal-tile w-full flex items-center justify-center gap-2 py-2 px-4 text-xs font-semibold text-[#f4f4f5] disabled:opacity-40 transition-all cursor-pointer whitespace-nowrap"
                >
                  {downloadedFormat === 'ldr' ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                      <span className="text-emerald-300">Downloaded .ldr</span>
                    </>
                  ) : (
                    <>
                      <Download className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        {exportingFormat === 'ldr' ? 'Generating…' : 'Download .ldr'}
                      </span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Companion Parts List Summary (Collapsible, Solid High-Contrast Table) */}
            <div className="charcoal-well overflow-hidden">
              <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 border-b border-[#22242a]">
                <button
                  type="button"
                  onClick={() => setPartsExpanded((v) => !v)}
                  aria-expanded={partsExpanded}
                  className="flex items-center gap-2 text-left text-xs font-semibold text-[#f4f4f5] hover:text-white transition-colors cursor-pointer min-w-0"
                >
                  {partsExpanded ? (
                    <ChevronUp className="w-3.5 h-3.5 text-[#a1a1aa] shrink-0" />
                  ) : (
                    <ChevronDown className="w-3.5 h-3.5 text-[#a1a1aa] shrink-0" />
                  )}
                  <span className="truncate">Parts List Summary</span>
                  {blueprint && (
                    <span className="font-mono-nums text-[11px] font-normal text-[#9ca3af] shrink-0">
                      · {blueprint.totalPiecesWithBaseplate} total
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleCopyPartsList}
                  disabled={!blueprint}
                  className="charcoal-tile flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-medium text-[#e4e4e7] disabled:opacity-40 transition-all cursor-pointer whitespace-nowrap shrink-0"
                >
                  {copiedParts ? (
                    <>
                      <Check className="w-3 h-3 text-emerald-400" />
                      <span className="text-emerald-300">Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3 h-3 text-[#a1a1aa]" />
                      <span>Copy List</span>
                    </>
                  )}
                </button>
              </div>

              {partsExpanded && (
                <div className="max-h-[224px] overflow-y-auto tray-scroll">
                  {!blueprint ? (
                    <div className="px-3.5 py-6 text-center text-xs text-[#9ca3af]">
                      Preparing LDraw parts inventory…
                    </div>
                  ) : (
                    <table className="w-full text-left border-collapse">
                      <thead className="sticky top-0 bg-[#131417] border-b border-[#24262d] text-[11px] text-[#9ca3af]">
                        <tr>
                          <th className="py-2 pl-3.5 pr-2 font-medium">Part</th>
                          <th className="py-2 px-2 font-medium whitespace-nowrap">LDraw ID</th>
                          <th className="py-2 px-2 font-medium whitespace-nowrap">Color</th>
                          <th className="py-2 pl-2 pr-3.5 font-medium text-right whitespace-nowrap">
                            Qty
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#1e2026] text-xs">
                        {blueprint.partsSummary.map((item) => (
                          <tr
                            key={`${item.partId}-${item.colorCode}-${item.brickPopName}`}
                            className="hover:bg-white/[0.03] transition-colors"
                          >
                            <td className="py-1.5 pl-3.5 pr-2">
                              <div className="text-[#f4f4f5] font-medium leading-snug">
                                {item.brickPopName}
                              </div>
                              <div className="text-[11px] text-[#8c8f99] leading-tight">
                                {item.ldrawName}
                              </div>
                            </td>
                            <td className="py-1.5 px-2 font-mono-nums text-[11px] text-[#d4d4d8] whitespace-nowrap">
                              {item.partId}
                            </td>
                            <td className="py-1.5 px-2 whitespace-nowrap">
                              <div className="flex items-center gap-2">
                                <span
                                  className="w-3 h-3 rounded-[3px] border border-white/20 shrink-0"
                                  style={{
                                    backgroundColor: item.colorHex,
                                    opacity: item.isTranslucent ? 0.72 : 1,
                                  }}
                                  aria-hidden="true"
                                />
                                <span className="text-[11px] text-[#d4d4d8]">
                                  {item.colorName}
                                </span>
                                <span className="font-mono-nums text-[10px] text-[#71717a]">
                                  #{item.colorCode}
                                </span>
                              </div>
                            </td>
                            <td className="py-1.5 pl-2 pr-3.5 font-mono-nums text-xs font-semibold text-amber-300 text-right whitespace-nowrap">
                              {item.quantity}×
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              )}
            </div>

            <p className="text-[11px] text-[#8c8f99] leading-snug">
              Tip: In BrickLink Studio, you can open either the <span className="font-mono-nums text-[#d4d4d8]">.io</span> package directly or import the <span className="font-mono-nums text-[#d4d4d8]">.ldr</span> file via File → Open.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
