import { getRotatedDimensions } from '../kit/gridLogic';
import { getPieceDefinition, GRID_SIZE } from '../kit/inventory';
import { KitDefinition, MaterialVariant, PieceDefinition } from '../kit/types';
import { buildZipArchive, ZipEntryInput } from './studioZip';

const STUD_LDU = 20;
const PLATE_LDU = 8;
const STUDIO_IO_PASSWORD = 'soho0909';

export interface LDrawColorSpec {
  code: number;
  name: string;
  hex: string;
  isTranslucent?: boolean;
}

/**
 * Official LDConfig.ldr color codes for every BrickPop MaterialVariant.
 */
export const MATERIAL_TO_LDRAW_COLOR: Record<MaterialVariant, LDrawColorSpec> = {
  // Classic Christmas Tree
  abs_brown: { code: 308, name: 'Dark Brown', hex: '#4B2E1E' },
  abs_reddish_brown: { code: 70, name: 'Reddish Brown', hex: '#7C4327' },
  abs_red: { code: 4, name: 'Red', hex: '#C91A09' },
  abs_pine_deep: { code: 288, name: 'Dark Green', hex: '#184632' },
  abs_dark_green: { code: 288, name: 'Dark Green', hex: '#1B5E20' },
  abs_green: { code: 2, name: 'Green', hex: '#237841' },
  abs_bright_green: { code: 10, name: 'Bright Green', hex: '#4B9F4A' },
  abs_white: { code: 15, name: 'White', hex: '#F4F4F4' },
  abs_royal_blue: { code: 1, name: 'Blue', hex: '#0055BF' },
  metal_gold: { code: 297, name: 'Pearl Gold', hex: '#AA7F2E' },
  trans_red: { code: 36, name: 'Trans-Red', hex: '#C91A09', isTranslucent: true },
  trans_gold: { code: 46, name: 'Trans-Yellow', hex: '#F5CD2F', isTranslucent: true },
  trans_blue: { code: 33, name: 'Trans-Dark Blue', hex: '#0020A0', isTranslucent: true },
  trans_yellow_star: { code: 46, name: 'Trans-Yellow', hex: '#F5CD2F', isTranslucent: true },
  trans_emerald: { code: 34, name: 'Trans-Green', hex: '#237841', isTranslucent: true },
  trans_frost_ice: { code: 43, name: 'Trans-Medium Blue', hex: '#AEEFEC', isTranslucent: true },

  // Sakura Tree & Sakura Bonsai
  abs_bark: { code: 308, name: 'Dark Brown', hex: '#5A3A28' },
  abs_coral: { code: 353, name: 'Vibrant Coral', hex: '#FF698F' },
  abs_deep_sakura: { code: 5, name: 'Dark Pink', hex: '#C870A0' },
  abs_sakura: { code: 222, name: 'Bright Pink', hex: '#E4ADC8' },
  abs_pale_sakura: { code: 29, name: 'Light Pink', hex: '#F8C8DC' },
  abs_petal_white: { code: 15, name: 'White', hex: '#FFF5F8' },
  trans_sakura_pink: { code: 37, name: 'Trans-Dark Pink', hex: '#DF6695', isTranslucent: true },
  trans_jade: { code: 35, name: 'Trans-Bright Green', hex: '#56E646', isTranslucent: true },
  abs_black_pot: { code: 0, name: 'Black', hex: '#1B2A34' },
  abs_spring_lime: { code: 27, name: 'Lime', hex: '#A5CA18' },
  abs_pebble_tan: { code: 19, name: 'Tan', hex: '#E4CD9E' },

  // Gingerbread House
  abs_gingerbread: { code: 84, name: 'Medium Dark Flesh', hex: '#CC702A' },
  abs_dark_cocoa: { code: 308, name: 'Dark Brown', hex: '#352100' },
  abs_icing_white: { code: 15, name: 'White', hex: '#FFFFFF' },
  abs_peppermint_red: { code: 4, name: 'Red', hex: '#C91A09' },
  abs_mint_green: { code: 323, name: 'Light Aqua', hex: '#ADC3C0' },
  trans_amber_glow: { code: 57, name: 'Trans-Neon Orange', hex: '#FF800D', isTranslucent: true },
  trans_berry_candy: { code: 37, name: 'Trans-Dark Pink', hex: '#DF6695', isTranslucent: true },

  // Winter Village Cottage
  abs_cottage_blue: { code: 102, name: 'Medium Blue', hex: '#5A93DB' },
  abs_navy_trim: { code: 272, name: 'Dark Blue', hex: '#0D325B' },
  abs_stone_gray: { code: 71, name: 'Light Bluish Gray', hex: '#A0A5A9' },
  abs_dark_stone: { code: 72, name: 'Dark Bluish Gray', hex: '#6C6E68' },
  abs_cobble_gray: { code: 71, name: 'Light Bluish Gray', hex: '#9BA19D' },
};

