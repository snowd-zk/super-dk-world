/*************************************************************************
 * SUPER DK WORLD v3 — 렌더러
 * 배경은 1/3 해상도로 그린 뒤 3배 확대(도트 느낌), 캐릭터·타일은 sprites.js 사용
 *************************************************************************/

const LW = 480; // 배경 레이어 원본 폭 (화면에서는 1440px)
const LH = 240;

const BG_RECIPES = {
  grass:   { bands: ['#3f9cf5', '#5fb4fa', '#86cbfd', '#b4e2ff', '#dcf3ff'], clouds: '#ffffff', cloudShade: '#cfe8fb',
             far: { shape: 'peak', color: '#8ec9e8', hi: '#c4e6f5', base: 150, amp: 38, cap: '#ffffff' },
             near: { shape: 'round', color: '#5fc46b', hi: '#9be58a', base: 192, amp: 20 } },
  cave:    { bands: ['#070b1c', '#0b1230', '#101a44', '#0b1230'],
             far: { shape: 'column', color: '#16224f', hi: '#1d2c63', amp: 30 },
             near: { shape: 'column', color: '#1e2f6b', hi: '#2a3f86', amp: 46, gems: ['#7dd3fc', '#5eead4'] } },
  sky:     { bands: ['#2f7fe8', '#4e9bf2', '#79b9f9', '#a9d6fd', '#d9efff'], clouds: '#ffffff', cloudShade: '#cfe8fb',
             far: { shape: 'cloud', color: '#c6e4fb', hi: '#e8f5ff', base: 186, amp: 26 },
             near: { shape: 'cloud', color: '#ffffff', hi: '#ffffff', base: 216, amp: 18 } },
  castle:  { bands: ['#160811', '#22101c', '#2e1524', '#3a1a26'],
             far: { shape: 'wall', color: '#2b1a2a', hi: '#1c0f1c', glow: '#f59e0b' },
             near: { shape: 'pillar', color: '#1a0d18', hi: '#3a2434' }, deck: '#1a0d18' },
  desert:  { bands: ['#f7a14a', '#fbb864', '#fdd08a', '#fee3b0', '#fff2d6'], sun: '#fff6c9',
             far: { shape: 'round', color: '#eeb765', hi: '#f8d28f', base: 160, amp: 26 },
             near: { shape: 'round', color: '#dd9a45', hi: '#efb968', base: 200, amp: 16 } },
  ice:     { bands: ['#6fb6ee', '#8ecbf6', '#b3dffb', '#d6effd', '#f0faff'], clouds: '#ffffff', cloudShade: '#d6ecfa',
             far: { shape: 'peak', color: '#a9d3f0', hi: '#d5ecfa', base: 150, amp: 44, cap: '#ffffff' },
             near: { shape: 'round', color: '#e3f3fc', hi: '#ffffff', base: 198, amp: 14 } },
  forest:  { bands: ['#2c7d63', '#3f9a76', '#62b98d', '#8fd3a4', '#bfe9c0'],
             far: { shape: 'cloud', color: '#2a7353', hi: '#3b8d66', base: 150, amp: 30 },
             near: { shape: 'cloud', color: '#1c5a3c', hi: '#2a7350', base: 188, amp: 38 } },
  sunset:  { bands: ['#4a2468', '#8c3a78', '#d4566e', '#f58a5c', '#ffc47a'], sun: '#ffe9a8',
             far: { shape: 'peak', color: '#7b3565', hi: '#a14a75', base: 160, amp: 34 },
             near: { shape: 'round', color: '#4e2350', hi: '#6c3264', base: 198, amp: 18 } },
  crystal: { bands: ['#10052a', '#1a0a44', '#26105e', '#1a0a44'],
             far: { shape: 'column', color: '#2a1470', hi: '#35198a', amp: 30 },
             near: { shape: 'column', color: '#3a1d8c', hi: '#4a27a8', amp: 46, gems: ['#f0abfc', '#67e8f9'] } },
  rainbow: { bands: ['#5f9df5', '#86b8fa', '#b0d2fd', '#d6e9ff', '#f3f9ff'], rainbow: true, clouds: '#ffffff', cloudShade: '#ffe0f0',
             far: { shape: 'cloud', color: '#ffe0f0', hi: '#fff2f9', base: 186, amp: 24 },
             near: { shape: 'cloud', color: '#ffffff', hi: '#ffffff', base: 214, amp: 18 } }
};

const THEME_DECOR = {
  grass: ['bush', 'flower', 'rock', 'flower'], cave: ['crystal', 'rock'], sky: [], castle: [],
  desert: ['cactus', 'rock'], ice: ['crystal'], forest: ['bush', 'flower', 'bush'], sunset: ['bush', 'rock'],
  crystal: ['crystal', 'crystal', 'rock'], rainbow: ['flower']
};

const BG_CACHE = {};

