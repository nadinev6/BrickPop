import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {
  getPieceDefinition,
  GRID_SIZE,
  PLATE_HEIGHT,
  STUD_HEIGHT,
  STUD_RADIUS,
} from '../kit/inventory';
import { PieceDefinition, PieceKind } from '../kit/types';
import { MaterialLibrary } from './materials';

const SEAM = 0.025; // Realistic gap between adjacent LEGO bricks

function createChamferedStudGeometry(): THREE.BufferGeometry {
  // Lathe profile for a realistic beveled LEGO stud (radius 0.3, height 0.21)
  const r = STUD_RADIUS;
  const h = STUD_HEIGHT;
  const pts = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(r, 0),
    new THREE.Vector2(r, h - 0.03),
    new THREE.Vector2(r - 0.03, h),
    new THREE.Vector2(0, h),
  ];
  const geo = new THREE.LatheGeometry(pts, 20);
  geo.computeVertexNormals();
  return geo;
}

function createRoundedRectExtrude(
  w: number,
  h: number,
  d: number,
  bevel = 0.022
): THREE.BufferGeometry {
  const hw = w / 2 - bevel;
  const hd = d / 2 - bevel;
  const r = 0.03;

  const shape = new THREE.Shape();
  shape.moveTo(-hw + r, -hd);
  shape.lineTo(hw - r, -hd);
  shape.quadraticCurveTo(hw, -hd, hw, -hd + r);
  shape.lineTo(hw, hd - r);
  shape.quadraticCurveTo(hw, hd, hw - r, hd);
  shape.lineTo(-hw + r, hd);
  shape.quadraticCurveTo(-hw, hd, -hw, hd - r);
  shape.lineTo(-hw, -hd + r);
  shape.quadraticCurveTo(-hw, -hd, -hw + r, -hd);

  const innerH = Math.max(0.05, h - bevel * 2);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: innerH,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
    curveSegments: 4,
  });

  // Extrude is along +Z; rotate -90° on X so height is along +Y, then shift bottom to y=0
  geo.rotateX(-Math.PI / 2);
  geo.computeBoundingBox();
  const minY = geo.boundingBox!.min.y;
  geo.translate(0, -minY, 0);
  return geo;
}

function createBrickOrTileGeometry(piece: PieceDefinition): THREE.BufferGeometry {
  const w = piece.width - SEAM * 2;
  const d = piece.depth - SEAM * 2;
  const h = piece.heightPlates * PLATE_HEIGHT;

  const parts: THREE.BufferGeometry[] = [];
  const body = createRoundedRectExtrude(w, h, d, 0.022);
  parts.push(body);

  if (piece.topStudCells.length > 0) {
    const baseStud = createChamferedStudGeometry();
    for (const [dx, dz] of piece.topStudCells) {
      const stud = baseStud.clone();
      const lx = dx + 0.5 - piece.width / 2;
      const lz = dz + 0.5 - piece.depth / 2;
      stud.translate(lx, h, lz);
      parts.push(stud);
    }
    baseStud.dispose();
  }

  const normalized = parts.map((g) => (g.index ? g.toNonIndexed() : g));
  parts.forEach((g, idx) => {
    if (normalized[idx] !== g) g.dispose();
  });
  const merged = mergeGeometries(normalized, false);
  normalized.forEach((g) => g.dispose());
  return merged;
}

