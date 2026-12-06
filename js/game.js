/*************************************************************************
 * SUPER DK WORLD v3 — 게임 상태, 물리, 규칙
 *************************************************************************/
const STORAGE_KEY = 'SUPER_DK_WORLD_SAVE_V3';

function defaultSave() {
  const d = { unlockedWorld: 1, selectedWorld: 1, starCoins: {}, checkpoints: {}, clearedWorlds: {}, highScore: 0, difficulty: 'easy', sound: true };
  for (let w = 1; w <= MAX_WORLD; w++) {
    d.starCoins[w] = [false, false, false];
    d.checkpoints[w] = 0;
    d.clearedWorlds[w] = false;
  }
  return d;
}

function loadSaveData() {
  const d = defaultSave();
  try {
    // v2/v1 저장 데이터가 있으면 진행도(해금·메달)를 그대로 이어받는다
    const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem('SUPER_DK_WORLD_SAVE_V2') || localStorage.getItem('SUPER_DK_WORLD_SAVE_V1');
    if (!raw) return d;
    const parsed = JSON.parse(raw);
    d.unlockedWorld = Math.max(1, Math.min(MAX_WORLD, parsed.unlockedWorld || 1));
    d.selectedWorld = Math.max(1, Math.min(MAX_WORLD, parsed.selectedWorld || 1));
    d.highScore = parsed.highScore || 0;
    d.starCoins = { ...d.starCoins, ...(parsed.starCoins || {}) };
    d.clearedWorlds = { ...d.clearedWorlds, ...(parsed.clearedWorlds || {}) };
    if (DIFFICULTY[parsed.difficulty]) d.difficulty = parsed.difficulty;
    if (parsed.sound === false) d.sound = false;
  } catch (e) {}
  return d;
}

function saveProgress() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(saveData)); } catch (e) {}
}

let saveData = loadSaveData();
DIFF = DIFFICULTY[saveData.difficulty] || DIFFICULTY.easy;

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// 화면 크기 (ui.js의 resizeView가 기기에 맞게 바꾼다). DECK = 터치 조작부가 놓이는 아래쪽 여유 띠
let VIEW_W = 1280;
let VIEW_H = 720;
let DECK = 0;

const GAME_STATE = {
  TITLE: 'TITLE',
  PLAYING: 'PLAYING',
  PAUSED: 'PAUSED',
  RESPAWNING: 'RESPAWNING',
  GAMEOVER: 'GAMEOVER',
  CLEARED: 'CLEARED'
};

let currentState = GAME_STATE.TITLE;
let currentWorldId = saveData.selectedWorld || 1;
let currentArea = 'main';
let level = null;

let hearts = DIFF.hearts;
let score = 0;
let coinCount = 0;
let checkpointIndex = -1;   // 마지막으로 지난 체크포인트 번호 (-1 = 출발점)
let lastDeathReason = 'pit';
let failCount = 0;
let shakeTimer = 0;
let stageIntroTimer = 0;
let irisTimer = 0;
let cheerText = null;       // { text, life }

const warpState = {
  active: false,
  direction: 'down',
  progress: 0,
  targetArea: 'main',
  logX: 0,
  logY: 0,
  targetX: 0,
  targetY: 0
};

const player = {
  x: 120,
  y: 400,
  w: 38,
  h: 46,
  vx: 0,
  vy: 0,
  facing: 1,
  power: 0,
  isCrouching: false,
  invincibleTimer: 0,
  starTimer: 0,
  onGround: false,
  coyoteTimer: 0,
  jumpBufferTimer: 0,
  fireCooldown: 0,
  animTick: 0,
  landTimer: 0,
  safeX: 120,
  safeY: 400,
  bubbleTimer: 0,
  bubbleFromX: 0,
  bubbleFromY: 0
};

let items = [];
let fireballs = [];
let bossProjectiles = [];
let particles = [];
let floatingTexts = [];
let cameraX = 0;

const keys = {
  left: false,
  right: false,
  down: false,
  jumpHeld: false,
  dash: false,
  axis: 0 // 조이스틱 좌우 기울기 (-1 ~ 1). 0이면 키보드 left/right를 쓴다
};

function triggerJumpInput() {
  player.jumpBufferTimer = 12;
  keys.jumpHeld = true;
}

function releaseJumpInput() {
  keys.jumpHeld = false;
  if (player.vy < -6) {
    player.vy *= DIFF.jumpCut;
  }
}

function triggerFireballOrDash(isDown = true) {
  keys.dash = isDown;
  if (!isDown) return;
  if (currentState !== GAME_STATE.PLAYING || warpState.active || player.bubbleTimer > 0) return;
  if (player.power === 2 && player.fireCooldown <= 0) {
    player.fireCooldown = 18;
    sfx.fireball();
    fireballs.push({
      x: player.facing > 0 ? player.x + player.w + 4 : player.x - 18,
      y: player.y + player.h * 0.38,
      w: 16,
      h: 16,
      vx: player.facing * 9.5,
      vy: 3.5,
      bounces: 0,
      alive: true
    });
  }
}

window.addEventListener('keydown', (e) => {
  if (e.repeat) return;
  if (e.code === 'ArrowLeft' || e.code === 'KeyA') keys.left = true;
  if (e.code === 'ArrowRight' || e.code === 'KeyD') keys.right = true;
  if (e.code === 'ArrowDown' || e.code === 'KeyS') keys.down = true;
  if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW' || e.code === 'KeyZ') {
    e.preventDefault();
    triggerJumpInput();
  }
  if (e.code === 'KeyX' || e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyF') {
    e.preventDefault();
    triggerFireballOrDash(true);
  }
});

window.addEventListener('keyup', (e) => {
  if (e.code === 'ArrowLeft' || e.code === 'KeyA') keys.left = false;
  if (e.code === 'ArrowRight' || e.code === 'KeyD') keys.right = false;
  if (e.code === 'ArrowDown' || e.code === 'KeyS') keys.down = false;
  if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW' || e.code === 'KeyZ') {
    releaseJumpInput();
  }
  if (e.code === 'KeyX' || e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyF') {
    triggerFireballOrDash(false);
  }
});
/*************************************************************************
 * Stage Initialization & Warp Helpers
 *************************************************************************/
