import sampleProudJayceeFrame from '../assets/dp-frame-proud-jaycee.png';

export const DEFAULT_DP_FRAME = {
  id: 'default-proud-jaycee',
  title: 'Proud Jaycee (Official)',
  campaignTag: 'JCI Pride',
  shape: 'circle',
  scope: 'ALL_TIRUPATI_LOS',
  imageUrl: sampleProudJayceeFrame,
  allowLoName: true,
  allowUserText: true,
  loNameTopPct: 16.5,
  infoBottomPct: 22.5,
  active: true,
  isBuiltIn: true,
  downloadsCount: 0
};

export function mergeWithDefaultFrame(serverFrames = []) {
  const list = Array.isArray(serverFrames) ? serverFrames.filter(Boolean) : [];
  if (list.length === 0) return [DEFAULT_DP_FRAME];
  const hasBuiltIn = list.some((f) => f.id === DEFAULT_DP_FRAME.id);
  return hasBuiltIn ? list : [DEFAULT_DP_FRAME, ...list];
}

/**
 * Reads an uploaded frame image preserving full PNG/WebP alpha transparency
 * (unlike JPEG compression which destroys transparent holes).
 */
export function readTransparentFramePng(file, maxSize = 1080) {
  return new Promise((resolve, reject) => {
    if (!file) return reject(new Error('No file selected.'));
    if (!/^image\/(png|webp)$/i.test(file.type || '') && !/\.(png|webp)$/i.test(file.name || '')) {
      return reject(new Error('Please upload a transparent PNG or WebP frame image.'));
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file.'));
      img.onload = () => {
        const w = img.naturalWidth || maxSize;
        const h = img.naturalHeight || maxSize;
        const canvas = document.createElement('canvas');
        canvas.width = maxSize;
        canvas.height = maxSize;
        const ctx = canvas.getContext('2d');
        ctx.clearRect(0, 0, maxSize, maxSize);
        // Fit centered inside square canvas while keeping transparency
        const scale = Math.max(maxSize / w, maxSize / h);
        const dw = w * scale;
        const dh = h * scale;
        const dx = (maxSize - dw) / 2;
        const dy = (maxSize - dh) / 2;
        ctx.drawImage(img, dx, dy, dw, dh);
        // Use WebP (tiny + alpha) if supported, else PNG
        let out = canvas.toDataURL('image/png');
        if (out.length > 1600000) {
          const webp = canvas.toDataURL('image/webp', 0.9);
          if (webp.startsWith('data:image/webp')) out = webp;
        }
        resolve(out);
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}

function drawRoundedRectPath(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

export function loadImageElement(src) {
  return new Promise((resolve, reject) => {
    if (!src) return reject(new Error('Empty image source'));
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Failed to load image'));
    img.src = src;
  });
}

/**
 * Renders the final framed DP onto any canvas (e.g., 1080x1080 export or live preview).
 */
export function renderFramedDpToCanvas(canvas, {
  photoImg = null,
  frameImg = null,
  shape = 'circle',
  zoom = 1,
  offsetX = 0, // -1 to 1 normalized fraction of size
  offsetY = 0,
  rotationDeg = 0,
  loName = '',
  showLoName = true,
  loNameTopPct = 16.5,
  userName = '',
  userTrade = '',
  userPhone = '',
  showUserInfo = true,
  infoBottomPct = 22.5,
  infoStyle = 'pill', // 'pill' | 'minimal'
  clipToCircle = false
}) {
  if (!canvas) return;
  const size = canvas.width;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, size, size);

  ctx.save();
  if (clipToCircle && shape === 'circle') {
    ctx.beginPath();
    ctx.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2);
    ctx.closePath();
    ctx.clip();
  }

  // Layer 1: Clean backdrop behind photo
  if (photoImg) {
    ctx.fillStyle = '#ffffff';
  } else {
    const bgGrad = ctx.createLinearGradient(0, 0, size, size);
    bgGrad.addColorStop(0, '#eef4fb');
    bgGrad.addColorStop(1, '#dbeafe');
    ctx.fillStyle = bgGrad;
  }
  ctx.fillRect(0, 0, size, size);

  // Layer 2: User uploaded photo (with zoom, pan, rotate — clipped inside frame shape)
  if (photoImg) {
    ctx.save();
    if (shape === 'circle') {
      ctx.beginPath();
      ctx.arc(size / 2, size / 2, size * 0.495, 0, Math.PI * 2);
      ctx.closePath();
      ctx.clip();
    }
    ctx.translate(size / 2 + offsetX * size * 0.4, size / 2 + offsetY * size * 0.4);
    ctx.rotate((rotationDeg * Math.PI) / 180);
    const iw = photoImg.naturalWidth || photoImg.width;
    const ih = photoImg.naturalHeight || photoImg.height;
    const baseScale = Math.max(size / iw, size / ih);
    const drawW = iw * baseScale * zoom;
    const drawH = ih * baseScale * zoom;
    ctx.drawImage(photoImg, -drawW / 2, -drawH / 2, drawW, drawH);
    ctx.restore();
  } else {
    // Clean placeholder silhouette when no photo uploaded yet
    ctx.save();
    ctx.fillStyle = '#cbd5e1';
    ctx.beginPath();
    ctx.arc(size / 2, size * 0.43, size * 0.145, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(size / 2, size * 0.78, size * 0.27, size * 0.21, 0, Math.PI, 0, false);
    ctx.fill();
    ctx.restore();
  }

  // Layer 3: Transparent PNG frame overlay on top
  if (frameImg) {
    ctx.drawImage(frameImg, 0, 0, size, size);
  }

  // Layer 4: Optional LO Name badge (positioned cleanly inside safe circular zone)
  const cleanLo = String(loName || '').trim();
  if (showLoName && cleanLo) {
    ctx.save();
    const fontSize = Math.round(size * 0.0285);
    ctx.font = `800 ${fontSize}px Inter, system-ui, -apple-system, sans-serif`;
    const maxW = size * 0.62;
    const textW = Math.min(ctx.measureText(cleanLo).width, maxW - size * 0.06);
    const pillW = Math.max(textW + size * 0.06, size * 0.26);
    const pillH = Math.round(fontSize * 1.72);
    const px = (size - pillW) / 2;
    const py = size * (loNameTopPct / 100);

    ctx.shadowColor = 'rgba(11, 31, 68, 0.28)';
    ctx.shadowBlur = size * 0.012;
    ctx.shadowOffsetY = size * 0.003;
    drawRoundedRectPath(ctx, px, py, pillW, pillH, pillH / 2);
    ctx.fillStyle = 'rgba(11, 31, 68, 0.9)';
    ctx.fill();
    ctx.lineWidth = Math.max(2, size * 0.0028);
    ctx.strokeStyle = '#fbbf24';
    ctx.stroke();

    ctx.shadowColor = 'transparent';
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(cleanLo, size / 2, py + pillH / 2 + 1, maxW - size * 0.04);
    ctx.restore();
  }

  // Layer 5: Optional Name + Trade + Phone badge above bottom curve
  const cleanName = String(userName || '').trim();
  const cleanTrade = String(userTrade || '').trim();
  const cleanPhone = String(userPhone || '').trim();
  const hasAnyInfo = Boolean(cleanName || cleanTrade || cleanPhone);

  if (showUserInfo && hasAnyInfo) {
    ctx.save();
    const lines = [];
    if (cleanName) lines.push({ text: cleanName, role: 'name' });
    if (cleanTrade) lines.push({ text: cleanTrade, role: 'trade' });
    if (cleanPhone) lines.push({ text: `☎ ${cleanPhone}`, role: 'phone' });

    const nameSize = Math.round(size * 0.036);
    const subSize = Math.round(size * 0.025);
    const lineGap = Math.round(size * 0.007);
    const padX = Math.round(size * 0.042);
    const padY = Math.round(size * 0.018);
    const maxAllowedW = size * 0.68;

    let widest = 0;
    let totalTextH = 0;
    lines.forEach((ln, idx) => {
      const fSize = ln.role === 'name' ? nameSize : subSize;
      ctx.font = `${ln.role === 'name' ? 800 : 700} ${fSize}px Inter, system-ui, -apple-system, sans-serif`;
      const m = Math.min(ctx.measureText(ln.text).width, maxAllowedW - padX * 2);
      if (m > widest) widest = m;
      totalTextH += fSize + (idx < lines.length - 1 ? lineGap : 0);
    });

    const boxW = Math.min(maxAllowedW, Math.max(widest + padX * 2, size * 0.34));
    const boxH = totalTextH + padY * 2;
    const bx = (size - boxW) / 2;
    const by = size * (1 - infoBottomPct / 100) - boxH;

    if (infoStyle === 'pill') {
      ctx.shadowColor = 'rgba(0, 0, 0, 0.38)';
      ctx.shadowBlur = size * 0.018;
      ctx.shadowOffsetY = size * 0.005;
      drawRoundedRectPath(ctx, bx, by, boxW, boxH, Math.round(size * 0.026));
      ctx.fillStyle = 'rgba(8, 22, 47, 0.88)';
      ctx.fill();
      ctx.lineWidth = Math.max(2, size * 0.003);
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.85)';
      ctx.stroke();
      ctx.shadowColor = 'transparent';
    } else {
      // Minimal soft dark glow behind text
      ctx.shadowColor = 'rgba(0, 0, 0, 0.85)';
      ctx.shadowBlur = size * 0.014;
    }

    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    let curY = by + padY;
    for (const ln of lines) {
      const fSize = ln.role === 'name' ? nameSize : subSize;
      ctx.font = `${ln.role === 'name' ? 800 : 700} ${fSize}px Inter, system-ui, -apple-system, sans-serif`;
      ctx.fillStyle =
        ln.role === 'name'
          ? '#ffffff'
          : ln.role === 'trade'
          ? '#fbbf24'
          : '#7dd3fc';
      ctx.fillText(ln.text, size / 2, curY, boxW - padX * 1.4);
      curY += fSize + lineGap;
    }
    ctx.restore();
  }

  ctx.restore();
}