function disc(g, cx, cy, r, color) {
  g.fillStyle = color;
  for (let dy = -r; dy <= r; dy++) {
    const w = Math.floor(Math.sqrt(r * r - dy * dy));
    g.fillRect(Math.round(cx - w), Math.round(cy + dy), w * 2, 1);
  }
}

function tri(u) { // -1 ~ 1 삼각파
  const f = u - Math.floor(u);
  return 1 - 4 * Math.abs(f - 0.5);
}

function drawHillLayer(g, L, seed) {
  for (let x = 0; x < LW; x++) {
    const t = (x / LW) * Math.PI * 2;
    let h;
    if (L.shape === 'peak') h = tri(x / LW * 3 + seed) * 0.6 + tri(x / LW * 7 + seed * 1.7) * 0.4;
    else if (L.shape === 'cloud') h = Math.abs(Math.sin(t * 4 + seed)) * 0.65 + Math.abs(Math.sin(t * 9 + seed * 2)) * 0.35;
    else h = Math.sin(t * 2 + seed) * 0.55 + Math.sin(t * 5 + seed * 2.3) * 0.3 + Math.sin(t * 9 + seed * 0.7) * 0.15;
    const y = Math.floor(L.base - L.amp * h);
    g.fillStyle = L.color;
    g.fillRect(x, y, 1, LH - y);
    g.fillStyle = L.hi;
    g.fillRect(x, y, 1, 2);
    if (L.cap && h > 0.35) {
      g.fillStyle = L.cap;
      g.fillRect(x, y, 1, Math.max(2, Math.floor((h - 0.35) * 16)));
    }
  }
}

function drawColumnLayer(g, L, seed) {
  for (let x = 0; x < LW; x++) {
    const a = tri(x / LW * 5 + seed) * 0.6 + tri(x / LW * 13 + seed * 1.9) * 0.4;
    const b = tri(x / LW * 4 + seed * 2.1) * 0.6 + tri(x / LW * 11 + seed * 0.6) * 0.4;
    const topH = Math.max(0, Math.floor(18 + L.amp * a));
    const botH = Math.max(0, Math.floor(26 + L.amp * b));
    g.fillStyle = L.color;
    g.fillRect(x, 0, 1, topH);
    g.fillRect(x, LH - botH, 1, botH);
    g.fillStyle = L.hi;
    g.fillRect(x, LH - botH, 1, 2);
  }
  if (L.gems) {
    for (let i = 0; i < 26; i++) {
      const gx = (i * 97 + 31) % LW;
      const gy = LH - 12 - ((i * 53) % 40);
      g.fillStyle = L.gems[i % L.gems.length];
      g.fillRect(gx, gy, 2, 2);
      g.fillRect(gx + 1, gy - 1, 1, 1);
    }
  }
}

function drawWallLayer(g, L) {
  g.fillStyle = L.color;
  g.fillRect(0, 0, LW, LH);
  g.fillStyle = L.hi;
  for (let y = 0; y < LH; y += 12) {
    g.fillRect(0, y, LW, 1);
    for (let x = (y / 12) % 2 === 0 ? 0 : 12; x < LW; x += 24) g.fillRect(x, y, 1, 12);
  }
  for (let x = 40; x < LW; x += 120) { // 아치 창문
    g.fillStyle = '#0d0610';
    g.fillRect(x, 70, 26, 60);
    disc(g, x + 13, 70, 13, '#0d0610');
    g.fillStyle = L.glow;
    g.fillRect(x + 6, 78, 14, 44);
    disc(g, x + 13, 78, 7, L.glow);
    g.fillStyle = '#0d0610';
    g.fillRect(x + 12, 64, 2, 66);
    g.fillRect(x + 4, 96, 18, 2);
  }
}

function drawPillarLayer(g, L) {
  for (let x = 20; x < LW; x += 160) {
    g.fillStyle = L.color;
    g.fillRect(x, 0, 30, LH);
    g.fillRect(x - 6, 0, 42, 10);
    g.fillRect(x - 6, LH - 30, 42, 30);
    g.fillStyle = L.hi;
    g.fillRect(x + 3, 10, 3, LH - 40);
  }
}

function drawLayerShape(g, L, seed) {
  if (L.shape === 'column') drawColumnLayer(g, L, seed);
  else if (L.shape === 'wall') drawWallLayer(g, L);
  else if (L.shape === 'pillar') drawPillarLayer(g, L);
  else drawHillLayer(g, L, seed);
}