function createSlopeGeometry(piece: PieceDefinition): THREE.BufferGeometry {
  const w = piece.width - SEAM * 2;
  const d = piece.depth - SEAM * 2;
  const h = piece.heightPlates * PLATE_HEIGHT;
  const bevel = 0.02;

  // Profile in (z, y): tall back at -d/2, front lip at +d/2
  const zBack = -d / 2 + bevel;
  const zFront = d / 2 - bevel;
  const zTopEdge = -piece.depth / 2 + 1.0 - bevel; // 1 stud wide top plateau
  const yBot = bevel;
  const yLip = 0.22;
  const yTop = h - bevel;

  const shape = new THREE.Shape();
  shape.moveTo(zBack, yBot);
  shape.lineTo(zFront, yBot);
  shape.lineTo(zFront, yLip);
  shape.lineTo(zTopEdge, yTop);
  shape.lineTo(zBack, yTop);
  shape.closePath();

  const extrudeGeo = new THREE.ExtrudeGeometry(shape, {
    depth: w - bevel * 2,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
  });

  // Center extrusion along Z, then rotate -PI/2 around Y so profile X -> world +Z
  extrudeGeo.translate(0, 0, -(w - bevel * 2) / 2);
  extrudeGeo.rotateY(-Math.PI / 2);
  extrudeGeo.computeBoundingBox();
  extrudeGeo.translate(0, -extrudeGeo.boundingBox!.min.y, 0);

  const parts: THREE.BufferGeometry[] = [extrudeGeo];
  const baseStud = createChamferedStudGeometry();
  for (const [dx, dz] of piece.topStudCells) {
    const stud = baseStud.clone();
    const lx = dx + 0.5 - piece.width / 2;
    const lz = dz + 0.5 - piece.depth / 2;
    stud.translate(lx, h, lz);
    parts.push(stud);
  }
  baseStud.dispose();

  const normalized = parts.map((g) => (g.index ? g.toNonIndexed() : g));
  parts.forEach((g, idx) => {
    if (normalized[idx] !== g) g.dispose();
  });
  const merged = mergeGeometries(normalized, false);
  normalized.forEach((g) => g.dispose());
  return merged;
}

function createRoundStudOrPlateGeometry(piece: PieceDefinition): THREE.BufferGeometry {
  const h = piece.heightPlates * PLATE_HEIGHT;
  const outerR = 0.48;
  const studR = STUD_RADIUS;

  if (piece.shape === 'round_plate') {
    // 1x1 white round snow plate (slightly domed cap for snowy feel)
    const pts = [
      new THREE.Vector2(0, 0),
      new THREE.Vector2(outerR, 0),
      new THREE.Vector2(outerR, h * 0.72),
      new THREE.Vector2(outerR - 0.06, h),
      new THREE.Vector2(studR + 0.04, h),
      new THREE.Vector2(studR + 0.02, h + 0.14),
      new THREE.Vector2(0, h + 0.16),
    ];
    const geo = new THREE.LatheGeometry(pts, 24);
    geo.computeVertexNormals();
    return geo;
  }

  // Translucent or metallic 1x1 round ornament stud with faceted collar
  const pts = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(outerR * 0.92, 0),
    new THREE.Vector2(outerR, h * 0.35),
    new THREE.Vector2(outerR * 0.96, h),
    new THREE.Vector2(studR, h),
    new THREE.Vector2(studR, h + STUD_HEIGHT - 0.03),
    new THREE.Vector2(studR - 0.04, h + STUD_HEIGHT),
    new THREE.Vector2(0, h + STUD_HEIGHT),
  ];
  const geo = new THREE.LatheGeometry(pts, 24);
  geo.computeVertexNormals();
  return geo;
}

function createPyramidTipGeometry(): THREE.BufferGeometry {
  const w = 2 - SEAM * 2;
  const h = 3 * PLATE_HEIGHT; // 1.2

  // 1. Base beveled 2x2 collar
  const collar = createRoundedRectExtrude(w, 0.24, w, 0.02);

  // 2. Tapered 4-sided pyramid body (rotated 45 deg so corners align with X/Z square)
  const pyramid = new THREE.ConeGeometry(w * 0.7, h - 0.2, 4, 1);
  pyramid.rotateY(Math.PI / 4);
  pyramid.translate(0, 0.2 + (h - 0.2) / 2, 0);

  // 3. Top stud collar for the star topper
  const topMount = createChamferedStudGeometry();
  topMount.translate(0, h - 0.05, 0);

  const parts = [collar, pyramid, topMount].map((g) => (g.index ? g.toNonIndexed() : g));
  collar.dispose();
  pyramid.dispose();
  topMount.dispose();

  const merged = mergeGeometries(parts, false);
  parts.forEach((g) => g.dispose());
  return merged;
}

