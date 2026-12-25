import {
  BagId,
  BagInfo,
  BuildStep,
  KitBundle,
  KitDefinition,
  KitId,
  KitSummary,
  PieceDefinition,
  PieceKind,
  PlacedBrick,
} from './types';

export const GRID_SIZE = 16;
export const PLATE_HEIGHT = 0.4;
export const STUD_RADIUS = 0.3;
export const STUD_HEIGHT = 0.21;
export const TOTAL_KIT_PIECES = 94;

export const BAGS: ReadonlyArray<BagInfo> = [
  {
    id: 1,
    label: 'Bag 1',
    subtitle: 'Trunk & Base Stand',
    totalPieces: 18,
  },
  {
    id: 2,
    label: 'Bag 2',
    subtitle: 'Lower & Middle Foliage',
    totalPieces: 44,
  },
  {
    id: 3,
    label: 'Bag 3',
    subtitle: 'Crown, Ornaments & Star',
    totalPieces: 32,
  },
];

export const SAKURA_BAGS: ReadonlyArray<BagInfo> = [
  {
    id: 1,
    label: 'Bag 1',
    subtitle: 'Bark Trunk & Blossom Trim',
    totalPieces: 18,
  },
  {
    id: 2,
    label: 'Bag 2',
    subtitle: 'Limbs & Blossom Clouds',
    totalPieces: 44,
  },
  {
    id: 3,
    label: 'Bag 3',
    subtitle: 'Sakura Crown, Lanterns & Star',
    totalPieces: 32,
  },
];

export const GINGERBREAD_BAGS: ReadonlyArray<BagInfo> = [
  {
    id: 1,
    label: 'Bag 1',
    subtitle: 'Cocoa Base & Candy Path',
    totalPieces: 18,
  },
  {
    id: 2,
    label: 'Bag 2',
    subtitle: 'Cookie Walls & Lit Windows',
    totalPieces: 38,
  },
  {
    id: 3,
    label: 'Bag 3',
    subtitle: 'Icing Roof, Chimney & Candy',
    totalPieces: 38,
  },
];

export const SUPER_EVERGREEN_BAGS: ReadonlyArray<BagInfo> = [
  {
    id: 1,
    label: 'Bag 1',
    subtitle: 'Trunk, Skirt & Ribboned Gifts',
    totalPieces: 38,
  },
  {
    id: 2,
    label: 'Bag 2',
    subtitle: 'Crystal-Laced Boughs & Ice Seams',
    totalPieces: 100,
  },
  {
    id: 3,
    label: 'Bag 3',
    subtitle: 'Ice Crown, Lanterns & Star',
    totalPieces: 62,
  },
];

export const SUPER_SAKURA_BAGS: ReadonlyArray<BagInfo> = [
  {
    id: 1,
    label: 'Bag 1',
    subtitle: 'Sleek Stand, Compact Pot & S-Curved Trunk',
    totalPieces: 50,
  },
  {
    id: 2,
    label: 'Bag 2',
    subtitle: '360° Spreading Boughs & Airy Blossom Pads',
    totalPieces: 99,
  },
  {
    id: 3,
    label: 'Bag 3',
    subtitle: 'Blossom Slopes, 5-Petal Flowers & Crown',
    totalPieces: 151,
  },
];

export const WINTER_COTTAGE_BAGS: ReadonlyArray<BagInfo> = [
  {
    id: 1,
    label: 'Bag 1',
    subtitle: 'Snowy Yard, Fence, Mini Pine & Stone Base',
    totalPieces: 70,
  },
  {
    id: 2,
    label: 'Bag 2',
    subtitle: 'Porch Arch, Sky-Blue Walls, Windows & Chimney',
    totalPieces: 98,
  },
  {
    id: 3,
    label: 'Bag 3',
    subtitle: 'Snowy Gables, Sleigh Bells & Holly Garland',
    totalPieces: 92,
  },
];