function getBackground(themeKey) {
  if (BG_CACHE[themeKey]) return BG_CACHE[themeKey];
  const R = BG_RECIPES[themeKey] || BG_RECIPES.grass;
  const far = newCanvas(LW, LH);
  const near = newCanvas(LW, LH);
  const gf = far.getContext('2d');
  const gn = near.getContext('2d');

  if (R.sun) {
    disc(gf, 350, 70, 30, R.sun + '66');
    disc(gf, 350, 70, 22, R.sun);
  }
  if (R.rainbow) {
    const cols = ['#ff6b6b', '#ffa94d', '#ffe066', '#69db7c', '#4dabf7', '#b197fc'];
    cols.forEach((c, i) => disc(gf, 240, 235, 170 - i * 7, c));
    gf.globalCompositeOperation = 'destination-out';
    disc(gf, 240, 235, 170 - cols.length * 7, '#000');
    gf.globalCompositeOperation = 'source-over';
  }
  drawLayerShape(gf, R.far, 0.9);
  drawLayerShape(gn, R.near, 2.4);

  let clouds = null;
  if (R.clouds) {
    clouds = newCanvas(LW, 120);
    const gc = clouds.getContext('2d');
    const spots = [[40, 34, 9], [150, 62, 7], [250, 26, 10], [345, 70, 8], [430, 40, 7]];
    for (const [cx, cy, r] of spots) {
      for (const [ox, oy, rr] of [[0, 0, r], [r * 1.1, -r * 0.5, r * 1.25], [r * 2.4, 0, r * 0.95]]) disc(gc, cx + ox, cy + oy + 2, rr, R.cloudShade);
      for (const [ox, oy, rr] of [[0, 0, r], [r * 1.1, -r * 0.5, r * 1.25], [r * 2.4, 0, r * 0.95]]) disc(gc, cx + ox, cy + oy - 1, rr - 1, R.clouds);
    }
  }
  const bg = { bands: R.bands, far, near, clouds, deck: R.deck || R.near.color };
  BG_CACHE[themeKey] = bg;
  return bg;
}

function drawParallax(c, factor, drift, yPx) {
  const w = c.width * PX;
  const h = c.height * PX;
  let off = -((((cameraX * factor + drift) % w) + w) % w);
  for (let x = off; x < VIEW_W; x += w) {
    ctx.drawImage(c, 0, 0, c.width, c.height, Math.floor(x), yPx, w, h);
  }
}

// ---------------------------------------------------------------- 레벨 부가 정보 (장식, 땅 가장자리)
function hash2(a, b) {
  let h = (a * 374761393 + b * 668265263) | 0;
  h = (h ^ (h >> 13)) * 1274126177;
  return ((h ^ (h >> 16)) >>> 0);
}

function ensureLevelExtras(lv) {
  if (lv._extras) return;
  lv._extras = true;
  const solid = new Set();
  for (const b of lv.blocks) {
    if (b.type === 'groundTop' || b.type === 'ground') solid.add((b.x / TILE) + ',' + (b.y / TILE));
  }
  lv._solid = solid;
  lv._decor = [];
  const kinds = THEME_DECOR[lv.theme] || [];
  if (!kinds.length) return;
  const busy = (x0, yTop) => lv.blocks.some((b) =>
    b.type !== 'groundTop' && b.type !== 'ground' && b.x < x0 + TILE && b.x + b.w > x0 && b.y + b.h > yTop - 3 * TILE && b.y < yTop);
  for (const b of lv.blocks) {
    if (b.type !== 'groundTop') continue;
    const tx = b.x / TILE;
    const hsh = hash2(tx, lv.worldId * 7 + (lv.isSubLevel ? 3 : 0));
    if (hsh % 5 > 1) continue;
    if (busy(b.x, b.y)) continue;
    if (lv.signs.some((s) => Math.abs(s.x - b.x) < TILE * 1.5)) continue;
    if (lv.checkpoints.some((c) => Math.abs(c.x - b.x) < TILE)) continue;
    lv._decor.push({ x: b.x + ((hsh >> 4) % 12), y: b.y, kind: kinds[(hsh >> 8) % kinds.length] });
  }
}

// ---------------------------------------------------------------- 그리기 도우미
function spr(c, x, y, flip) {
  ctx.drawImage(flip ? flipSprite(c) : c, Math.round(x), Math.round(y));
}

// 바닥 가운데를 기준으로 늘리거나 눌러서 그린다 (찌그러짐 연출)
function sprScaled(c, cx, bottomY, sx, sy, flip) {
  const w = Math.round(c.width * sx);
  const h = Math.round(c.height * sy);
  ctx.drawImage(flip ? flipSprite(c) : c, Math.round(cx - w / 2), Math.round(bottomY - h), w, h);
}

function R(x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), w, h);
}

function outlinedText(text, x, y, size, color, align = 'left') {
  ctx.font = `900 ${size}px -apple-system, "Apple SD Gothic Neo", "Noto Sans KR", "Malgun Gothic", sans-serif`;
  ctx.textAlign = align;
  ctx.lineJoin = 'round';
  ctx.lineWidth = Math.max(4, size * 0.28);
  ctx.strokeStyle = '#1a1c2c';
  ctx.strokeText(text, x, y);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
  ctx.textAlign = 'left';
}

function drawNumber(str, x, y) {
  let cx = x;
  for (const ch of String(str)) {
    const g = GFX.digits[ch];
    if (g) {
      ctx.drawImage(GFX.digits[ch + '_s'], cx + 3, y + 3);
      ctx.drawImage(g, cx, y);
    }
    cx += 18;
  }
  return cx;
}