function createStarTopperGeometry(): THREE.BufferGeometry {
  // 1. Bottom cylindrical socket mount
  const mountPts = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.42, 0),
    new THREE.Vector2(0.42, 0.28),
    new THREE.Vector2(0.24, 0.45),
    new THREE.Vector2(0, 0.45),
  ];
  const mount = new THREE.LatheGeometry(mountPts, 20);

  // 2. 5-pointed star ExtrudeGeometry
  const starShape = new THREE.Shape();
  const outerR = 0.96;
  const innerR = 0.42;
  const points = 5;
  for (let i = 0; i < points * 2; i++) {
    const angle = (i * Math.PI) / points + Math.PI / 2;
    const rad = i % 2 === 0 ? outerR : innerR;
    const x = Math.cos(angle) * rad;
    const y = Math.sin(angle) * rad;
    if (i === 0) starShape.moveTo(x, y);
    else starShape.lineTo(x, y);
  }
  starShape.closePath();

  const starGeo = new THREE.ExtrudeGeometry(starShape, {
    depth: 0.26,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.06,
    bevelSegments: 2,
  });
  starGeo.translate(0, 1.18, -0.13);

  const parts = [mount, starGeo].map((g) => (g.index ? g.toNonIndexed() : g));
  mount.dispose();
  starGeo.dispose();

  const merged = mergeGeometries(parts, false);
  parts.forEach((g) => g.dispose());
  return merged;
}

function createPetalRing(outerR: number, baseY: number, tiltRad: number): THREE.BufferGeometry[] {
  const petalShape = new THREE.Shape();
  petalShape.moveTo(0, 0.06);
  petalShape.bezierCurveTo(-0.14, 0.16, -0.19, outerR * 0.72, -0.07, outerR);
  petalShape.lineTo(0, outerR * 0.88);
  petalShape.lineTo(0.07, outerR);
  petalShape.bezierCurveTo(0.19, outerR * 0.72, 0.14, 0.16, 0, 0.06);
  petalShape.closePath();

  const basePetal = new THREE.ExtrudeGeometry(petalShape, {
    depth: 0.075,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.015,
    bevelSegments: 2,
    curveSegments: 5,
  });
  basePetal.rotateX(-Math.PI / 2 + tiltRad);

  const petals: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 5; i++) {
    const p = basePetal.clone();
    p.rotateY((i * Math.PI * 2) / 5);
    p.translate(0, baseY, 0);
    petals.push(p);
  }
  basePetal.dispose();
  return petals;
}

function createFlowerGeometry(isCrown: boolean): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];

  // Base socket collar
  const collar = new THREE.CylinderGeometry(0.24, 0.25, 0.2, 16);
  collar.translate(0, 0.1, 0);
  parts.push(collar);

  // Primary 5-petal cherry blossom cup
  parts.push(...createPetalRing(isCrown ? 0.6 : 0.54, 0.2, 0.24));

  if (isCrown) {
    // Upper rotated 5-petal layer + soft pistil dome
    const upperPetals = createPetalRing(0.42, 0.44, 0.34);
    for (const up of upperPetals) {
      up.rotateY(Math.PI / 5);
      parts.push(up);
    }
    const bud = new THREE.SphereGeometry(0.22, 16, 12);
    bud.scale(1, 0.78, 1);
    bud.translate(0, 0.62, 0);
    parts.push(bud);
  } else {
    // Central stud for stacking pink center bud
    const stud = createChamferedStudGeometry();
    stud.translate(0, PLATE_HEIGHT, 0);
    parts.push(stud);
  }

  const normalized = parts.map((g) => (g.index ? g.toNonIndexed() : g));
  parts.forEach((g, idx) => {
    if (normalized[idx] !== g) g.dispose();
  });
  const merged = mergeGeometries(normalized, false);
  normalized.forEach((g) => g.dispose());
  return merged;
}

function finalizeMergedParts(parts: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const normalized = parts.map((g) => (g.index ? g.toNonIndexed() : g));
  parts.forEach((g, idx) => {
    if (normalized[idx] !== g) g.dispose();
  });
  const merged = mergeGeometries(normalized, false);
  normalized.forEach((g) => g.dispose());
  return merged;
}

