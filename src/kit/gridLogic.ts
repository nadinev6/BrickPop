import { getPieceDefinition, GRID_SIZE, PLATE_HEIGHT } from './inventory';
import { PieceDefinition, PieceKind, PlacedBrick, StepTarget } from './types';

export interface CellCoord {
  x: number;
  z: number;
}

export function getRotatedDimensions(
  piece: PieceDefinition,
  rot: 0 | 1 | 2 | 3
): { effW: number; effD: number } {
  if (rot === 1 || rot === 3) {
    return { effW: piece.depth, effD: piece.width };
  }
  return { effW: piece.width, effD: piece.depth };
}

export function getBrickFootprint(
  kind: PieceKind,
  gx: number,
  gz: number,
  rot: 0 | 1 | 2 | 3
): CellCoord[] {
  const piece = getPieceDefinition(kind);
  const { effW, effD } = getRotatedDimensions(piece, rot);
  const cells: CellCoord[] = [];
  for (let ix = 0; ix < effW; ix++) {
    for (let iz = 0; iz < effD; iz++) {
      cells.push({ x: gx + ix, z: gz + iz });
    }
  }
  return cells;
}

export function getBrickTopStuds(
  kind: PieceKind,
  gx: number,
  gz: number,
  rot: 0 | 1 | 2 | 3
): CellCoord[] {
  const piece = getPieceDefinition(kind);
  const w = piece.width;
  const d = piece.depth;
  return piece.topStudCells.map(([dx, dz]) => {
    let ix = dx;
    let iz = dz;
    if (rot === 1) {
      ix = dz;
      iz = w - 1 - dx;
    } else if (rot === 2) {
      ix = w - 1 - dx;
      iz = d - 1 - dz;
    } else if (rot === 3) {
      ix = d - 1 - dz;
      iz = dx;
    }
    return { x: gx + ix, z: gz + iz };
  });
}

export function gridToWorldCenter(
  kind: PieceKind,
  gx: number,
  gy: number,
  gz: number,
  rot: 0 | 1 | 2 | 3
): { x: number; y: number; z: number } {
  const piece = getPieceDefinition(kind);
  const { effW, effD } = getRotatedDimensions(piece, rot);
  return {
    x: gx + effW / 2 - GRID_SIZE / 2,
    y: gy * PLATE_HEIGHT,
    z: gz + effD / 2 - GRID_SIZE / 2,
  };
}

export function canPlaceBrick(
  kind: PieceKind,
  gx: number,
  gy: number,
  gz: number,
  rot: 0 | 1 | 2 | 3,
  placedBricks: ReadonlyArray<PlacedBrick>
): boolean {
  const piece = getPieceDefinition(kind);
  const { effW, effD } = getRotatedDimensions(piece, rot);

  // 1. Bounds check on 16x16 baseplate
  if (gx < 0 || gz < 0 || gx + effW > GRID_SIZE || gz + effD > GRID_SIZE || gy < 0) {
    return false;
  }

  const newYMin = gy;
  const newYMax = gy + piece.heightPlates;
  const newCells = getBrickFootprint(kind, gx, gz, rot);

  // 2. Collision check against all placed bricks
  for (const existing of placedBricks) {
    const existingPiece = getPieceDefinition(existing.kind);
    const exYMin = existing.gy;
    const exYMax = existing.gy + existingPiece.heightPlates;

    // Disjoint vertically?
    if (newYMax <= exYMin || newYMin >= exYMax) {
      continue;
    }

    const exCells = getBrickFootprint(existing.kind, existing.gx, existing.gz, existing.rot);
    for (const nc of newCells) {
      for (const ec of exCells) {
        if (nc.x === ec.x && nc.z === ec.z) {
          return false;
        }
      }
    }
  }

  // 3. Support check: gy === 0 rests on baseplate; gy > 0 needs at least 1 stud (or pyramid tip mount for star)
  if (gy === 0) {
    return true;
  }

  for (const existing of placedBricks) {
    const existingPiece = getPieceDefinition(existing.kind);
    const exTopY = existing.gy + existingPiece.heightPlates;
    if (exTopY !== gy) continue;

    // Special mount: star topper snaps onto pyramid tip
    if (piece.shape === 'star' && existingPiece.shape === 'pyramid_tip') {
      const exCells = getBrickFootprint(existing.kind, existing.gx, existing.gz, existing.rot);
      for (const nc of newCells) {
        if (exCells.some((ec) => ec.x === nc.x && ec.z === nc.z)) {
          return true;
        }
      }
    }

    const topStuds = getBrickTopStuds(existing.kind, existing.gx, existing.gz, existing.rot);
    for (const nc of newCells) {
      if (topStuds.some((st) => st.x === nc.x && st.z === nc.z)) {
        return true;
      }
    }
  }

  return false;
}