function pixelArrow(x, y, dir, color) { // 24x24 화살표
  ctx.fillStyle = color;
  const u = 3;
  const rows = [[3, 2], [2, 4], [1, 6], [0, 8], [3, 2], [3, 2], [3, 2], [3, 2]]; // [시작칸, 길이] 위쪽 화살표
  ctx.save();
  ctx.translate(Math.round(x) + 12, Math.round(y) + 12);
  ctx.rotate({ up: 0, right: Math.PI / 2, down: Math.PI, left: -Math.PI / 2 }[dir]);
  rows.forEach(([s, len], i) => ctx.fillRect(-12 + s * u, -12 + i * u, len * u, u));
  ctx.restore();
}

function drawLog(b, tick) {
  const x = b.x;
  const y = b.y;
  const w = b.w;
  const h = b.h;
  R(x + 6, y + 18, w - 12, h - 18, '#1a1c2c');
  R(x + 9, y + 18, w - 18, h - 18, '#a86f3c');
  R(x + 9, y + 18, 9, h - 18, '#d19a5e');
  R(x + w - 21, y + 18, 12, h - 18, '#74471f');
  for (let yy = y + 30; yy < y + h - 12; yy += 30) {
    R(x + 30, yy, 6, 12, '#74471f');
    R(x + 54, yy + 14, 6, 12, '#74471f');
  }
  R(x, y, w, 21, '#1a1c2c');
  R(x + 3, y + 3, w - 6, 15, '#d9a86c');
  R(x + 3, y + 3, w - 6, 3, '#f0cf9a');
  R(x + 15, y + 9, w - 30, 6, '#5c3516');
  R(x + 21, y + 9, w - 42, 3, '#2a1608');
  if (b.warpTarget && currentArea === 'main') {
    const bob = Math.round(Math.sin(tick * 0.12) * 2) * 3;
    pixelArrow(x + w / 2 - 12, y - 42 + bob, 'down', '#1a1c2c');
    pixelArrow(x + w / 2 - 12, y - 45 + bob, 'down', '#fde047');
  }
}

function drawSign(s) {
  const x = Math.round(s.x);
  const y = Math.round(s.y);
  R(x + 24, y - 30, 9, 30, '#1a1c2c');
  R(x + 27, y - 30, 3, 30, '#74471f');
  R(x - 6, y - 84, 69, 57, '#1a1c2c');
  R(x - 3, y - 81, 63, 51, '#e0b07a');
  R(x - 3, y - 81, 63, 3, '#f5d7a8');
  R(x - 3, y - 33, 63, 3, '#b07a42');
  const ink = '#45260f';
  if (s.kind === 'move') {
    pixelArrow(x, y - 68, 'left', ink);
    pixelArrow(x + 33, y - 68, 'right', ink);
  } else if (s.kind === 'jump') {
    pixelArrow(x + 2, y - 70, 'up', ink);
    R(x + 30, y - 72, 27, 27, '#22a447');
    R(x + 33, y - 69, 21, 21, '#86efac');
    outlinedText('A', x + 43.5, y - 51, 18, '#ffffff', 'center');
  } else if (s.kind === 'stomp') {
    pixelArrow(x + 16, y - 78, 'down', ink);
    ctx.drawImage(GFX.slime, 0, 9, 48, 39, x + 12, y - 52, 30, 24);
  } else if (s.kind === 'down') {
    pixelArrow(x + 2, y - 68, 'down', ink);
    pixelArrow(x + 31, y - 68, 'right', ink);
  }
}

function drawCheckpoint(cp, tick) {
  const x = Math.round(cp.x);
  const base = cp.y + 3 * TILE;
  R(x + 3, cp.y, 12, base - cp.y, '#1a1c2c');
  R(x + 6, cp.y + 3, 6, base - cp.y - 3, '#dfe6f0');
  R(x + 6, cp.y + 3, 3, base - cp.y - 3, '#ffffff');
  R(x - 3, base - 9, 24, 9, '#1a1c2c');
  R(x, base - 6, 18, 6, '#94a3b8');
  R(x, cp.y - 9, 18, 15, '#1a1c2c');
  R(x + 3, cp.y - 6, 12, 9, cp.reached ? '#fde047' : '#94a3b8');
  const main = cp.reached ? '#22a447' : '#94a3b8';
  const hi = cp.reached ? '#86efac' : '#dfe6f0';
  for (let c = 0; c < 14; c++) {
    const wave = cp.reached ? Math.round(Math.sin(tick * 0.14 + c * 0.55) * 1.4) * 3 : c > 8 ? 3 : 0;
    const len = 36 - Math.floor(c / 2) * 3;
    R(x + 15 + c * 3, cp.y + 6 + wave - 3, 3, len + 6, '#1a1c2c');
    R(x + 15 + c * 3, cp.y + 6 + wave, 3, len, main);
    R(x + 15 + c * 3, cp.y + 6 + wave, 3, 6, hi);
  }
}