function createArchPortalGeometry(piece: PieceDefinition): THREE.BufferGeometry {
  const w = piece.width - SEAM * 2;
  const d = piece.depth - SEAM * 2;
  const h = piece.heightPlates * PLATE_HEIGHT;
  const bevel = 0.022;
  const hw = w / 2 - bevel;
  const archR = 1.02;
  const springY = 0.56;

  // Vaulted stone arch profile in XY, extruded along Z
  const shape = new THREE.Shape();
  shape.moveTo(-hw, bevel);
  shape.lineTo(-archR, bevel);
  shape.lineTo(-archR, springY);
  shape.absarc(0, springY, archR, Math.PI, 0, true);
  shape.lineTo(archR, bevel);
  shape.lineTo(hw, bevel);
  shape.lineTo(hw, h - bevel);
  shape.lineTo(-hw, h - bevel);
  shape.closePath();

  const extrudeDepth = Math.max(0.2, d - bevel * 2);
  const archGeo = new THREE.ExtrudeGeometry(shape, {
    depth: extrudeDepth,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
    curveSegments: 16,
  });
  archGeo.translate(0, 0, -extrudeDepth / 2);
  archGeo.computeBoundingBox();
  archGeo.translate(0, -archGeo.boundingBox!.min.y, 0);

  const parts: THREE.BufferGeometry[] = [archGeo];

  // Stone pier plinths at base left/right + decorative front keystone block
  const plinthL = createRoundedRectExtrude(0.94, 0.24, d + 0.04, 0.02);
  plinthL.translate(-w / 2 + 0.48, 0, 0);
  parts.push(plinthL);

  const plinthR = createRoundedRectExtrude(0.94, 0.24, d + 0.04, 0.02);
  plinthR.translate(w / 2 - 0.48, 0, 0);
  parts.push(plinthR);

  const keystone = createRoundedRectExtrude(0.46, 0.34, 0.2, 0.02);
  keystone.translate(0, h - 0.36, d / 2 - 0.04);
  parts.push(keystone);

  const baseStud = createChamferedStudGeometry();
  for (const [dx, dz] of piece.topStudCells) {
    const stud = baseStud.clone();
    stud.translate(dx + 0.5 - piece.width / 2, h, dz + 0.5 - piece.depth / 2);
    parts.push(stud);
  }
  baseStud.dispose();

  return finalizeMergedParts(parts);
}

function createWindowFrameGeometry(piece: PieceDefinition): THREE.BufferGeometry {
  const w = piece.width - SEAM * 2;
  const d = piece.depth - SEAM * 2;
  const h = piece.heightPlates * PLATE_HEIGHT;
  const parts: THREE.BufferGeometry[] = [];

  // Protruding bottom window sill
  const sill = createRoundedRectExtrude(w + 0.06, 0.16, d + 0.1, 0.02);
  sill.translate(0, 0, 0.03);
  parts.push(sill);

  // Top lintel & side frame jambs
  const lintel = createRoundedRectExtrude(w, 0.18, d, 0.02);
  lintel.translate(0, h - 0.18, 0);
  parts.push(lintel);

  const jambW = 0.2;
  const innerH = h - 0.34;
  const jambL = createRoundedRectExtrude(jambW, innerH, d, 0.018);
  jambL.translate(-w / 2 + jambW / 2, 0.16, 0);
  parts.push(jambL);

  const jambR = createRoundedRectExtrude(jambW, innerH, d, 0.018);
  jambR.translate(w / 2 - jambW / 2, 0.16, 0);
  parts.push(jambR);

  // Recessed glowing glass pane
  const pane = createRoundedRectExtrude(w - jambW * 1.6, innerH + 0.02, d * 0.42, 0.012);
  pane.translate(0, 0.15, 0);
  parts.push(pane);

  // Raised vertical + horizontal window mullions
  const vMullion = createRoundedRectExtrude(0.11, innerH + 0.02, d * 0.68, 0.012);
  vMullion.translate(0, 0.15, 0.02);
  parts.push(vMullion);

  const hMullion = createRoundedRectExtrude(w - jambW * 1.6, 0.11, d * 0.68, 0.012);
  hMullion.translate(0, 0.16 + innerH * 0.48, 0.02);
  parts.push(hMullion);

  const baseStud = createChamferedStudGeometry();
  for (const [dx, dz] of piece.topStudCells) {
    const stud = baseStud.clone();
    stud.translate(dx + 0.5 - piece.width / 2, h, dz + 0.5 - piece.depth / 2);
    parts.push(stud);
  }
  baseStud.dispose();

  return finalizeMergedParts(parts);
}

