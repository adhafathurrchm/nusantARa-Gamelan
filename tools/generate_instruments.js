/**
 * Generator Aset SVG Modern untuk Instrumen Gamelan NusantARa.
 * Membaca koordinat hitbox langsung dari data/instrumen.json agar 100% selaras.
 * Output: 15 file SVG transparan (1350x1080) di aset/gambar/instrumen/
 */

const fs = require('fs');
const path = require('path');

const W = 1350;
const H = 1080;

const DATA_PATH = path.join(__dirname, '..', 'data', 'instrumen.json');
const OUT_DIR = path.join(__dirname, '..', 'aset', 'gambar', 'instrumen');

const THEMES = {
  pelog: {
    woodLight: '#C0733D',
    woodMid: '#8B471C',
    woodDark: '#4D2309',
    woodDeep: '#2C1204',
    accent: '#D93829',
    accentLight: '#F97316',
    ringColor: '#DC2626',
    bronzeHi: '#FFF6D1',
    bronzeMid: '#E3B448',
    bronzeDark: '#9D6A17',
    bronzeDeep: '#5C3907',
    cord: '#B91C1C',
    cordHi: '#F87171',
    pillBg: '#FFFDF8',
    pillBorder: '#E11D48',
    pillText: '#1E293B',
  },
  slendro: {
    woodLight: '#8B5638',
    woodMid: '#5D331E',
    woodDark: '#361A0D',
    woodDeep: '#1E0D05',
    accent: '#059669',
    accentLight: '#14B8A6',
    ringColor: '#059669',
    bronzeHi: '#FFFBEB',
    bronzeMid: '#D8AD4E',
    bronzeDark: '#8F631D',
    bronzeDeep: '#4E3107',
    cord: '#0F766E',
    cordHi: '#5EEAD4',
    pillBg: '#F8FFFC',
    pillBorder: '#059669',
    pillText: '#0F172A',
  },
  default: {
    woodLight: '#6B3D24',
    woodMid: '#462312',
    woodDark: '#261106',
    woodDeep: '#140802',
    accent: '#D97706',
    accentLight: '#FBBF24',
    ringColor: '#B45309',
    bronzeHi: '#F8FAFC',
    bronzeMid: '#CBD5E1',
    bronzeDark: '#64748B',
    bronzeDeep: '#334155',
    cord: '#E7D1A7',
    cordHi: '#FFF7E6',
    pillBg: '#FFFDF7',
    pillBorder: '#D97706',
    pillText: '#1E293B',
  },
};