function drawGoal(goal, tick) {
  const ground = goal.y + goal.height;
  const x = Math.round(goal.x);
  const top = ground - 5 * TILE;
  for (const px of [x, x + 132]) {
    R(px - 3, top, 21, ground - top, '#1a1c2c');
    for (let yy = top + 3; yy < ground; yy += 24) {
      R(px, yy, 15, 12, '#ef4444');
      R(px, yy + 12, 15, 12, '#ffffff');
    }
    R(px - 6, ground - 12, 27, 12, '#1a1c2c');
    R(px - 3, ground - 9, 21, 9, '#94a3b8');
  }
  R(x - 9, top - 30, 165, 42, '#1a1c2c');
  for (let i = 0; i < 13; i++) {
    R(x - 6 + i * 12 + 1.5, top - 27, 12, 18, i % 2 ? '#1a1c2c' : '#ffffff');
    R(x - 6 + i * 12 + 1.5, top - 9, 12, 18, i % 2 ? '#ffffff' : '#1a1c2c');
  }
  const bob = Math.round(Math.sin(tick * 0.1) * 2) * 3;
  ctx.drawImage(GFX.star, 0, 0, 36, 36, x + 46, top - 96 + bob, 54, 54);
}

function drawPlatform(mp, pal) {
  const x = Math.round(mp.x);
  const y = Math.round(mp.y);
  R(x, y, mp.w, mp.h, '#1a1c2c');
  R(x + 3, y + 3, mp.w - 6, mp.h - 6, pal['8']);
  R(x + 3, y + 3, mp.w - 6, 6, pal['7']);
  R(x + 3, y + mp.h - 9, mp.w - 6, 6, pal['9']);
  R(x + 9, y + 9, 6, 6, '#ffffff');
  R(x + mp.w - 15, y + 9, 6, 6, '#ffffff');
}