function createSleighBellsGeometry(piece: PieceDefinition): THREE.BufferGeometry {
  const w = piece.width - SEAM * 2;
  const h = piece.heightPlates * PLATE_HEIGHT;
  const parts: THREE.BufferGeometry[] = [];

  // Compact bottom support bar + top hanging crossbar
  const basePlate = createRoundedRectExtrude(w, 0.14, 0.66, 0.018);
  parts.push(basePlate);

  const topBar = createRoundedRectExtrude(w, 0.2, 0.64, 0.02);
  topBar.translate(0, h - 0.2, 0);
  parts.push(topBar);

  // Two golden flared LatheGeometry bells hanging side by side
  const bellPts = [
    new THREE.Vector2(0, 0.5),
    new THREE.Vector2(0.14, 0.5),
    new THREE.Vector2(0.22, 0.42),
    new THREE.Vector2(0.25, 0.22),
    new THREE.Vector2(0.36, 0.06),
    new THREE.Vector2(0.32, 0.02),
    new THREE.Vector2(0.12, 0.08),
    new THREE.Vector2(0, 0.12),
  ];
  const baseBell = new THREE.LatheGeometry(bellPts, 20);
  baseBell.computeVertexNormals();

  for (const bx of [-0.46, 0.46]) {
    const bell = baseBell.clone();
    bell.translate(bx, 0.16, 0.06);
    parts.push(bell);

    const clapper = new THREE.SphereGeometry(0.1, 12, 10);
    clapper.translate(bx, 0.14, 0.06);
    parts.push(clapper);
  }
  baseBell.dispose();

  const baseStud = createChamferedStudGeometry();
  for (const [dx, dz] of piece.topStudCells) {
    const stud = baseStud.clone();
    stud.translate(dx + 0.5 - piece.width / 2, h, dz + 0.5 - piece.depth / 2);
    parts.push(stud);
  }
  baseStud.dispose();

  return finalizeMergedParts(parts);
}

function createLanternGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];

  // Stepped circular pedestal
  const base = new THREE.CylinderGeometry(0.36, 0.42, 0.16, 12);
  base.translate(0, 0.08, 0);
  parts.push(base);

  // Glowing inner lantern core
  const core = new THREE.CylinderGeometry(0.2, 0.18, 0.4, 12);
  core.translate(0, 0.36, 0);
  parts.push(core);

  // 4 slender cage corner posts
  for (const [px, pz] of [
    [-0.24, -0.24],
    [0.24, -0.24],
    [-0.24, 0.24],
    [0.24, 0.24],
  ]) {
    const post = new THREE.CylinderGeometry(0.045, 0.045, 0.44, 8);
    post.translate(px, 0.38, pz);
    parts.push(post);
  }

  // Flared pyramidal lantern roof + top finial
  const roof = new THREE.ConeGeometry(0.46, 0.26, 4);
  roof.rotateY(Math.PI / 4);
  roof.translate(0, 0.71, 0);
  parts.push(roof);

  const finial = new THREE.SphereGeometry(0.11, 12, 10);
  finial.translate(0, 0.87, 0);
  parts.push(finial);

  return finalizeMergedParts(parts);
}

function createHollyWreathGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];

  // Base 1x1 mounting collar
  const base = new THREE.CylinderGeometry(0.36, 0.4, 0.14, 16);
  base.translate(0, 0.07, 0);
  parts.push(base);

  // Scalloped evergreen torus wreath ring facing +Z and resting on the collar
  const ring = new THREE.TorusGeometry(0.34, 0.12, 12, 24);
  ring.translate(0, 0.42, 0.08);
  parts.push(ring);

  // Leaf/berry nodes around wreath perimeter
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI * 2) / 6;
    const pip = new THREE.SphereGeometry(0.1, 10, 8);
    pip.translate(Math.cos(a) * 0.35, 0.42 + Math.sin(a) * 0.35, 0.19);
    parts.push(pip);
  }

  // Top stud for optional berry topper
  const stud = createChamferedStudGeometry();
  stud.translate(0, PLATE_HEIGHT, 0);
  parts.push(stud);

  return finalizeMergedParts(parts);
}

function createSnowmanGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];

  // Snowy base disk
  const base = new THREE.CylinderGeometry(0.42, 0.44, 0.1, 18);
  base.translate(0, 0.05, 0);
  parts.push(base);

  // Lower torso snowball + upper head snowball
  const lower = new THREE.SphereGeometry(0.4, 18, 14);
  lower.scale(1, 0.88, 1);
  lower.translate(0, 0.36, 0);
  parts.push(lower);

  const head = new THREE.SphereGeometry(0.29, 18, 14);
  head.translate(0, 0.78, 0);
  parts.push(head);

  // Pointed carrot nose facing +Z
  const nose = new THREE.ConeGeometry(0.065, 0.24, 10);
  nose.rotateX(Math.PI / 2);
  nose.translate(0, 0.78, 0.34);
  parts.push(nose);

  // Dapper top hat
  const brim = new THREE.CylinderGeometry(0.32, 0.32, 0.06, 18);
  brim.translate(0, 1.03, 0);
  parts.push(brim);

  const crown = new THREE.CylinderGeometry(0.2, 0.22, 0.24, 18);
  crown.translate(0, 1.16, 0);
  parts.push(crown);

  return finalizeMergedParts(parts);
}

function createSnowFlakeBoughGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const h = 2 * PLATE_HEIGHT; // 0.8

  // Central trunk hub
  const hub = new THREE.CylinderGeometry(0.24, 0.26, h, 14);
  hub.translate(0, h / 2, 0);
  parts.push(hub);

  // 6 radiating winter bough arms arranged in two staggered frosted tiers
  for (let i = 0; i < 6; i++) {
    const angle = (i * Math.PI * 2) / 6;
    const tierY = i % 2 === 0 ? 0.36 : 0.62;
    const armLen = i % 2 === 0 ? 0.92 : 0.78;

    const arm = new THREE.CylinderGeometry(0.055, 0.065, armLen, 8);
    arm.rotateZ(Math.PI / 2 - 0.16);
    arm.translate(armLen * 0.48, tierY + 0.06, 0);
    arm.rotateY(angle);
    parts.push(arm);

    // Frosted round blossom/snow pad at each branch tip
    const tip = new THREE.CylinderGeometry(0.16, 0.14, 0.09, 10);
    tip.translate(armLen * 0.92, tierY + 0.14, 0);
    tip.rotateY(angle);
    parts.push(tip);

    // Side V-twiglet near the outer tip
    const twig = new THREE.CylinderGeometry(0.04, 0.04, 0.36, 6);
    twig.rotateX(Math.PI / 3);
    twig.translate(armLen * 0.65, tierY + 0.11, 0.12);
    twig.rotateY(angle);
    parts.push(twig);
  }

  // Top stud for stacking boughs on the frosted branch tree
  const stud = createChamferedStudGeometry();
  stud.translate(0, h, 0);
  parts.push(stud);

  return finalizeMergedParts(parts);
}

function createMailboxGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];

  // Pedestal base plate & vertical post
  const plate = new THREE.CylinderGeometry(0.32, 0.36, 0.1, 14);
  plate.translate(0, 0.05, 0);
  parts.push(plate);

  const post = new THREE.CylinderGeometry(0.13, 0.15, 0.4, 12);
  post.translate(0, 0.25, 0);
  parts.push(post);

  // Arched-top American mailbox chest along Z
  const chestShape = new THREE.Shape();
  const hw = 0.28;
  chestShape.moveTo(-hw, 0);
  chestShape.lineTo(hw, 0);
  chestShape.lineTo(hw, 0.22);
  chestShape.absarc(0, 0.22, hw, 0, Math.PI, false);
  chestShape.closePath();

  const chest = new THREE.ExtrudeGeometry(chestShape, {
    depth: 0.68,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.02,
    bevelSegments: 2,
    curveSegments: 14,
  });
  chest.translate(0, 0.42, -0.34);
  parts.push(chest);

  // Raised side signal flag on +X
  const flagStaff = new THREE.BoxGeometry(0.05, 0.32, 0.06);
  flagStaff.translate(0.32, 0.72, 0.12);
  parts.push(flagStaff);

  const flagTab = new THREE.BoxGeometry(0.05, 0.14, 0.16);
  flagTab.translate(0.32, 0.84, 0.04);
  parts.push(flagTab);

  return finalizeMergedParts(parts);
}