function esc(str) {
  return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function hbToRect(hitbox) {
  const x = hitbox.xMin * W;
  const y = hitbox.yMin * H;
  const w = (hitbox.xMax - hitbox.xMin) * W;
  const h = (hitbox.yMax - hitbox.yMin) * H;
  return { x, y, w, h, cx: x + w / 2, cy: y + h / 2 };
}

function parseLabel(instId, noteId, cxNorm) {
  const token = noteId.trim().split(/\s+/).slice(-1)[0];
  if (instId === 'kendang') {
    if (token === 'chees') return { text: '★', dotsAbove: 0, dotBelow: false };
    return { text: token, dotsAbove: 0, dotBelow: false };
  }
  if (instId === 'kenong' && token === 'kiri') {
    return { text: '2', dotsAbove: 0, dotBelow: false };
  }
  if (token.startsWith('..')) {
    return { text: token.slice(2), dotsAbove: 2, dotBelow: false };
  }
  if (token.startsWith('.')) {
    // Pada keluarga saron slendro, .6 paling kiri (x < 0.35) adalah nada rendah (6 titik bawah)
    if (instId.startsWith('saron') && token === '.6' && cxNorm < 0.35) {
      return { text: '6', dotsAbove: 0, dotBelow: true };
    }
    return { text: token.slice(1), dotsAbove: 1, dotBelow: false };
  }
  return { text: token, dotsAbove: 0, dotBelow: false };
}

function renderMedallion(cx, cy, labelInfo, r, theme, extraScale = 1) {
  const rad = r * extraScale;
  const fs = labelInfo.text.length > 2 ? rad * 0.92 : (labelInfo.text.length === 2 ? rad * 1.02 : rad * 1.15);
  const dotR = Math.max(2.2, rad * 0.13);
  let dots = '';
  if (labelInfo.dotsAbove === 1) {
    dots += `<circle cx="${cx.toFixed(1)}" cy="${(cy - fs * 0.56).toFixed(1)}" r="${dotR.toFixed(1)}" fill="${theme.pillText}"/>`;
  } else if (labelInfo.dotsAbove === 2) {
    const gap = dotR * 2.4;
    dots += `<circle cx="${(cx - gap / 2).toFixed(1)}" cy="${(cy - fs * 0.56).toFixed(1)}" r="${dotR.toFixed(1)}" fill="${theme.pillText}"/>`;
    dots += `<circle cx="${(cx + gap / 2).toFixed(1)}" cy="${(cy - fs * 0.56).toFixed(1)}" r="${dotR.toFixed(1)}" fill="${theme.pillText}"/>`;
  }
  if (labelInfo.dotBelow) {
    dots += `<circle cx="${cx.toFixed(1)}" cy="${(cy + fs * 0.54).toFixed(1)}" r="${dotR.toFixed(1)}" fill="${theme.pillText}"/>`;
  }
  const textY = cy + fs * 0.35 + (labelInfo.dotsAbove ? fs * 0.08 : (labelInfo.dotBelow ? -fs * 0.08 : 0));

  return `
    <g filter="url(#medallionShadow)">
      <circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${(rad + 2.5).toFixed(1)}" fill="${theme.pillBorder}" opacity="0.92"/>
      <circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${rad.toFixed(1)}" fill="${theme.pillBg}" stroke="#FDE68A" stroke-width="1.8"/>
      <text x="${cx.toFixed(1)}" y="${textY.toFixed(1)}" text-anchor="middle" font-family="'Quicksand', 'Segoe UI', system-ui, sans-serif" font-weight="800" font-size="${fs.toFixed(1)}" fill="${theme.pillText}">${esc(labelInfo.text)}</text>
      ${dots}
    </g>
  `;
}

function commonDefs(theme, prefix) {
  return `
  <defs>
    <linearGradient id="woodV" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${theme.woodLight}"/>
      <stop offset="50%" stop-color="${theme.woodMid}"/>
      <stop offset="100%" stop-color="${theme.woodDark}"/>
    </linearGradient>
    <linearGradient id="woodH" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="${theme.woodDark}"/>
      <stop offset="22%" stop-color="${theme.woodLight}"/>
      <stop offset="50%" stop-color="${theme.woodMid}"/>
      <stop offset="78%" stop-color="${theme.woodLight}"/>
      <stop offset="100%" stop-color="${theme.woodDark}"/>
    </linearGradient>
    <linearGradient id="goldCarving" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#FFF5C0"/>
      <stop offset="35%" stop-color="#F6C94E"/>
      <stop offset="75%" stop-color="#C88D22"/>
      <stop offset="100%" stop-color="#7B4D0D"/>
    </linearGradient>
    <radialGradient id="bronzePot" cx="38%" cy="32%" r="68%">
      <stop offset="0%" stop-color="${theme.bronzeHi}"/>
      <stop offset="26%" stop-color="${theme.bronzeMid}"/>
      <stop offset="68%" stop-color="${theme.bronzeDark}"/>
      <stop offset="100%" stop-color="${theme.bronzeDeep}"/>
    </radialGradient>
    <radialGradient id="bronzeBoss" cx="35%" cy="30%" r="65%">
      <stop offset="0%" stop-color="#FFFFFF"/>
      <stop offset="35%" stop-color="#FFE082"/>
      <stop offset="75%" stop-color="${theme.bronzeDark}"/>
      <stop offset="100%" stop-color="${theme.bronzeDeep}"/>
    </radialGradient>
    <linearGradient id="bilahGrad" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${theme.bronzeHi}"/>
      <stop offset="28%" stop-color="${theme.bronzeMid}"/>
      <stop offset="72%" stop-color="${theme.bronzeDark}"/>
      <stop offset="100%" stop-color="${theme.bronzeDeep}"/>
    </linearGradient>
    <linearGradient id="accentGrad" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="${theme.accent}"/>
      <stop offset="50%" stop-color="${theme.accentLight}"/>
      <stop offset="100%" stop-color="${theme.accent}"/>
    </linearGradient>
    <filter id="softShadow" x="-15%" y="-15%" width="130%" height="140%">
      <feDropShadow dx="0" dy="8" stdDeviation="8" flood-color="#0F172A" flood-opacity="0.35"/>
    </filter>
    <filter id="potShadow" x="-20%" y="-20%" width="140%" height="145%">
      <feDropShadow dx="0" dy="5" stdDeviation="5" flood-color="#09090B" flood-opacity="0.42"/>
    </filter>
    <filter id="medallionShadow" x="-30%" y="-30%" width="160%" height="160%">
      <feDropShadow dx="0" dy="2" stdDeviation="2.5" flood-color="#000000" flood-opacity="0.45"/>
    </filter>
    <pattern id="kawungTrim-${prefix}" width="24" height="24" patternUnits="userSpaceOnUse">
      <circle cx="12" cy="12" r="4.5" fill="none" stroke="#FCD34D" stroke-width="1.2" opacity="0.45"/>
      <circle cx="0" cy="0" r="4.5" fill="none" stroke="#FCD34D" stroke-width="1.2" opacity="0.45"/>
      <circle cx="24" cy="0" r="4.5" fill="none" stroke="#FCD34D" stroke-width="1.2" opacity="0.45"/>
      <circle cx="0" cy="24" r="4.5" fill="none" stroke="#FCD34D" stroke-width="1.2" opacity="0.45"/>
      <circle cx="24" cy="24" r="4.5" fill="none" stroke="#FCD34D" stroke-width="1.2" opacity="0.45"/>
    </pattern>
  </defs>`;
}

function wrapSvg(theme, prefix, body) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  ${commonDefs(theme, prefix)}
  ${body}
</svg>\n`;
}

// ---------------------------------------------------------------------------
// 1. GONG (Slendro & Pelog)
// ---------------------------------------------------------------------------
function generateGong(laras, cfg, theme) {
  const rects = cfg.notes.map(n => ({ note: n, rect: hbToRect(n.hitbox) }));
  const topBarY = 305;
  const leftPostX = 102;
  const rightPostX = 1248;
  const footY = 850;

  let cords = '';
  let gongs = '';

  // Urutkan agar gong atas digambar rapi lalu gong bawah
  for (const { note, rect } of rects) {
    const label = parseLabel('gong', note.id, (note.hitbox.xMin + note.hitbox.xMax) / 2);
    const isTopRow = rect.cy < H * 0.51;
    const isBigTopCenter = isTopRow && Math.abs(rect.cx - W * 0.5) < 80;
    const isSideAngled = !isTopRow && (rect.cx < W * 0.35 || rect.cx > W * 0.65);

    if (isTopRow) {
      const radius = isBigTopCenter ? 96 : 78;
      // Tali penggantung ke palang atas
      cords += `
        <line x1="${(rect.cx - radius * 0.42).toFixed(1)}" y1="${topBarY + 12}" x2="${(rect.cx - radius * 0.28).toFixed(1)}" y2="${(rect.cy - radius + 12).toFixed(1)}" stroke="${theme.cord}" stroke-width="6" stroke-linecap="round"/>
        <line x1="${(rect.cx + radius * 0.42).toFixed(1)}" y1="${topBarY + 12}" x2="${(rect.cx + radius * 0.28).toFixed(1)}" y2="${(rect.cy - radius + 12).toFixed(1)}" stroke="${theme.cord}" stroke-width="6" stroke-linecap="round"/>
      `;
      gongs += `
        <g filter="url(#potShadow)">
          <circle cx="${rect.cx.toFixed(1)}" cy="${rect.cy.toFixed(1)}" r="${radius}" fill="url(#bronzePot)" stroke="${theme.bronzeDeep}" stroke-width="3.5"/>
          <circle cx="${rect.cx.toFixed(1)}" cy="${rect.cy.toFixed(1)}" r="${(radius * 0.82).toFixed(1)}" fill="none" stroke="#FFFBEB" stroke-opacity="0.28" stroke-width="2"/>
          <circle cx="${rect.cx.toFixed(1)}" cy="${rect.cy.toFixed(1)}" r="${(radius * 0.58).toFixed(1)}" fill="none" stroke="${theme.bronzeDeep}" stroke-opacity="0.45" stroke-width="2"/>
          <circle cx="${rect.cx.toFixed(1)}" cy="${rect.cy.toFixed(1)}" r="${(radius * 0.28).toFixed(1)}" fill="url(#bronzeBoss)" stroke="${theme.bronzeDeep}" stroke-width="2"/>
        </g>
        ${renderMedallion(rect.cx, rect.cy, label, isBigTopCenter ? 22 : 19, theme)}
      `;
    } else {
      // Gong gantung bawah dengan perspektif miring menghadap tengah
      const rx = isSideAngled ? 58 : 42;
      const ry = isSideAngled ? 112 : 98;
      const facingRight = rect.cx < W * 0.5;
      const depthShift = facingRight ? 18 : -18;
      const bossShift = facingRight ? 10 : -10;

      cords += `
        <line x1="${(rect.cx - 22).toFixed(1)}" y1="${topBarY + 12}" x2="${(rect.cx - 12).toFixed(1)}" y2="${(rect.cy - ry + 14).toFixed(1)}" stroke="${theme.cord}" stroke-width="5.5" stroke-linecap="round"/>
        <line x1="${(rect.cx + 22).toFixed(1)}" y1="${topBarY + 12}" x2="${(rect.cx + 12).toFixed(1)}" y2="${(rect.cy - ry + 14).toFixed(1)}" stroke="${theme.cord}" stroke-width="5.5" stroke-linecap="round"/>
      `;
      gongs += `
        <g filter="url(#potShadow)">
          <!-- Sisi belakang / ketebalan gong -->
          <ellipse cx="${(rect.cx - depthShift).toFixed(1)}" cy="${rect.cy.toFixed(1)}" rx="${rx}" ry="${ry}" fill="${theme.bronzeDeep}" stroke="#1E1004" stroke-width="2.5"/>
          <!-- Muka gong utama -->
          <ellipse cx="${rect.cx.toFixed(1)}" cy="${rect.cy.toFixed(1)}" rx="${rx}" ry="${ry}" fill="url(#bronzePot)" stroke="${theme.bronzeDeep}" stroke-width="3"/>
          <ellipse cx="${rect.cx.toFixed(1)}" cy="${rect.cy.toFixed(1)}" rx="${(rx * 0.72).toFixed(1)}" ry="${(ry * 0.74).toFixed(1)}" fill="none" stroke="#FFFBEB" stroke-opacity="0.28" stroke-width="1.8"/>
          <!-- Pencon (tonjolan tengah) -->
          <ellipse cx="${(rect.cx + bossShift).toFixed(1)}" cy="${rect.cy.toFixed(1)}" rx="${(rx * 0.34).toFixed(1)}" ry="${(ry * 0.24).toFixed(1)}" fill="url(#bronzeBoss)" stroke="${theme.bronzeDeep}" stroke-width="2"/>
        </g>
        ${renderMedallion(rect.cx, rect.cy, label, 20, theme)}
      `;
    }
  }

  const gayor = `
    <g filter="url(#softShadow)">
      <!-- Kaki berukir kiri & kanan -->
      <path d="M36,${footY} Q70,${footY - 32} 102,${footY - 30} L134,${footY - 30} Q172,${footY - 32} 202,${footY} L188,${footY + 26} Q118,${footY + 18} 46,${footY + 26} Z" fill="url(#woodV)" stroke="${theme.woodDeep}" stroke-width="3"/>
      <path d="M1148,${footY} Q1182,${footY - 32} 1216,${footY - 30} L1248,${footY - 30} Q1286,${footY - 32} 1314,${footY} L1300,${footY + 26} Q1230,${footY + 18} 1158,${footY + 26} Z" fill="url(#woodV)" stroke="${theme.woodDeep}" stroke-width="3"/>
      <!-- Aksen ukiran emas pada kaki -->
      <path d="M58,${footY + 6} Q88,${footY - 14} 118,${footY - 12} Q150,${footY - 14} 180,${footY + 6}" fill="none" stroke="url(#goldCarving)" stroke-width="5" stroke-linecap="round"/>
      <path d="M1170,${footY + 6} Q1200,${footY - 14} 1232,${footY - 12} Q1262,${footY - 14} 1292,${footY + 6}" fill="none" stroke="url(#goldCarving)" stroke-width="5" stroke-linecap="round"/>

      <!-- Tiang vertikal kiri & kanan -->
      <rect x="${leftPostX - 20}" y="${topBarY}" width="40" height="${footY - topBarY - 22}" rx="8" fill="url(#woodH)" stroke="${theme.woodDeep}" stroke-width="3"/>
      <rect x="${rightPostX - 20}" y="${topBarY}" width="40" height="${footY - topBarY - 22}" rx="8" fill="url(#woodH)" stroke="${theme.woodDeep}" stroke-width="3"/>
      <!-- Strip motif kawung & ornamen emas tiang -->
      <rect x="${leftPostX - 10}" y="${topBarY + 35}" width="20" height="${footY - topBarY - 85}" rx="4" fill="url(#kawungTrim-gong-${laras})"/>
      <rect x="${rightPostX - 10}" y="${topBarY + 35}" width="20" height="${footY - topBarY - 85}" rx="4" fill="url(#kawungTrim-gong-${laras})"/>

      <!-- Palang Horizontal Utama (Gayor) -->
      <rect x="42" y="${topBarY - 16}" width="1266" height="36" rx="18" fill="url(#woodV)" stroke="${theme.woodDeep}" stroke-width="3"/>
      <rect x="74" y="${topBarY - 8}" width="1202" height="8" rx="4" fill="url(#accentGrad)" opacity="0.78"/>
      <!-- Tutup ujung emas palang -->
      <ellipse cx="44" cy="${topBarY + 2}" rx="18" ry="18" fill="url(#goldCarving)" stroke="${theme.woodDeep}" stroke-width="2.5"/>
      <ellipse cx="1306" cy="${topBarY + 2}" rx="18" ry="18" fill="url(#goldCarving)" stroke="${theme.woodDeep}" stroke-width="2.5"/>

      <!-- Mahkota Ukiran Kembar Naga & Gunungan Tengah -->
      <path d="M210,${topBarY - 16} C275,${topBarY - 120} 410,${topBarY - 40} 505,${topBarY - 92} C560,${topBarY - 122} 620,${topBarY - 60} 675,${topBarY - 130} C730,${topBarY - 60} 790,${topBarY - 122} 845,${topBarY - 92} C940,${topBarY - 40} 1075,${topBarY - 120} 1140,${topBarY - 16} Z" fill="url(#goldCarving)" stroke="#6B3F09" stroke-width="3"/>
      <path d="M648,${topBarY - 16} L675,${topBarY - 148} L702,${topBarY - 16} Z" fill="url(#goldCarving)" stroke="#6B3F09" stroke-width="2.5"/>
      <!-- Permata aksen pada mahkota -->
      <circle cx="675" cy="${topBarY - 74}" r="10" fill="${theme.accent}" stroke="#FFFBEB" stroke-width="2"/>
      <circle cx="290" cy="${topBarY - 56}" r="7" fill="${theme.accent}" stroke="#FFFBEB" stroke-width="1.5"/>
      <circle cx="1060" cy="${topBarY - 56}" r="7" fill="${theme.accent}" stroke="#FFFBEB" stroke-width="1.5"/>
    </g>
  `;

  return wrapSvg(theme, `gong-${laras}`, `${gayor}<g>${cords}</g><g>${gongs}</g>`);
}

// ---------------------------------------------------------------------------
// 2. BONANG BARUNG & BONANG PENERUS (Pelog & Slendro)
// ---------------------------------------------------------------------------
function generateBonang(instId, laras, cfg, theme) {
  const isPenerus = instId === 'bonang-penerus';
  const rects = cfg.notes.map(n => ({ note: n, rect: hbToRect(n.hitbox) }));
  const topRow = rects.filter(r => r.rect.cy < H * 0.5).sort((a, b) => a.rect.cx - b.rect.cx);
  const botRow = rects.filter(r => r.rect.cy >= H * 0.5).sort((a, b) => a.rect.cx - b.rect.cx);

  const allX = rects.map(r => r.rect.cx);
  const minX = Math.min(...allX);
  const maxX = Math.max(...allX);
  const topY = topRow.reduce((s, r) => s + r.rect.cy, 0) / topRow.length;
  const botY = botRow.reduce((s, r) => s + r.rect.cy, 0) / botRow.length;

  const potR = isPenerus ? (laras === 'pelog' ? 62 : 67) : (laras === 'pelog' ? 68 : 74);
  const framePadX = potR + 42;
  const frameLeft = minX - framePadX;
  const frameRight = maxX + framePadX;
  const frameW = frameRight - frameLeft;
  const rowH = potR * 2 + 42;

  function drawRowFrame(cy, rowItems, isTop) {
    const y0 = cy - rowH / 2;
    let sekat = '';
    for (let i = 0; i < rowItems.length - 1; i++) {
      const mx = (rowItems[i].rect.cx + rowItems[i + 1].rect.cx) / 2;
      sekat += `
        <rect x="${(mx - 6).toFixed(1)}" y="${(y0 + 10).toFixed(1)}" width="12" height="${(rowH - 20).toFixed(1)}" rx="4" fill="url(#woodH)" stroke="${theme.woodDeep}" stroke-width="1.5"/>
        <circle cx="${mx.toFixed(1)}" cy="${(y0 + 18).toFixed(1)}" r="3.5" fill="url(#goldCarving)"/>
        <circle cx="${mx.toFixed(1)}" cy="${(y0 + rowH - 18).toFixed(1)}" r="3.5" fill="url(#goldCarving)"/>
      `;
    }
    const trimPattern = isPenerus
      ? `<rect x="${(frameLeft + 18).toFixed(1)}" y="${(y0 + 5).toFixed(1)}" width="${(frameW - 36).toFixed(1)}" height="6" rx="3" fill="url(#accentGrad)" opacity="0.85"/>`
      : `<rect x="${(frameLeft + 22).toFixed(1)}" y="${(y0 + 4).toFixed(1)}" width="${(frameW - 44).toFixed(1)}" height="10" rx="4" fill="url(#kawungTrim-${instId}-${laras})"/>`;

    // Tali penopang mendatar
    const cords = `
      <line x1="${(frameLeft + 18).toFixed(1)}" y1="${(cy - potR * 0.56).toFixed(1)}" x2="${(frameRight - 18).toFixed(1)}" y2="${(cy - potR * 0.56).toFixed(1)}" stroke="${theme.cord}" stroke-width="3.5" opacity="0.88"/>
      <line x1="${(frameLeft + 18).toFixed(1)}" y1="${(cy + potR * 0.56).toFixed(1)}" x2="${(frameRight - 18).toFixed(1)}" y2="${(cy + potR * 0.56).toFixed(1)}" stroke="${theme.cord}" stroke-width="3.5" opacity="0.88"/>
    `;

    // Ornamen sudut rancakan
    const corners = isPenerus
      ? [
          [frameLeft + 12, y0 + 12],
          [frameRight - 12, y0 + 12],
          [frameLeft + 12, y0 + rowH - 12],
          [frameRight - 12, y0 + rowH - 12],
        ]
          .map(([cx, cy2]) => `<circle cx="${cx.toFixed(1)}" cy="${cy2.toFixed(1)}" r="6" fill="url(#goldCarving)" stroke="${theme.woodDeep}" stroke-width="1.5"/>`)
          .join('')
      : `
        <path d="M${frameLeft - 10},${y0 + 18} Q${frameLeft + 4},${y0 - 12} ${frameLeft + 28},${y0 + 6} L${frameLeft + 16},${y0 + 22} Z" fill="url(#goldCarving)" stroke="${theme.woodDeep}" stroke-width="1.5"/>
        <path d="M${frameRight + 10},${y0 + 18} Q${frameRight - 4},${y0 - 12} ${frameRight - 28},${y0 + 6} L${frameRight - 16},${y0 + 22} Z" fill="url(#goldCarving)" stroke="${theme.woodDeep}" stroke-width="1.5"/>
      `;

    return `
      <g filter="url(#softShadow)">
        <!-- Latar rongga gelap rancakan agar tampak 3D -->
        <rect x="${(frameLeft + 14).toFixed(1)}" y="${(y0 + 14).toFixed(1)}" width="${(frameW - 28).toFixed(1)}" height="${(rowH - 28).toFixed(1)}" rx="10" fill="${theme.woodDeep}" opacity="0.32"/>
        ${cords}
        <!-- Bingkai luar kayu -->
        <rect x="${frameLeft.toFixed(1)}" y="${y0.toFixed(1)}" width="${frameW.toFixed(1)}" height="20" rx="8" fill="url(#woodV)" stroke="${theme.woodDeep}" stroke-width="2"/>
        <rect x="${frameLeft.toFixed(1)}" y="${(y0 + rowH - 20).toFixed(1)}" width="${frameW.toFixed(1)}" height="20" rx="8" fill="url(#woodV)" stroke="${theme.woodDeep}" stroke-width="2"/>
        <rect x="${frameLeft.toFixed(1)}" y="${y0.toFixed(1)}" width="22" height="${rowH.toFixed(1)}" rx="8" fill="url(#woodH)" stroke="${theme.woodDeep}" stroke-width="2"/>
        <rect x="${(frameRight - 22).toFixed(1)}" y="${y0.toFixed(1)}" width="22" height="${rowH.toFixed(1)}" rx="8" fill="url(#woodH)" stroke="${theme.woodDeep}" stroke-width="2"/>
        ${trimPattern}
        ${sekat}
        ${isTop ? corners : ''}
      </g>
    `;
  }

  let pots = '';
  for (const { note, rect } of rects) {
    const label = parseLabel(instId, note.id, (note.hitbox.xMin + note.hitbox.xMax) / 2);
    pots += `
      <g filter="url(#potShadow)">
        <circle cx="${rect.cx.toFixed(1)}" cy="${rect.cy.toFixed(1)}" r="${potR}" fill="url(#bronzePot)" stroke="${theme.bronzeDeep}" stroke-width="2.5"/>
        <circle cx="${rect.cx.toFixed(1)}" cy="${rect.cy.toFixed(1)}" r="${(potR * 0.80).toFixed(1)}" fill="none" stroke="#FFFBEB" stroke-opacity="0.28" stroke-width="1.8"/>
        <circle cx="${rect.cx.toFixed(1)}" cy="${rect.cy.toFixed(1)}" r="${(potR * 0.56).toFixed(1)}" fill="none" stroke="${theme.bronzeDeep}" stroke-opacity="0.4" stroke-width="1.6"/>
        <circle cx="${rect.cx.toFixed(1)}" cy="${rect.cy.toFixed(1)}" r="${(potR * 0.28).toFixed(1)}" fill="url(#bronzeBoss)" stroke="${theme.bronzeDeep}" stroke-width="1.5"/>
      </g>
      ${renderMedallion(rect.cx, rect.cy, label, isPenerus ? 18 : 20, theme)}
    `;
  }

  const frames = drawRowFrame(topY, topRow, true) + drawRowFrame(botY, botRow, false);
  return wrapSvg(theme, `${instId}-${laras}`, `${frames}<g>${pots}</g>`);
}

// ---------------------------------------------------------------------------
// 3. KENONG (Pelog & Slendro)
// ---------------------------------------------------------------------------
function generateKenong(laras, cfg, theme) {
  const rects = cfg.notes.map(n => ({ note: n, rect: hbToRect(n.hitbox) }));

  // Kelompokkan stand modul kenong: kolom kiri (x < 0.30), baris tengah atas (0.30..0.68, y < 0.58), kempyang/kethuk tengah bawah (y > 0.58, 0.45..0.68), kolom kanan (x > 0.70)
  const leftCol = rects.filter(r => r.rect.cx < W * 0.30);
  const midTop = rects.filter(r => r.rect.cx >= W * 0.30 && r.rect.cx <= W * 0.70 && r.rect.cy < H * 0.58);
  const midBot = rects.filter(r => r.rect.cx >= W * 0.44 && r.rect.cx <= W * 0.70 && r.rect.cy >= H * 0.58);
  const rightCol = rects.filter(r => r.rect.cx > W * 0.70);

  function drawStandBox(items, pad, isMini = false) {
    if (!items.length) return '';
    const rPot = isMini ? 68 : 112;
    const minX = Math.min(...items.map(i => i.rect.cx)) - rPot - pad;
    const maxX = Math.max(...items.map(i => i.rect.cx)) + rPot + pad;
    const minY = Math.min(...items.map(i => i.rect.cy)) - rPot - pad;
    const maxY = Math.max(...items.map(i => i.rect.cy)) + rPot + pad;
    const bw = maxX - minX;
    const bh = maxY - minY;
    const bar = isMini ? 14 : 20;

    let cords = '';
    for (const item of items) {
      const { cx, cy } = item.rect;
      const off = rPot + pad * 0.5;
      cords += `
        <line x1="${(cx - off).toFixed(1)}" y1="${(cy - off).toFixed(1)}" x2="${(cx + off).toFixed(1)}" y2="${(cy + off).toFixed(1)}" stroke="${theme.cord}" stroke-width="4" opacity="0.85"/>
        <line x1="${(cx + off).toFixed(1)}" y1="${(cy - off).toFixed(1)}" x2="${(cx - off).toFixed(1)}" y2="${(cy + off).toFixed(1)}" stroke="${theme.cord}" stroke-width="4" opacity="0.85"/>
      `;
    }

    // Garis pembagi antar sel dalam satu stand
    let dividers = '';
    if (items.length === 2) {
      const dx = Math.abs(items[0].rect.cx - items[1].rect.cx);
      const dy = Math.abs(items[0].rect.cy - items[1].rect.cy);
      if (dy > dx) {
        const my = (items[0].rect.cy + items[1].rect.cy) / 2;
        dividers = `<rect x="${minX.toFixed(1)}" y="${(my - bar / 2).toFixed(1)}" width="${bw.toFixed(1)}" height="${bar}" rx="6" fill="url(#woodV)" stroke="${theme.woodDeep}" stroke-width="2"/>`;
      } else {
        const mx = (items[0].rect.cx + items[1].rect.cx) / 2;
        dividers = `<rect x="${(mx - bar / 2).toFixed(1)}" y="${minY.toFixed(1)}" width="${bar}" height="${bh.toFixed(1)}" rx="6" fill="url(#woodH)" stroke="${theme.woodDeep}" stroke-width="2"/>`;
      }
    }

    const pegs = [
      [minX + bar / 2, minY + bar / 2],
      [maxX - bar / 2, minY + bar / 2],
      [minX + bar / 2, maxY - bar / 2],
      [maxX - bar / 2, maxY - bar / 2],
    ]
      .map(([px, py]) => `<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="${isMini ? 7 : 10}" fill="url(#goldCarving)" stroke="${theme.woodDeep}" stroke-width="1.8"/>`)
      .join('');

    return `
      <g filter="url(#softShadow)">
        <rect x="${(minX + 10).toFixed(1)}" y="${(minY + 10).toFixed(1)}" width="${(bw - 20).toFixed(1)}" height="${(bh - 20).toFixed(1)}" rx="12" fill="${theme.woodDeep}" opacity="0.28"/>
        ${cords}
        <rect x="${minX.toFixed(1)}" y="${minY.toFixed(1)}" width="${bw.toFixed(1)}" height="${bar}" rx="8" fill="url(#woodV)" stroke="${theme.woodDeep}" stroke-width="2"/>
        <rect x="${minX.toFixed(1)}" y="${(maxY - bar).toFixed(1)}" width="${bw.toFixed(1)}" height="${bar}" rx="8" fill="url(#woodV)" stroke="${theme.woodDeep}" stroke-width="2"/>
        <rect x="${minX.toFixed(1)}" y="${minY.toFixed(1)}" width="${bar}" height="${bh.toFixed(1)}" rx="8" fill="url(#woodH)" stroke="${theme.woodDeep}" stroke-width="2"/>
        <rect x="${(maxX - bar).toFixed(1)}" y="${minY.toFixed(1)}" width="${bar}" height="${bh.toFixed(1)}" rx="8" fill="url(#woodH)" stroke="${theme.woodDeep}" stroke-width="2"/>
        ${dividers}
        ${pegs}
      </g>
    `;
  }

  const stands =
    drawStandBox(leftCol, 22, false) +
    drawStandBox(midTop, 22, false) +
    drawStandBox(rightCol, 22, false) +
    drawStandBox(midBot, 16, true);

  let pots = '';
  for (const { note, rect } of rects) {
    const label = parseLabel('kenong', note.id, (note.hitbox.xMin + note.hitbox.xMax) / 2);
    const isMini = label.text === '+' || label.text === '-';
    const rPot = isMini ? 66 : 108;
    pots += `
      <g filter="url(#potShadow)">
        <circle cx="${rect.cx.toFixed(1)}" cy="${rect.cy.toFixed(1)}" r="${rPot}" fill="url(#bronzePot)" stroke="${theme.bronzeDeep}" stroke-width="3"/>
        <circle cx="${rect.cx.toFixed(1)}" cy="${rect.cy.toFixed(1)}" r="${(rPot * 0.80).toFixed(1)}" fill="none" stroke="#FFFBEB" stroke-opacity="0.28" stroke-width="2"/>
        <circle cx="${rect.cx.toFixed(1)}" cy="${rect.cy.toFixed(1)}" r="${(rPot * 0.54).toFixed(1)}" fill="none" stroke="${theme.bronzeDeep}" stroke-opacity="0.42" stroke-width="2"/>
        <circle cx="${rect.cx.toFixed(1)}" cy="${rect.cy.toFixed(1)}" r="${(rPot * 0.25).toFixed(1)}" fill="url(#bronzeBoss)" stroke="${theme.bronzeDeep}" stroke-width="2"/>
      </g>
      ${renderMedallion(rect.cx, rect.cy, label, isMini ? 18 : 24, theme)}
    `;
  }

  return wrapSvg(theme, `kenong-${laras}`, `${stands}<g>${pots}</g>`);
}

// ---------------------------------------------------------------------------
// 4. KELUARGA SARON (Saron Barung, Saron Panembung/Demung, Saron Penerus/Peking)
// ---------------------------------------------------------------------------
function generateSaron(instId, laras, cfg, theme) {
  const rects = cfg.notes.map(n => ({ note: n, rect: hbToRect(n.hitbox) })).sort((a, b) => a.rect.cx - b.rect.cx);
  const first = rects[0].rect;
  const last = rects[rects.length - 1].rect;
  const midY = rects.reduce((s, r) => s + r.rect.cy, 0) / rects.length;

  const isBarung = instId === 'saron-barung';
  const isPanembung = instId === 'saron-panembung';

  const leftPad = isBarung ? 172 : 165;
  const rightPad = isBarung ? 172 : 165;
  const rLeft = first.x - leftPad;
  const rRight = last.x + last.w + rightPad;
  const rW = rRight - rLeft;
  const rH = isBarung ? 245 : (isPanembung ? 210 : 195);
  const rTop = midY - rH / 2 + 12;

  let bodySvg = '';

  if (isBarung) {
    // Rancakan Saron Barung dengan ujung melengkung klasik + strip kawung
    bodySvg += `
      <g filter="url(#softShadow)">
        <rect x="${(rLeft + 30).toFixed(1)}" y="${(rTop + 10).toFixed(1)}" width="${(rW - 60).toFixed(1)}" height="${(rH - 20).toFixed(1)}" rx="24" fill="url(#woodV)" stroke="${theme.woodDeep}" stroke-width="3"/>
        <rect x="${(rLeft + 80).toFixed(1)}" y="${(rTop + 28).toFixed(1)}" width="${(rW - 160).toFixed(1)}" height="${(rH - 56).toFixed(1)}" rx="14" fill="${theme.woodDeep}" opacity="0.65"/>
        <!-- Gulungan kayu kiri & kanan -->
        <rect x="${rLeft.toFixed(1)}" y="${(rTop - 6).toFixed(1)}" width="62" height="${(rH + 12).toFixed(1)}" rx="28" fill="url(#woodH)" stroke="${theme.woodDeep}" stroke-width="3"/>
        <rect x="${(rRight - 62).toFixed(1)}" y="${(rTop - 6).toFixed(1)}" width="62" height="${(rH + 12).toFixed(1)}" rx="28" fill="url(#woodH)" stroke="${theme.woodDeep}" stroke-width="3"/>
        <rect x="${(rLeft + 14).toFixed(1)}" y="${(rTop + 14).toFixed(1)}" width="34" height="${(rH - 28).toFixed(1)}" rx="14" fill="url(#kawungTrim-sb-${laras})"/>
        <rect x="${(rRight - 48).toFixed(1)}" y="${(rTop + 14).toFixed(1)}" width="34" height="${(rH - 28).toFixed(1)}" rx="14" fill="url(#kawungTrim-sb-${laras})"/>
        <rect x="${(rLeft + 90).toFixed(1)}" y="${(rTop + 16).toFixed(1)}" width="${(rW - 180).toFixed(1)}" height="8" rx="4" fill="url(#accentGrad)" opacity="0.8"/>
      </g>
    `;
  } else if (isPanembung) {
    // Rancakan Demung megah dengan sayap gunungan emas kiri & kanan
    bodySvg += `
      <g filter="url(#softShadow)">
        <path d="M${(rLeft + 65).toFixed(1)},${rTop.toFixed(1)} L${(rRight - 65).toFixed(1)},${rTop.toFixed(1)} Q${(rRight - 20).toFixed(1)},${rTop.toFixed(1)} ${(rRight - 18).toFixed(1)},${(rTop + 34).toFixed(1)} L${(rRight - 18).toFixed(1)},${(rTop + rH - 34).toFixed(1)} Q${(rRight - 20).toFixed(1)},${(rTop + rH).toFixed(1)} ${(rRight - 65).toFixed(1)},${(rTop + rH).toFixed(1)} L${(rLeft + 65).toFixed(1)},${(rTop + rH).toFixed(1)} Q${(rLeft + 20).toFixed(1)},${(rTop + rH).toFixed(1)} ${(rLeft + 18).toFixed(1)},${(rTop + rH - 34).toFixed(1)} L${(rLeft + 18).toFixed(1)},${(rTop + 34).toFixed(1)} Q${(rLeft + 20).toFixed(1)},${rTop.toFixed(1)} ${(rLeft + 65).toFixed(1)},${rTop.toFixed(1)} Z" fill="url(#woodV)" stroke="${theme.woodDeep}" stroke-width="3.5"/>
        <rect x="${(rLeft + 75).toFixed(1)}" y="${(rTop + 24).toFixed(1)}" width="${(rW - 150).toFixed(1)}" height="${(rH - 48).toFixed(1)}" rx="14" fill="${theme.woodDeep}" opacity="0.7"/>
        <!-- Ukiran Gunungan Emas di kedua sisi -->
        <path d="M${(rLeft + 22).toFixed(1)},${(rTop + 16).toFixed(1)} C${(rLeft - 38).toFixed(1)},${(midY - 30).toFixed(1)} ${(rLeft - 38).toFixed(1)},${(midY + 30).toFixed(1)} ${(rLeft + 22).toFixed(1)},${(rTop + rH - 16).toFixed(1)} Z" fill="url(#goldCarving)" stroke="#6B3F09" stroke-width="2.5"/>
        <path d="M${(rRight - 22).toFixed(1)},${(rTop + 16).toFixed(1)} C${(rRight + 38).toFixed(1)},${(midY - 30).toFixed(1)} ${(rRight + 38).toFixed(1)},${(midY + 30).toFixed(1)} ${(rRight - 22).toFixed(1)},${(rTop + rH - 16).toFixed(1)} Z" fill="url(#goldCarving)" stroke="#6B3F09" stroke-width="2.5"/>
        <circle cx="${(rLeft - 4).toFixed(1)}" cy="${midY.toFixed(1)}" r="8" fill="${theme.accent}" stroke="#FFFBEB" stroke-width="2"/>
        <circle cx="${(rRight + 4).toFixed(1)}" cy="${midY.toFixed(1)}" r="8" fill="${theme.accent}" stroke="#FFFBEB" stroke-width="2"/>
      </g>
    `;
  } else {
    // Rancakan Saron Penerus (Peking) ramping modern dengan ukiran teratai ujung
    bodySvg += `
      <g filter="url(#softShadow)">
        <rect x="${(rLeft + 22).toFixed(1)}" y="${(rTop + 8).toFixed(1)}" width="${(rW - 44).toFixed(1)}" height="${(rH - 16).toFixed(1)}" rx="32" fill="url(#woodV)" stroke="${theme.woodDeep}" stroke-width="3"/>
        <rect x="${(rLeft + 72).toFixed(1)}" y="${(rTop + 26).toFixed(1)}" width="${(rW - 144).toFixed(1)}" height="${(rH - 52).toFixed(1)}" rx="14" fill="${theme.woodDeep}" opacity="0.65"/>
        <rect x="${(rLeft + 46).toFixed(1)}" y="${(rTop + 14).toFixed(1)}" width="${(rW - 92).toFixed(1)}" height="8" rx="4" fill="url(#accentGrad)" opacity="0.85"/>
        <path d="M${(rLeft + 24).toFixed(1)},${(rTop + 24).toFixed(1)} Q${(rLeft - 24).toFixed(1)},${midY.toFixed(1)} ${(rLeft + 24).toFixed(1)},${(rTop + rH - 24).toFixed(1)} Z" fill="url(#goldCarving)" stroke="#6B3F09" stroke-width="2"/>
        <path d="M${(rRight - 24).toFixed(1)},${(rTop + 24).toFixed(1)} Q${(rRight + 24).toFixed(1)},${midY.toFixed(1)} ${(rRight - 24).toFixed(1)},${(rTop + rH - 24).toFixed(1)} Z" fill="url(#goldCarving)" stroke="#6B3F09" stroke-width="2"/>
      </g>
    `;
  }

  // Bantalan tali bawah bilah
  bodySvg += `
    <rect x="${(first.x - 10).toFixed(1)}" y="${(midY - 72).toFixed(1)}" width="${(last.x + last.w - first.x + 20).toFixed(1)}" height="12" rx="6" fill="url(#accentGrad)" opacity="0.9"/>
    <rect x="${(first.x - 10).toFixed(1)}" y="${(midY + 60).toFixed(1)}" width="${(last.x + last.w - first.x + 20).toFixed(1)}" height="12" rx="6" fill="url(#accentGrad)" opacity="0.9"/>
  `;

  // Gambar bilah perunggu sesuai hitbox exact
  let bilahSvg = '';
  const nTotal = rects.length;
  rects.forEach(({ note, rect }, idx) => {
    const label = parseLabel(instId, note.id, (note.hitbox.xMin + note.hitbox.xMax) / 2);
    // Lebar bilah proporsional dengan celah rapi antar bilah
    const bw = Math.max(rect.w + 22, isBarung ? 82 : 88);
    // Tinggi sedikit menurun dari nada rendah (kiri) ke nada tinggi (kanan) tetap selalu melingkupi penuh hitbox
    const taper = (idx / Math.max(1, nTotal - 1)) * 24;
    const bh = Math.max(rect.h + 44, isBarung ? 360 : 285) - taper;
    const bx = rect.cx - bw / 2;
    const by = rect.cy - bh / 2;

    bilahSvg += `
      <g filter="url(#potShadow)">
        <!-- Ketebalan bawah bilah -->
        <rect x="${bx.toFixed(1)}" y="${(by + 8).toFixed(1)}" width="${bw.toFixed(1)}" height="${bh.toFixed(1)}" rx="10" fill="${theme.bronzeDeep}"/>
        <!-- Permukaan bilah perunggu -->
        <rect x="${bx.toFixed(1)}" y="${by.toFixed(1)}" width="${bw.toFixed(1)}" height="${bh.toFixed(1)}" rx="10" fill="url(#bilahGrad)" stroke="${theme.bronzeDeep}" stroke-width="2.2"/>
        <!-- Highlight bevel kiri & atas -->
        <rect x="${(bx + 5).toFixed(1)}" y="${(by + 5).toFixed(1)}" width="${(bw - 10).toFixed(1)}" height="${(bh - 10).toFixed(1)}" rx="7" fill="none" stroke="#FFFBEB" stroke-opacity="0.32" stroke-width="1.5"/>
        <!-- Paku pasak kuningan atas & bawah -->
        <circle cx="${rect.cx.toFixed(1)}" cy="${(by + 36).toFixed(1)}" r="5.5" fill="url(#goldCarving)" stroke="${theme.bronzeDeep}" stroke-width="1.5"/>
        <circle cx="${rect.cx.toFixed(1)}" cy="${(by + bh - 36).toFixed(1)}" r="5.5" fill="url(#goldCarving)" stroke="${theme.bronzeDeep}" stroke-width="1.5"/>
      </g>
      ${renderMedallion(rect.cx, rect.cy, label, 20, theme)}
    `;
  });

  return wrapSvg(theme, `${instId}-${laras}`, `${bodySvg}<g>${bilahSvg}</g>`);
}

// ---------------------------------------------------------------------------
// 5. KENDANG (Single / Default)
// ---------------------------------------------------------------------------
function generateKendang(cfg, theme) {
  const rects = cfg.notes.map(n => ({ note: n, rect: hbToRect(n.hitbox) }));
  // Urutkan dari yang terbesar agar tumpang-tindih natural
  rects.sort((a, b) => Math.max(b.rect.w, b.rect.h) - Math.max(a.rect.w, a.rect.h));

  const bassIds = new Set(['1', '2', '3', '10']);
  let heads = '';

  for (const { note, rect } of rects) {
    const label = parseLabel('kendang', note.id, (note.hitbox.xMin + note.hitbox.xMax) / 2);
    const radius = Math.min(rect.w, rect.h) * 0.49;

    if (label.text === '★') {
      // Cymbal / Keprak metalik berkilau ("kendang chees")
      heads += `
        <g filter="url(#potShadow)">
          <circle cx="${rect.cx.toFixed(1)}" cy="${rect.cy.toFixed(1)}" r="${radius.toFixed(1)}" fill="url(#bronzePot)" stroke="#334155" stroke-width="6"/>
          <circle cx="${rect.cx.toFixed(1)}" cy="${rect.cy.toFixed(1)}" r="${(radius * 0.80).toFixed(1)}" fill="none" stroke="#FFFFFF" stroke-opacity="0.55" stroke-width="2"/>
          <circle cx="${rect.cx.toFixed(1)}" cy="${rect.cy.toFixed(1)}" r="${(radius * 0.50).toFixed(1)}" fill="none" stroke="#475569" stroke-opacity="0.45" stroke-width="2"/>
          <circle cx="${rect.cx.toFixed(1)}" cy="${rect.cy.toFixed(1)}" r="${(radius * 0.20).toFixed(1)}" fill="#F8FAFC" stroke="#475569" stroke-width="2"/>
        </g>
        ${renderMedallion(rect.cx, rect.cy, label, 22, theme)}
      `;
      continue;
    }

    const isBass = bassIds.has(label.text);
    const skinLight = isBass ? '#A77A52' : '#F6E3C2';
    const skinMid = isBass ? '#855C38' : '#E2C391';
    const skinDark = isBass ? '#5E3D22' : '#C39D66';
    const rimColor = isBass ? '#3E1F0D' : '#6A3B1B';
    const gradId = `skin-${label.text}`;

    // Titik janget tali rotan di sekeliling ring kulit
    let ticks = '';
    const numTicks = 16;
    for (let t = 0; t < numTicks; t++) {
      const ang = (t / numTicks) * Math.PI * 2;
      const x1 = rect.cx + Math.cos(ang) * (radius * 0.88);
      const y1 = rect.cy + Math.sin(ang) * (radius * 0.88);
      const x2 = rect.cx + Math.cos(ang) * (radius * 0.99);
      const y2 = rect.cy + Math.sin(ang) * (radius * 0.99);
      ticks += `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="#E9D5A1" stroke-width="3" stroke-linecap="round" opacity="0.85"/>`;
    }

    heads += `
      <defs>
        <radialGradient id="${gradId}" cx="40%" cy="35%" r="65%">
          <stop offset="0%" stop-color="${skinLight}"/>
          <stop offset="65%" stop-color="${skinMid}"/>
          <stop offset="100%" stop-color="${skinDark}"/>
        </radialGradient>
      </defs>
      <g filter="url(#potShadow)">
        <!-- Badan kayu pinggir -->
        <circle cx="${rect.cx.toFixed(1)}" cy="${rect.cy.toFixed(1)}" r="${radius.toFixed(1)}" fill="${rimColor}" stroke="#1C0B03" stroke-width="3"/>
        ${ticks}
        <!-- Kulit membran kendang -->
        <circle cx="${rect.cx.toFixed(1)}" cy="${rect.cy.toFixed(1)}" r="${(radius * 0.85).toFixed(1)}" fill="url(#${gradId})" stroke="#5C3A1E" stroke-width="2.5"/>
        <!-- Lingkaran pemukul tengah -->
        <circle cx="${rect.cx.toFixed(1)}" cy="${rect.cy.toFixed(1)}" r="${(radius * 0.56).toFixed(1)}" fill="none" stroke="${skinDark}" stroke-opacity="0.45" stroke-width="2" stroke-dasharray="6 4"/>
      </g>
      ${renderMedallion(rect.cx, rect.cy, label, radius < 62 ? 17 : 20, theme)}
    `;
  }

  return wrapSvg(theme, 'kendang', `<g>${heads}</g>`);
}

// ---------------------------------------------------------------------------
// MAIN
// ---------------------------------------------------------------------------
function main() {
  const instruments = JSON.parse(fs.readFileSync(DATA_PATH, 'utf8'));
  fs.mkdirSync(OUT_DIR, { recursive: true });

  let count = 0;
  for (const inst of instruments) {
    for (const [laras, cfg] of Object.entries(inst.laras)) {
      const theme = THEMES[laras] || THEMES.default;
      const svgFilename = path.basename(cfg.imageSrc).replace(/\.webp$/i, '.svg');
      const outFile = path.join(OUT_DIR, svgFilename);

      let svgContent = '';
      if (inst.id === 'gong') {
        svgContent = generateGong(laras, cfg, theme);
      } else if (inst.id === 'bonang-barung' || inst.id === 'bonang-penerus') {
        svgContent = generateBonang(inst.id, laras, cfg, theme);
      } else if (inst.id === 'kenong') {
        svgContent = generateKenong(laras, cfg, theme);
      } else if (inst.id.startsWith('saron')) {
        svgContent = generateSaron(inst.id, laras, cfg, theme);
      } else if (inst.id === 'kendang') {
        svgContent = generateKendang(cfg, theme);
      }

      fs.writeFileSync(outFile, svgContent, 'utf8');
      console.log(`Generated: ${svgFilename} (${Buffer.byteLength(svgContent)} bytes)`);
      count++;
    }
  }

  console.log(`\nSelesai! ${count} aset SVG modern berhasil dibuat di ${OUT_DIR}`);
}

main();