// ---------------------------------------------------------------- 메인 렌더
function renderGame() {
  if (!level || !GFX.ready) return;
  ensureLevelExtras(level);
  ctx.imageSmoothingEnabled = false;
  const tick = player.animTick;
  const theme = level.theme;
  const tiles = themeTiles(theme);
  const pal = slotPalette(theme);
  const bg = getBackground(theme);

  // 1) 하늘 + 원경
  const bandH = Math.ceil(720 / bg.bands.length);
  bg.bands.forEach((c, i) => R(0, i * bandH, VIEW_W, bandH + 1, c));
  if (bg.clouds) drawParallax(bg.clouds, 0.05, tick * 0.15, 30);
  drawParallax(bg.far, 0.12, 0, 0);
  drawParallax(bg.near, 0.3, 0, 0);
  if (VIEW_H > 720) R(0, 720, VIEW_W, VIEW_H - 720, bg.deck);

  if (theme === 'castle') { // 용암
    R(0, 660, VIEW_W, VIEW_H - 660, '#b91c1c');
    for (let lx = 0; lx < VIEW_W; lx += 24) {
      const wave = Math.round(Math.sin(tick * 0.08 + lx * 0.05) * 2) * 3;
      R(lx, 654 + wave, 24, 9, '#fb923c');
      R(lx, 663 + wave, 24, 6, '#ef4444');
    }
  }

  const shakeX = shakeTimer > 0 ? Math.round((Math.random() - 0.5) * shakeTimer) : 0;
  const shakeY = shakeTimer > 0 ? Math.round((Math.random() - 0.5) * shakeTimer) : 0;
  const camX = Math.floor(cameraX);
  ctx.save();
  ctx.translate(-camX + shakeX, shakeY);
  const visL = camX - 100;
  const visR = camX + VIEW_W + 100;

  // 구멍은 아래로 갈수록 어둡게 칠해 "여긴 빠지는 곳"임을 한눈에 알 수 있게 한다
  if (theme !== 'castle') {
    const pit = theme === 'sky' || theme === 'rainbow' ? '30, 70, 160' : '12, 14, 36';
    const t0 = Math.max(0, Math.floor(visL / TILE));
    const t1 = Math.min(level.widthTiles - 1, Math.ceil(visR / TILE));
    for (let tx = t0; tx <= t1; tx++) {
      if (level._solid.has(tx + ',14')) continue;
      R(tx * TILE, 13 * TILE, TILE, 24, `rgba(${pit}, 0.2)`);
      R(tx * TILE, 13 * TILE + 24, TILE, 24, `rgba(${pit}, 0.4)`);
      R(tx * TILE, 14 * TILE, TILE, VIEW_H - 14 * TILE, `rgba(${pit}, 0.62)`);
    }
  }

  // 2) 장식, 안내판, 깃발, 골인문
  for (const d of level._decor) {
    if (d.x < visL || d.x > visR) continue;
    const c = d.kind === 'bush' ? tiles.bush : GFX[d.kind];
    spr(c, d.x, d.y - c.height);
  }
  for (const s of level.signs) drawSign(s);
  for (const cp of level.checkpoints) if (cp.x > visL && cp.x < visR) drawCheckpoint(cp, tick);
  if (level.goal && level.goal.x > visL - 200 && level.goal.x < visR) drawGoal(level.goal, tick);

  // 3) 덥석풀 (통나무 뒤에서 올라온다)
  for (const p of level.chompers) {
    if (!p.alive || p.y >= p.logTopY) continue;
    ctx.save();
    ctx.beginPath();
    ctx.rect(p.logX - 10, p.logTopY - 200, 2 * TILE + 20, 200);
    ctx.clip();
    const open = p.state === 'open' && Math.floor(p.mouthFrame / 10) % 2 === 0;
    spr(open ? GFX.chomperOpen : GFX.chomperClosed, p.logCenterX - 24, p.y - 4);
    ctx.restore();
  }

  // 4) 블록
  for (const b of level.blocks) {
    if (b.broken) continue;
    if (b.type === 'hidden' && !b.revealed) continue;
    if (b.x + b.w < visL || b.x > visR) continue;
    const by = b.y + (b.bumpY || 0);

    if (b.type === 'groundTop' || b.type === 'ground') {
      ctx.drawImage(b.type === 'groundTop' ? tiles.groundTop : tiles.ground, b.x, by);
      const tx = b.x / TILE;
      const ty = b.y / TILE;
      if (!level._solid.has((tx - 1) + ',' + ty)) R(b.x, by, 3, TILE, pal['6']);
      if (!level._solid.has((tx + 1) + ',' + ty)) R(b.x + TILE - 6, by, 6, TILE, pal['6']);
      if (ty === 14) { // 조작부 띠(DECK)까지 땅을 이어 그린다
        for (let yy = 15 * TILE; yy < VIEW_H; yy += TILE) {
          ctx.drawImage(tiles.ground, b.x, yy);
          if (!level._solid.has((tx - 1) + ',' + ty)) R(b.x, yy, 3, TILE, pal['6']);
          if (!level._solid.has((tx + 1) + ',' + ty)) R(b.x + TILE - 6, yy, 6, TILE, pal['6']);
        }
      }
    } else if (b.type === 'brick') {
      ctx.drawImage(tiles.brick, b.x, by);
    } else if (b.type === 'box') {
      ctx.drawImage(b.hit ? GFX.boxUsed : GFX.box, b.x, by);
      if (!b.hit && (tick + b.x) % 120 < 10) { // 반짝
        R(b.x + 9 + ((tick + b.x) % 120) * 3, by + 6, 3, 9, '#ffffff');
      }
    } else if (b.type === 'hard') {
      ctx.drawImage(GFX.hard, b.x, by);
    } else if (b.type === 'plank') {
      if (b.respawnTimer > 0) continue;
      const jitter = b.shaking ? Math.round((Math.random() - 0.5) * 2) * 3 : 0;
      ctx.drawImage(GFX.plank, b.x + jitter, by);
      if (b.shaking) {
        ctx.globalAlpha = Math.min(0.6, (b.shakeTimer / DIFF.plankFrames) * 0.6);
        R(b.x + jitter, by, TILE, TILE, '#ef4444');
        ctx.globalAlpha = 1;
      }
    } else if (b.type === 'bridge') {
      ctx.drawImage(GFX.bridge, b.x, by);
    } else if (b.type === 'log') {
      drawLog(b, tick);
    } else if (b.type === 'cannon') {
      ctx.drawImage(GFX.cannonTop, b.x, b.y);
      ctx.drawImage(GFX.cannonBase, b.x, b.y + TILE);
    }
  }

  // 5) 장치
  for (const mp of level.movingPlatforms) drawPlatform(mp, pal);
  for (const sp of level.springs) {
    sprScaled(GFX.spring, sp.x + 24, sp.y + TILE, 1, sp.compress > 0 ? 0.55 + (14 - sp.compress) * 0.03 : 1);
  }
  for (const fb of level.firebars) {
    ctx.drawImage(GFX.hard, fb.x - 24, fb.y - 24);
    for (let i = 1; i <= fb.length; i++) {
      const bx = fb.x + Math.cos(fb.angle) * (i * 22);
      const by = fb.y + Math.sin(fb.angle) * (i * 22);
      spr(GFX.fireball, bx - 9, by - 9, Math.floor(tick / 5) % 2 === 0);
    }
  }
  if (level.lever) {
    const lv = level.lever;
    spr(lv.triggered ? GFX.buttonDown : GFX.button, lv.x, lv.y);
    if (!lv.triggered) {
      const bob = Math.round(Math.sin(tick * 0.12) * 2) * 3;
      pixelArrow(lv.x + 12, lv.y - 39 + bob, 'down', '#1a1c2c');
      pixelArrow(lv.x + 12, lv.y - 42 + bob, 'down', '#fde047');
    }
  }

  // 6) 동전, 메달, 아이템
  for (const c of level.coins) {
    if (c.collected || c.x < visL || c.x > visR) continue;
    spr(GFX.coinFrames[Math.floor((tick + c.x) / 8) % 4], c.x - 3, c.y - 3);
  }
  for (const sc of level.starCoins) {
    if (sc.x < visL || sc.x > visR) continue;
    const bob = Math.round(Math.sin(tick * 0.08 + sc.index) * 1.5) * 3;
    if (sc.collected) {
      ctx.globalAlpha = 0.3;
      spr(GFX.medal, sc.x - 1, sc.y - 1);
      ctx.globalAlpha = 1;
    } else {
      spr(GFX.medal, sc.x - 1, sc.y - 1 + bob);
      if (tick % 40 < 6) R(sc.x + 30, sc.y + bob, 6, 6, '#ffffff');
    }
  }
  for (const it of items) {
    spr(GFX[it.type] || GFX.apple, it.x, it.y);
  }

  // 7) 적
  for (const en of level.enemies) {
    if (en.x + en.w < visL || en.x > visR) continue;
    const cx = en.x + en.w / 2;
    const bottom = en.y + en.h;
    const faceRight = en.vx > 0;
    if (!en.alive) {
      sprScaled(en.type === 'slime' ? GFX.slime : en.type === 'hedgehog' ? GFX.hedgehog : GFX.shell, cx, bottom, 1.15, 0.3, false);
      continue;
    }
    if (en.type === 'slime') {
      const sq = Math.sin(tick * 0.18 + en.x * 0.01) * 0.07;
      sprScaled(GFX.slime, cx, bottom, 1 - sq, 1 + sq, faceRight);
    } else if (en.type === 'hedgehog') {
      const step = Math.floor(tick / 10) % 2 ? 0 : 3;
      spr(GFX.hedgehog, cx - 24, bottom - 48 - step, faceRight);
    } else if (en.type === 'snail' || en.type === 'flysnail') {
      if (en.state === 'shell_idle' || en.state === 'shell_slide') {
        spr(GFX.shell, cx - 24, bottom - 48 + 3, en.state === 'shell_slide' && Math.floor(tick / 4) % 2 === 0);
      } else {
        const stretch = Math.sin(tick * 0.15 + en.x * 0.02) * 0.05;
        sprScaled(GFX.snail, cx, bottom + 3, 1 + stretch, 1 - stretch, faceRight);
        if (en.type === 'flysnail') {
          const flap = Math.floor(tick / 6) % 2 ? 0 : 6;
          spr(GFX.wing, cx - 30, bottom - 60 + flap, false);
          spr(GFX.wing, cx + 6, bottom - 60 + flap, true);
        }
      }
    }
  }
  for (const bb of level.acorns) spr(GFX.acorn, bb.x - 2, bb.y - 1, bb.vx > 0);

  // 8) 보스
  if (level.boss && level.boss.alive) {
    const boss = level.boss;
    const faceRight = player.x > boss.x + boss.w / 2;
    const blink = boss.hurtTimer > 0 && Math.floor(boss.hurtTimer / 4) % 2 === 0;
    const c = blink ? tintSprite(GFX.boss, '#ffffff') : GFX.boss;
    spr(c, boss.x, boss.y, faceRight);
  }
  for (const bp of bossProjectiles) spr(GFX.bossFire, bp.x, bp.y, bp.vx > 0);

  // 9) 주인공
  drawPlayer(tick);

  for (const fb of fireballs) spr(GFX.fireball, fb.x - 1, fb.y - 1, Math.floor(tick / 4) % 2 === 0);

  // 10) 입자, 떠오르는 글자
  for (const p of particles) {
    ctx.globalAlpha = Math.min(1, p.life / 12);
    const s = Math.max(3, Math.round(p.size / 3) * 3);
    R(p.x - s / 2, p.y - s / 2, s, s, p.color);
  }
  ctx.globalAlpha = 1;
  for (const ft of floatingTexts) {
    ctx.globalAlpha = Math.min(1, ft.life / 14);
    outlinedText(ft.text, ft.x, ft.y, 22, ft.color);
  }
  ctx.globalAlpha = 1;
  ctx.restore();

  // 11) 화면 고정 요소
  if (currentState !== GAME_STATE.TITLE) drawHUD(tick);

  if (irisTimer > 0 && currentState === GAME_STATE.PLAYING) {
    const t = 1 - irisTimer / 36;
    const px = player.x - camX + player.w / 2;
    const py = player.y + player.h / 2;
    const maxR = Math.hypot(VIEW_W, VIEW_H);
    ctx.fillStyle = '#1a1c2c';
    ctx.beginPath();
    ctx.rect(0, 0, VIEW_W, VIEW_H);
    ctx.arc(px, py, Math.max(1, maxR * t * t), 0, Math.PI * 2, true);
    ctx.fill('evenodd');
  }
}