const BASEPLATE_SPEC = {
  partId: '3867',
  partFile: '3867.dat',
  ldrawName: 'Baseplate 16 x 16',
  brickPopName: '16×16 Baseplate',
  colorCode: 10,
  colorName: 'Bright Green',
  colorHex: '#4B9F4A',
};

interface ResolvedLDrawPart {
  partId: string;
  partFile: string;
  ldrawName: string;
  /** Physical height of the official LDraw part in plate units (1 plate = 8 LDU) */
  ldrawHeightPlates: number;
  /** Extra 90° Y-axis turns to align LDraw part's local axes to BrickPop's rot=0 */
  extraQuarterTurns: 0 | 1 | 2 | 3;
}

/**
 * Maps every BrickPop PieceDefinition shape & dimension to an official LDraw .dat part.
 *
 * Official LDraw standard orientation notes:
 * - Standard rectangular bricks/plates/tiles (e.g. 3001.dat 2x4, 3002.dat 2x3, 3004.dat 1x2)
 *   have their LONGER dimension along X and SHORTER dimension along Z.
 * - Standard slopes (3039.dat 2x2, 3040b.dat 1x2, 15068.dat 2x2x2/3) have their tall
 *   back wall at +Z_ldraw and slope downward toward -Z_ldraw, which matches BrickPop's
 *   rot=0 slope under the right-handed (X, -Y, -Z) coordinate transform.
 */
