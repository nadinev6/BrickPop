import { KitId } from '../kit/types';

export interface BoastingCardOptions {
  snapshotDataUrl: string;
  kitId: KitId;
  kitName: string;
  placedCount: number;
  totalPieces: number;
  builderName: string;
  caption?: string;
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function drawStarSticker(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  fill: string,
  stroke?: string
): void {
  ctx.save();
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = -Math.PI / 2 + (i * Math.PI) / 5;
    const px = cx + Math.cos(angle) * r;
    const py = cy + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }
  ctx.restore();
}

function drawSakuraBlossomSticker(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  petalColor: string,
  centerColor: string
): void {
  ctx.save();
  ctx.translate(cx, cy);
  for (let i = 0; i < 5; i++) {
    ctx.save();
    ctx.rotate((i * Math.PI * 2) / 5);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(-r * 0.45, -r * 0.35, -r * 0.42, -r * 0.95, -r * 0.1, -r * 0.96);
    ctx.lineTo(0, -r * 0.8);
    ctx.lineTo(r * 0.1, -r * 0.96);
    ctx.bezierCurveTo(r * 0.42, -r * 0.95, r * 0.45, -r * 0.35, 0, 0);
    ctx.closePath();
    ctx.fillStyle = petalColor;
    ctx.fill();
    ctx.strokeStyle = 'rgba(190, 24, 93, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();
  }
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.22, 0, Math.PI * 2);
  ctx.fillStyle = centerColor;
  ctx.fill();
  ctx.restore();
}

function drawSnowflakeSticker(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  color: string,
  outline: string
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = outline;
  ctx.lineWidth = 4.2;
  ctx.lineCap = 'round';
  for (let pass = 0; pass < 2; pass++) {
    ctx.strokeStyle = pass === 0 ? outline : color;
    ctx.lineWidth = pass === 0 ? 4.4 : 2.4;
    for (let i = 0; i < 6; i++) {
      ctx.save();
      ctx.rotate((i * Math.PI) / 3);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -r);
      ctx.moveTo(-r * 0.28, -r * 0.65);
      ctx.lineTo(0, -r * 0.45);
      ctx.lineTo(r * 0.28, -r * 0.65);
      ctx.stroke();
      ctx.restore();
    }
  }
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.16, 0, Math.PI * 2);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.restore();
}

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];

  const lines: string[] = [];
  let current = words[0];

  for (let i = 1; i < words.length; i++) {
    const candidate = `${current} ${words[i]}`;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      lines.push(current);
      current = words[i];
      if (lines.length >= maxLines - 1) {
        const rest = [current, ...words.slice(i + 1)].join(' ');
        let last = rest;
        while (ctx.measureText(`${last}…`).width > maxWidth && last.length > 1) {
          last = last.slice(0, -1);
        }
        lines.push(last === rest ? last : `${last.trimEnd()}…`);
        return lines;
      }
    }
  }
  lines.push(current);
  return lines;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}