function drawPlayer(tick) {
  if (currentState === GAME_STATE.RESPAWNING || currentState === GAME_STATE.GAMEOVER) return;
  const blinkOff = player.invincibleTimer > 0 && player.bubbleTimer <= 0 && Math.floor(player.invincibleTimer / 4) % 2 === 0;
  const set = (player.power === 2 ? GFX.dkFire : GFX.dk)[player.power === 0 ? 'small' : 'big'];
  let frame = set.idle;
  if (player.bubbleTimer > 0) frame = set.jump;
  else if (!player.onGround) frame = set.jump;
  else if (Math.abs(player.vx) > 0.6) frame = [set.walkA, set.idle, set.walkB, set.idle][Math.floor(tick / 6) % 4];

  let sx = 1;
  let sy = 1;
  if (player.isCrouching) { sy = player.power > 0 ? 0.7 : 0.8; sx = 1.08; }
  else if (player.landTimer > 0) { sy = 0.86; sx = 1.1; }
  else if (!player.onGround && player.vy < -5) { sy = 1.06; sx = 0.95; }

  const cx = player.x + player.w / 2;
  const bottom = player.y + player.h;

  ctx.save();
  if (warpState.active) { // 통나무 속으로 들어가는 중
    ctx.beginPath();
    ctx.rect(cx - 80, warpState.logY - 400, 160, 400);
    ctx.clip();
  }
  if (player.starTimer > 0) {
    const cols = ['#fde047', '#f9a8d4', '#7dd3fc', '#86efac'];
    ctx.globalAlpha = 0.55;
    const glow = tintSprite(frame, cols[Math.floor(tick / 4) % cols.length]);
    sprScaled(glow, cx, bottom + 4, sx * 1.16, sy * 1.1, player.facing < 0);
    ctx.globalAlpha = 1;
  }
  if (!blinkOff) sprScaled(frame, cx, bottom, sx, sy, player.facing < 0);
  ctx.restore();

  if (player.bubbleTimer > 0) { // 구조 방울
    const cy = player.y + player.h / 2;
    const r = 44;
    ctx.globalAlpha = 0.28;
    ctx.fillStyle = '#bae6fd';
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
    R(cx - 24, cy - 30, 9, 6, '#ffffff');
    R(cx - 30, cy - 24, 6, 9, '#ffffff');
  }
}