export function resolveLDrawPart(def: PieceDefinition): ResolvedLDrawPart {
  const { shape, width, depth, heightPlates } = def;
  const minDim = Math.min(width, depth);
  const maxDim = Math.max(width, depth);
  const needsLongAxisSwap: 0 | 1 = width < depth ? 1 : 0;

  switch (shape) {
    case 'brick': {
      // 1-plate thin elements -> official LDraw Plates
      if (heightPlates === 1) {
        if (minDim === 1 && maxDim === 1) {
          return { partId: '3024', partFile: '3024.dat', ldrawName: 'Plate 1 x 1', ldrawHeightPlates: 1, extraQuarterTurns: 0 };
        }
        if (minDim === 1 && maxDim === 2) {
          return { partId: '3023', partFile: '3023.dat', ldrawName: 'Plate 1 x 2', ldrawHeightPlates: 1, extraQuarterTurns: needsLongAxisSwap };
        }
        if (minDim === 2 && maxDim === 2) {
          return { partId: '3022', partFile: '3022.dat', ldrawName: 'Plate 2 x 2', ldrawHeightPlates: 1, extraQuarterTurns: 0 };
        }
        if (minDim === 2 && maxDim === 3) {
          return { partId: '3021', partFile: '3021.dat', ldrawName: 'Plate 2 x 3', ldrawHeightPlates: 1, extraQuarterTurns: needsLongAxisSwap };
        }
        return { partId: '3020', partFile: '3020.dat', ldrawName: 'Plate 2 x 4', ldrawHeightPlates: 1, extraQuarterTurns: needsLongAxisSwap };
      }

      // 2-plate compact 1x1 block (gift / birdhouse) -> Brick 1x1x2/3 (86996)
      if (heightPlates === 2 && minDim === 1 && maxDim === 1) {
        return { partId: '86996', partFile: '86996.dat', ldrawName: 'Brick 1 x 1 x 2/3', ldrawHeightPlates: 2, extraQuarterTurns: 0 };
      }

      // Full 3-plate Bricks
      if (minDim === 1 && maxDim === 1) {
        return { partId: '3005', partFile: '3005.dat', ldrawName: 'Brick 1 x 1', ldrawHeightPlates: 3, extraQuarterTurns: 0 };
      }
      if (minDim === 1 && maxDim === 2) {
        return { partId: '3004', partFile: '3004.dat', ldrawName: 'Brick 1 x 2', ldrawHeightPlates: 3, extraQuarterTurns: needsLongAxisSwap };
      }
      if (minDim === 2 && maxDim === 2) {
        return { partId: '3003', partFile: '3003.dat', ldrawName: 'Brick 2 x 2', ldrawHeightPlates: 3, extraQuarterTurns: 0 };
      }
      if (minDim === 2 && maxDim === 3) {
        return { partId: '3002', partFile: '3002.dat', ldrawName: 'Brick 2 x 3', ldrawHeightPlates: 3, extraQuarterTurns: needsLongAxisSwap };
      }
      return { partId: '3001', partFile: '3001.dat', ldrawName: 'Brick 2 x 4', ldrawHeightPlates: 3, extraQuarterTurns: needsLongAxisSwap };
    }

    case 'tile': {
      if (minDim === 1 && maxDim === 1) {
        return { partId: '3070b', partFile: '3070b.dat', ldrawName: 'Tile 1 x 1 with Groove', ldrawHeightPlates: 1, extraQuarterTurns: 0 };
      }
      if (minDim === 1 && maxDim === 2) {
        return { partId: '3069b', partFile: '3069b.dat', ldrawName: 'Tile 1 x 2 with Groove', ldrawHeightPlates: 1, extraQuarterTurns: needsLongAxisSwap };
      }
      return { partId: '3068b', partFile: '3068b.dat', ldrawName: 'Tile 2 x 2 with Groove', ldrawHeightPlates: 1, extraQuarterTurns: 0 };
    }

    case 'slope': {
      // 2x2 low curved slope (2 plates tall — Sakura Bonsai blossom pads)
      if (width === 2 && depth === 2 && heightPlates === 2) {
        return { partId: '15068', partFile: '15068.dat', ldrawName: 'Slope Brick Curved 2 x 2 x 2/3', ldrawHeightPlates: 2, extraQuarterTurns: 0 };
      }
      // 2x2 standard 45° slope (3 plates tall)
      if (width === 2 && depth === 2) {
        return { partId: '3039', partFile: '3039.dat', ldrawName: 'Slope Brick 45 2 x 2', ldrawHeightPlates: 3, extraQuarterTurns: 0 };
      }
      // 1x2 low snow slope (1 plate nominal -> 1x2x2/3 curved slope fits cleanly atop chimney)
      if (heightPlates === 1) {
        return { partId: '11477', partFile: '11477.dat', ldrawName: 'Slope Brick Curved 2 x 1 x 2/3', ldrawHeightPlates: 2, extraQuarterTurns: 0 };
      }
      // 1x2 standard 45° slope (3 plates tall; 3040b is 1 along X, 2 along Z)
      return { partId: '3040b', partFile: '3040b.dat', ldrawName: 'Slope Brick 45 2 x 1', ldrawHeightPlates: 3, extraQuarterTurns: 0 };
    }

    case 'round_stud':
      return { partId: '4073', partFile: '4073.dat', ldrawName: 'Plate 1 x 1 Round', ldrawHeightPlates: 1, extraQuarterTurns: 0 };

    case 'round_plate':
      return { partId: '98138', partFile: '98138.dat', ldrawName: 'Tile 1 x 1 Round', ldrawHeightPlates: 1, extraQuarterTurns: 0 };

    case 'pyramid_tip':
      // 2x2x2/3 Quad Convex Pyramid / Slope Roof Peak (3688 is 2x2x2; 3942c is 2x2x2 cone; 22388 is 2x2x2/3 pyramid)
      return { partId: '22388', partFile: '22388.dat', ldrawName: 'Slope Brick 45 2 x 2 Pyramid', ldrawHeightPlates: 2, extraQuarterTurns: 0 };

    case 'star':
      // Official LDraw 1x1 Round Plate / Star ornament (11609 Star fits neatly on tree apex)
      return { partId: '11609', partFile: '11609.dat', ldrawName: 'Star with Stud Holder', ldrawHeightPlates: 1, extraQuarterTurns: 0 };

    case 'flower':
      return { partId: '24866', partFile: '24866.dat', ldrawName: 'Plate 1 x 1 Round with 5 Petals', ldrawHeightPlates: 1, extraQuarterTurns: 0 };

    case 'flower_crown':
      return { partId: '24866', partFile: '24866.dat', ldrawName: 'Plate 1 x 1 Round with 5 Petals (Crown)', ldrawHeightPlates: 1, extraQuarterTurns: 0 };

    case 'arch_portal':
      // 3659 is Brick Arch 1 x 4 (4 along X, 1 along Z, 3 plates tall)
      return { partId: '3659', partFile: '3659.dat', ldrawName: 'Brick Arch 1 x 4', ldrawHeightPlates: 3, extraQuarterTurns: 0 };

    case 'window_frame':
      // 4865b Panel 1 x 2 x 1 (exact 2x1 footprint, 3 plates tall)
      return { partId: '4865b', partFile: '4865b.dat', ldrawName: 'Panel 1 x 2 x 1 (Window Pane)', ldrawHeightPlates: 3, extraQuarterTurns: 0 };

    case 'sleigh_bells':
      return { partId: '3023', partFile: '3023.dat', ldrawName: 'Plate 1 x 2 (Sleigh Bells Bar)', ldrawHeightPlates: 1, extraQuarterTurns: needsLongAxisSwap };

    case 'lantern':
      return { partId: '37776', partFile: '37776.dat', ldrawName: 'Lantern with Handle', ldrawHeightPlates: 2, extraQuarterTurns: 0 };

    case 'holly_wreath':
      return { partId: '24866', partFile: '24866.dat', ldrawName: 'Plate 1 x 1 Round with 5 Petals (Wreath)', ldrawHeightPlates: 1, extraQuarterTurns: 0 };

    case 'snowman':
      return { partId: '3062b', partFile: '3062b.dat', ldrawName: 'Brick 1 x 1 Round (Snowman)', ldrawHeightPlates: 3, extraQuarterTurns: 0 };

    case 'snow_flake_bough':
      return { partId: '2423', partFile: '2423.dat', ldrawName: 'Plant Leaves 4 x 3 (Snow Bough)', ldrawHeightPlates: 1, extraQuarterTurns: 0 };

    case 'mailbox':
      return { partId: '4345a', partFile: '4345a.dat', ldrawName: 'Container Box 2 x 2 x 2 (Mailbox)', ldrawHeightPlates: 2, extraQuarterTurns: 0 };
  }
}