function buildCanonicalGeometryKey(def: PieceDefinition): string {
  switch (def.shape) {
    case 'brick':
    case 'tile':
    case 'slope': {
      const studKey = def.topStudCells.map(([x, z]) => `${x},${z}`).join(';');
      return `${def.shape}|${def.width}x${def.depth}x${def.heightPlates}|${studKey}`;
    }
    case 'round_stud':
    case 'round_plate':
      return `${def.shape}|${def.heightPlates}`;
    case 'arch_portal':
    case 'window_frame':
    case 'sleigh_bells':
      return `${def.shape}|${def.width}x${def.depth}x${def.heightPlates}`;
    default:
      return def.shape;
  }
}

export class BrickGeometryCache {
  private geometries = new Map<string, THREE.BufferGeometry>();
  private edgeGeometries = new Map<string, THREE.EdgesGeometry>();

  public getCanonicalKey(kind: PieceKind): string {
    return buildCanonicalGeometryKey(getPieceDefinition(kind));
  }

  public getGeometry(kind: PieceKind): THREE.BufferGeometry {
    const def = getPieceDefinition(kind);
    const key = buildCanonicalGeometryKey(def);
    let geo = this.geometries.get(key);
    if (!geo) {
      switch (def.shape) {
        case 'brick':
        case 'tile':
          geo = createBrickOrTileGeometry(def);
          break;
        case 'slope':
          geo = createSlopeGeometry(def);
          break;
        case 'round_stud':
        case 'round_plate':
          geo = createRoundStudOrPlateGeometry(def);
          break;
        case 'pyramid_tip':
          geo = createPyramidTipGeometry();
          break;
        case 'star':
          geo = createStarTopperGeometry();
          break;
        case 'flower':
          geo = createFlowerGeometry(false);
          break;
        case 'flower_crown':
          geo = createFlowerGeometry(true);
          break;
        case 'arch_portal':
          geo = createArchPortalGeometry(def);
          break;
        case 'window_frame':
          geo = createWindowFrameGeometry(def);
          break;
        case 'sleigh_bells':
          geo = createSleighBellsGeometry(def);
          break;
        case 'lantern':
          geo = createLanternGeometry();
          break;
        case 'holly_wreath':
          geo = createHollyWreathGeometry();
          break;
        case 'snowman':
          geo = createSnowmanGeometry();
          break;
        case 'snow_flake_bough':
          geo = createSnowFlakeBoughGeometry();
          break;
        case 'mailbox':
          geo = createMailboxGeometry();
          break;
      }
      this.geometries.set(key, geo);
    }
    return geo;
  }

  public getEdgesGeometry(kind: PieceKind): THREE.EdgesGeometry {
    const def = getPieceDefinition(kind);
    const key = buildCanonicalGeometryKey(def);
    let edge = this.edgeGeometries.get(key);
    if (!edge) {
      edge = new THREE.EdgesGeometry(this.getGeometry(kind), 28);
      this.edgeGeometries.set(key, edge);
    }
    return edge;
  }

  public retainOnlyKinds(activeKinds: Iterable<PieceKind>): void {
    const keepKeys = new Set<string>();
    for (const kind of activeKinds) {
      keepKeys.add(buildCanonicalGeometryKey(getPieceDefinition(kind)));
    }
    for (const [key, geo] of this.geometries.entries()) {
      if (!keepKeys.has(key)) {
        geo.dispose();
        this.geometries.delete(key);
      }
    }
    for (const [key, edge] of this.edgeGeometries.entries()) {
      if (!keepKeys.has(key)) {
        edge.dispose();
        this.edgeGeometries.delete(key);
      }
    }
  }

  public dispose(): void {
    this.geometries.forEach((g) => g.dispose());
    this.geometries.clear();
    this.edgeGeometries.forEach((e) => e.dispose());
    this.edgeGeometries.clear();
  }
}