function drawHUD(tick) {
  // 하트
  for (let i = 0; i < DIFF.hearts; i++) {
    const beat = i === hearts - 1 && hearts <= 1 && Math.floor(tick / 15) % 2 === 0 ? 3 : 0;
    ctx.drawImage(i < hearts ? GFX.heart : GFX.heartEmpty, 18 + i * 40 - beat / 2, 16 - beat / 2, 36 + beat, 36 + beat);
  }
  // 동전
  ctx.drawImage(GFX.coin, 20, 62);
  let x = drawNumber('x', 58, 66);
  drawNumber(String(coinCount).padStart(2, '0'), x + 2, 66);
  // 별 메달
  const stars = saveData.starCoins[currentWorldId] || [false, false, false];
  stars.forEach((got, i) => {
    ctx.drawImage(got ? GFX.medal : GFX.medalEmpty, 0, 0, 42, 42, 150 + i * 38, 60, 33, 33);
  });

  // 보스 체력
  if (level.boss && level.boss.alive && !level.boss.fallingInLava && Math.abs(level.boss.x - player.x) < 900) {
    const n = level.boss.maxHp;
    const startX = VIEW_W / 2 - (n * 36) / 2;
    outlinedText('부글이', VIEW_W / 2, 34, 22, '#e9d5ff', 'center');
    for (let i = 0; i < n; i++) {
      const c = i < level.boss.hp ? tintSprite(GFX.heart, '#c084fc') : GFX.heartEmpty;
      ctx.drawImage(c, startX + i * 36, 42, 30, 30);
    }
  }

  // 스테이지 시작 배너
  if (stageIntroTimer > 0) {
    const a = Math.min(1, stageIntroTimer / 20, (150 - stageIntroTimer) / 12);
    ctx.globalAlpha = Math.max(0, a);
    const label = currentArea === 'sublevel' ? '비밀 보물방' : `월드 ${level.meta.code}  ${level.meta.name}`;
    outlinedText(label, VIEW_W / 2, 190, 44, '#fde047', 'center');
    ctx.globalAlpha = 1;
  }

  // 한 줄 응원
  if (cheerText) {
    ctx.globalAlpha = Math.min(1, cheerText.life / 20);
    outlinedText(cheerText.text, VIEW_W / 2, 250, 30, '#ffffff', 'center');
    ctx.globalAlpha = 1;
  }

  if (currentState === GAME_STATE.PAUSED) {
    ctx.fillStyle = 'rgba(10, 14, 30, 0.55)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
}