/**
 * Computes the orthogonal 3x3 LDraw rotation matrix (row-major a b c d e f g h i)
 * matching BrickPop's Y-axis quarter-turn rotation under the right-handed (X, -Y, -Z) map.
 */
function getLDrawRotationMatrix(quarterTurns: number): readonly [number, number, number, number, number, number, number, number, number] {
  const q = ((quarterTurns % 4) + 4) % 4;
  switch (q) {
    case 0:
      return [1, 0, 0, 0, 1, 0, 0, 0, 1];
    case 1:
      // +90° in BrickPop Three.js -> R_y_ldraw(+90°): x' = -z, z' = +x
      return [0, 0, -1, 0, 1, 0, 1, 0, 0];
    case 2:
      return [-1, 0, 0, 0, 1, 0, 0, 0, -1];
    default:
      // +270° in BrickPop Three.js -> R_y_ldraw(+270°): x' = +z, z' = -x
      return [0, 0, 1, 0, 1, 0, -1, 0, 0];
  }
}

function formatLdu(n: number): string {
  const rounded = Math.round(n * 1000) / 1000;
  return Object.is(rounded, -0) ? '0' : String(rounded);
}

export interface BlueprintPartSummaryItem {
  partId: string;
  ldrawName: string;
  brickPopName: string;
  colorCode: number;
  colorName: string;
  colorHex: string;
  isTranslucent: boolean;
  quantity: number;
  isBaseplate?: boolean;
}