function setPlayerPower(newPower) {
  const oldH = player.h;
  player.power = newPower;
  player.h = newPower === 0 ? 46 : 66;
  player.y -= (player.h - oldH);
  updateHUD();
}

function cameraLimit() {
  return Math.max(0, level.widthTiles * TILE - VIEW_W);
}

// opts: { fromCheckpoint, respawn, area, returnX, returnY, keepHearts }
function startWorld(worldId, opts = {}) {
  const area = opts.area || 'main';
  currentWorldId = worldId;
  currentArea = area;
  saveData.selectedWorld = worldId;

  level = buildWorldLevel(worldId, area === 'sublevel');
  items = [];
  fireballs = [];
  bossProjectiles = [];
  particles = [];
  floatingTexts = [];
  warpState.active = false;

  if (!opts.keepHearts) hearts = DIFF.hearts;
  if (opts.respawn) player.power = DIFF.respawnPower;

  player.vx = 0;
  player.vy = 0;
  player.onGround = false;
  player.facing = 1;
  player.invincibleTimer = opts.respawn ? 120 : 0;
  player.starTimer = 0;
  player.coyoteTimer = 0;
  player.jumpBufferTimer = 0;
  player.bubbleTimer = 0;
  player.landTimer = 0;
  setPlayerPower(player.power);

  if (opts.returnX != null && opts.returnY != null) {
    player.x = opts.returnX;
    player.y = opts.returnY;
  } else if (area === 'main') {
    const saved = Number(saveData.checkpoints[worldId]) || 0;
    checkpointIndex = opts.fromCheckpoint ? Math.min(saved, level.checkpoints.length) - 1 : -1;
    if (!opts.fromCheckpoint) saveData.checkpoints[worldId] = 0;
    if (checkpointIndex >= 0) {
      const cp = level.checkpoints[checkpointIndex];
      player.x = cp.x + 6;
      player.y = cp.y + 3 * TILE - player.h - 1;
    } else {
      player.x = 2.5 * TILE;
      player.y = 13 * TILE - player.h - 1;
    }
  } else {
    player.x = 2.5 * TILE;
    player.y = 10 * TILE;
  }
  if (area === 'main') {
    level.checkpoints.forEach((c, i) => { c.reached = i <= checkpointIndex; });
  }
  player.safeX = player.x;
  player.safeY = player.y;
  saveProgress();

  cameraX = Math.max(0, Math.min(player.x - VIEW_W * 0.34, cameraLimit()));
  currentState = GAME_STATE.PLAYING;
  hideAllOverlays();
  updateHUD();
  sfx.startBGM(area === 'sublevel' ? 2 : worldId);
  irisTimer = 36;
  stageIntroTimer = (opts.respawn || opts.keepHearts) ? 0 : 150;
}

function triggerLogWarp(log) {
  warpState.active = true;
  warpState.direction = 'down';
  warpState.progress = 0;
  warpState.logX = log.x + log.w / 2 - player.w / 2;
  warpState.logY = log.y;
  warpState.targetArea = log.warpTarget;
  warpState.targetX = log.warpReturnX || 2.5 * TILE;
  warpState.targetY = log.warpReturnY || 10 * TILE;
  sfx.warp();
}

function completeLogWarp() {
  if (warpState.targetArea === 'sublevel') {
    startWorld(currentWorldId, { area: 'sublevel', keepHearts: true });
    showToast('🪙 비밀 보물방 발견!');
  } else {
    const tx = warpState.targetX;
    const ty = warpState.targetY;
    startWorld(currentWorldId, { area: 'main', returnX: tx, returnY: ty, keepHearts: true });

    const returnLog = level.blocks.find((b) => b.type === 'log' && Math.abs(b.x - tx) < 60);
    const logX = returnLog ? returnLog.x : tx;
    const logY = returnLog ? returnLog.y : ty;
    const logW = returnLog ? returnLog.w : 2 * TILE;

    warpState.active = true;
    warpState.direction = 'up';
    warpState.progress = 0;
    warpState.logX = logX + logW / 2 - player.w / 2;
    warpState.logY = logY;
    player.x = warpState.logX;
    player.y = logY;
    cameraX = Math.max(0, Math.min(player.x - VIEW_W * 0.34, cameraLimit()));
    sfx.warp();
    updateHUD();
  }
}

function showToast(msg) {
  const banner = document.getElementById('toastBanner');
  banner.textContent = msg;
  banner.classList.add('show');
  clearTimeout(banner._timer);
  banner._timer = setTimeout(() => banner.classList.remove('show'), 2200);
}

function spawnFloatingText(x, y, text, color = '#fbd000') {
  floatingTexts.push({ x, y, text, color, life: 45 });
}

function spawnParticles(x, y, color, count = 10) {
  for (let i = 0; i < count; i++) {
    const angle = (Math.PI * 2 * i) / count + Math.random() * 0.5;
    const speed = 2 + Math.random() * 4.5;
    particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 2,
      color,
      size: 5 + Math.random() * 5,
      life: 26 + Math.floor(Math.random() * 14)
    });
  }
}

function spawnDustParticle(x, y) {
  particles.push({
    x: x + (Math.random() * 8 - 4),
    y: y + (Math.random() * 4 - 2),
    vx: (Math.random() * 2 - 1) * 0.8,
    vy: -0.6 - Math.random() * 1.2,
    color: 'rgba(255, 255, 255, 0.65)',
    size: 4 + Math.random() * 3,
    life: 16
  });
}

function addCoin(count = 1) {
  coinCount += count;
  score += count * 100;
  if (coinCount >= 100) {
    coinCount -= 100;
    hearts = DIFF.hearts;
    sfx.oneUp();
    showToast('🪙 동전 100개! 하트가 가득 찼어요 ❤️');
  } else {
    sfx.coin();
  }
  updateHUD();
}

