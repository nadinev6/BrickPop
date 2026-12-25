import React from 'react';
import { getPieceDefinition } from '../kit/inventory';
import { PieceKind } from '../kit/types';

interface BrickThumbnailProps {
  kind: PieceKind;
  size?: number;
}

function adjustHex(hex: string, amount: number): string {
  const clean = hex.replace('#', '');
  const num = parseInt(clean, 16);
  const r = Math.min(255, Math.max(0, ((num >> 16) & 0xff) + amount));
  const g = Math.min(255, Math.max(0, ((num >> 8) & 0xff) + amount));
  const b = Math.min(255, Math.max(0, (num & 0xff) + amount));
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
}

export const BrickThumbnail: React.FC<BrickThumbnailProps> = ({ kind, size = 44 }) => {
  const def = getPieceDefinition(kind);
  const base = def.colorHex;
  const topColor = adjustHex(base, 26);
  const leftColor = base;
  const rightColor = adjustHex(base, -28);
  const studTop = adjustHex(base, 42);
  const stroke = 'rgba(0,0,0,0.38)';

  if (def.shape === 'star') {
    return (
      <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
        <defs>
          <linearGradient id={`starGrad-${kind}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#fff3a1" />
            <stop offset="55%" stopColor="#ffd633" />
            <stop offset="100%" stopColor="#d9970f" />
          </linearGradient>
        </defs>
        <rect x="20" y="34" width="8" height="8" rx="1.5" fill="#d9970f" stroke={stroke} strokeWidth="1" />
        <polygon
          points="24,4 29.2,15.5 41.8,16.8 32.4,25.2 35,37.6 24,31.2 13,37.6 15.6,25.2 6.2,16.8 18.8,15.5"
          fill={`url(#starGrad-${kind})`}
          stroke={stroke}
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
        <polygon
          points="24,10 27,17.5 34.5,18.4 28.8,23.6 30.4,31.2 24,27.2"
          fill="rgba(255,255,255,0.28)"
        />
      </svg>
    );
  }

  if (def.shape === 'flower' || def.shape === 'flower_crown') {
    const isCrown = def.shape === 'flower_crown';
    const isTrans = def.isTranslucent;
    const petalPoints = [0, 72, 144, 216, 288].map((deg) => {
      const rad = ((deg - 90) * Math.PI) / 180;
      const cx = 24 + Math.cos(rad) * 9.5;
      const cy = 24 + Math.sin(rad) * 9.5;
      return { deg, cx, cy };
    });
    return (
      <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
        <ellipse cx="24" cy="28" rx="6" ry="3.2" fill={rightColor} stroke={stroke} strokeWidth="0.9" />
        {petalPoints.map(({ deg, cx, cy }, idx) => (
          <g key={idx} transform={`rotate(${deg} ${cx} ${cy})`}>
            <path
              d={`M ${cx} ${cy + 5.5} C ${cx - 6.5} ${cy + 2}, ${cx - 6} ${cy - 7}, ${cx - 1.6} ${cy - 8.2} L ${cx} ${cy - 6.2} L ${cx + 1.6} ${cy - 8.2} C ${cx + 6} ${cy - 7}, ${cx + 6.5} ${cy + 2}, ${cx} ${cy + 5.5} Z`}
              fill={idx % 2 === 0 ? topColor : leftColor}
              fillOpacity={isTrans ? 0.84 : 1}
              stroke={stroke}
              strokeWidth="1"
              strokeLinejoin="round"
            />
          </g>
        ))}
        {isCrown &&
          [36, 108, 180, 252, 324].map((deg, idx) => {
            const rad = ((deg - 90) * Math.PI) / 180;
            const cx = 24 + Math.cos(rad) * 6.2;
            const cy = 23.5 + Math.sin(rad) * 6.2;
            return (
              <g key={`inner-${idx}`} transform={`rotate(${deg} ${cx} ${cy})`}>
                <path
                  d={`M ${cx} ${cy + 3.8} C ${cx - 4.5} ${cy + 1.4}, ${cx - 4.2} ${cy - 4.8}, ${cx - 1.1} ${cy - 5.8} L ${cx} ${cy - 4.3} L ${cx + 1.1} ${cy - 5.8} C ${cx + 4.2} ${cy - 4.8}, ${cx + 4.5} ${cy + 1.4}, ${cx} ${cy + 3.8} Z`}
                  fill={studTop}
                  stroke={stroke}
                  strokeWidth="0.9"
                  strokeLinejoin="round"
                />
              </g>
            );
          })}
        <circle
          cx="24"
          cy="24"
          r={isCrown ? 4.4 : 3.6}
          fill={isCrown ? '#e11d6b' : studTop}
          stroke={stroke}
          strokeWidth="0.95"
        />
        {isTrans && <circle cx="22.8" cy="22.8" r="1.4" fill="rgba(255,255,255,0.65)" />}
      </svg>
    );
  }

  if (def.shape === 'round_stud' || def.shape === 'round_plate') {
    const isTrans = def.isTranslucent;
    return (
      <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
        {/* Cylindrical base */}
        <path
          d="M12 24 C12 29, 36 29, 36 24 L36 33 C36 38, 12 38, 12 33 Z"
          fill={rightColor}
          stroke={stroke}
          strokeWidth="1.1"
        />
        <ellipse cx="24" cy="24" rx="12" ry="5.5" fill={topColor} stroke={stroke} strokeWidth="1.1" />
        {/* Top stud */}
        <path
          d="M17.5 16.5 C17.5 19.5, 30.5 19.5, 30.5 16.5 L30.5 22.5 C30.5 25.5, 17.5 25.5, 17.5 22.5 Z"
          fill={leftColor}
          stroke={stroke}
          strokeWidth="1"
        />
        <ellipse cx="24" cy="16.5" rx="6.5" ry="3" fill={studTop} stroke={stroke} strokeWidth="1" />
        {isTrans && (
          <ellipse cx="21" cy="15.8" rx="2.5" ry="1.1" fill="rgba(255,255,255,0.65)" />
        )}
      </svg>
    );
  }

  if (def.shape === 'pyramid_tip') {
    return (
      <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
        {/* Collar */}
        <polygon points="8,31 24,39 40,31 24,23" fill={leftColor} stroke={stroke} strokeWidth="1.1" />
        <polygon points="8,31 24,39 24,42 8,34" fill={leftColor} stroke={stroke} strokeWidth="1" />
        <polygon points="24,39 40,31 40,34 24,42" fill={rightColor} stroke={stroke} strokeWidth="1" />
        {/* Pyramid sides */}
        <polygon points="9,31 24,38.5 24,11" fill={topColor} stroke={stroke} strokeWidth="1.1" />
        <polygon points="39,31 24,38.5 24,11" fill={rightColor} stroke={stroke} strokeWidth="1.1" />
        {/* Top stud */}
        <ellipse cx="24" cy="10.5" rx="4.2" ry="2" fill={studTop} stroke={stroke} strokeWidth="1" />
      </svg>
    );
  }

  if (def.shape === 'slope') {
    const isNarrow = def.width === 1;
    if (isNarrow) {
      return (
        <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
          <polygon points="15,16 25,11 31,14 21,19" fill={topColor} stroke={stroke} strokeWidth="1" />
          <polygon points="21,19 31,14 38,28 28,33" fill={topColor} stroke={stroke} strokeWidth="1" />
          <polygon points="15,16 21,19 28,33 28,37 15,30" fill={leftColor} stroke={stroke} strokeWidth="1.1" />
          <polygon points="28,33 38,28 38,32 28,37" fill={rightColor} stroke={stroke} strokeWidth="1" />
          <ellipse cx="23" cy="14.5" rx="3.4" ry="1.6" fill={studTop} stroke={stroke} strokeWidth="0.9" />
        </svg>
      );
    }
    return (
      <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
        {/* Back top plateau */}
        <polygon points="9,19 23,12 31,16 17,23" fill={topColor} stroke={stroke} strokeWidth="1" />
        {/* Sloped ramp */}
        <polygon points="17,23 31,16 40,30 26,37" fill={adjustHex(base, 12)} stroke={stroke} strokeWidth="1.1" />
        {/* Left side */}
        <polygon points="9,19 17,23 26,37 26,40 9,31" fill={leftColor} stroke={stroke} strokeWidth="1.1" />
        {/* Front lip */}
        <polygon points="26,37 40,30 40,33 26,40" fill={rightColor} stroke={stroke} strokeWidth="1" />
        {/* Two studs */}
        <ellipse cx="17" cy="17.8" rx="3.2" ry="1.5" fill={studTop} stroke={stroke} strokeWidth="0.9" />
        <ellipse cx="23.5" cy="14.6" rx="3.2" ry="1.5" fill={studTop} stroke={stroke} strokeWidth="0.9" />
      </svg>
    );
  }

  if (def.shape === 'tile') {
    return (
      <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
        <polygon points="8,24 26,15 40,22 22,31" fill={topColor} stroke={stroke} strokeWidth="1.1" />
        <polygon points="8,24 22,31 22,36 8,29" fill={leftColor} stroke={stroke} strokeWidth="1.1" />
        <polygon points="22,31 40,22 40,27 22,36" fill={rightColor} stroke={stroke} strokeWidth="1.1" />
      </svg>
    );
  }

  if (def.shape === 'arch_portal') {
    return (
      <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
        {/* Back/top lintel */}
        <polygon points="5,18 24,9 43,18 24,27" fill={topColor} stroke={stroke} strokeWidth="1.1" />
        {/* Left & right stone piers with open archway */}
        <path
          d="M 5 18 L 24 27 L 24 41 L 19 38.5 L 19 30 C 19 26, 12 22.5, 12 26.5 L 12 35 L 5 31.5 Z"
          fill={leftColor}
          stroke={stroke}
          strokeWidth="1.1"
          strokeLinejoin="round"
        />
        <polygon points="24,27 43,18 43,31.5 24,41" fill={rightColor} stroke={stroke} strokeWidth="1.1" />
        {/* Recessed arch cavity */}
        <path
          d="M 11.5 34.5 L 11.5 26.5 C 11.5 22.5, 19.5 26, 19.5 30 L 19.5 38.5 Z"
          fill="#262930"
          stroke={stroke}
          strokeWidth="0.9"
        />
        <ellipse cx="18" cy="15.5" rx="2.3" ry="1.1" fill={studTop} stroke={stroke} strokeWidth="0.8" />
        <ellipse cx="24" cy="12.5" rx="2.3" ry="1.1" fill={studTop} stroke={stroke} strokeWidth="0.8" />
        <ellipse cx="30" cy="15.5" rx="2.3" ry="1.1" fill={studTop} stroke={stroke} strokeWidth="0.8" />
      </svg>
    );
  }

  if (def.shape === 'window_frame') {
    return (
      <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
        <polygon points="8,16 26,7 40,14 22,23" fill="#e2e8f0" stroke={stroke} strokeWidth="1" />
        <polygon points="8,16 22,23 22,39 8,32" fill="#f1f5f9" stroke={stroke} strokeWidth="1.1" />
        <polygon points="22,23 40,14 40,30 22,39" fill="#cbd5e1" stroke={stroke} strokeWidth="1.1" />
        {/* Glowing amber glass panes */}
        <polygon points="10.5,19 19.5,23.5 19.5,35.5 10.5,31" fill="#ffb732" fillOpacity="0.92" stroke={stroke} strokeWidth="0.9" />
        <line x1="15" y1="21.2" x2="15" y2="33.2" stroke="#f8fafc" strokeWidth="1.2" />
        <line x1="10.5" y1="25" x2="19.5" y2="29.5" stroke="#f8fafc" strokeWidth="1.2" />
        <ellipse cx="18" cy="13.8" rx="2.6" ry="1.2" fill="#f8fafc" stroke={stroke} strokeWidth="0.8" />
        <ellipse cx="28" cy="12.5" rx="2.6" ry="1.2" fill="#f8fafc" stroke={stroke} strokeWidth="0.8" />
      </svg>
    );
  }

  if (def.shape === 'sleigh_bells') {
    return (
      <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
        {/* Top gold bar */}
        <rect x="8" y="13" width="32" height="5" rx="2" fill={topColor} stroke={stroke} strokeWidth="1" />
        <ellipse cx="16" cy="12" rx="3.2" ry="1.4" fill={studTop} stroke={stroke} strokeWidth="0.85" />
        <ellipse cx="32" cy="12" rx="3.2" ry="1.4" fill={studTop} stroke={stroke} strokeWidth="0.85" />
        {/* Twin gold bells */}
        <path
          d="M 11 18 C 11 18, 9 28, 7 32 L 23 32 C 21 28, 19 18, 19 18 Z"
          fill={leftColor}
          stroke={stroke}
          strokeWidth="1.1"
          strokeLinejoin="round"
        />
        <circle cx="15" cy="33.5" r="2.2" fill={rightColor} stroke={stroke} strokeWidth="0.8" />
        <path
          d="M 29 18 C 29 18, 27 28, 25 32 L 41 32 C 39 28, 37 18, 37 18 Z"
          fill={topColor}
          stroke={stroke}
          strokeWidth="1.1"
          strokeLinejoin="round"
        />
        <circle cx="33" cy="33.5" r="2.2" fill={rightColor} stroke={stroke} strokeWidth="0.8" />
      </svg>
    );
  }

  if (def.shape === 'lantern') {
    return (
      <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
        {/* Hanging loop & cap */}
        <circle cx="24" cy="9" r="3" fill="none" stroke="#27272a" strokeWidth="2" />
        <polygon points="15,15 24,11 33,15 31,17 17,17" fill="#27272a" stroke={stroke} strokeWidth="1" />
        {/* Amber glass housing */}
        <polygon points="16,17 32,17 30,34 18,34" fill="#ffb732" fillOpacity="0.9" stroke="#27272a" strokeWidth="1.2" />
        <line x1="24" y1="17" x2="24" y2="34" stroke="#27272a" strokeWidth="1.1" />
        <circle cx="24" cy="25.5" r="3.4" fill="#fff7cc" fillOpacity="0.85" />
        {/* Base */}
        <rect x="16" y="34" width="16" height="4.5" rx="1.5" fill="#27272a" stroke={stroke} strokeWidth="1" />
      </svg>
    );
  }

  if (def.shape === 'holly_wreath') {
    return (
      <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
        <circle cx="24" cy="24" r="14" fill="none" stroke={leftColor} strokeWidth="7" />
        <circle cx="24" cy="24" r="17.5" fill="none" stroke={stroke} strokeWidth="1" />
        <circle cx="24" cy="24" r="10.5" fill="none" stroke={stroke} strokeWidth="1" />
        {[0, 60, 120, 180, 240, 300].map((deg) => {
          const rad = (deg * Math.PI) / 180;
          const bx = 24 + Math.cos(rad) * 14;
          const by = 24 + Math.sin(rad) * 14;
          return (
            <circle key={deg} cx={bx} cy={by} r="2.6" fill="#dc2626" stroke={stroke} strokeWidth="0.7" />
          );
        })}
        <circle cx="24" cy="11" r="2.8" fill="#ef4444" stroke={stroke} strokeWidth="0.8" />
      </svg>
    );
  }

  if (def.shape === 'snowman') {
    return (
      <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
        {/* Bottom & middle snowballs */}
        <circle cx="24" cy="34" r="9" fill="#f8fafc" stroke={stroke} strokeWidth="1.1" />
        <circle cx="24" cy="23" r="6.8" fill="#ffffff" stroke={stroke} strokeWidth="1.1" />
        {/* Festive red scarf */}
        <rect x="17.5" y="27.2" width="13" height="3.2" rx="1.5" fill="#dc2626" stroke={stroke} strokeWidth="0.8" />
        {/* Eyes & carrot nose */}
        <circle cx="21.8" cy="21.5" r="1" fill="#18181b" />
        <circle cx="26.2" cy="21.5" r="1" fill="#18181b" />
        <polygon points="24,23 30,24.2 24,25.2" fill="#f97316" stroke={stroke} strokeWidth="0.6" />
        {/* Top hat */}
        <rect x="16" y="15.5" width="16" height="2.6" rx="1" fill="#18181b" stroke={stroke} strokeWidth="0.8" />
        <rect x="19" y="8" width="10" height="7.8" rx="1" fill="#27272a" stroke={stroke} strokeWidth="0.9" />
      </svg>
    );
  }

  if (def.shape === 'snow_flake_bough') {
    return (
      <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
        {[0, 60, 120, 180, 240, 300].map((deg) => (
          <g key={deg} transform={`rotate(${deg} 24 24)`}>
            <line x1="24" y1="24" x2="24" y2="7" stroke="#e2e8f0" strokeWidth="3.2" strokeLinecap="round" />
            <line x1="24" y1="24" x2="24" y2="7" stroke="#f8fafc" strokeWidth="1.8" strokeLinecap="round" />
            <circle cx="24" cy="7.5" r="2.2" fill="#ffffff" stroke={stroke} strokeWidth="0.7" />
          </g>
        ))}
        <circle cx="24" cy="24" r="4.2" fill="#f8fafc" stroke={stroke} strokeWidth="1" />
      </svg>
    );
  }

  if (def.shape === 'mailbox') {
    return (
      <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
        {/* Post */}
        <rect x="21" y="25" width="6" height="17" rx="1" fill="#27272a" stroke={stroke} strokeWidth="1" />
        {/* Crimson rounded mailbox body */}
        <path
          d="M 11 26 L 11 16 C 11 10.5, 22 10.5, 22 16 L 35 16 C 37 16, 38 18, 38 20 L 38 26 Z"
          fill={leftColor}
          stroke={stroke}
          strokeWidth="1.1"
          strokeLinejoin="round"
        />
        <rect x="11" y="18" width="11" height="8" rx="1" fill="#18181b" stroke={stroke} strokeWidth="0.8" />
        {/* White letter flag */}
        <line x1="31" y1="21" x2="31" y2="11" stroke="#f8fafc" strokeWidth="2.2" strokeLinecap="round" />
        <rect x="31" y="10.5" width="5" height="3.2" fill="#f8fafc" stroke={stroke} strokeWidth="0.6" />
      </svg>
    );
  }

  // Standard bricks & plates: 1x2, 2x2, 2x3, 2x4
  const isPlate = def.heightPlates === 1;
  if (def.width === 2 && def.depth === 1) {
    const topY = isPlate ? 24 : 20;
    const h = isPlate ? 5 : 12;
    return (
      <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
        <polygon points={`10,${topY} 26,${topY - 8} 38,${topY - 2} 22,${topY + 6}`} fill={topColor} stroke={stroke} strokeWidth="1.1" />
        <polygon points={`10,${topY} 22,${topY + 6} 22,${topY + 6 + h} 10,${topY + h}`} fill={leftColor} stroke={stroke} strokeWidth="1.1" />
        <polygon points={`22,${topY + 6} 38,${topY - 2} 38,${topY - 2 + h} 22,${topY + 6 + h}`} fill={rightColor} stroke={stroke} strokeWidth="1.1" />
        <ellipse cx="19.5" cy={topY + 0.5} rx="3" ry="1.45" fill={studTop} stroke={stroke} strokeWidth="0.9" />
        <ellipse cx="28" cy={topY - 3.8} rx="3" ry="1.45" fill={studTop} stroke={stroke} strokeWidth="0.9" />
        {def.isTranslucent && (
          <polygon
            points={`25,${topY + 6.5} 35,${topY + 1.5} 35,${topY + 1.5 + Math.max(2.5, h * 0.5)} 25,${topY + 6.5 + Math.max(2.5, h * 0.5)}`}
            fill="rgba(255,255,255,0.4)"
          />
        )}
      </svg>
    );
  }

  if (def.width === 2 && def.depth === 2) {
    const topY = isPlate ? 24 : 19;
    const h = isPlate ? 5 : 14;
    return (
      <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
        <polygon points={`10,${topY} 24,${topY - 7} 38,${topY} 24,${topY + 7}`} fill={topColor} stroke={stroke} strokeWidth="1.1" />
        <polygon points={`10,${topY} 24,${topY + 7} 24,${topY + 7 + h} 10,${topY + h}`} fill={leftColor} stroke={stroke} strokeWidth="1.1" />
        <polygon points={`24,${topY + 7} 38,${topY} 38,${topY + h} 24,${topY + 7 + h}`} fill={rightColor} stroke={stroke} strokeWidth="1.1" />
        {[
          [24, topY - 3.8],
          [17.2, topY - 0.4],
          [30.8, topY - 0.4],
          [24, topY + 3],
        ].map(([cx, cy], idx) => (
          <g key={idx}>
            <ellipse cx={cx} cy={cy} rx="3.1" ry="1.5" fill={studTop} stroke={stroke} strokeWidth="0.9" />
          </g>
        ))}
        {def.isTranslucent && (
          <polygon
            points={`26,${topY + 8} 35,${topY + 3.5} 35,${topY + 3.5 + Math.max(2.5, h * 0.48)} 26,${topY + 8 + Math.max(2.5, h * 0.48)}`}
            fill="rgba(255,255,255,0.38)"
          />
        )}
      </svg>
    );
  }

  if (def.width === 3) {
    const dy = isPlate ? 4 : 0;
    const h = isPlate ? 5 : 12;
    return (
      <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
        <polygon points={`7,${21 + dy} 25,${12 + dy} 41,${20 + dy} 23,${29 + dy}`} fill={topColor} stroke={stroke} strokeWidth="1.1" />
        <polygon points={`7,${21 + dy} 23,${29 + dy} 23,${29 + dy + h} 7,${21 + dy + h}`} fill={leftColor} stroke={stroke} strokeWidth="1.1" />
        <polygon points={`23,${29 + dy} 41,${20 + dy} 41,${20 + dy + h} 23,${29 + dy + h}`} fill={rightColor} stroke={stroke} strokeWidth="1.1" />
        {[
          [15, 19.5 + dy],
          [21, 16.5 + dy],
          [27, 13.5 + dy],
          [21, 22.8 + dy],
          [27, 19.8 + dy],
          [33, 16.8 + dy],
        ].map(([cx, cy], idx) => (
          <ellipse key={idx} cx={cx} cy={cy} rx="2.6" ry="1.3" fill={studTop} stroke={stroke} strokeWidth="0.85" />
        ))}
      </svg>
    );
  }

  // 2x4 brick or plate
  const dy4 = isPlate ? 3.5 : 0;
  const h4 = isPlate ? 4.5 : 10.5;
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
      <polygon points={`5,${23 + dy4} 26,${12 + dy4} 43,${20.5 + dy4} 22,${31.5 + dy4}`} fill={topColor} stroke={stroke} strokeWidth="1.1" />
      <polygon points={`5,${23 + dy4} 22,${31.5 + dy4} 22,${31.5 + dy4 + h4} 5,${23 + dy4 + h4}`} fill={leftColor} stroke={stroke} strokeWidth="1.1" />
      <polygon points={`22,${31.5 + dy4} 43,${20.5 + dy4} 43,${20.5 + dy4 + h4} 22,${31.5 + dy4 + h4}`} fill={rightColor} stroke={stroke} strokeWidth="1.1" />
      {[
        [12, 21.5 + dy4],
        [17.5, 18.7 + dy4],
        [23, 15.9 + dy4],
        [28.5, 13.1 + dy4],
        [18, 24.8 + dy4],
        [23.5, 22 + dy4],
        [29, 19.2 + dy4],
        [34.5, 16.4 + dy4],
      ].map(([cx, cy], idx) => (
        <ellipse key={idx} cx={cx} cy={cy} rx="2.3" ry="1.15" fill={studTop} stroke={stroke} strokeWidth="0.8" />
      ))}
    </svg>
  );
};

export const FinalTreeIllustration: React.FC<{ className?: string }> = ({
  className = 'w-14 h-14',
}) => {
  const s = 'rgba(0,0,0,0.42)';
  return (
    <svg viewBox="0 0 96 104" className={className} aria-hidden="true">
      {/* Green Baseplate */}
      <polygon points="10,84 48,66 86,84 48,98" fill="#2b823f" stroke={s} strokeWidth="1.2" />
      <polygon points="10,84 48,98 48,101 10,87" fill="#206530" stroke={s} strokeWidth="1" />
      <polygon points="48,98 86,84 86,87 48,101" fill="#174c23" stroke={s} strokeWidth="1" />

      {/* Red Tree Skirt Tiles & Gold Corner Studs */}
      <polygon points="26,84 37,79 44,82.5 33,87.5" fill="#c92323" stroke={s} strokeWidth="0.9" />
      <polygon points="52,82.5 59,79 70,84 59,89" fill="#c92323" stroke={s} strokeWidth="0.9" />
      <ellipse cx="48" cy="88" rx="3" ry="1.5" fill="#e6b847" stroke={s} strokeWidth="0.8" />
      <ellipse cx="29" cy="80" rx="2.8" ry="1.4" fill="#e6b847" stroke={s} strokeWidth="0.8" />
      <ellipse cx="67" cy="80" rx="2.8" ry="1.4" fill="#e6b847" stroke={s} strokeWidth="0.8" />

      {/* Brown Trunk & Root Flares */}
      <polygon points="42,68 48,65 54,68 54,82 48,85 42,82" fill="#6b4423" stroke={s} strokeWidth="1" />
      <polygon points="36,79 42,74 42,82 34,84" fill="#7c522d" stroke={s} strokeWidth="0.9" />
      <polygon points="60,79 54,74 54,82 62,84" fill="#523318" stroke={s} strokeWidth="0.9" />

      {/* Tier 1: Lower Dark Green Boughs (2x4s + Slopes) */}
      <polygon points="18,67 48,54 78,67 48,78" fill="#155430" stroke={s} strokeWidth="1.1" />
      <polygon points="18,67 48,78 48,82 18,71" fill="#134a2a" stroke={s} strokeWidth="1" />
      <polygon points="48,78 78,67 78,71 48,82" fill="#0d381f" stroke={s} strokeWidth="1" />
      <polygon points="22,60 48,49 74,60 48,70" fill="#1b673b" stroke={s} strokeWidth="1" />

      {/* Tier 2: Middle Green Foliage (2x3s + Slopes) */}
      <polygon points="24,52 48,42 72,52 48,62" fill="#1e7a43" stroke={s} strokeWidth="1.1" />
      <polygon points="24,52 48,62 48,66 24,56" fill="#196839" stroke={s} strokeWidth="1" />
      <polygon points="48,62 72,52 72,56 48,66" fill="#13522c" stroke={s} strokeWidth="1" />
      <polygon points="29,44 48,36 67,44 48,52" fill="#238c4d" stroke={s} strokeWidth="1" />

      {/* Tier 3: Upper Bright Green Slopes + 1x2 Crown + Pyramid Tip */}
      <polygon points="33,36 48,29 63,36 48,43" fill="#3ba644" stroke={s} strokeWidth="1.1" />
      <polygon points="38,29 48,23 58,29 48,34" fill="#46bd50" stroke={s} strokeWidth="1" />
      <polygon points="42,24 48,15 54,24 48,27" fill="#52cf5c" stroke={s} strokeWidth="1" />

      {/* Translucent Ornaments (Red, Gold, Blue) & White Snow Plates */}
      <circle cx="24" cy="65" r="2.6" fill="#e62e3d" stroke={s} strokeWidth="0.7" />
      <circle cx="72" cy="65" r="2.6" fill="#f5b82e" stroke={s} strokeWidth="0.7" />
      <circle cx="48" cy="70" r="2.6" fill="#2596f3" stroke={s} strokeWidth="0.7" />
      <circle cx="33" cy="51" r="2.4" fill="#f5b82e" stroke={s} strokeWidth="0.7" />
      <circle cx="62" cy="51" r="2.4" fill="#2596f3" stroke={s} strokeWidth="0.7" />
      <circle cx="40" cy="36" r="2.2" fill="#e62e3d" stroke={s} strokeWidth="0.7" />
      <circle cx="56" cy="36" r="2.2" fill="#f5b82e" stroke={s} strokeWidth="0.7" />
      {/* Snow accents */}
      <ellipse cx="30" cy="61" rx="2.5" ry="1.3" fill="#f4f6f8" stroke={s} strokeWidth="0.6" />
      <ellipse cx="66" cy="60" rx="2.5" ry="1.3" fill="#f4f6f8" stroke={s} strokeWidth="0.6" />
      <ellipse cx="48" cy="46" rx="2.4" ry="1.2" fill="#f4f6f8" stroke={s} strokeWidth="0.6" />

      {/* Translucent Yellow 5-Pointed Star Topper */}
      <polygon
        points="48,2 50.8,8.1 57.4,8.8 52.5,13.2 53.8,19.7 48,16.4 42.2,19.7 43.5,13.2 38.6,8.8 45.2,8.1"
        fill="#ffd633"
        stroke="#8a5e00"
        strokeWidth="1"
        strokeLinejoin="round"
      />
      <polygon
        points="48,5 49.5,8.8 53.5,9.3 50.5,12 51.3,16 48,14"
        fill="rgba(255,255,255,0.4)"
      />
    </svg>
  );
};

export const SakuraTreeIllustration: React.FC<{ className?: string }> = ({
  className = 'w-14 h-14',
}) => {
  const s = 'rgba(0,0,0,0.42)';
  return (
    <svg viewBox="0 0 96 104" className={className} aria-hidden="true">
      {/* Mossy Green Baseplate */}
      <polygon points="10,84 48,66 86,84 48,98" fill="#2b823f" stroke={s} strokeWidth="1.2" />
      <polygon points="10,84 48,98 48,101 10,87" fill="#206530" stroke={s} strokeWidth="1" />
      <polygon points="48,98 86,84 86,87 48,101" fill="#174c23" stroke={s} strokeWidth="1" />

      {/* Scattered Garden Path Coral Tiles, Gold Lantern Studs & Fallen Petals */}
      <polygon points="24,84 34,79.5 40,82.5 30,87" fill="#df5582" stroke={s} strokeWidth="0.8" />
      <polygon points="56,82.5 66,78 73,81.5 63,86" fill="#df5582" stroke={s} strokeWidth="0.8" />
      <ellipse cx="44" cy="90" rx="2.8" ry="1.4" fill="#e6b847" stroke={s} strokeWidth="0.8" />
      <ellipse cx="64" cy="87" rx="2.6" ry="1.3" fill="#e6b847" stroke={s} strokeWidth="0.8" />
      <ellipse cx="33" cy="90" rx="2.3" ry="1.1" fill="#fff3f7" stroke={s} strokeWidth="0.7" />
      <ellipse cx="70" cy="85" rx="2.2" ry="1.1" fill="#fff3f7" stroke={s} strokeWidth="0.7" />

      {/* Gnarled Dark Bark Roots & S-Curved Trunk */}
      <polygon points="36,80 43,75 45,82 35,84" fill="#5e443e" stroke={s} strokeWidth="0.9" />
      <polygon points="58,82 52,75 54,83 62,85" fill="#3a2824" stroke={s} strokeWidth="0.9" />
      {/* S-curved trunk segments */}
      <polygon points="43,73 49,70 54,73 54,83 48,86 43,83" fill="#4f3833" stroke={s} strokeWidth="1" />
      <polygon points="39,62 45,59 50,62 50,74 44,76 39,73" fill="#5a403a" stroke={s} strokeWidth="1" />
      <polygon points="43,51 49,48 54,51 54,63 48,65 43,62" fill="#4f3833" stroke={s} strokeWidth="1" />

      {/* Visible Forking Bark Limbs */}
      <polygon points="29,52 44,47 46,54 31,58" fill="#452f2b" stroke={s} strokeWidth="1" />
      <polygon points="50,48 65,44 67,50 52,55" fill="#3f2b27" stroke={s} strokeWidth="1" />

      {/* Sweeping Left Overhanging Sakura Blossom Cloud */}
      <polygon points="8,53 26,43 44,49 27,59" fill="#d75b8c" stroke={s} strokeWidth="1.1" />
      <polygon points="8,53 27,59 27,63 8,57" fill="#b43e6c" stroke={s} strokeWidth="1" />
      <polygon points="27,59 44,49 44,53 27,63" fill="#912d54" stroke={s} strokeWidth="1" />
      <polygon points="12,45 29,37 45,44 28,52" fill="#eb7ca6" stroke={s} strokeWidth="1" />

      {/* Sweeping Right Overhanging Sakura Blossom Cloud */}
      <polygon points="52,47 71,38 88,46 69,55" fill="#d75b8c" stroke={s} strokeWidth="1.1" />
      <polygon points="52,47 69,55 69,59 52,51" fill="#b43e6c" stroke={s} strokeWidth="1" />
      <polygon points="69,55 88,46 88,50 69,59" fill="#912d54" stroke={s} strokeWidth="1" />
      <polygon points="55,40 72,32 85,39 68,47" fill="#f190b5" stroke={s} strokeWidth="1" />

      {/* Center Billowing Middle & Upper Blossom Canopy */}
      <polygon points="28,39 48,29 68,38 48,48" fill="#eb7ca6" stroke={s} strokeWidth="1.1" />
      <polygon points="28,39 48,48 48,52 28,43" fill="#d86993" stroke={s} strokeWidth="1" />
      <polygon points="48,48 68,38 68,42 48,52" fill="#b95078" stroke={s} strokeWidth="1" />

      {/* Upper Pale Sakura Crown & Peak */}
      <polygon points="32,31 48,23 64,31 48,38" fill="#f7b6cf" stroke={s} strokeWidth="1.1" />
      <polygon points="38,25 48,19 58,25 48,30" fill="#fbd0e0" stroke={s} strokeWidth="1" />
      <polygon points="43,21 48,14 53,21 48,24" fill="#fde3ed" stroke={s} strokeWidth="1" />

      {/* Glowing Ruby, Gold, & Jade Lantern Ornaments + Blush Petals */}
      <circle cx="16" cy="51" r="2.5" fill="#ff477e" stroke={s} strokeWidth="0.7" />
      <circle cx="80" cy="44" r="2.5" fill="#f5b82e" stroke={s} strokeWidth="0.7" />
      <circle cx="34" cy="48" r="2.4" fill="#5cd6c8" stroke={s} strokeWidth="0.7" />
      <circle cx="62" cy="46" r="2.4" fill="#ff477e" stroke={s} strokeWidth="0.7" />
      <circle cx="37" cy="31" r="2.2" fill="#f5b82e" stroke={s} strokeWidth="0.7" />
      <circle cx="59" cy="31" r="2.2" fill="#5cd6c8" stroke={s} strokeWidth="0.7" />
      {/* Branch Blush Petal Plates */}
      <ellipse cx="24" cy="43" rx="2.4" ry="1.2" fill="#fff3f7" stroke={s} strokeWidth="0.6" />
      <ellipse cx="72" cy="37" rx="2.4" ry="1.2" fill="#fff3f7" stroke={s} strokeWidth="0.6" />
      <ellipse cx="48" cy="34" rx="2.3" ry="1.2" fill="#fff3f7" stroke={s} strokeWidth="0.6" />

      {/* Translucent Gold 5-Pointed Star Topper */}
      <polygon
        points="48,2 50.8,8.1 57.4,8.8 52.5,13.2 53.8,19.7 48,16.4 42.2,19.7 43.5,13.2 38.6,8.8 45.2,8.1"
        fill="#ffd633"
        stroke="#8a5e00"
        strokeWidth="1"
        strokeLinejoin="round"
      />
      <polygon
        points="48,5 49.5,8.8 53.5,9.3 50.5,12 51.3,16 48,14"
        fill="rgba(255,255,255,0.4)"
      />
    </svg>
  );
};

export const GingerbreadHouseIllustration: React.FC<{ className?: string }> = ({
  className = 'w-14 h-14',
}) => {
  const s = 'rgba(0,0,0,0.42)';
  return (
    <svg viewBox="0 0 96 104" className={className} aria-hidden="true">
      {/* Green Baseplate */}
      <polygon points="10,84 48,66 86,84 48,98" fill="#2b823f" stroke={s} strokeWidth="1.2" />
      <polygon points="10,84 48,98 48,101 10,87" fill="#206530" stroke={s} strokeWidth="1" />
      <polygon points="48,98 86,84 86,87 48,101" fill="#174c23" stroke={s} strokeWidth="1" />

      {/* Frosted Walkway Tiles & Peppermint/Gumdrop Posts */}
      <polygon points="33,85 41,81 48,84.5 40,88.5" fill="#faf7f2" stroke={s} strokeWidth="0.8" />
      <polygon points="27,89 35,85 42,88.5 34,92.5" fill="#faf7f2" stroke={s} strokeWidth="0.8" />
      <circle cx="29" cy="85" r="2.2" fill="#d92638" stroke={s} strokeWidth="0.7" />
      <circle cx="29" cy="82.5" r="1.8" fill="#ff4f8b" stroke={s} strokeWidth="0.6" />
      <circle cx="43" cy="89" r="2.2" fill="#d92638" stroke={s} strokeWidth="0.7" />
      <circle cx="43" cy="86.5" r="1.8" fill="#4ec994" stroke={s} strokeWidth="0.6" />

      {/* Dark Cocoa Foundation */}
      <polygon points="22,69 48,82 48,87 22,74" fill="#54311e" stroke={s} strokeWidth="1" />
      <polygon points="48,82 74,69 74,74 48,87" fill="#3f2314" stroke={s} strokeWidth="1" />

      {/* Gingerbread Walls (Front-Left Gable Face + Right Side Wall) */}
      <polygon points="22,52 35,34 48,59 48,82 22,69" fill="#b86f38" stroke={s} strokeWidth="1.1" />
      <polygon points="48,59 74,46 74,69 48,82" fill="#9a5929" stroke={s} strokeWidth="1.1" />

      {/* Recessed Chocolate Door & Icing Lintel */}
      <polygon points="31,63 39,67 39,77 31,73" fill="#54311e" stroke={s} strokeWidth="0.9" />
      <polygon points="28,58 42,65 42,68 28,61" fill="#faf7f2" stroke={s} strokeWidth="0.8" />

      {/* Glowing Amber Sugar-Glass Windows */}
      <polygon points="24,57 28,59 28,65 24,63" fill="#ffb732" stroke={s} strokeWidth="0.8" />
      <polygon points="41,65 45,67 45,73 41,71" fill="#ffb732" stroke={s} strokeWidth="0.8" />
      <polygon points="57,60 65,56 65,63 57,67" fill="#ffb732" stroke={s} strokeWidth="0.8" />
      {/* Attic Window */}
      <polygon points="33,44 37,46 37,52 33,50" fill="#ffb732" stroke={s} strokeWidth="0.8" />

      {/* Cocoa Chimney & Icing Smoke Puffs */}
      <polygon points="59,25 65,22 65,37 59,40" fill="#54311e" stroke={s} strokeWidth="0.9" />
      <polygon points="65,22 71,25 71,40 65,37" fill="#3f2314" stroke={s} strokeWidth="0.9" />
      <polygon points="59,25 65,22 71,25 65,28" fill="#6b4028" stroke={s} strokeWidth="0.8" />
      <circle cx="65" cy="21" r="2.2" fill="#faf7f2" stroke={s} strokeWidth="0.7" />
      <circle cx="68" cy="17.5" r="1.9" fill="#faf7f2" stroke={s} strokeWidth="0.7" />

      {/* Snowy Royal Icing Pitched Roof */}
      {/* Right roof slope */}
      <polygon points="35,28 63,15 78,45 48,59" fill="#f3efe8" stroke={s} strokeWidth="1.1" />
      {/* Left roof eave overhang */}
      <polygon points="18,52 35,28 48,59 45,61 35,34 21,54" fill="#faf7f2" stroke={s} strokeWidth="1" />
      {/* Roof ridge candy gumdrops */}
      <circle cx="48" cy="24" r="2.2" fill="#ff4f8b" stroke={s} strokeWidth="0.7" />
      <circle cx="53" cy="22" r="2.1" fill="#4ec994" stroke={s} strokeWidth="0.7" />

      {/* Translucent Sugar 5-Pointed Star Topper */}
      <polygon
        points="35,4 37.3,9.3 43,9.9 38.8,13.6 39.9,19.1 35,16.2 30.1,19.1 31.2,13.6 27,9.9 32.7,9.3"
        fill="#ffd633"
        stroke="#8a5e00"
        strokeWidth="1"
        strokeLinejoin="round"
      />
      <polygon
        points="35,6.8 36.2,9.9 39.5,10.3 37,12.5 37.7,15.8 35,14.1"
        fill="rgba(255,255,255,0.4)"
      />
    </svg>
  );
};

export const SuperEvergreenIllustration: React.FC<{ className?: string }> = ({
  className = 'w-14 h-14',
}) => {
  const s = 'rgba(0,0,0,0.42)';
  return (
    <svg viewBox="0 0 96 108" className={className} aria-hidden="true">
      {/* Green Baseplate */}
      <polygon points="8,88 48,69 88,88 48,103" fill="#2b823f" stroke={s} strokeWidth="1.2" />
      <polygon points="8,88 48,103 48,106 8,91" fill="#206530" stroke={s} strokeWidth="1" />
      <polygon points="48,103 88,88 88,91 48,106" fill="#174c23" stroke={s} strokeWidth="1" />

      {/* Crimson Octagonal Skirt & Gold Studs */}
      <polygon points="24,87 48,76 72,87 48,97" fill="#c92323" stroke={s} strokeWidth="0.9" />
      <ellipse cx="48" cy="94" rx="2.6" ry="1.3" fill="#e6b847" stroke={s} strokeWidth="0.7" />
      <ellipse cx="32" cy="87" rx="2.3" ry="1.15" fill="#e6b847" stroke={s} strokeWidth="0.7" />
      <ellipse cx="64" cy="87" rx="2.3" ry="1.15" fill="#e6b847" stroke={s} strokeWidth="0.7" />

      {/* Corner Wrapped Gifts (Blue & Red with Translucent Gold Ribbon Plates) */}
      <polygon points="15,85 21,82 27,85 21,88" fill="#f5b82e" fillOpacity="0.9" stroke={s} strokeWidth="0.8" />
      <polygon points="15,85 21,88 21,93 15,90" fill="#1d4ed8" stroke={s} strokeWidth="0.8" />
      <polygon points="21,88 27,85 27,90 21,93" fill="#1e40af" stroke={s} strokeWidth="0.8" />
      <circle cx="21" cy="83.5" r="1.6" fill="#e6b847" stroke={s} strokeWidth="0.6" />

      <polygon points="69,85 75,82 81,85 75,88" fill="#f5b82e" fillOpacity="0.9" stroke={s} strokeWidth="0.8" />
      <polygon points="69,85 75,88 75,93 69,90" fill="#c92323" stroke={s} strokeWidth="0.8" />
      <polygon points="75,88 81,85 81,90 75,93" fill="#991b1b" stroke={s} strokeWidth="0.8" />
      <circle cx="75" cy="83.5" r="1.6" fill="#e6b847" stroke={s} strokeWidth="0.6" />

      {/* Brown Trunk */}
      <polygon points="43,72 48,69.5 53,72 53,85 48,87.5 43,85" fill="#6b4423" stroke={s} strokeWidth="0.9" />

      {/* Tier 1: Wide Deep Pine Lower Boughs + Translucent Emerald & Amber Windows */}
      <polygon points="12,72 48,58 84,72 48,85" fill="#0e4023" stroke={s} strokeWidth="1.1" />
      <polygon points="12,72 48,85 48,88 12,75" fill="#0b351d" stroke={s} strokeWidth="1" />
      <polygon points="48,85 84,72 84,75 48,88" fill="#072614" stroke={s} strokeWidth="1" />
      {/* Glowing Translucent Emerald & Amber Brick Accents in Tier 1 */}
      <polygon points="31,74 37,71.5 37,75.5 31,78" fill="#10b981" fillOpacity="0.85" stroke={s} strokeWidth="0.6" />
      <polygon points="59,71.5 65,74 65,78 59,75.5" fill="#ffb732" fillOpacity="0.9" stroke={s} strokeWidth="0.6" />

      {/* Frost-Ice & Emerald Crystal Seam 1 */}
      <polygon points="16,67 48,54 80,67 48,79" fill="#7dd3fc" fillOpacity="0.72" stroke="#0284c7" strokeWidth="0.8" />

      {/* Tier 2: Dark Green Mid Boughs + Frost-Ice Wing Slopes */}
      <polygon points="18,61 48,48 78,61 48,73" fill="#155430" stroke={s} strokeWidth="1.1" />
      <polygon points="18,61 48,73 48,76 18,64" fill="#114627" stroke={s} strokeWidth="1" />
      <polygon points="48,73 78,61 78,64 48,76" fill="#0c361e" stroke={s} strokeWidth="1" />
      <polygon points="19,60 27,57 29,63 21,65" fill="#7dd3fc" fillOpacity="0.85" stroke="#0284c7" strokeWidth="0.6" />
      <polygon points="69,57 77,60 75,65 67,63" fill="#7dd3fc" fillOpacity="0.85" stroke="#0284c7" strokeWidth="0.6" />

      {/* Tier 3: Forest Green Foliage + Emerald Window Facets + Ice Crystal Seam 2 */}
      <polygon points="24,50 48,39 72,50 48,60" fill="#1e7a43" stroke={s} strokeWidth="1.1" />
      <polygon points="24,50 48,60 48,63 24,53" fill="#186537" stroke={s} strokeWidth="1" />
      <polygon points="48,60 72,50 72,53 48,63" fill="#13502b" stroke={s} strokeWidth="1" />
      <polygon points="44,54 48,52 52,54 52,58 48,60 44,58" fill="#10b981" fillOpacity="0.88" stroke="#047857" strokeWidth="0.7" />
      <polygon points="28,45 48,36 68,45 48,54" fill="#7dd3fc" fillOpacity="0.7" stroke="#0284c7" strokeWidth="0.75" />

      {/* Tier 4: Bright Evergreen Crown + Alternating Crystal Ice Slopes */}
      <polygon points="31,38 48,29 65,38 48,46" fill="#2e9348" stroke={s} strokeWidth="1" />
      <polygon points="36,30 48,23 60,30 48,37" fill="#3ba644" stroke={s} strokeWidth="1" />
      <polygon points="43,27 48,24 53,27 51,32 45,32" fill="#7dd3fc" fillOpacity="0.85" stroke="#0284c7" strokeWidth="0.65" />
      <polygon points="41,23 48,15 55,23 48,27" fill="#4ec758" stroke={s} strokeWidth="1" />

      {/* Ornaments & Snow Accents */}
      <circle cx="20" cy="69" r="2.2" fill="#e62e3d" stroke={s} strokeWidth="0.6" />
      <circle cx="48" cy="76" r="2.2" fill="#f5b82e" stroke={s} strokeWidth="0.6" />
      <circle cx="76" cy="69" r="2.2" fill="#2596f3" stroke={s} strokeWidth="0.6" />
      <circle cx="29" cy="58" r="2.1" fill="#f5b82e" stroke={s} strokeWidth="0.6" />
      <circle cx="67" cy="58" r="2.1" fill="#e62e3d" stroke={s} strokeWidth="0.6" />
      <circle cx="38" cy="46" r="2" fill="#2596f3" stroke={s} strokeWidth="0.6" />
      <circle cx="58" cy="46" r="2" fill="#f5b82e" stroke={s} strokeWidth="0.6" />
      <circle cx="43" cy="34" r="1.8" fill="#e62e3d" stroke={s} strokeWidth="0.6" />
      <circle cx="54" cy="34" r="1.8" fill="#2596f3" stroke={s} strokeWidth="0.6" />
      <ellipse cx="34" cy="67" rx="2.2" ry="1.1" fill="#f4f6f8" stroke={s} strokeWidth="0.5" />
      <ellipse cx="62" cy="66" rx="2.2" ry="1.1" fill="#f4f6f8" stroke={s} strokeWidth="0.5" />
      <ellipse cx="48" cy="48" rx="2.1" ry="1" fill="#f4f6f8" stroke={s} strokeWidth="0.5" />

      {/* Translucent Yellow 5-Pointed Star Topper */}
      <polygon
        points="48,2 50.6,7.8 56.9,8.4 52.2,12.6 53.5,18.8 48,15.6 42.5,18.8 43.8,12.6 39.1,8.4 45.4,7.8"
        fill="#ffd633"
        stroke="#8a5e00"
        strokeWidth="1"
        strokeLinejoin="round"
      />
      <polygon
        points="48,4.8 49.4,8.4 53.1,8.9 50.3,11.4 51,15.1 48,13.2"
        fill="rgba(255,255,255,0.4)"
      />
    </svg>
  );
};

export const SuperSakuraIllustration: React.FC<{ className?: string }> = ({
  className = 'w-14 h-14',
}) => {
  const s = 'rgba(0,0,0,0.42)';
  const drawFlower = (cx: number, cy: number, r: number, fill: string, center = '#e11d6b') => (
    <g key={`${cx}-${cy}`}>
      {[0, 72, 144, 216, 288].map((deg) => {
        const rad = ((deg - 90) * Math.PI) / 180;
        const px = cx + Math.cos(rad) * r;
        const py = cy + Math.sin(rad) * r;
        return (
          <circle
            key={deg}
            cx={px}
            cy={py}
            r={r * 0.62}
            fill={fill}
            stroke="rgba(60,20,38,0.35)"
            strokeWidth="0.45"
          />
        );
      })}
      <circle cx={cx} cy={cy} r={r * 0.45} fill={center} />
    </g>
  );

  return (
    <svg viewBox="0 0 96 108" className={className} aria-hidden="true">
      {/* Sleek Low-Profile 10x8 Dark-Wood Bonsai Stand */}
      <polygon points="22,95 27,93.5 27,99.5 22,98" fill="#3a2114" stroke={s} strokeWidth="0.85" />
      <polygon points="74,95 69,93.5 69,99.5 74,98" fill="#2c180e" stroke={s} strokeWidth="0.85" />
      <polygon points="45,100 48,98.5 51,100 51,104 48,105 45,104" fill="#2c180e" stroke={s} strokeWidth="0.85" />
      <polygon points="18,91 48,79 78,91 48,101" fill="#52311f" stroke={s} strokeWidth="1" />
      <polygon points="18,91 48,101 48,103.5 18,93.5" fill="#422617" stroke={s} strokeWidth="0.9" />
      <polygon points="48,101 78,91 78,93.5 48,103.5" fill="#311b0f" stroke={s} strokeWidth="0.9" />

      {/* Compact 8x6 Charcoal-Black Bonsai Pot */}
      <polygon points="26,84 48,75 70,84 48,93" fill="#2b2e36" stroke={s} strokeWidth="1" />
      <polygon points="26,84 48,93 48,98 26,89" fill="#1c1e24" stroke={s} strokeWidth="0.95" />
      <polygon points="48,93 70,84 70,89 48,98" fill="#111318" stroke={s} strokeWidth="0.95" />

      {/* Soil Core & River Pebbles */}
      <polygon points="30,83.5 48,76.5 66,83.5 48,90.5" fill="#6b4423" stroke={s} strokeWidth="0.75" />
      <circle cx="35" cy="84" r="1.4" fill="#c29b61" stroke={s} strokeWidth="0.45" />
      <circle cx="40" cy="87" r="1.5" fill="#84cc16" stroke={s} strokeWidth="0.45" />
      <circle cx="56" cy="87" r="1.5" fill="#c29b61" stroke={s} strokeWidth="0.45" />
      <circle cx="61" cy="83.5" r="1.4" fill="#84cc16" stroke={s} strokeWidth="0.45" />

      {/* Gnarled 360° Roots & Slender S-Curved Trunk */}
      <polygon points="37,84 44,78 48,84 38,87" fill="#4f3833" stroke={s} strokeWidth="0.85" />
      <polygon points="52,85 48,78 55,79 58,85" fill="#3a2824" stroke={s} strokeWidth="0.85" />
      <polygon points="43,80 47,66 53,67 49,81" fill="#5a403a" stroke={s} strokeWidth="0.95" />
      <polygon points="47,67 51,52 57,53 53,68" fill="#4f3833" stroke={s} strokeWidth="0.95" />
      <polygon points="50,53 46,37 52,36 56,52" fill="#452f2b" stroke={s} strokeWidth="0.95" />
      <polygon points="47,38 48,25 53,25 52,38" fill="#4f3833" stroke={s} strokeWidth="0.9" />

      {/* Spreading 360° Dark-Bark Boughs with Generous Open Sky Gaps */}
      <path d="M 48 66 Q 31 64 11 58 L 12 55 Q 32 60 49 62 Z" fill="#4f3833" stroke={s} strokeWidth="0.85" />
      <path d="M 54 57 Q 69 54 85 48 L 84 45 Q 68 50 53 53 Z" fill="#452f2b" stroke={s} strokeWidth="0.85" />
      <path d="M 49 46 Q 30 42 12 37 L 14 34 Q 32 39 50 42 Z" fill="#4f3833" stroke={s} strokeWidth="0.85" />
      <path d="M 53 41 Q 69 37 84 32 L 82 29 Q 67 34 52 38 Z" fill="#3f2b27" stroke={s} strokeWidth="0.85" />
      <path d="M 49 30 Q 37 26 28 22 L 30 20 Q 39 23 50 27 Z" fill="#452f2b" stroke={s} strokeWidth="0.8" />

      {/* Separated Airy Blossom Pads */}
      <ellipse cx="16" cy="54" rx="11.5" ry="4.4" fill="#eb7ca6" stroke={s} strokeWidth="0.85" />
      <ellipse cx="79" cy="45" rx="11" ry="4.2" fill="#eb7ca6" stroke={s} strokeWidth="0.85" />
      <ellipse cx="17" cy="33" rx="11" ry="4.3" fill="#f7b6cf" stroke={s} strokeWidth="0.85" />
      <ellipse cx="78" cy="29" rx="11.5" ry="4.4" fill="#f7b6cf" stroke={s} strokeWidth="0.85" />
      <ellipse cx="32" cy="21" rx="10" ry="3.8" fill="#fbd0e0" stroke={s} strokeWidth="0.85" />
      <ellipse cx="51" cy="18" rx="13.5" ry="5.2" fill="#fbd0e0" stroke={s} strokeWidth="0.9" />

      {/* Spring-Lime Buds Along Outer Bark Forks */}
      <circle cx="29" cy="60" r="2.1" fill="#84cc16" stroke={s} strokeWidth="0.65" />
      <circle cx="68" cy="50" r="2.1" fill="#84cc16" stroke={s} strokeWidth="0.65" />
      <circle cx="31" cy="39" r="2" fill="#84cc16" stroke={s} strokeWidth="0.65" />
      <circle cx="65" cy="35" r="2" fill="#84cc16" stroke={s} strokeWidth="0.65" />

      {/* Sculpted 5-Petal White-Blush & Soft-Pink Blossoms on Each Separate Cloud */}
      {drawFlower(10, 53, 2.9, '#fff5f8')}
      {drawFlower(17, 51, 3.1, '#fbcfe8')}
      {drawFlower(24, 53, 2.8, '#fff5f8')}

      {drawFlower(73, 44, 2.8, '#fff5f8')}
      {drawFlower(80, 42, 3.0, '#fbcfe8')}
      {drawFlower(86, 44, 2.7, '#fff5f8')}

      {drawFlower(11, 32, 2.9, '#fff5f8')}
      {drawFlower(18, 30, 3.1, '#fbcfe8')}
      {drawFlower(24, 32, 2.8, '#fff5f8')}

      {drawFlower(72, 28, 2.9, '#fff5f8')}
      {drawFlower(79, 26, 3.1, '#fbcfe8')}
      {drawFlower(85, 28, 2.8, '#fff5f8')}

      {drawFlower(28, 20, 2.8, '#fff5f8')}
      {drawFlower(35, 19, 2.9, '#fbcfe8')}

      {drawFlower(44, 17, 3.0, '#fbcfe8')}
      {drawFlower(51, 13, 3.5, '#fff5f8', '#be185d')}
      {drawFlower(59, 17, 3.0, '#fff5f8')}
    </svg>
  );
};

export const WinterCottageIllustration: React.FC<{ className?: string }> = ({
  className = 'w-14 h-14',
}) => {
  const s = 'rgba(0,0,0,0.42)';
  return (
    <svg viewBox="0 0 96 108" className={className} aria-hidden="true">
      {/* Green Baseplate + Snowy Yard Foundation */}
      <polygon points="6,86 48,66 90,86 48,103" fill="#2b823f" stroke={s} strokeWidth="1.2" />
      <polygon points="6,86 48,103 48,106 6,89" fill="#206530" stroke={s} strokeWidth="1" />
      <polygon points="48,103 90,86 90,89 48,106" fill="#174c23" stroke={s} strokeWidth="1" />

      {/* Snowy Ground Drifts & Cobblestone Path */}
      <polygon points="10,85 48,68 86,85 48,99" fill="#f4f6f8" stroke={s} strokeWidth="0.9" />
      <ellipse cx="48" cy="89" rx="4.5" ry="2" fill="#9ea4ae" stroke={s} strokeWidth="0.6" />
      <ellipse cx="42" cy="94" rx="4" ry="1.8" fill="#9ea4ae" stroke={s} strokeWidth="0.6" />

      {/* Left Slate Stone Chimney */}
      <polygon points="26,24 33,20 33,58 26,61" fill="#343842" stroke={s} strokeWidth="1" />
      <polygon points="33,20 39,23 39,61 33,58" fill="#252830" stroke={s} strokeWidth="1" />
      <polygon points="25,21 33,17 40,21 33,25" fill="#f4f6f8" stroke={s} strokeWidth="0.9" />

      {/* Frosted Snowflake Tree (Left Back) & Mini Green Christmas Tree (Left Front) */}
      <line x1="18" y1="68" x2="18" y2="44" stroke="#6b4423" strokeWidth="2.4" />
      <circle cx="15" cy="46" r="4.5" fill="#ffffff" stroke={s} strokeWidth="0.7" />
      <circle cx="21" cy="42" r="4" fill="#ffffff" stroke={s} strokeWidth="0.7" />
      <polygon points="8,79 16,66 24,79" fill="#1e7a43" stroke={s} strokeWidth="0.9" />
      <polygon points="10,71 16,60 22,71" fill="#3ba644" stroke={s} strokeWidth="0.9" />
      <circle cx="16" cy="58" r="2" fill="#ffd633" stroke={s} strokeWidth="0.6" />

      {/* Sky-Blue Cottage Body + Stone Foundation */}
      <polygon points="32,62 48,70 48,80 32,72" fill="#686e78" stroke={s} strokeWidth="0.9" />
      <polygon points="48,70 78,56 78,68 48,80" fill="#515660" stroke={s} strokeWidth="0.9" />
      <polygon points="32,45 48,54 48,72 32,62" fill="#5ca4d6" stroke={s} strokeWidth="1" />
      <polygon points="48,54 78,40 78,58 48,72" fill="#468bbd" stroke={s} strokeWidth="1" />

      {/* Vaulted Stone Porch Arch & Glowing Amber Windows */}
      <path d="M 43 76 L 43 63 C 43 59, 53 62, 53 66 L 53 79 Z" fill="#54311e" stroke="#686e78" strokeWidth="2" />
      <polygon points="35,53 40,56 40,62 35,59" fill="#ffb732" stroke="#1b365d" strokeWidth="0.8" />
      <polygon points="62,55 71,50 71,58 62,63" fill="#ffb732" stroke="#1b365d" strokeWidth="0.8" />

      {/* Steep Snowy Main Gable & Side Roofs */}
      <polygon points="28,45 48,22 60,49 48,54" fill="#f4f6f8" stroke="#1b365d" strokeWidth="1.1" />
      <polygon points="48,22 67,14 82,42 60,49" fill="#e8edf2" stroke="#1b365d" strokeWidth="1.1" />
      <polygon points="43,39 50,26 57,41" fill="#5ca4d6" stroke="#1b365d" strokeWidth="1" />
      {/* Green Holly Garland & Twin Gold Sleigh Bells */}
      <path d="M 44 37 L 50 28 L 56 38" fill="none" stroke="#155430" strokeWidth="2.4" strokeLinecap="round" />
      <circle cx="48" cy="46" r="1.7" fill="#e6b847" stroke={s} strokeWidth="0.6" />
      <circle cx="51.5" cy="46" r="1.7" fill="#e6b847" stroke={s} strokeWidth="0.6" />

      {/* Front Yard Picket Fence, Lantern, Mailbox & Snowman */}
      <rect x="26" y="82" width="12" height="5" fill="#6b4423" stroke={s} strokeWidth="0.7" />
      <rect x="57" y="82" width="12" height="5" fill="#6b4423" stroke={s} strokeWidth="0.7" />
      <rect x="55" y="78" width="4" height="4" rx="1" fill="#c92323" stroke={s} strokeWidth="0.6" />
      <circle cx="76" cy="77" r="3" fill="#ffffff" stroke={s} strokeWidth="0.7" />
      <circle cx="76" cy="72.5" r="2.2" fill="#ffffff" stroke={s} strokeWidth="0.7" />
      <rect x="74" y="68.5" width="4" height="2.4" fill="#18181b" />
    </svg>
  );
};