/**
 * Given a world raycast hit point & normal, snaps a piece cleanly to integer stud coords.
 */
export function computeSnappedGridFromHit(
  kind: PieceKind,
  hitPoint: { x: number; y: number; z: number },
  hitNormal: { x: number; y: number; z: number },
  rot: 0 | 1 | 2 | 3,
  placedBricks: ReadonlyArray<PlacedBrick>,
  activeTargets: ReadonlyArray<StepTarget>
): { gx: number; gy: number; gz: number; rot: 0 | 1 | 2 | 3; matchedTargetId?: string } {
  const piece = getPieceDefinition(kind);
  const { effW, effD } = getRotatedDimensions(piece, rot);

  // Offset slightly along hit normal to pick the target cell/layer
  const px = hitPoint.x + hitNormal.x * 0.12;
  const py = Math.max(0, hitPoint.y + hitNormal.y * 0.08);
  const pz = hitPoint.z + hitNormal.z * 0.12;

  const worldStudX = px + GRID_SIZE / 2;
  const worldStudZ = pz + GRID_SIZE / 2;

  let gx = Math.round(worldStudX - effW / 2);
  let gz = Math.round(worldStudZ - effD / 2);
  gx = Math.max(0, Math.min(GRID_SIZE - effW, gx));
  gz = Math.max(0, Math.min(GRID_SIZE - effD, gz));

  // Snap Y to nearest valid plate layer
  let gy = Math.round(py / PLATE_HEIGHT);

  // If clicking on top of an existing brick or baseplate, check exact supporting layer near py
  // Guided magnetic snap: if there is an unplaced target of matching kind close to the hit point, assist snap!
  const matchingTargets = activeTargets.filter((t) => t.kind === kind);
  let bestTarget: StepTarget | null = null;
  let bestDist = Infinity;

  for (const target of matchingTargets) {
    const tWorld = gridToWorldCenter(target.kind, target.gx, target.gy, target.gz, target.rot);
    const tHeight = getPieceDefinition(target.kind).heightPlates * PLATE_HEIGHT;
    const dx = tWorld.x - hitPoint.x;
    const dy = tWorld.y + tHeight * 0.35 - hitPoint.y;
    const dz = tWorld.z - hitPoint.z;
    const dist = Math.sqrt(dx * dx + dy * dy * 0.65 + dz * dz);
    if (dist < 1.85 && dist < bestDist) {
      if (canPlaceBrick(target.kind, target.gx, target.gy, target.gz, target.rot, placedBricks)) {
        bestDist = dist;
        bestTarget = target;
      }
    }
  }

  if (bestTarget) {
    return {
      gx: bestTarget.gx,
      gy: bestTarget.gy,
      gz: bestTarget.gz,
      rot: bestTarget.rot,
      matchedTargetId: bestTarget.id,
    };
  }

  // Fallback free-snap: find the lowest valid gy >= 0 at (gx, gz) near py, or scan nearby plate heights
  if (!canPlaceBrick(kind, gx, gy, gz, rot, placedBricks)) {
    // Check plate heights around py (preferring exact top of whatever brick is under (gx, gz))
    let candidateGy = gy;
    let maxTopUnder = 0;
    const foot = getBrickFootprint(kind, gx, gz, rot);
    for (const b of placedBricks) {
      const bPiece = getPieceDefinition(b.kind);
      const bFoot = getBrickFootprint(b.kind, b.gx, b.gz, b.rot);
      if (foot.some((fc) => bFoot.some((bc) => bc.x === fc.x && bc.z === fc.z))) {
        const top = b.gy + bPiece.heightPlates;
        if (top > maxTopUnder) {
          maxTopUnder = top;
        }
      }
    }
    if (canPlaceBrick(kind, gx, maxTopUnder, gz, rot, placedBricks)) {
      candidateGy = maxTopUnder;
    } else {
      for (let delta = 0; delta <= 6; delta++) {
        if (canPlaceBrick(kind, gx, gy + delta, gz, rot, placedBricks)) {
          candidateGy = gy + delta;
          break;
        }
        if (gy - delta >= 0 && canPlaceBrick(kind, gx, gy - delta, gz, rot, placedBricks)) {
          candidateGy = gy - delta;
          break;
        }
      }
    }
    gy = candidateGy;
  }

  // Also check if free-snap happens to land on a matching target
  const exactTarget = activeTargets.find(
    (t) => t.kind === kind && t.gx === gx && t.gy === gy && t.gz === gz && t.rot === rot
  );

  return {
    gx,
    gy,
    gz,
    rot,
    matchedTargetId: exactTarget?.id,
  };
}