export const KIT_META: Record<KitId, KitSummary> = {
  classic: {
    id: 'classic',
    name: 'Classic Evergreen Tree',
    tagline: 'Traditional pine greens, festive red skirt & glass ornaments',
    totalPieces: TOTAL_KIT_PIECES,
    initialPiece: 'root_slope_2x2',
    starPieceKind: 'star_topper',
    particleColorHex: 0xffffff,
    bags: BAGS,
  },
  sakura: {
    id: 'sakura',
    name: 'Sakura Christmas Tree',
    tagline: 'Curved dark bark trunk, sweeping blossom clouds & lantern gems',
    totalPieces: TOTAL_KIT_PIECES,
    initialPiece: 'sakura_root_slope_2x2',
    starPieceKind: 'sakura_star_topper',
    particleColorHex: 0xffc8dd,
    bags: SAKURA_BAGS,
  },
  gingerbread: {
    id: 'gingerbread',
    name: 'Gingerbread House',
    tagline: 'Frosted icing roof, glowing amber windows & candy gumdrop path',
    totalPieces: TOTAL_KIT_PIECES,
    initialPiece: 'ginger_cocoa_2x4',
    starPieceKind: 'ginger_star_topper',
    particleColorHex: 0xfff5e4,
    bags: GINGERBREAD_BAGS,
  },
  super_evergreen: {
    id: 'super_evergreen',
    name: 'Super Evergreen Tree',
    tagline: '200-piece crystal-laced evergreen with emerald & frost-ice seams',
    totalPieces: 200,
    initialPiece: 'super_root_slope_2x2',
    starPieceKind: 'super_star_topper',
    particleColorHex: 0xffffff,
    bags: SUPER_EVERGREEN_BAGS,
  },
  super_sakura: {
    id: 'super_sakura',
    name: 'Sakura Bonsai Tree',
    tagline: '300-piece 360° spreading bonsai in sleek pot & stand with airy 5-petal blooms',
    totalPieces: 300,
    initialPiece: 'ssak_stand_foot_2x2',
    starPieceKind: 'ssak_crown_blossom',
    particleColorHex: 0xffc8dd,
    bags: SUPER_SAKURA_BAGS,
  },
  winter_cottage: {
    id: 'winter_cottage',
    name: 'Winter Village Cottage',
    tagline: '260-piece sky-blue snowy chalet with arch, bells, trees & snowman',
    totalPieces: 260,
    initialPiece: 'wc_snow_plate_2x4',
    starPieceKind: 'wc_mini_star_topper',
    particleColorHex: 0xffffff,
    bags: WINTER_COTTAGE_BAGS,
  },
};

export const KIT_ORDER: ReadonlyArray<KitId> = [
  'classic',
  'sakura',
  'gingerbread',
  'super_evergreen',
  'super_sakura',
  'winter_cottage',
];

export function buildFinalBricks(steps: ReadonlyArray<BuildStep>): ReadonlyArray<PlacedBrick> {
  return steps.flatMap((step) =>
    step.targets.map((t) => ({
      instanceId: `example_${t.id}`,
      kind: t.kind,
      gx: t.gx,
      gy: t.gy,
      gz: t.gz,
      rot: t.rot,
      stepNumber: step.stepNumber,
      targetId: t.id,
    }))
  );
}

/**
 * Dynamic registry of piece definitions populated strictly on demand as each kit
 * is requested, preventing unrequested models from loading or consuming compute.
 */
export const PIECE_CATALOG: Partial<Record<PieceKind, PieceDefinition>> = {};

export function getPieceDefinition(kind: PieceKind): PieceDefinition {
  const def = PIECE_CATALOG[kind];
  if (!def) {
    throw new Error(`Piece "${kind}" requested before its kit bundle was loaded.`);
  }
  return def;
}

export function getLoadedKitPieces(kit: KitDefinition): Set<PieceKind> {
  const kinds = new Set<PieceKind>();
  ([1, 2, 3] as BagId[]).forEach((bagId) => {
    for (const k of kit.pieceOrderByBag[bagId]) {
      kinds.add(k);
    }
  });
  return kinds;
}

const loadedKitCache = new Map<KitId, KitDefinition>();
const inFlightLoads = new Map<KitId, Promise<KitDefinition>>();

const KIT_IMPORTERS: Record<KitId, () => Promise<{ kitBundle: KitBundle }>> = {
  classic: () => import('./kits/classic'),
  sakura: () => import('./kits/sakura'),
  gingerbread: () => import('./kits/gingerbread'),
  super_evergreen: () => import('./kits/superEvergreen'),
  super_sakura: () => import('./kits/superSakura'),
  winter_cottage: () => import('./kits/winterCottage'),
};

export function getCachedKitDefinition(kitId: KitId): KitDefinition | undefined {
  return loadedKitCache.get(kitId);
}

export async function loadKitDefinition(kitId: KitId): Promise<KitDefinition> {
  const cached = loadedKitCache.get(kitId);
  if (cached) return cached;

  const existing = inFlightLoads.get(kitId);
  if (existing) return existing;

  const promise = KIT_IMPORTERS[kitId]()
    .then(({ kitBundle }) => {
      Object.assign(PIECE_CATALOG, kitBundle.pieces);
      loadedKitCache.set(kitId, kitBundle.kit);
      inFlightLoads.delete(kitId);
      return kitBundle.kit;
    })
    .catch((err) => {
      inFlightLoads.delete(kitId);
      throw err;
    });

  inFlightLoads.set(kitId, promise);
  return promise;
}