/**
 * Builds the composite 16x16 studded green baseplate + radial contact shadow + oak workbench
 */
export function buildBaseplateAndWorkbench(materials: MaterialLibrary): {
  workbenchGroup: THREE.Group;
  benchMesh: THREE.Mesh;
  shadowMesh: THREE.Mesh;
  baseplateHitMesh: THREE.Mesh;
  disposables: THREE.BufferGeometry[];
} {
  const disposables: THREE.BufferGeometry[] = [];
  const group = new THREE.Group();

  // 1. Warm oak studio workbench tabletop (sits below y = -0.32)
  const benchGeo = new THREE.CylinderGeometry(28, 28, 1.2, 64);
  benchGeo.translate(0, -0.92, 0);
  const benchMesh = new THREE.Mesh(benchGeo, materials.workbenchMat);
  benchMesh.receiveShadow = true;
  group.add(benchMesh);
  disposables.push(benchGeo);

  // 2. Soft radial contact shadow plane right beneath baseplate
  const shadowGeo = new THREE.PlaneGeometry(GRID_SIZE + 5.5, GRID_SIZE + 5.5);
  shadowGeo.rotateX(-Math.PI / 2);
  shadowGeo.translate(0, -0.3, 0);
  const shadowMesh = new THREE.Mesh(shadowGeo, materials.contactShadowMat);
  shadowMesh.renderOrder = 1;
  group.add(shadowMesh);
  disposables.push(shadowGeo);

  // 3. Baseplate composite group (top surface at exact y = 0!)
  const bpGroup = new THREE.Group();
  const plateThickness = 0.28;

  // Lower dark-green chamfered skirt rim
  const rimGeo = createRoundedRectExtrude(GRID_SIZE + 0.34, 0.14, GRID_SIZE + 0.34, 0.03);
  rimGeo.translate(0, -plateThickness, 0);
  const rimMesh = new THREE.Mesh(rimGeo, materials.baseplateRimMat);
  rimMesh.receiveShadow = true;
  bpGroup.add(rimMesh);
  disposables.push(rimGeo);

  // Primary 16x16 green plate slab (top face flush at y = 0)
  const slabGeo = createRoundedRectExtrude(GRID_SIZE + 0.08, plateThickness, GRID_SIZE + 0.08, 0.025);
  slabGeo.translate(0, -plateThickness, 0);
  const slabMesh = new THREE.Mesh(slabGeo, materials.baseplateMat);
  slabMesh.receiveShadow = true;
  slabMesh.castShadow = true;
  bpGroup.add(slabMesh);
  disposables.push(slabGeo);

  // 256 InstancedMesh studs across the 16x16 grid
  const studGeo = createChamferedStudGeometry();
  const studInst = new THREE.InstancedMesh(studGeo, materials.baseplateMat, GRID_SIZE * GRID_SIZE);
  studInst.receiveShadow = true;
  studInst.castShadow = true;
  const dummy = new THREE.Object3D();
  let idx = 0;
  for (let x = 0; x < GRID_SIZE; x++) {
    for (let z = 0; z < GRID_SIZE; z++) {
      dummy.position.set(x + 0.5 - GRID_SIZE / 2, 0, z + 0.5 - GRID_SIZE / 2);
      dummy.updateMatrix();
      studInst.setMatrixAt(idx++, dummy.matrix);
    }
  }
  studInst.instanceMatrix.needsUpdate = true;
  studInst.computeBoundingSphere();
  bpGroup.add(studInst);
  disposables.push(studGeo);

  // Invisible clean top raycast plane at y = 0 covering the 16x16 baseplate
  const hitGeo = new THREE.BoxGeometry(GRID_SIZE, 0.28, GRID_SIZE);
  hitGeo.translate(0, -0.14, 0);
  const hitMat = new THREE.MeshBasicMaterial({ visible: false });
  const baseplateHitMesh = new THREE.Mesh(hitGeo, hitMat);
  baseplateHitMesh.userData = { isBaseplate: true };
  bpGroup.add(baseplateHitMesh);
  disposables.push(hitGeo);

  group.add(bpGroup);

  return {
    workbenchGroup: group,
    benchMesh,
    shadowMesh,
    baseplateHitMesh,
    disposables,
  };
}