export async function composeBoastingCard(
  options: BoastingCardOptions
): Promise<string> {
  if (typeof document !== 'undefined' && 'fonts' in document) {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed with fallback system fonts
    }
  }

  const width = 1200;
  const height = 1420;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return options.snapshotDataUrl;
  }

  const isSakura = options.kitId === 'sakura';
  const isSuperSakura = options.kitId === 'super_sakura';
  const isAnySakura = isSakura || isSuperSakura;
  const isGingerbread = options.kitId === 'gingerbread';
  const isSuperEvergreen = options.kitId === 'super_evergreen';
  const isWinterCottage = options.kitId === 'winter_cottage';
  const isComplete = options.placedCount >= options.totalPieces;

  // Bright, joyful theme palettes
  const theme = isAnySakura
    ? {
        bgTop: '#fff9fb',
        bgMid: '#ffedf4',
        bgBottom: '#ffd9e8',
        cardFill: '#fffafd',
        outerBorder: '#d9467a',
        innerBorder: '#f4b13e',
        studTop: '#f9a8d4',
        studBottom: '#ec4899',
        titleText: '#3b1528',
        countBg: '#d9467a',
        countBorder: '#f9a8d4',
        ribbonFillA: '#ec4899',
        ribbonFillB: '#be185d',
        ribbonTail: '#9d174d',
        rankBg: '#fef3c7',
        rankText: '#b45309',
        rankBorder: '#f59e0b',
        bubbleFill: '#ffffff',
        bubbleBorder: '#f472b6',
        bubbleText: '#4a1932',
        footerText: '#831843',
        brandAccent: '#db2777',
      }
    : isGingerbread
      ? {
          bgTop: '#fffdf8',
          bgMid: '#fdf1dc',
          bgBottom: '#f8dcb4',
          cardFill: '#fffdf9',
          outerBorder: '#b45309',
          innerBorder: '#d92638',
          studTop: '#fb7185',
          studBottom: '#d92638',
          titleText: '#3f2010',
          countBg: '#b85d19',
          countBorder: '#fbbf24',
          ribbonFillA: '#dc2626',
          ribbonFillB: '#991b1b',
          ribbonTail: '#7f1d1d',
          rankBg: '#fef3c7',
          rankText: '#92400e',
          rankBorder: '#f59e0b',
          bubbleFill: '#ffffff',
          bubbleBorder: '#e59a4c',
          bubbleText: '#3f2010',
          footerText: '#7c2d12',
          brandAccent: '#c82333',
        }
      : isSuperEvergreen
        ? {
            bgTop: '#f7fffb',
            bgMid: '#e6f9f0',
            bgBottom: '#ccf1df',
            cardFill: '#fcfffd',
            outerBorder: '#0f6b43',
            innerBorder: '#e5a93c',
            studTop: '#fb7185',
            studBottom: '#dc2626',
            titleText: '#0f2e1f',
            countBg: '#b91c1c',
            countBorder: '#fbbf24',
            ribbonFillA: '#15803d',
            ribbonFillB: '#0f5e2c',
            ribbonTail: '#083f1d',
            rankBg: '#fef3c7',
            rankText: '#92400e',
            rankBorder: '#f59e0b',
            bubbleFill: '#ffffff',
            bubbleBorder: '#34d399',
            bubbleText: '#143325',
            footerText: '#0f6b43',
            brandAccent: '#b91c1c',
          }
        : isWinterCottage
          ? {
              bgTop: '#f6fbff',
              bgMid: '#e4f2fe',
              bgBottom: '#cbe4fb',
              cardFill: '#fbfdff',
              outerBorder: '#1b4988',
              innerBorder: '#5ca4d6',
              studTop: '#7dd3fc',
              studBottom: '#0284c7',
              titleText: '#132a4a',
              countBg: '#c92323',
              countBorder: '#fbbf24',
              ribbonFillA: '#1d4ed8',
              ribbonFillB: '#1e3a8a',
              ribbonTail: '#172554',
              rankBg: '#fef3c7',
              rankText: '#92400e',
              rankBorder: '#f59e0b',
              bubbleFill: '#ffffff',
              bubbleBorder: '#5ca4d6',
              bubbleText: '#132a4a',
              footerText: '#1e3a8a',
              brandAccent: '#c92323',
            }
          : {
              bgTop: '#fffdf7',
              bgMid: '#fef5e1',
              bgBottom: '#fde8c5',
              cardFill: '#fffef9',
              outerBorder: '#c82333',
              innerBorder: '#e5a93c',
              studTop: '#4ade80',
              studBottom: '#16a34a',
              titleText: '#1e2923',
              countBg: '#166534',
              countBorder: '#4ade80',
              ribbonFillA: '#dc2626',
              ribbonFillB: '#b91c1c',
              ribbonTail: '#7f1d1d',
              rankBg: '#fef3c7',
              rankText: '#b45309',
              rankBorder: '#f59e0b',
              bubbleFill: '#ffffff',
              bubbleBorder: '#e5a93c',
              bubbleText: '#292524',
              footerText: '#166534',
              brandAccent: '#c82333',
            };

  // 1. Bright Card Backdrop
  const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
  bgGrad.addColorStop(0, theme.bgTop);
  bgGrad.addColorStop(0.55, theme.bgMid);
  bgGrad.addColorStop(1, theme.bgBottom);
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  // Light outer-margin confetti accents
  for (let i = 0; i < 24; i++) {
    const dx = ((i * 223 + 57) % (width - 60)) + 30;
    const dy = ((i * 293 + 41) % (height - 60)) + 30;
    ctx.fillStyle =
      i % 2 === 0
        ? isAnySakura
          ? 'rgba(244, 114, 182, 0.11)'
          : isGingerbread
            ? 'rgba(217, 38, 56, 0.1)'
            : isWinterCottage
              ? 'rgba(56, 189, 248, 0.14)'
              : 'rgba(220, 38, 38, 0.09)'
        : 'rgba(245, 158, 11, 0.12)';
    ctx.beginPath();
    ctx.arc(dx, dy, 4 + (i % 3) * 2, 0, Math.PI * 2);
    ctx.fill();
  }

  // 2. Main Card Geometry & Flush-Mounted Top LEGO Studs
  const pad = 44;
  const cardX = pad;
  const cardY = 56;
  const cardW = width - pad * 2;
  const cardH = height - 98;

  const studCount = 10;
  const studSpacing = 94;
  const studStartX = width / 2 - ((studCount - 1) * studSpacing) / 2;
  const studW = 54;
  const studH = 16;
  const studY = cardY - 13;

  // Draw card shadow first so studs and card read as one unified brick piece
  ctx.save();
  ctx.shadowColor = isAnySakura ? 'rgba(190, 24, 93, 0.16)' : 'rgba(120, 53, 15, 0.15)';
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 9;
  drawRoundedRectPath(ctx, cardX, cardY, cardW, cardH, 28);
  ctx.fillStyle = theme.cardFill;
  ctx.fill();
  ctx.restore();

  // Molded studs seated directly behind the card's top border (no floating gap)
  for (let i = 0; i < studCount; i++) {
    const sx = studStartX + i * studSpacing;
    const x0 = sx - studW / 2;
    const r = 6;
    const studGrad = ctx.createLinearGradient(sx, studY, sx, cardY);
    studGrad.addColorStop(0, theme.studTop);
    studGrad.addColorStop(1, theme.studBottom);

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(x0, cardY + 3);
    ctx.lineTo(x0, studY + r);
    ctx.quadraticCurveTo(x0, studY, x0 + r, studY);
    ctx.lineTo(x0 + studW - r, studY);
    ctx.quadraticCurveTo(x0 + studW, studY, x0 + studW, studY + r);
    ctx.lineTo(x0 + studW, cardY + 3);
    ctx.closePath();
    ctx.fillStyle = studGrad;
    ctx.fill();

    // Crisp outer rim tying stud into the card's outer border
    ctx.strokeStyle = theme.outerBorder;
    ctx.lineWidth = 3;
    ctx.stroke();

    // Subtle top specular gleam inside stud
    ctx.beginPath();
    ctx.moveTo(x0 + r + 2, studY + 2.5);
    ctx.lineTo(x0 + studW - r - 2, studY + 2.5);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }

  // Main Card Fill + Outer & Inner Trim (overlaps base of studs cleanly)
  drawRoundedRectPath(ctx, cardX, cardY, cardW, cardH, 28);
  ctx.fillStyle = theme.cardFill;
  ctx.fill();
  ctx.strokeStyle = theme.outerBorder;
  ctx.lineWidth = 5;
  ctx.stroke();

  drawRoundedRectPath(ctx, cardX + 14, cardY + 14, cardW - 28, cardH - 28, 20);
  ctx.strokeStyle = theme.innerBorder;
  ctx.lineWidth = 3;
  ctx.stroke();

  // 3. Clean Single-Row Header: Kit Title (Left) + Brick Count Pill (Right)
  const innerLeft = pad + 42;
  const innerRight = width - pad - 42;
  const headerCenterY = 122;

  const countLabel = `${options.placedCount}/${options.totalPieces} BRICKS${isComplete ? '!' : ''}`;
  ctx.font = '700 22px "Outfit", system-ui, sans-serif';
  const countPillW = Math.max(206, ctx.measureText(countLabel).width + 44);
  const countPillH = 48;
  const countPillX = innerRight - countPillW;
  const countPillY = headerCenterY - countPillH / 2;

  // Kit Title aligned on the same horizontal centerline
  const maxTitleW = countPillX - innerLeft - 24;
  let titleFontSize = 42;
  ctx.font = `700 ${titleFontSize}px "Outfit", system-ui, sans-serif`;
  while (ctx.measureText(options.kitName).width > maxTitleW && titleFontSize > 28) {
    titleFontSize -= 2;
    ctx.font = `700 ${titleFontSize}px "Outfit", system-ui, sans-serif`;
  }
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillStyle = theme.titleText;
  ctx.fillText(options.kitName, innerLeft, headerCenterY + 1);

  // Brick Count Badge aligned horizontally with Kit Title
  ctx.save();
  ctx.shadowColor = isAnySakura ? 'rgba(217, 70, 122, 0.18)' : 'rgba(22, 101, 52, 0.18)';
  ctx.shadowBlur = 10;
  ctx.shadowOffsetY = 3;
  drawRoundedRectPath(ctx, countPillX, countPillY, countPillW, countPillH, 16);
  ctx.fillStyle = theme.countBg;
  ctx.fill();
  ctx.restore();

  drawRoundedRectPath(ctx, countPillX, countPillY, countPillW, countPillH, 16);
  ctx.strokeStyle = theme.countBorder;
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 22px "Outfit", system-ui, sans-serif';
  ctx.fillText(countLabel, countPillX + countPillW / 2, headerCenterY + 1);

  // 4. 3D Build Snapshot Viewport Frame
  const frameX = innerLeft;
  const frameY = 172;
  const frameW = innerRight - innerLeft;
  const frameH = 780;

  ctx.save();
  drawRoundedRectPath(ctx, frameX, frameY, frameW, frameH, 22);
  ctx.clip();

  ctx.fillStyle = isAnySakura ? '#fde8f0' : '#dbeafe';
  ctx.fillRect(frameX, frameY, frameW, frameH);

  try {
    const img = await loadImage(options.snapshotDataUrl);
    const imgAspect = img.width / Math.max(1, img.height);
    const frameAspect = frameW / frameH;
    let drawW = frameW;
    let drawH = frameH;
    let drawX = frameX;
    let drawY = frameY;

    if (imgAspect > frameAspect) {
      drawH = frameH;
      drawW = frameH * imgAspect;
      drawX = frameX - (drawW - frameW) / 2;
    } else {
      drawW = frameW;
      drawH = frameW / imgAspect;
      drawY = frameY - (drawH - frameH) / 2;
    }
    ctx.drawImage(img, drawX, drawY, drawW, drawH);
  } catch {
    ctx.fillStyle = '#fce7f3';
    ctx.fillRect(frameX, frameY, frameW, frameH);
  }
  ctx.restore();

  // Crisp bright frame stroke around snapshot
  drawRoundedRectPath(ctx, frameX, frameY, frameW, frameH, 22);
  ctx.strokeStyle = theme.innerBorder;
  ctx.lineWidth = 4;
  ctx.stroke();

  // Two subtle diagonal corner accents on the 3D snapshot frame
  if (isAnySakura) {
    drawSakuraBlossomSticker(ctx, frameX + 26, frameY + 26, 20, '#fda4af', '#fde047');
    drawStarSticker(ctx, frameX + frameW - 28, frameY + frameH - 28, 16, 7.5, '#facc15', '#d97706');
  } else if (isGingerbread) {
    drawStarSticker(ctx, frameX + 26, frameY + 26, 17, 8, '#facc15', '#b45309');
    drawStarSticker(ctx, frameX + frameW - 28, frameY + frameH - 28, 16, 7.5, '#4ec994', '#15803d');
  } else if (isSuperEvergreen) {
    drawStarSticker(ctx, frameX + 26, frameY + 26, 17, 8, '#facc15', '#b45309');
    drawStarSticker(ctx, frameX + frameW - 28, frameY + frameH - 28, 16, 7.5, '#ef4444', '#991b1b');
  } else if (isWinterCottage) {
    drawSnowflakeSticker(ctx, frameX + 28, frameY + 28, 16, '#e0f2fe', '#1b4988');
    drawStarSticker(ctx, frameX + frameW - 28, frameY + frameH - 28, 16, 7.5, '#facc15', '#b45309');
  } else {
    drawStarSticker(ctx, frameX + 26, frameY + 26, 17, 8, '#facc15', '#b45309');
    drawStarSticker(ctx, frameX + frameW - 28, frameY + frameH - 28, 16, 7.5, '#4ade80', '#15803d');
  }

  // 5. Tightly Grouped Builder Badge + Name Ribbon + Speech Bubble
  const rankY = frameY + frameH + 24;
  const rankH = 36;
  const rankLabel = isSuperSakura
    ? isComplete
      ? '★ GRAND SAKURA MASTER ★'
      : '★ SUPER SAKURA BUILDER ★'
    : isSakura
      ? isComplete
        ? '★ SAKURA STAR BUILDER ★'
        : '★ SAKURA TREE BUILDER ★'
      : isGingerbread
        ? isComplete
          ? '★ MASTER GINGERBREAD BAKER ★'
          : '★ SWEET CANDY BUILDER ★'
        : isSuperEvergreen
          ? isComplete
            ? '★ GRAND EVERGREEN BUILDER ★'
            : '★ SUPER EVERGREEN BUILDER ★'
          : isWinterCottage
            ? isComplete
              ? '★ WINTER VILLAGE ARCHITECT ★'
              : '★ WINTER VILLAGE BUILDER ★'
            : isComplete
              ? '★ SUPER HOLIDAY BUILDER ★'
              : '★ STAR BUILDER ★';
  ctx.font = '700 19px "Outfit", system-ui, sans-serif';
  const rankW = ctx.measureText(rankLabel).width + 40;
  drawRoundedRectPath(ctx, width / 2 - rankW / 2, rankY, rankW, rankH, 18);
  ctx.fillStyle = theme.rankBg;
  ctx.fill();
  ctx.strokeStyle = theme.rankBorder;
  ctx.lineWidth = 2.5;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = theme.rankText;
  ctx.fillText(rankLabel, width / 2, rankY + rankH / 2 + 0.5);

  // Celebratory Ribbon Banner tightly below Builder Badge
  const ribbonY = rankY + rankH + 14;
  const ribbonH = 92;
  const cleanName = options.builderName.trim() || 'Super Builder';
  let nameFontSize = 56;
  ctx.font = `700 ${nameFontSize}px "Outfit", system-ui, sans-serif`;
  while (ctx.measureText(cleanName).width > frameW - 180 && nameFontSize > 32) {
    nameFontSize -= 2;
    ctx.font = `700 ${nameFontSize}px "Outfit", system-ui, sans-serif`;
  }
  const nameTextW = ctx.measureText(cleanName).width;
  const ribbonW = Math.min(frameW - 68, Math.max(440, nameTextW + 124));
  const ribbonX = width / 2 - ribbonW / 2;

  // Notched ribbon tails
  ctx.fillStyle = theme.ribbonTail;
  ctx.beginPath();
  ctx.moveTo(ribbonX - 34, ribbonY + 14);
  ctx.lineTo(ribbonX + 12, ribbonY + 14);
  ctx.lineTo(ribbonX + 12, ribbonY + ribbonH + 6);
  ctx.lineTo(ribbonX - 34, ribbonY + ribbonH + 6);
  ctx.lineTo(ribbonX - 16, ribbonY + ribbonH / 2 + 10);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(ribbonX + ribbonW + 34, ribbonY + 14);
  ctx.lineTo(ribbonX + ribbonW - 12, ribbonY + 14);
  ctx.lineTo(ribbonX + ribbonW - 12, ribbonY + ribbonH + 6);
  ctx.lineTo(ribbonX + ribbonW + 34, ribbonY + ribbonH + 6);
  ctx.lineTo(ribbonX + ribbonW + 16, ribbonY + ribbonH / 2 + 10);
  ctx.closePath();
  ctx.fill();

  // Main ribbon body
  const ribGrad = ctx.createLinearGradient(0, ribbonY, 0, ribbonY + ribbonH);
  ribGrad.addColorStop(0, theme.ribbonFillA);
  ribGrad.addColorStop(1, theme.ribbonFillB);
  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.14)';
  ctx.shadowBlur = 10;
  ctx.shadowOffsetY = 5;
  drawRoundedRectPath(ctx, ribbonX, ribbonY, ribbonW, ribbonH, 22);
  ctx.fillStyle = ribGrad;
  ctx.fill();
  ctx.restore();

  drawRoundedRectPath(ctx, ribbonX, ribbonY, ribbonW, ribbonH, 22);
  ctx.strokeStyle = '#fde68a';
  ctx.lineWidth = 3.5;
  ctx.stroke();

  drawStarSticker(ctx, ribbonX + 32, ribbonY + ribbonH / 2, 13, 6, '#fde047');
  drawStarSticker(ctx, ribbonX + ribbonW - 32, ribbonY + ribbonH / 2, 13, 6, '#fde047');

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffffff';
  ctx.font = `700 ${nameFontSize}px "Outfit", system-ui, sans-serif`;
  ctx.fillText(cleanName, width / 2, ribbonY + ribbonH / 2 + 1);

  // Speech-Bubble Banner tightly below Name Ribbon
  const bubbleY = ribbonY + ribbonH + 22;
  const bubbleW = frameW - 68;
  const bubbleX = width / 2 - bubbleW / 2;
  const bubbleH = 102;

  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.05)';
  ctx.shadowBlur = 8;
  ctx.shadowOffsetY = 3;
  drawRoundedRectPath(ctx, bubbleX, bubbleY, bubbleW, bubbleH, 20);
  ctx.fillStyle = theme.bubbleFill;
  ctx.fill();
  ctx.restore();

  drawRoundedRectPath(ctx, bubbleX, bubbleY, bubbleW, bubbleH, 20);
  ctx.strokeStyle = theme.bubbleBorder;
  ctx.lineWidth = 3;
  ctx.stroke();

  // Compact pointer triangle pointing toward name ribbon
  ctx.beginPath();
  ctx.moveTo(width / 2 - 14, bubbleY + 2);
  ctx.lineTo(width / 2, bubbleY - 12);
  ctx.lineTo(width / 2 + 14, bubbleY + 2);
  ctx.closePath();
  ctx.fillStyle = theme.bubbleFill;
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(width / 2 - 14, bubbleY);
  ctx.lineTo(width / 2, bubbleY - 12);
  ctx.lineTo(width / 2 + 14, bubbleY);
  ctx.strokeStyle = theme.bubbleBorder;
  ctx.lineWidth = 3;
  ctx.stroke();

  const cleanCaption = options.caption?.trim() ?? '';
  const displayQuote =
    cleanCaption.length > 0
      ? `“${cleanCaption}”`
      : isComplete
        ? `“I snapped all ${options.totalPieces} bricks together to crown my ${options.kitName}!”`
        : `“Building my ${options.kitName} — ${options.placedCount} bricks snapped so far!”`;

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = theme.bubbleText;
  ctx.font = '600 24px "Plus Jakarta Sans", system-ui, sans-serif';
  const lines = wrapLines(ctx, displayQuote, bubbleW - 72, 2);
  if (lines.length === 1) {
    ctx.fillText(lines[0], width / 2, bubbleY + bubbleH / 2);
  } else {
    ctx.fillText(lines[0], width / 2, bubbleY + bubbleH / 2 - 16);
    ctx.fillText(lines[1], width / 2, bubbleY + bubbleH / 2 + 16);
  }

  // 6. BrickPop Footer Strip
  const footerLineY = bubbleY + bubbleH + 28;
  ctx.strokeStyle = isAnySakura ? 'rgba(217, 70, 122, 0.22)' : 'rgba(200, 35, 51, 0.2)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(innerLeft, footerLineY);
  ctx.lineTo(innerRight, footerLineY);
  ctx.stroke();

  const dateLabel = new Date().toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });

  ctx.textBaseline = 'top';
  ctx.textAlign = 'left';
  ctx.fillStyle = theme.footerText;
  ctx.font = '600 19px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(`${options.kitName} · ${dateLabel}`, innerLeft, footerLineY + 16);

  ctx.textAlign = 'right';
  ctx.fillStyle = theme.brandAccent;
  ctx.font = '700 25px "Outfit", system-ui, sans-serif';
  ctx.fillText('BrickPop', innerRight, footerLineY + 13);

  return canvas.toDataURL('image/png');
}
