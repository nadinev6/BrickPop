import * as THREE from 'three';
import { MaterialVariant } from '../kit/types';

export interface MaterialLibrary {
  bricks: Record<MaterialVariant, THREE.MeshPhysicalMaterial>;
  bricksXray: Record<MaterialVariant, THREE.MeshPhysicalMaterial>;
  baseplateMat: THREE.MeshPhysicalMaterial;
  baseplateRimMat: THREE.MeshStandardMaterial;
  workbenchMat: THREE.MeshStandardMaterial;
  contactShadowMat: THREE.MeshBasicMaterial;
  ghostGuideMat: THREE.MeshPhysicalMaterial;
  ghostLineMat: THREE.LineBasicMaterial;
  previewValidMat: THREE.MeshPhysicalMaterial;
  previewInvalidMat: THREE.MeshPhysicalMaterial;
  removeHighlightMat: THREE.MeshPhysicalMaterial;
  textures: THREE.Texture[];
  dispose: () => void;
}

function createMicroGrainBumpTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = 122 + Math.floor(Math.random() * 14);
    img.data[i] = v;
    img.data[i + 1] = v;
    img.data[i + 2] = v;
    img.data[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
  tex.colorSpace = THREE.NoColorSpace;
  return tex;
}

function createWorkbenchWoodTextures(maxAnisotropy: number): {
  map: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} {
  const w = 512;
  const h = 512;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = w;
  colorCanvas.height = h;
  const cCtx = colorCanvas.getContext('2d')!;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = w;
  roughCanvas.height = h;
  const rCtx = roughCanvas.getContext('2d')!;

  // Warm Scandinavian studio oak tabletop base
  cCtx.fillStyle = '#3b2f26';
  cCtx.fillRect(0, 0, w, h);

  rCtx.fillStyle = '#b8b8b8';
  rCtx.fillRect(0, 0, w, h);

  // Horizontal planks & subtle wood grain fibers
  const plankCount = 6;
  const plankH = h / plankCount;
  for (let p = 0; p < plankCount; p++) {
    const y0 = p * plankH;
    const toneShift = ((p * 37) % 14) - 7;
    cCtx.fillStyle = `rgb(${58 + toneShift}, ${46 + toneShift}, ${37 + toneShift})`;
    cCtx.fillRect(0, y0, w, plankH - 1.5);

    // Subtle grain streaks
    for (let g = 0; g < 36; g++) {
      const gy = y0 + Math.random() * (plankH - 3);
      const alpha = 0.04 + Math.random() * 0.06;
      cCtx.fillStyle = g % 2 === 0 ? `rgba(25, 17, 12, ${alpha})` : `rgba(110, 88, 70, ${alpha * 0.7})`;
      cCtx.fillRect(0, gy, w, 1 + Math.random() * 1.6);

      rCtx.fillStyle = g % 2 === 0 ? 'rgba(210,210,210,0.2)' : 'rgba(145,145,145,0.2)';
      rCtx.fillRect(0, gy, w, 1.2);
    }

    // Plank seam
    cCtx.fillStyle = 'rgba(18, 14, 11, 0.55)';
    cCtx.fillRect(0, y0 + plankH - 1.5, w, 1.5);
  }

  // Soft studio mat / grid markings subtly etched into center workbench zone
  cCtx.strokeStyle = 'rgba(255, 240, 220, 0.03)';
  cCtx.lineWidth = 1;
  for (let x = 0; x <= w; x += 64) {
    cCtx.beginPath();
    cCtx.moveTo(x, 0);
    cCtx.lineTo(x, h);
    cCtx.stroke();
  }
  for (let y = 0; y <= h; y += 64) {
    cCtx.beginPath();
    cCtx.moveTo(0, y);
    cCtx.lineTo(w, y);
    cCtx.stroke();
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(3, 3);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = maxAnisotropy;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(3, 3);
  roughnessMap.colorSpace = THREE.NoColorSpace;
  roughnessMap.anisotropy = maxAnisotropy;

  return { map, roughnessMap };
}

function createRadialContactShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(size / 2, size / 2, size * 0.14, size / 2, size / 2, size * 0.5);
  grad.addColorStop(0, 'rgba(8, 6, 4, 0.65)');
  grad.addColorStop(0.55, 'rgba(8, 6, 4, 0.3)');
  grad.addColorStop(1, 'rgba(8, 6, 4, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createMaterialLibrary(
  isSoftwareGl: boolean,
  maxAnisotropy: number
): MaterialLibrary {
  const absBump = createMicroGrainBumpTexture();
  absBump.anisotropy = maxAnisotropy;
  const wood = createWorkbenchWoodTextures(maxAnisotropy);
  const contactTex = createRadialContactShadowTexture();

  const makeAbs = (hex: number, roughness = 0.24, bumpScale = 0.004) =>
    new THREE.MeshPhysicalMaterial({
      color: hex,
      roughness,
      metalness: 0.02,
      clearcoat: 0.48,
      clearcoatRoughness: 0.16,
      bumpMap: absBump,
      bumpScale,
      envMapIntensity: 1.0,
    });

  const makeTranslucent = (hex: number, emissiveHex: number, emissiveIntensity = 0.12) =>
    new THREE.MeshPhysicalMaterial({
      color: hex,
      roughness: 0.08,
      metalness: 0.02,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
      ior: 1.52,
      thickness: 0.6,
      transmission: isSoftwareGl ? 0 : 0.72,
      transparent: true,
      opacity: isSoftwareGl ? 0.78 : 0.96,
      attenuationColor: new THREE.Color(hex),
      attenuationDistance: 1.4,
      emissive: emissiveHex,
      emissiveIntensity,
    });

  const bricks: Record<MaterialVariant, THREE.MeshPhysicalMaterial> = {
    abs_brown: makeAbs(0x6b4423, 0.34),
    abs_reddish_brown: makeAbs(0x823f24, 0.32),
    abs_red: makeAbs(0xc92323, 0.2),
    abs_pine_deep: makeAbs(0x0e4023, 0.27),
    abs_dark_green: makeAbs(0x155430, 0.25),
    abs_green: makeAbs(0x1e7a43, 0.23),
    abs_bright_green: makeAbs(0x3ba644, 0.21),
    abs_white: makeAbs(0xf4f6f8, 0.28),
    abs_royal_blue: makeAbs(0x1d4ed8, 0.2),
    metal_gold: new THREE.MeshPhysicalMaterial({
      color: 0xe6b847,
      metalness: 0.92,
      roughness: 0.2,
      anisotropy: 0.65,
      clearcoat: 0.35,
      clearcoatRoughness: 0.15,
      envMapIntensity: 1.25,
    }),
    trans_red: makeTranslucent(0xe62e3d, 0x8a0d18, 0.14),
    trans_gold: makeTranslucent(0xf5b82e, 0x996408, 0.16),
    trans_blue: makeTranslucent(0x2596f3, 0x0a498a, 0.14),
    trans_yellow_star: makeTranslucent(0xffd633, 0xffaa00, 0.28),
    trans_emerald: makeTranslucent(0x10b981, 0x047857, 0.22),
    trans_frost_ice: makeTranslucent(0x7dd3fc, 0x0284c7, 0.22),
    // Sakura Christmas Tree materials
    abs_bark: makeAbs(0x4f3833, 0.36),
    abs_coral: makeAbs(0xdf5582, 0.21),
    abs_deep_sakura: makeAbs(0xc94b7c, 0.24),
    abs_sakura: makeAbs(0xeb7ca6, 0.22),
    abs_pale_sakura: makeAbs(0xf7b6cf, 0.2),
    abs_petal_white: makeAbs(0xfff3f7, 0.26),
    trans_sakura_pink: makeTranslucent(0xff477e, 0xa81344, 0.16),
    trans_jade: makeTranslucent(0x5cd6c8, 0x107a6f, 0.15),
    // Gingerbread House materials
    abs_gingerbread: makeAbs(0xb86f38, 0.42),
    abs_dark_cocoa: makeAbs(0x54311e, 0.35),
    abs_icing_white: makeAbs(0xfaf7f2, 0.22),
    abs_peppermint_red: makeAbs(0xd92638, 0.18),
    abs_mint_green: makeAbs(0x4ec994, 0.2),
    trans_amber_glow: makeTranslucent(0xffb732, 0xff8c00, 0.34),
    trans_berry_candy: makeTranslucent(0xff4f8b, 0xb51754, 0.18),
    // Sakura Bonsai materials
    abs_black_pot: makeAbs(0x1c1e24, 0.28),
    abs_spring_lime: makeAbs(0x84cc16, 0.24),
    abs_pebble_tan: makeAbs(0xc29b61, 0.36),
    // Winter Village Cottage materials
    abs_cottage_blue: makeAbs(0x5ca4d6, 0.22),
    abs_navy_trim: makeAbs(0x1b365d, 0.24),
    abs_stone_gray: makeAbs(0x686e78, 0.34),
    abs_dark_stone: makeAbs(0x343842, 0.36),
    abs_cobble_gray: makeAbs(0x9ea4ae, 0.3),
  };

  const bricksXray = {} as Record<MaterialVariant, THREE.MeshPhysicalMaterial>;
  (Object.keys(bricks) as MaterialVariant[]).forEach((key) => {
    const src = bricks[key];
    bricksXray[key] = new THREE.MeshPhysicalMaterial({
      color: src.color.clone(),
      roughness: 0.35,
      metalness: src.metalness * 0.5,
      transparent: true,
      opacity: 0.26,
      depthWrite: false,
    });
  });

  const baseplateMat = makeAbs(0x2b823f, 0.28, 0.005);
  const baseplateRimMat = new THREE.MeshStandardMaterial({
    color: 0x206530,
    roughness: 0.42,
    metalness: 0.05,
  });

  const workbenchMat = new THREE.MeshStandardMaterial({
    map: wood.map,
    roughnessMap: wood.roughnessMap,
    roughness: 0.78,
    metalness: 0.04,
  });

  const contactShadowMat = new THREE.MeshBasicMaterial({
    map: contactTex,
    transparent: true,
    depthWrite: false,
    opacity: 0.55,
  });

  const ghostGuideMat = new THREE.MeshPhysicalMaterial({
    color: 0xd6dae2,
    emissive: 0x2a2e38,
    emissiveIntensity: 0.14,
    roughness: 0.34,
    metalness: 0.04,
    clearcoat: 0.25,
    clearcoatRoughness: 0.22,
    bumpMap: absBump,
    bumpScale: 0.003,
  });

  const ghostLineMat = new THREE.LineBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.72,
  });

  const previewValidMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    emissive: 0xdbe2ec,
    emissiveIntensity: 0.24,
    roughness: 0.2,
    metalness: 0.02,
    clearcoat: 0.55,
    clearcoatRoughness: 0.12,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });

  const previewInvalidMat = new THREE.MeshPhysicalMaterial({
    color: 0x9ca3af,
    emissive: 0x374151,
    emissiveIntensity: 0.16,
    roughness: 0.42,
    metalness: 0.05,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });

  const removeHighlightMat = new THREE.MeshPhysicalMaterial({
    color: 0xf8fafc,
    emissive: 0xe5e7eb,
    emissiveIntensity: 0.34,
    roughness: 0.18,
    metalness: 0.04,
    clearcoat: 0.6,
    clearcoatRoughness: 0.1,
  });

  const textures = [absBump, wood.map, wood.roughnessMap, contactTex];

  return {
    bricks,
    bricksXray,
    baseplateMat,
    baseplateRimMat,
    workbenchMat,
    contactShadowMat,
    ghostGuideMat,
    ghostLineMat,
    previewValidMat,
    previewInvalidMat,
    removeHighlightMat,
    textures,
    dispose: () => {
      Object.values(bricks).forEach((m) => m.dispose());
      Object.values(bricksXray).forEach((m) => m.dispose());
      baseplateMat.dispose();
      baseplateRimMat.dispose();
      workbenchMat.dispose();
      contactShadowMat.dispose();
      ghostGuideMat.dispose();
      ghostLineMat.dispose();
      previewValidMat.dispose();
      previewInvalidMat.dispose();
      removeHighlightMat.dispose();
      textures.forEach((t) => t.dispose());
    },
  };
}