export interface GeneratedKitBlueprint {
  kitId: KitDefinition['id'];
  kitName: string;
  baseFileName: string;
  ldrText: string;
  brickCount: number;
  totalPiecesWithBaseplate: number;
  stepCount: number;
  partsSummary: BlueprintPartSummaryItem[];
}

/**
 * Serializes a BrickPop kit's official final build design into LDraw (.ldr) syntax
 * with the 16x16 baseplate (3867.dat) and all 12 official build steps (0 STEP).
 */
export function buildKitBlueprint(kit: KitDefinition): GeneratedKitBlueprint {
  const slug = kit.id.replace(/_/g, '-');
  const baseFileName = `brickpop-${slug}-blueprint`;
  const lines: string[] = [
    `0 ${kit.name} - Official BrickPop Final Blueprint`,
    `0 Name: ${baseFileName}.ldr`,
    '0 Author: BrickPop Virtual Studio',
    '0 !LDRAW_ORG Unofficial_Model',
    `0 // ${kit.totalPieces} bricks + 16x16 Baseplate (${kit.steps.length} official build steps)`,
    '',
    '0 // Baseplate: 16 x 16 Bright Green Baseplate',
    `1 ${BASEPLATE_SPEC.colorCode} 0 0 0 1 0 0 0 1 0 0 0 1 ${BASEPLATE_SPEC.partFile}`,
    '0 STEP',
    '',
  ];

  const summaryMap = new Map<string, BlueprintPartSummaryItem>();
  summaryMap.set(`baseplate|${BASEPLATE_SPEC.partId}|${BASEPLATE_SPEC.colorCode}`, {
    partId: BASEPLATE_SPEC.partId,
    ldrawName: BASEPLATE_SPEC.ldrawName,
    brickPopName: BASEPLATE_SPEC.brickPopName,
    colorCode: BASEPLATE_SPEC.colorCode,
    colorName: BASEPLATE_SPEC.colorName,
    colorHex: BASEPLATE_SPEC.colorHex,
    isTranslucent: false,
    quantity: 1,
    isBaseplate: true,
  });

  let brickCount = 0;

  for (let sIdx = 0; sIdx < kit.steps.length; sIdx++) {
    const step = kit.steps[sIdx];
    lines.push(`0 // Step ${step.stepNumber} (Bag ${step.bagId}): ${step.title}`);

    for (const target of step.targets) {
      const def = getPieceDefinition(target.kind);
      const part = resolveLDrawPart(def);
      const color = MATERIAL_TO_LDRAW_COLOR[def.material];
      const { effW, effD } = getRotatedDimensions(def, target.rot);

      // Right-handed transform from BrickPop Three.js (X, Y_up, Z) to LDraw (X, Y_down, -Z)
      const worldX = target.gx + effW / 2 - GRID_SIZE / 2;
      const worldZ = target.gz + effD / 2 - GRID_SIZE / 2;
      const lduX = worldX * STUD_LDU;
      const lduZ = -worldZ * STUD_LDU;

      // Bottom of brick sits flush on gy * PLATE_LDU; LDraw origin sits at top of brick body
      const lduY = -(target.gy + part.ldrawHeightPlates) * PLATE_LDU;

      const mat = getLDrawRotationMatrix(target.rot + part.extraQuarterTurns);
      lines.push(
        `1 ${color.code} ${formatLdu(lduX)} ${formatLdu(lduY)} ${formatLdu(lduZ)} ` +
          `${mat[0]} ${mat[1]} ${mat[2]} ${mat[3]} ${mat[4]} ${mat[5]} ${mat[6]} ${mat[7]} ${mat[8]} ` +
          `${part.partFile}`
      );
      brickCount += 1;

      const key = `${part.partId}|${color.code}|${def.shortName}`;
      const existing = summaryMap.get(key);
      if (existing) {
        existing.quantity += 1;
      } else {
        summaryMap.set(key, {
          partId: part.partId,
          ldrawName: part.ldrawName,
          brickPopName: def.shortName,
          colorCode: color.code,
          colorName: color.name,
          colorHex: def.colorHex || color.hex,
          isTranslucent: Boolean(def.isTranslucent || color.isTranslucent),
          quantity: 1,
        });
      }
    }

    // Emit step separator between build steps
    if (sIdx < kit.steps.length - 1) {
      lines.push('0 STEP');
      lines.push('');
    }
  }

  lines.push('0 NOFILE');
  lines.push('');

  const partsSummary = Array.from(summaryMap.values()).sort((a, b) => {
    if (a.isBaseplate && !b.isBaseplate) return -1;
    if (!a.isBaseplate && b.isBaseplate) return 1;
    if (b.quantity !== a.quantity) return b.quantity - a.quantity;
    return a.partId.localeCompare(b.partId);
  });

  return {
    kitId: kit.id,
    kitName: kit.name,
    baseFileName,
    ldrText: lines.join('\r\n'),
    brickCount,
    totalPiecesWithBaseplate: brickCount + 1,
    stepCount: kit.steps.length,
    partsSummary,
  };
}

