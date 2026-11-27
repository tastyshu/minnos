/**
 * 1080x1920 dikey Minnoş Wrapped 2026 Hatıra Kartı PNG üreticisi (saf HTML5 Canvas).
 * Ekrandaki kart tasarımının (arka plan glow/halka/parıltı efektleri, 426 anı,
 * fotoğraflı Yılın Karesi, Minnoş Türleri, DGKO) birebir yüksek çözünürlüklü karşılığıdır.
 */

function drawRoundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawFourPointStar(ctx, cx, cy, outerR, innerR, color) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (i * Math.PI) / 4 - Math.PI / 2;
    const x = cx + Math.cos(angle) * r;
    const y = cy + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function loadImage(src) {
  return new Promise((resolve) => {
    if (!src) {
      resolve(null);
      return;
    }
    const img = new Image();
    if (window.location.protocol !== 'file:') {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function drawCoverImage(ctx, img, x, y, w, h, radius) {
  ctx.save();
  drawRoundedRect(ctx, x, y, w, h, radius);
  ctx.clip();

  const imgRatio = img.naturalWidth / img.naturalHeight;
  const boxRatio = w / h;
  let dw = w;
  let dh = h;
  let dx = x;
  let dy = y;

  if (imgRatio > boxRatio) {
    dw = h * imgRatio;
    dx = x - (dw - w) / 2;
  } else {
    dh = w / imgRatio;
    dy = y - (dh - h) / 2;
  }

  ctx.drawImage(img, dx, dy, dw, dh);
  ctx.restore();
}

function drawBackdropEffects(ctx, W, H, theme) {
  // 1. Sağ üst & sol alt yumuşak radyal ışık lekeleri
  const g1 = ctx.createRadialGradient(W * 0.88, H * 0.14, 10, W * 0.88, H * 0.14, 560);
  g1.addColorStop(0, theme.glow1);
  g1.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g1;
  ctx.fillRect(0, 0, W, H);

  const g2 = ctx.createRadialGradient(W * 0.12, H * 0.78, 10, W * 0.12, H * 0.78, 580);
  g2.addColorStop(0, theme.glow2);
  g2.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g2;
  ctx.fillRect(0, 0, W, H);

  // 2. İnce dekoratif geometrik halkalar
  ctx.save();
  ctx.strokeStyle = theme.ring;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(W * 0.94, H * 0.16, 260, 0, Math.PI * 2);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(W * 0.06, H * 0.84, 300, 0, Math.PI * 2);
  ctx.stroke();

  ctx.setLineDash([8, 14]);
  ctx.beginPath();
  ctx.arc(W * 0.94, H * 0.16, 330, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // 3. Zarif 4 köşeli parıltı yıldızları & soft noktalar
  const stars = [
    [W * 0.84, H * 0.17, 18, 5],
    [W * 0.14, H * 0.25, 13, 4],
    [W * 0.88, H * 0.67, 16, 4.5],
    [W * 0.16, H * 0.82, 12, 3.5],
  ];
  for (const [sx, sy, outerR, innerR] of stars) {
    drawFourPointStar(ctx, sx, sy, outerR, innerR, theme.sparkle);
  }

  const dots = [
    [W * 0.72, H * 0.12, 5],
    [W * 0.91, H * 0.29, 6],
    [W * 0.11, H * 0.42, 4.5],
    [W * 0.86, H * 0.54, 4.5],
    [W * 0.24, H * 0.86, 5.5],
    [W * 0.78, H * 0.82, 4.5],
    [W * 0.64, H * 0.22, 3.5],
    [W * 0.32, H * 0.16, 3.5],
  ];
  ctx.save();
  ctx.fillStyle = theme.sparkle;
  for (const [dx, dy, dr] of dots) {
    ctx.beginPath();
    ctx.arc(dx, dy, dr, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export async function renderStoryPosterPng({ config, theme }) {
  const W = 1080;
  const H = 1920;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  const { meta, stats } = config;
  const pad = 88;
  const innerW = W - pad * 2;

  const [coverImg] = await Promise.all([
    loadImage(stats.photoOfTheYear.image),
    document.fonts?.ready
      ? Promise.race([document.fonts.ready.catch(() => {}), new Promise((r) => setTimeout(r, 800))])
      : Promise.resolve(),
  ]);

  // 1. Kart zemini + arka plan efektleri
  ctx.fillStyle = theme.bg;
  ctx.fillRect(0, 0, W, H);
  drawBackdropEffects(ctx, W, H, theme);

  // 2. Üst ince vurgu şeridi
  ctx.fillStyle = theme.accent;
  ctx.fillRect(0, 0, W, 12);

  // 3. Başlık (MİNNOŞ WRAPPED  /  2026)
  ctx.fillStyle = theme.ink;
  ctx.font = '800 30px "DM Sans", system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('MİNNOŞ WRAPPED', pad, 122);

  ctx.fillStyle = theme.accent;
  ctx.font = '900 34px "DM Sans", system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(String(meta.year), W - pad, 122);

  ctx.fillStyle = theme.border;
  ctx.fillRect(pad, 156, innerW, 2);

  // 4. Ana istatistik: sadece "426 anı"
  const heroBaseY = 398;
  ctx.textAlign = 'left';
  ctx.fillStyle = theme.ink;
  ctx.font = '900 206px "DM Sans", system-ui, sans-serif';
  const numStr = String(stats.totalContent);
  ctx.fillText(numStr, pad - 8, heroBaseY);

  const numW = ctx.measureText(numStr).width;
  ctx.fillStyle = theme.accent;
  ctx.font = '800 66px "DM Sans", system-ui, sans-serif';
  ctx.fillText('anı', pad + numW + 22, heroBaseY - 14);

  // 5. Yılın Karesi kartı (fotoğraf + başlık + tarih)
  const potyX = pad;
  const potyY = 472;
  const potyW = innerW;
  const potyH = 440;

  ctx.fillStyle = theme.surface;
  drawRoundedRect(ctx, potyX, potyY, potyW, potyH, 34);
  ctx.fill();

  ctx.strokeStyle = theme.border;
  ctx.lineWidth = 2;
  drawRoundedRect(ctx, potyX, potyY, potyW, potyH, 34);
  ctx.stroke();

  const thumbPad = 36;
  const thumbSize = potyH - thumbPad * 2;
  const thumbX = potyX + thumbPad;
  const thumbY = potyY + thumbPad;

  ctx.fillStyle = theme.photoBg;
  drawRoundedRect(ctx, thumbX - 8, thumbY - 8, thumbSize + 16, thumbSize + 16, 28);
  ctx.fill();

  if (coverImg) {
    drawCoverImage(ctx, coverImg, thumbX, thumbY, thumbSize, thumbSize, 22);
  }

  const metaX = thumbX + thumbSize + 44;
  const metaMaxW = potyX + potyW - metaX - 32;
  ctx.textAlign = 'left';

  ctx.fillStyle = theme.muted;
  ctx.font = '800 24px "DM Sans", system-ui, sans-serif';
  ctx.fillText('YILIN KARESİ', metaX, potyY + 158, metaMaxW);

  ctx.fillStyle = theme.ink;
  ctx.font = '900 50px "DM Sans", system-ui, sans-serif';
  ctx.fillText(stats.photoOfTheYear.caption || 'Üzgün Minnoş', metaX, potyY + 234, metaMaxW);

  ctx.fillStyle = theme.muted;
  ctx.font = '700 32px "DM Sans", system-ui, sans-serif';
  ctx.fillText(stats.photoOfTheYear.date, metaX, potyY + 296, metaMaxW);

  // 6. Minnoş Türleri (Top 4 — tüm numaralar aynı tonda)
  const listTitleY = 1042;
  ctx.fillStyle = theme.border;
  ctx.fillRect(pad, listTitleY - 62, innerW, 2);

  ctx.fillStyle = theme.muted;
  ctx.font = '800 26px "DM Sans", system-ui, sans-serif';
  ctx.fillText('MİNNOŞ TÜRLERİ', pad, listTitleY);

  const items = (stats.top5Types || []).slice(0, 4);
  items.forEach((item, idx) => {
    const rowY = listTitleY + 104 + idx * 124;

    ctx.fillStyle = theme.muted;
    ctx.font = '800 44px "DM Sans", system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(String(item.rank), pad, rowY);

    ctx.fillStyle = theme.ink;
    ctx.font = '800 52px "DM Sans", system-ui, sans-serif';
    ctx.fillText(item.name, pad + 68, rowY, innerW - 68);

    if (idx < items.length - 1) {
      ctx.fillStyle = theme.border;
      ctx.fillRect(pad, rowY + 42, innerW, 1.5);
    }
  });

  // 7. Alt imza şeridi (DGKO  /  WRAPPED '26)
  const bandH = 160;
  const bandY = H - bandH;
  ctx.fillStyle = theme.footerBg;
  ctx.fillRect(0, bandY, W, bandH);

  ctx.fillStyle = theme.border;
  ctx.fillRect(0, bandY, W, 2);

  ctx.fillStyle = theme.ink;
  ctx.textAlign = 'left';
  ctx.font = '900 44px "DM Sans", system-ui, sans-serif';
  ctx.fillText('DGKO MUH 🎂', pad, bandY + 94);

  const shortYear = String(meta.year).slice(-2);
  ctx.fillStyle = theme.accent;
  ctx.textAlign = 'right';
  ctx.font = '800 28px "DM Sans", system-ui, sans-serif';
  ctx.fillText(`WRAPPED '${shortYear}`, W - pad, bandY + 90);

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('Canvas toBlob failed'));
    }, 'image/png');
  });
}