function aabb(a, b) {
  return (
    a.x < b.x + b.w &&
    a.x + a.w > b.x &&
    a.y < b.y + b.h &&
    a.y + a.h > b.y
  );
}

function hitBlockFromBelow(b) {
  b.bumpY = -10;
  if (b.type === 'box' && !b.hit) {
    b.hit = true;
    if (b.content === 'coin') {
      addCoin(1);
      spawnFloatingText(b.x + 10, b.y - 12, '+1');
    } else {
      let spawnType = b.content;
      if (spawnType === 'apple' && player.power >= 1) spawnType = 'flame';
      sfx.bump();
      items.push({
        type: spawnType,
        x: b.x + 6,
        y: b.y - 38,
        w: 36,
        h: 36,
        vx: spawnType === 'flame' ? 0 : 2.1,
        vy: -4,
        alive: true
      });
    }
  } else if (b.type === 'brick') {
    if (player.power >= 1) {
      sfx.breakBlock();
      shakeTimer = 5;
      spawnParticles(b.x + 24, b.y + 24, '#f2a65a', 12);
      b.broken = true;
      score += 50;
      updateHUD();
    } else {
      sfx.bump();
    }
  } else {
    sfx.bump();
  }
}

function handlePlayerDamage(reason) {
  if (player.invincibleTimer > 0 || player.starTimer > 0 || warpState.active || player.bubbleTimer > 0) return;
  if (currentState !== GAME_STATE.PLAYING) return;
  hearts--;
  lastDeathReason = reason;
  shakeTimer = 12;
  spawnParticles(player.x + player.w / 2, player.y + player.h / 2, '#ffffff', 8);
  updateHUD();
  if (hearts <= 0) {
    failRun(reason);
    return;
  }
  sfx.hurt();
  if (player.power === 2) setPlayerPower(1); // 불꽃 힘만 사라지고 몸집은 그대로
  player.invincibleTimer = DIFF.invincibleFrames;
  player.vy = Math.min(player.vy, -6.5);
  player.vx = -player.facing * 3.5;
}

// 구멍에 빠졌을 때: 방울을 타고 마지막으로 서 있던 안전한 땅으로 돌아온다
function handlePitFall() {
  if (currentState !== GAME_STATE.PLAYING) return;
  lastDeathReason = 'pit';
  if (DIFF.pitCostsHeart) {
    hearts--;
    updateHUD();
    if (hearts <= 0) {
      failRun('pit');
      return;
    }
  }
  sfx.bubble();
  player.bubbleTimer = 70;
  player.bubbleFromX = player.x;
  player.bubbleFromY = Math.min(player.y, VIEW_H - 20);
  player.vx = 0;
  player.vy = 0;
  cheerText = { text: QUICK_CHEERS[Math.floor(Math.random() * QUICK_CHEERS.length)], life: 150 };
}

function updateBubble() {
  player.bubbleTimer--;
  const t = 1 - player.bubbleTimer / 70;
  const ease = t * t * (3 - 2 * t);
  const targetY = player.safeY - 24;
  player.x = player.bubbleFromX + (player.safeX - player.bubbleFromX) * ease;
  player.y = player.bubbleFromY + (targetY - player.bubbleFromY) * ease - Math.sin(t * Math.PI) * 60;
  if (player.bubbleTimer <= 0) {
    player.x = player.safeX;
    player.y = targetY;
    player.vy = 0;
    player.invincibleTimer = DIFF.invincibleFrames;
    spawnParticles(player.x + player.w / 2, player.y + player.h / 2, '#bae6fd', 12);
    sfx.bump();
  }
}

// 하트를 모두 잃었을 때: '다시 도전' 카드(전략 힌트 + 과정 칭찬)를 띄운다
function failRun(reason) {
  if (currentState !== GAME_STATE.PLAYING) return;
  lastDeathReason = reason;
  failCount++;
  hearts = 0;
  updateHUD();
  sfx.loseLife();
  currentState = GAME_STATE.RESPAWNING;
  setTimeout(() => {
    if (currentState !== GAME_STATE.RESPAWNING) return;
    currentState = GAME_STATE.GAMEOVER;
    openGameOverModal(reason);
  }, 900);
}

function triggerStageClear() {
  if (currentState === GAME_STATE.CLEARED) return;
  currentState = GAME_STATE.CLEARED;
  sfx.stageClear();

  score += 1000 + hearts * 200;
  saveData.checkpoints[currentWorldId] = 0;
  saveData.clearedWorlds[currentWorldId] = true;
  if (currentWorldId < MAX_WORLD && saveData.unlockedWorld < currentWorldId + 1) {
    saveData.unlockedWorld = currentWorldId + 1;
  }
  if (score > saveData.highScore) {
    saveData.highScore = score;
  }
  saveProgress();
  updateHUD();

  setTimeout(() => {
    openStageClearModal();
  }, 1000);
}

/*************************************************************************
 * 60fps Fixed Step Game Physics & Logic Update
 *************************************************************************/