function dataUrlToUint8Array(dataUrl: string): Uint8Array | null {
  try {
    const commaIdx = dataUrl.indexOf(',');
    if (commaIdx === -1) return null;
    const base64 = dataUrl.slice(commaIdx + 1);
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  } catch {
    return null;
  }
}

/**
 * Generates a BrickLink Studio (.io) package as a PKWARE ZipCrypto-encrypted archive
 * containing model.ldr, model2.ldr, .INFO metadata, and an optional 3D THUMBNAIL.PNG.
 */
export function buildStudioIoBytes(
  blueprint: GeneratedKitBlueprint,
  thumbnailDataUrl?: string | null
): Uint8Array {
  const encoder = new TextEncoder();
  const modelBytes = encoder.encode(blueprint.ldrText);

  const infoPayload = JSON.stringify(
    {
      version: '2.24.0',
      application: 'BrickPop Virtual Studio',
      name: blueprint.kitName,
      partCount: blueprint.totalPiecesWithBaseplate,
      stepCount: blueprint.stepCount,
    },
    null,
    2
  );

  const entries: ZipEntryInput[] = [
    { name: 'model.ldr', data: modelBytes },
    { name: 'model2.ldr', data: modelBytes },
    { name: '.INFO', data: encoder.encode(infoPayload) },
  ];

  if (thumbnailDataUrl) {
    const pngBytes = dataUrlToUint8Array(thumbnailDataUrl);
    if (pngBytes && pngBytes.length > 0) {
      entries.push({ name: 'THUMBNAIL.PNG', data: pngBytes });
    }
  }

  return buildZipArchive(entries, STUDIO_IO_PASSWORD);
}

export function createLdrBlob(blueprint: GeneratedKitBlueprint): Blob {
  return new Blob([blueprint.ldrText], { type: 'text/plain;charset=utf-8' });
}

export function createStudioIoBlob(
  blueprint: GeneratedKitBlueprint,
  thumbnailDataUrl?: string | null
): Blob {
  const bytes = buildStudioIoBytes(blueprint, thumbnailDataUrl);
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  return new Blob([copy.buffer], { type: 'application/octet-stream' });
}

export function formatPartsSummaryText(blueprint: GeneratedKitBlueprint): string {
  const header = [
    `${blueprint.kitName} — LDraw / BrickLink Parts List`,
    `Total: ${blueprint.brickCount} bricks + 16x16 Baseplate (${blueprint.stepCount} build steps)`,
    '',
    'Qty\tLDraw ID\tColor ID\tColor Name\tPart Name',
  ];
  const rows = blueprint.partsSummary.map(
    (item) =>
      `${item.quantity}x\t${item.partId}\t${item.colorCode}\t${item.colorName}\t${item.brickPopName} (${item.ldrawName})`
  );
  return [...header, ...rows].join('\n');
}

export function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