function updateGame() {
  if (currentState !== GAME_STATE.PLAYING || !level) return;

  player.animTick++;

  // 0. Update Log Warp Transition
  if (warpState.active) {
    warpState.progress++;
    player.x = warpState.logX;
    player.vx = 0;
    player.vy = 0;

    if (warpState.direction === 'down') {
      player.y += (player.h + 8) / 38;
      if (warpState.progress >= 38) {
        completeLogWarp();
      }
    } else if (warpState.direction === 'up') {
      player.y -= player.h / 38;
      if (warpState.progress >= 38) {
        player.y = warpState.logY - player.h;
        player.onGround = true;
        player.vy = 0;
        warpState.active = false;
      }
    }
    return;
  }

  // 1. 방울 구조 중에는 캐릭터 조작을 멈추고 연출만 진행
  if (player.bubbleTimer > 0) {
    updateBubble();
    updateEffectsAndCamera();
    return;
  }
  if (player.landTimer > 0) player.landTimer--;

  if (player.invincibleTimer > 0) player.invincibleTimer--;
  if (player.starTimer > 0) {
    player.starTimer--;
    if (player.starTimer % 4 === 0) {
      spawnParticles(
        player.x + Math.random() * player.w,
        player.y + Math.random() * player.h,
        ['#ff3b30', '#fbd000', '#4ade80', '#38bdf8', '#c084fc'][Math.floor(Math.random() * 5)],
        2
      );
    }
  }
  if (player.fireCooldown > 0) player.fireCooldown--;

  // 2. Crouching State
  player.isCrouching = keys.down && player.onGround;

  if (keys.down && player.onGround) {
    for (const b of level.blocks) {
      if (b.type === 'log' && b.warpTarget) {
        const onLogLip = (
          Math.abs((player.x + player.w / 2) - (b.x + b.w / 2)) < 28 &&
          Math.abs((player.y + player.h) - b.y) <= 4
        );
        if (onLogLip) {
          triggerLogWarp(b);
          return;
        }
      }
    }
  }

  // 3. Update Moving Platforms
  for (const mp of level.movingPlatforms) {
    mp.x += mp.vx;
    mp.y += mp.vy;
    if (mp.vx !== 0 && (mp.x < mp.minX || mp.x > mp.maxX)) mp.vx *= -1;
    if (mp.vy !== 0 && (mp.y < mp.minY || mp.y > mp.maxY)) mp.vy *= -1;
  }

  // 4. Update Plank Blocks
  for (const db of level.planks) {
    if (db.respawnTimer > 0) {
      db.respawnTimer--;
      if (db.respawnTimer === 0) {
        db.x = db.origX;
        db.y = db.origY;
        db.vy = 0;
        db.falling = false;
        db.shaking = false;
        db.shakeTimer = 0;
        spawnParticles(db.x + 24, db.y + 24, '#fde047', 8);
        sfx.bump();
      }
      continue;
    }

    const standingOnPlank = (
      player.onGround &&
      player.vy >= 0 &&
      player.x + player.w > db.x + 4 &&
      player.x < db.x + db.w - 4 &&
      Math.abs((player.y + player.h) - db.y) <= 4
    );

    if (standingOnPlank && !db.falling) {
      db.shaking = true;
      db.shakeTimer++;
      if (db.shakeTimer % 6 === 0) sfx.plankShake();
      if (db.shakeTimer >= DIFF.plankFrames) {
        db.falling = true;
        db.shaking = false;
      }
    } else if (!db.falling && !standingOnPlank) {
      if (db.shakeTimer > 0) db.shakeTimer--;
      if (db.shakeTimer === 0) db.shaking = false;
    }

    if (db.falling) {
      db.vy = Math.min(db.vy + 0.48, 12);
      db.y += db.vy;
      if (db.y > VIEW_H + 60) db.respawnTimer = 180;
    }
  }

  // 5. Update Bullet Bill Cannons & Bullet Bills
  for (const bl of level.cannons) {
    const onScreen = bl.x >= cameraX - 120 && bl.x <= cameraX + VIEW_W + 120;
    const distToPlayer = Math.abs((player.x + player.w / 2) - (bl.x + bl.w / 2));
    if (distToPlayer < 64 || !onScreen) {
      if (distToPlayer < 64) bl.shootTimer = 60;
    } else {
      bl.shootTimer--;
      if (bl.shootTimer <= 0) {
        bl.shootTimer = DIFF.cannonEvery;
        const dir = player.x < bl.x ? -1 : 1;
        level.acorns.push({
          x: dir < 0 ? bl.x - 44 : bl.x + bl.w,
          y: bl.y + 8,
          w: 44,
          h: 28,
          vx: dir * DIFF.acornSpeed,
          alive: true
        });
        sfx.cannon();
        spawnParticles(dir < 0 ? bl.x : bl.x + bl.w, bl.y + 18, '#94a3b8', 6);
      }
    }
  }

  for (const bb of level.acorns) {
    if (!bb.alive) continue;
    bb.x += bb.vx;

    const stompBox = { x: bb.x - 4, y: bb.y - 12, w: bb.w + 8, h: bb.h * 0.55 };
    if (player.vy > 0 && aabb(player, stompBox)) {
      bb.alive = false;
      player.vy = -12.2;
      sfx.stomp();
      score += 200;
      spawnParticles(bb.x + 22, bb.y + 14, '#475569', 12);
      spawnFloatingText(bb.x, bb.y - 10, '도토리 콩! +200', '#fde047');
      updateHUD();
      continue;
    }

    const hurtBox = { x: bb.x + 4, y: bb.y + 4, w: bb.w - 8, h: bb.h - 8 };
    if (aabb(player, hurtBox)) {
      if (player.starTimer > 0) {
        bb.alive = false;
        sfx.stomp();
        score += 200;
        spawnParticles(bb.x + 22, bb.y + 14, '#fde047', 12);
      } else {
        handlePlayerDamage('enemy');
      }
    }

    for (const fb of fireballs) {
      if (fb.alive && aabb(fb, bb)) {
        fb.alive = false;
        bb.alive = false;
        sfx.stomp();
        score += 200;
        spawnParticles(bb.x + 22, bb.y + 14, '#fb923c', 10);
        updateHUD();
      }
    }

    if (bb.x < cameraX - 200 || bb.x > cameraX + VIEW_W + 200) bb.alive = false;
  }
  level.acorns = level.acorns.filter((bb) => bb.alive);

  // 6. Update Chomper Plants
  for (const p of level.chompers) {
    if (!p.alive) continue;
    const distToPlayer = Math.abs((player.x + player.w / 2) - p.logCenterX);
    const nearLogHoriz = (player.x + player.w >= p.logX - DIFF.chomperSafe) && (player.x <= p.logX + 2 * TILE + DIFF.chomperSafe);

    if (distToPlayer <= DIFF.chomperSafe || nearLogHoriz) {
      p.state = 'hidden';
      p.timer = 60;
      p.y = p.logTopY;
    } else {
      if (p.state === 'hidden') {
        p.timer--;
        if (p.timer <= 0) p.state = 'rising';
      } else if (p.state === 'rising') {
        p.y -= DIFF.chomperRise;
        if (p.y <= p.logTopY - 38) {
          p.y = p.logTopY - 38;
          p.state = 'open';
          p.timer = 72;
        }
      } else if (p.state === 'open') {
        p.mouthFrame++;
        p.timer--;
        if (p.timer <= 0) p.state = 'descending';
      } else if (p.state === 'descending') {
        p.y += 1.5;
        if (p.y >= p.logTopY) {
          p.y = p.logTopY;
          p.state = 'hidden';
          p.timer = 90;
        }
      }
    }

    if (p.y < p.logTopY && aabb(player, p)) {
      if (player.starTimer > 0) {
        p.alive = false;
        sfx.stomp();
        score += 200;
        spawnParticles(p.x + 16, p.y + 20, '#ef4444', 12);
        updateHUD();
      } else {
        handlePlayerDamage('enemy');
      }
    }

    for (const fb of fireballs) {
      if (fb.alive && p.y < p.logTopY && aabb(fb, p)) {
        fb.alive = false;
        p.alive = false;
        sfx.stomp();
        score += 200;
        spawnParticles(p.x + 16, p.y + 20, '#fb923c', 12);
        spawnFloatingText(p.x, p.y - 10, '덥석풀 퇴치! +200', '#fb923c');
        updateHUD();
      }
    }

    for (const en of level.enemies) {
      if (en.alive && en.state === 'shell_slide' && p.y < p.logTopY && aabb(en, p)) {
        p.alive = false;
        sfx.kick();
        score += 300;
        spawnParticles(p.x + 16, p.y + 20, '#4ade80', 14);
        spawnFloatingText(p.x, p.y - 10, '껍데기 KO! +300', '#4ade80');
        updateHUD();
      }
    }
  }

  // 7. 이동 (조이스틱은 기울인 만큼, 키보드는 최대 속도)
  const isDashing = keys.dash;
  const maxSpeed = player.starTimer > 0 ? 7.8 : (isDashing ? 7.5 : 5.2);
  const accel = player.onGround ? (isDashing ? 0.95 : 0.65) : 0.45;
  const axis = keys.axis !== 0 ? keys.axis : (keys.left ? -1 : keys.right ? 1 : 0);
  const speedCap = maxSpeed * Math.max(0.5, Math.min(1, Math.abs(axis)));

  if (axis < 0) {
    player.vx = Math.max(player.vx - accel, -speedCap);
    player.facing = -1;
    if (isDashing && player.onGround && Math.random() < 0.35) {
      spawnDustParticle(player.x + player.w, player.y + player.h - 4);
    }
  } else if (axis > 0) {
    player.vx = Math.min(player.vx + accel, speedCap);
    player.facing = 1;
    if (isDashing && player.onGround && Math.random() < 0.35) {
      spawnDustParticle(player.x, player.y + player.h - 4);
    }
  } else {
    player.vx *= player.onGround ? 0.8 : 0.92;
    if (Math.abs(player.vx) < 0.08) player.vx = 0;
  }

  // 8. Coyote Time & Jump Buffering
  if (player.onGround) {
    player.coyoteTimer = 12;
  } else if (player.coyoteTimer > 0) {
    player.coyoteTimer--;
  }

  if (player.jumpBufferTimer > 0) player.jumpBufferTimer--;

  if (player.jumpBufferTimer > 0 && player.coyoteTimer > 0) {
    player.vy = isDashing ? -16.5 : -15.8;
    player.onGround = false;
    player.coyoteTimer = 0;
    player.jumpBufferTimer = 0;
    sfx.jump(player.power >= 1);
  }

  player.vy = Math.min(player.vy + 0.58, 14);

  player.x += player.vx;
  if (player.x < 0) { player.x = 0; player.vx = 0; }
  const worldRight = level.widthTiles * TILE - player.w;
  if (player.x > worldRight) { player.x = worldRight; player.vx = 0; }

  level.blocks = level.blocks.filter((b) => !b.broken);

  for (const b of level.blocks) {
    if (b.type === 'hidden' && !b.revealed) continue;
    if (b.type === 'plank' && (b.falling || b.respawnTimer > 0)) continue;
    if (b.bumpY < 0) b.bumpY += 2;

    if (aabb(player, b)) {
      if (player.vx > 0) { player.x = b.x - player.w; player.vx = 0; }
      else if (player.vx < 0) { player.x = b.x + b.w; player.vx = 0; }
    }
  }

  player.y += player.vy;
  player.onGround = false;

  for (const b of level.blocks) {
    if (b.type === 'hidden' && !b.revealed) {
      if (
        player.vy < 0 &&
        player.x + player.w > b.x + 4 &&
        player.x < b.x + b.w - 4 &&
        player.y <= b.y + b.h &&
        player.y - player.vy >= b.y + b.h - 14
      ) {
        b.revealed = true;
        b.type = 'box';
        b.hit = true;
        b.bumpY = -12;
        player.y = b.y + b.h;
        player.vy = 0;
        sfx.bump();
        sfx.oneUp();
        items.push({
          type: b.content || 'heart',
          x: b.x + 6,
          y: b.y - 38,
          w: 36,
          h: 36,
          vx: 2.1,
          vy: -4.5,
          alive: true
        });
        spawnFloatingText(b.x, b.y - 16, '✨ 비밀 상자 발견!', '#4ade80');
        score += 1000;
        updateHUD();
      }
      continue;
    }

    if (b.type === 'plank' && (b.falling || b.respawnTimer > 0)) continue;

    if (aabb(player, b)) {
      if (player.vy > 0) {
        if (player.vy > 7) { player.landTimer = 8; spawnDustParticle(player.x + player.w / 2, b.y - 2); }
        player.y = b.y - player.h;
        player.vy = 0;
        player.onGround = true;
        // 방울 구조용: 흔들 발판·다리가 아닌 단단한 땅 위에 있을 때만 '안전한 자리'로 기억
        const cx = player.x + player.w / 2;
        if (b.type !== 'plank' && b.type !== 'bridge' && cx > b.x + 2 && cx < b.x + b.w - 2) {
          player.safeX = Math.max(b.x, Math.min(player.x, b.x + b.w - player.w));
          player.safeY = b.y - player.h;
        }
      } else if (player.vy < 0) {
        player.y = b.y + b.h;
        player.vy = 0;
        hitBlockFromBelow(b);
      }
    }
  }

  for (const mp of level.movingPlatforms) {
    if (
      player.vy >= 0 &&
      player.x + player.w > mp.x + 4 &&
      player.x < mp.x + mp.w - 4 &&
      player.y + player.h >= mp.y &&
      player.y + player.h <= mp.y + mp.h + 14
    ) {
      player.y = mp.y - player.h;
      player.vy = 0;
      player.onGround = true;
      player.x += mp.vx;
    }
  }

  for (const sp of level.springs) {
    if (sp.compress > 0) sp.compress--;
    if (aabb(player, sp) && player.vy >= 0) {
      player.y = sp.y - player.h;
      player.vy = -18.5;
      player.onGround = false;
      sp.compress = 14;
      sfx.spring();
      spawnFloatingText(sp.x, sp.y - 16, '보잉~!', '#4ade80');
    }
  }

  if (player.y > VIEW_H + 30) {
    handlePitFall();
    return;
  }

  // 9. Coins & Star Coins
  for (const c of level.coins) {
    if (!c.collected && aabb(player, c)) {
      c.collected = true;
      addCoin(1);
    }
  }

  for (const sc of level.starCoins) {
    if (!sc.collected && aabb(player, sc)) {
      sc.collected = true;
      saveData.starCoins[currentWorldId][sc.index] = true;
      saveProgress();
      score += 1000;
      sfx.starCoin();
      spawnParticles(sc.x + 20, sc.y + 20, '#fbd000', 18);
      spawnFloatingText(sc.x, sc.y - 10, `★ 별 메달 ${sc.index + 1}번 획득!`, '#ffe033');
      updateHUD();
    }
  }

  // 10. 체크포인트 깃발 (지나가면 저장 + 하트 가득)
  for (let i = 0; i < level.checkpoints.length; i++) {
    const cp = level.checkpoints[i];
    if (cp.reached || player.x + player.w < cp.x) continue;
    cp.reached = true;
    if (i > checkpointIndex) checkpointIndex = i;
    saveData.checkpoints[currentWorldId] = checkpointIndex + 1;
    saveProgress();
    hearts = DIFF.hearts;
    sfx.checkpoint();
    spawnParticles(cp.x + 24, cp.y + 40, '#4ade80', 14);
    spawnFloatingText(cp.x - 40, cp.y - 14, '🚩 여기까지 저장!', '#86efac');
    updateHUD();
  }

  // 11. Goal Flagpole
  if (level.goal && player.x + player.w >= level.goal.x) {
    spawnParticles(level.goal.x, player.y, '#fbd000', 25);
    triggerStageClear();
    return;
  }

  // 12. Power-Up Items
  for (const it of items) {
    if (!it.alive) continue;
    if (it.type !== 'flame') {
      it.vy = Math.min(it.vy + 0.5, 10);
      it.x += it.vx;
      for (const b of level.blocks) {
        if (aabb(it, b)) {
          if (it.vx > 0) it.x = b.x - it.w;
          else it.x = b.x + b.w;
          it.vx *= -1;
        }
      }
      it.y += it.vy;
      for (const b of level.blocks) {
        if (aabb(it, b) && it.vy > 0) {
          it.y = b.y - it.h;
          it.vy = it.type === 'star' ? -8.5 : 0;
        }
      }
    }

    if (aabb(player, it)) {
      it.alive = false;
      score += 500;
      if (it.type === 'apple') {
        sfx.powerUp();
        if (player.power < 1) setPlayerPower(1);
        hearts = Math.min(DIFF.hearts, hearts + 1);
        spawnFloatingText(player.x, player.y - 15, '🍎 슈퍼 DK로 쑥쑥!', '#ff6b6b');
      } else if (it.type === 'flame') {
        sfx.powerUp();
        setPlayerPower(2);
        spawnFloatingText(player.x, player.y - 15, '🔥 불꽃 DK 변신!', '#fb923c');
      } else if (it.type === 'star') {
        sfx.powerUp();
        player.starTimer = DIFF.starFrames;
        spawnFloatingText(player.x, player.y - 15, '⭐ 반짝 무적!', '#fde047');
      } else if (it.type === 'heart') {
        hearts = DIFF.hearts;
        sfx.oneUp();
        spawnFloatingText(player.x, player.y - 15, '❤️ 하트 가득!', '#4ade80');
      }
      updateHUD();
    }
  }
  items = items.filter((it) => it.alive);

  // 13. Fireballs
  for (const fb of fireballs) {
    if (!fb.alive) continue;
    fb.x += fb.vx;
    fb.vy += 0.45;
    fb.y += fb.vy;

    for (const b of level.blocks) {
      if (aabb(fb, b)) {
        if (fb.y + fb.h - fb.vy <= b.y + 8) {
          fb.y = b.y - fb.h;
          fb.vy = -6.5;
          fb.bounces++;
        } else {
          fb.alive = false;
          spawnParticles(fb.x, fb.y, '#fb923c', 6);
        }
      }
    }
    if (fb.bounces > 4 || fb.x > cameraX + VIEW_W + 70 || fb.x < cameraX - 100 || fb.y > VIEW_H + 40) {
      fb.alive = false;
    }
  }
  fireballs = fireballs.filter((fb) => fb.alive);

  // 14. Enemies Update
  for (const en of level.enemies) {
    if (!en.alive) {
      if (en.squishTimer > 0) en.squishTimer--;
      continue;
    }

    if (en.shellCooldown > 0) en.shellCooldown--;

    if (en.type === 'flysnail') {
      en.phase = (en.phase || 0) + 0.05;
      en.y = en.baseY + Math.sin(en.phase) * 42;
      en.x += en.vx * 0.5;
      if (en.x < 12 * TILE || en.x > 84 * TILE) en.vx *= -1;
    } else {
      en.vy = Math.min(en.vy + 0.55, 11);
      en.x += en.vx;
      if (en.x < 0) { en.x = 0; en.vx *= -1; }

      for (const b of level.blocks) {
        if (aabb(en, b)) {
          if (en.vx > 0) en.x = b.x - en.w;
          else en.x = b.x + b.w;
          en.vx *= -1;
          if (en.state === 'shell_slide') {
            sfx.bump();
            spawnParticles(en.x + en.w / 2, en.y + en.h / 2, '#fde047', 4);
          }
        }
      }

      en.y += en.vy;
      let enOnGround = false;
      for (const b of level.blocks) {
        if (aabb(en, b) && en.vy > 0) {
          en.y = b.y - en.h;
          en.vy = 0;
          enOnGround = true;
        }
      }

      if (enOnGround && en.state !== 'shell_slide' && en.state !== 'shell_idle') {
        const probeX = en.vx > 0 ? en.x + en.w + 4 : en.x - 4;
        const probeY = en.y + en.h + 6;
        const hasFloorAhead = level.blocks.some(
          (b) => !b.broken && probeX >= b.x && probeX <= b.x + b.w && probeY >= b.y && probeY <= b.y + b.h
        );
        if (!hasFloorAhead) en.vx *= -1;
      }

      if (en.y > VIEW_H + 60) { en.alive = false; continue; }
    }

    if (en.state === 'shell_slide') {
      for (const other of level.enemies) {
        if (other !== en && other.alive && aabb(en, other)) {
          other.alive = false;
          other.squishTimer = 20;
          sfx.kick();
          score += 300;
          spawnParticles(other.x + 20, other.y + 20, '#4ade80', 12);
          spawnFloatingText(other.x, other.y - 10, '껍데기 KO! +300', '#4ade80');
          updateHUD();
        }
      }
      for (const p of level.chompers) {
        if (p.alive && p.y < p.logTopY && aabb(en, p)) {
          p.alive = false;
          sfx.kick();
          score += 300;
          spawnParticles(p.x + 16, p.y + 20, '#4ade80', 14);
          spawnFloatingText(p.x, p.y - 10, '껍데기 KO! +300', '#4ade80');
          updateHUD();
        }
      }
    }

    for (const fb of fireballs) {
      if (fb.alive && aabb(fb, en)) {
        fb.alive = false;
        en.alive = false;
        sfx.stomp();
        score += 200;
        spawnParticles(en.x + 20, en.y + 20, '#fb923c', 10);
        spawnFloatingText(en.x, en.y, '+200 🔥');
        updateHUD();
      }
    }

    if (!en.alive) continue;

    if (player.starTimer > 0 && aabb(player, en)) {
      en.alive = false;
      sfx.stomp();
      score += 200;
      spawnParticles(en.x + 20, en.y + 20, '#fde047', 12);
      spawnFloatingText(en.x, en.y, '별 KO! +200');
      updateHUD();
      continue;
    }

    const stompBox = { x: en.x - en.w * 0.1, y: en.y - 10, w: en.w * 1.2, h: en.h * 0.55 };

    if (player.vy > 0 && aabb(player, stompBox)) {
      if (en.type === 'hedgehog') {
        player.vy = -8;
        handlePlayerDamage('enemy');
        spawnFloatingText(en.x, en.y - 14, '앗 따가워!', '#ef4444');
        continue;
      }

      player.vy = -10.8;
      if (en.type === 'flysnail') {
        en.type = 'snail';
        en.state = 'walk';
        en.vx = -1.5 * DIFF.enemySpeed;
        en.shellCooldown = 12;
        sfx.stomp();
        score += 200;
        spawnFloatingText(en.x, en.y - 10, '날개 톡! +200');
      } else if (en.type === 'snail') {
        if (en.state === 'walk' || !en.state) {
          en.state = 'shell_idle';
          en.vx = 0;
          en.y += en.h - 38;
          en.h = 38;
          en.shellCooldown = 14;
          sfx.stomp();
          score += 200;
          spawnFloatingText(en.x, en.y - 10, '껍데기 쏙! +200');
        } else if (en.state === 'shell_idle') {
          en.state = 'shell_slide';
          const kickDir = player.x + player.w / 2 <= en.x + en.w / 2 ? 1 : -1;
          en.vx = kickDir * (6 + 2.8 * DIFF.enemySpeed);
          en.shellCooldown = 14;
          sfx.kick();
          score += 200;
          spawnFloatingText(en.x, en.y - 10, '껍데기 슛! +200');
        } else if (en.state === 'shell_slide') {
          en.state = 'shell_idle';
          en.vx = 0;
          en.shellCooldown = 14;
          sfx.stomp();
          score += 100;
          spawnFloatingText(en.x, en.y - 10, '스톱! +100');
        }
      } else {
        en.alive = false;
        en.squishTimer = 25;
        sfx.stomp();
        score += 200;
        spawnFloatingText(en.x, en.y - 10, '+200 콩!');
      }
      updateHUD();
      continue;
    }

    if (en.type === 'snail' && en.state === 'shell_idle' && en.shellCooldown <= 0 && aabb(player, en)) {
      en.state = 'shell_slide';
      const kickDir = player.x + player.w / 2 <= en.x + en.w / 2 ? 1 : -1;
      en.vx = kickDir * (6 + 2.8 * DIFF.enemySpeed);
      en.shellCooldown = 14;
      sfx.kick();
      score += 200;
      spawnFloatingText(en.x, en.y - 10, '껍데기 슛! +200', '#4ade80');
      updateHUD();
      continue;
    }

    const hurtBox = { x: en.x + en.w * 0.125, y: en.y + en.h * 0.2, w: en.w * 0.75, h: en.h * 0.75 };
    const harmlessShell = DIFF.gentleEnemies && en.type === 'snail' && en.state !== 'walk';
    if (!harmlessShell && en.shellCooldown <= 0 && aabb(player, hurtBox)) {
      handlePlayerDamage('enemy');
    }
  }
  level.enemies = level.enemies.filter((en) => en.alive || (en.squishTimer && en.squishTimer > 0));

  // 15. Firebars
  for (const fb of level.firebars) {
    fb.angle += fb.speed;
    for (let i = 1; i <= fb.length; i++) {
      const bx = fb.x + Math.cos(fb.angle) * (i * 22) - 8;
      const by = fb.y + Math.sin(fb.angle) * (i * 22) - 8;
      if (aabb(player, { x: bx, y: by, w: 16, h: 16 })) {
        handlePlayerDamage('enemy');
      }
    }
  }

  // 16. 보스 '부글이' + 다리 스위치
  if (level.lever && !level.lever.triggered && aabb(player, level.lever)) {
    level.lever.triggered = true;
    shakeTimer = 24;
    sfx.bossHit();
    showToast('🔴 스위치 꾹! 다리가 무너져요!');
    level.bridgeBlocks.forEach((bb, idx) => {
      setTimeout(() => {
        bb.broken = true;
        sfx.bump();
        spawnParticles(bb.x + 24, bb.y + 24, '#b07a42', 6);
      }, idx * 45);
    });
    if (level.boss && level.boss.alive) level.boss.fallingInLava = true;
    setTimeout(() => { triggerStageClear(); }, 1300);
  }

  if (level.boss && level.boss.alive) {
    const boss = level.boss;
    if (boss.hurtTimer > 0) boss.hurtTimer--;

    const damageBoss = (amount, label, color) => {
      if (boss.hurtTimer > 0 || !boss.alive) return;
      boss.hp = Math.max(0, boss.hp - amount);
      boss.hurtTimer = 45;
      shakeTimer = 10;
      sfx.bossHit();
      spawnParticles(boss.x + boss.w / 2, boss.y + 20, color, 14);
      spawnFloatingText(boss.x, boss.y - 18, label, color);
      if (boss.hp <= 0) {
        boss.alive = false;
        score += 5000;
        spawnParticles(boss.x + 40, boss.y + 40, '#fbd000', 30);
        showToast('👑 부글이를 이겼다! 슈퍼 DK 대승리!');
        triggerStageClear();
      }
    };

    if (boss.fallingInLava) {
      boss.y += 7;
      if (boss.y > VIEW_H + 100) boss.alive = false;
    } else {
      boss.x += boss.vx;
      if (boss.x < boss.minX || boss.x > boss.maxX) boss.vx *= -1;

      boss.jumpTimer--;
      if (boss.jumpTimer <= 0 && boss.vy === 0) {
        boss.vy = -12.5;
        boss.jumpTimer = 115;
      }

      boss.vy = Math.min(boss.vy + 0.42, 10);
      boss.y += boss.vy;

      for (const b of level.blocks) {
        if (!b.broken && aabb(boss, b) && boss.vy > 0) {
          boss.y = b.y - boss.h;
          boss.vy = 0;
        }
      }

      boss.fireTimer--;
      if (boss.fireTimer <= 0 && Math.abs(player.x - boss.x) < 680) {
        boss.fireTimer = DIFF.bossFireEvery;
        sfx.fireball();
        bossProjectiles.push({
          x: boss.x - 24,
          y: boss.y + 40,
          w: 34,
          h: 20,
          vx: (player.x < boss.x ? -1 : 1) * DIFF.bossShotSpeed,
          alive: true
        });
      }

      for (const fb of fireballs) {
        if (fb.alive && aabb(fb, boss)) {
          fb.alive = false;
          damageBoss(1, '💥 불꽃 명중!', '#fde047');
        }
      }

      for (const en of level.enemies) {
        if (en.alive && en.state === 'shell_slide' && aabb(en, boss)) {
          en.alive = false;
          damageBoss(2, '🐌 껍데기 강타!', '#4ade80');
        }
      }

      // 머리를 위에서 밟아도 공격할 수 있다 (아이에게 가장 직관적인 방법)
      const stompBox = { x: boss.x + 4, y: boss.y - 10, w: boss.w - 8, h: 36 };
      const bossHurtBox = { x: boss.x + 14, y: boss.y + 30, w: boss.w - 28, h: boss.h - 36 };
      if (boss.alive && player.vy > 1 && player.y + player.h < boss.y + 44 && aabb(player, stompBox)) {
        player.vy = -13.5;
        sfx.stomp();
        damageBoss(1, '🦶 머리 콩!', '#fb923c');
      } else if (boss.alive && boss.hurtTimer <= 0 && aabb(player, bossHurtBox)) {
        if (player.starTimer > 0) {
          damageBoss(2, '⭐ 별의 힘!', '#fde047');
        } else {
          handlePlayerDamage('boss');
        }
      }
    }
  }

  for (const bp of bossProjectiles) {
    if (!bp.alive) continue;
    bp.x += bp.vx;
    if (aabb(player, bp)) {
      bp.alive = false;
      handlePlayerDamage('boss');
    }
    if (bp.x < cameraX - 100 || bp.x > cameraX + VIEW_W + 100) bp.alive = false;
  }
  bossProjectiles = bossProjectiles.filter((bp) => bp.alive);

  updateEffectsAndCamera();
}

function updateEffectsAndCamera() {
  for (const p of particles) {
    p.x += p.vx;
    p.y += p.vy;
    p.vy += 0.25;
    p.life--;
  }
  particles = particles.filter((p) => p.life > 0);

  for (const ft of floatingTexts) {
    ft.y -= 1.2;
    ft.life--;
  }
  floatingTexts = floatingTexts.filter((ft) => ft.life > 0);

  if (shakeTimer > 0) shakeTimer--;
  if (stageIntroTimer > 0) stageIntroTimer--;
  if (irisTimer > 0) irisTimer--;
  if (cheerText && --cheerText.life <= 0) cheerText = null;

  const targetCamX = Math.max(0, Math.min(player.x - VIEW_W * 0.34, cameraLimit()));
  cameraX += (targetCamX - cameraX) * 0.14;
}
