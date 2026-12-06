/*************************************************************************
 * SUPER DK WORLD v3 — 화면 크기, 메뉴, 게임 루프
 *************************************************************************/

const $ = (id) => document.getElementById(id);
let viewScale = 1;

function isTouchDevice() {
  if (/[?&]touch=1/.test(location.search)) return true;
  if (/[?&]touch=0/.test(location.search)) return false;
  return (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) || navigator.maxTouchPoints > 0;
}

/* 화면 맞춤
 * - 게임 세계는 항상 세로 720(15줄)을 전부 보여 준다
 * - 터치 기기에서는 그 아래에 DECK 만큼 땅을 더 그려 조작부가 놓일 띠를 만든다
 *   -> 조이스틱/버튼이 캐릭터가 걷는 길을 가리지 않는다
 * - 가로는 기기 비율만큼 넓게 보여 준다 (넓을수록 앞이 잘 보여 쉬워진다) */
function resizeView() {
  const sw = window.innerWidth;
  const sh = window.innerHeight;
  const touch = document.body.classList.contains('touch');
  if (touch) {
    const zone = Math.max(118, Math.min(190, sh * 0.23)); // 조작부 띠의 실제 높이(px)
    DECK = Math.round(Math.max(60, Math.min(260, (zone * 720 - 96 * sh) / Math.max(1, sh - zone))));
  } else {
    DECK = 0;
  }
  VIEW_H = 720 + DECK;
  VIEW_W = Math.round(Math.max(1000, Math.min(1632, sw / (sh / VIEW_H))));
  viewScale = Math.min(sw / VIEW_W, sh / VIEW_H);
  canvas.width = VIEW_W;
  canvas.height = VIEW_H;
  const stage = $('stage');
  stage.style.width = Math.floor(VIEW_W * viewScale) + 'px';
  stage.style.height = Math.floor(VIEW_H * viewScale) + 'px';
  stage.style.setProperty('--z', ((96 + DECK) * viewScale).toFixed(1) + 'px');
  $('rotateHint').classList.toggle('hidden', !(touch && sh > sw * 1.15));
  if (level) cameraX = Math.max(0, Math.min(cameraX, cameraLimit()));
  if (touch && stick.pointerId === null) resetStickBase();
}

function updateHUD() {
  const btnDash = $('btnDash');
  if (!btnDash) return;
  const fire = player.power === 2;
  btnDash.classList.toggle('fire-mode', fire);
  $('dashIcon').textContent = fire ? '🔥' : '💨';
}

function hideAllOverlays() {
  for (const id of ['titleOverlay', 'gameOverOverlay', 'clearOverlay', 'pauseOverlay']) $(id).classList.add('hidden');
  $('btnPause').classList.remove('hidden');
}

function countTotalStars() {
  let total = 0;
  for (let w = 1; w <= MAX_WORLD; w++) (saveData.starCoins[w] || []).forEach((v) => { if (v) total++; });
  return total;
}

function setDifficulty(key) {
  if (!DIFFICULTY[key] || saveData.difficulty === key) return;
  saveData.difficulty = key;
  DIFF = DIFFICULTY[key];
  // 체크포인트 위치가 난이도마다 달라서 저장된 중간 지점은 초기화
  for (let w = 1; w <= MAX_WORLD; w++) saveData.checkpoints[w] = 0;
  saveProgress();
}

function renderDifficultyChips() {
  const wrap = $('difficultyChips');
  wrap.innerHTML = '';
  for (const key of Object.keys(DIFFICULTY)) {
    const d = DIFFICULTY[key];
    const b = document.createElement('button');
    b.className = 'chip' + (saveData.difficulty === key ? ' selected' : '');
    b.innerHTML = `<span class="chip-icon">${d.icon}</span><span>${d.label}</span>`;
    b.title = d.hint;
    b.addEventListener('click', () => {
      sfx.uiTap();
      setDifficulty(key);
      renderDifficultyChips();
    });
    wrap.appendChild(b);
  }
}

function renderWorldSelectModal() {
  currentState = GAME_STATE.TITLE;
  sfx.stopBGM();
  releaseAllInputs();
  hideAllOverlays();
  $('btnPause').classList.add('hidden');
  $('titleOverlay').classList.remove('hidden');
  $('totalStarSummary').textContent = `★ 별 메달 ${countTotalStars()} / ${MAX_WORLD * 3}`;
  $('btnSoundTitle').textContent = sfx.enabled ? '🔊 소리 켜짐' : '🔇 소리 꺼짐';
  renderDifficultyChips();

  const grid = $('worldGrid');
  grid.innerHTML = '';
  for (let w = 1; w <= MAX_WORLD; w++) {
    const m = WORLD_METADATA[w];
    const unlocked = w <= saveData.unlockedWorld;
    const stars = saveData.starCoins[w] || [false, false, false];
    const card = document.createElement('button');
    card.className = `world-card ${unlocked ? '' : 'locked'} ${saveData.selectedWorld === w ? 'selected' : ''} ${saveData.clearedWorlds[w] ? 'cleared' : ''}`;
    card.innerHTML = `
      <div class="world-code">월드 ${m.code}</div>
      <div class="world-icon">${unlocked ? m.icon : '🔒'}</div>
      <div class="world-name">${m.name}</div>
      <div class="world-stars">${stars.map((s) => `<span class="${s ? 'on' : ''}">★</span>`).join('')}</div>
    `;
    card.addEventListener('click', () => {
      sfx.init();
      if (!unlocked) {
        sfx.bump();
        showToast('🔒 앞 월드를 먼저 끝내면 열려요!');
        return;
      }
      sfx.uiTap();
      beginWorldFromMap(w);
    });
    grid.appendChild(card);
  }
  // 배경으로 선택된 월드를 보여 준다
  level = buildWorldLevel(saveData.selectedWorld || 1);
  currentArea = 'main';
  cameraX = 0;
}

function beginWorldFromMap(w) {
  score = 0;
  coinCount = 0;
  failCount = 0;
  player.power = 0;
  const hasSaved = Number(saveData.checkpoints[w]) > 0;
  startWorld(w, { fromCheckpoint: hasSaved });
}

function openGameOverModal(reason) {
  hideAllOverlays();
  $('btnPause').classList.add('hidden');
  $('gameOverOverlay').classList.remove('hidden');
  const coach = COACHING_DB[reason] || COACHING_DB.pit;
  $('coachingIcon').textContent = coach.icon;
  $('coachingTitle').textContent = coach.title;
  $('coachingMessage').textContent = coach.messages[Math.floor(Math.random() * coach.messages.length)];
  $('gameOverStageInfo').textContent = checkpointIndex >= 0
    ? '🚩 깃발까지 온 건 그대로야. 깃발에서 다시 시작해요!'
    : '모은 별 메달은 안전하게 보관했어요!';
  // 같은 월드에서 여러 번 막히면 더 쉬운 단계를 권한다 (과제 미세 단계화)
  $('btnEasier').classList.toggle('hidden', !(failCount >= 3 && saveData.difficulty !== 'easy'));
}

const CLEAR_PRAISE = [
  '끝까지 포기하지 않은 게 제일 멋졌어!',
  '어려운 곳도 다시 도전해서 해냈어!',
  '차근차근 길을 찾아낸 덕분이야!',
  '실수해도 계속 해 본 덕분에 도착했어!'
];

function openStageClearModal() {
  hideAllOverlays();
  $('btnPause').classList.add('hidden');
  $('clearOverlay').classList.remove('hidden');
  const stars = saveData.starCoins[currentWorldId] || [false, false, false];
  const isFinal = currentWorldId === MAX_WORLD;
  $('clearBanner').textContent = isFinal ? '👑 모든 월드 클리어!' : `🎉 월드 ${currentWorldId} 클리어!`;
  $('clearTitle').textContent = isFinal ? '슈퍼 DK 대모험 완주!' : WORLD_METADATA[currentWorldId].name;
  $('clearSubtitle').textContent = isFinal
    ? '아빠가 만든 모든 월드를 끝냈어! Good Game! 하이파이브! 🙌'
    : CLEAR_PRAISE[Math.floor(Math.random() * CLEAR_PRAISE.length)];
  $('clearStars').innerHTML = stars.map((s) => `<span class="${s ? 'on' : ''}">★</span>`).join('');
  $('clearStatsText').textContent = `별 메달 ${stars.filter(Boolean).length}/3 · 전체 ${countTotalStars()}/${MAX_WORLD * 3}`;
  const btnNext = $('btnNextWorld');
  if (!isFinal) {
    btnNext.classList.remove('hidden');
    btnNext.textContent = `▶ 다음: ${WORLD_METADATA[currentWorldId + 1].icon} ${WORLD_METADATA[currentWorldId + 1].name}`;
  } else {
    btnNext.classList.add('hidden');
  }
}

function setPaused(on) {
  if (on && currentState === GAME_STATE.PLAYING) {
    currentState = GAME_STATE.PAUSED;
    releaseAllInputs();
    sfx.pauseBGM();
    $('pauseOverlay').classList.remove('hidden');
    $('btnSoundPause').textContent = sfx.enabled ? '🔊 소리 켜짐' : '🔇 소리 꺼짐';
    $('pauseInfo').textContent = `월드 ${level.meta.code} ${level.meta.name} · ${DIFF.icon} ${DIFF.label}`;
  } else if (!on && currentState === GAME_STATE.PAUSED) {
    currentState = GAME_STATE.PLAYING;
    $('pauseOverlay').classList.add('hidden');
    sfx.resumeBGM();
  }
}

function toggleSound() {
  sfx.init();
  sfx.setEnabled(!sfx.enabled);
  saveData.sound = sfx.enabled;
  saveProgress();
  const label = sfx.enabled ? '🔊 소리 켜짐' : '🔇 소리 꺼짐';
  $('btnSoundTitle').textContent = label;
  $('btnSoundPause').textContent = label;
}

function toggleFullscreen() {
  const el = document.documentElement;
  if (!document.fullscreenElement) {
    if (el.requestFullscreen) el.requestFullscreen().catch(() => {});
  } else if (document.exitFullscreen) {
    document.exitFullscreen();
  }
}

function bindUI() {
  $('btnPause').addEventListener('click', () => { sfx.uiTap(); setPaused(true); });
  $('btnResume').addEventListener('click', () => { sfx.uiTap(); setPaused(false); });
  $('btnSoundPause').addEventListener('click', toggleSound);
  $('btnSoundTitle').addEventListener('click', toggleSound);
  $('btnFullscreen').addEventListener('click', toggleFullscreen);
  $('btnRestart').addEventListener('click', () => {
    $('pauseOverlay').classList.add('hidden');
    player.power = 0;
    startWorld(currentWorldId, { fromCheckpoint: false });
  });
  $('btnPauseToMap').addEventListener('click', renderWorldSelectModal);

  $('btnUnlockAll').addEventListener('click', () => {
    sfx.init();
    saveData.unlockedWorld = MAX_WORLD;
    saveProgress();
    sfx.powerUp();
    showToast('🔓 모든 월드가 열렸어요!');
    renderWorldSelectModal();
  });

  $('btnRetry').addEventListener('click', () => {
    sfx.init();
    sfx.oneUp();
    startWorld(currentWorldId, { fromCheckpoint: true, respawn: true });
  });
  $('btnEasier').addEventListener('click', () => {
    sfx.init();
    setDifficulty(saveData.difficulty === 'hard' ? 'normal' : 'easy');
    failCount = 0;
    showToast(`${DIFF.icon} ${DIFF.label} 단계로 바꿨어요. 차근차근 해 보자!`);
    startWorld(currentWorldId, { fromCheckpoint: false, respawn: true });
  });
  $('btnBackToMapFromGO').addEventListener('click', renderWorldSelectModal);

  $('btnNextWorld').addEventListener('click', () => {
    if (currentWorldId < MAX_WORLD) {
      failCount = 0;
      startWorld(currentWorldId + 1, { fromCheckpoint: false });
    }
  });
  $('btnReplayStage').addEventListener('click', () => {
    failCount = 0;
    startWorld(currentWorldId, { fromCheckpoint: false });
  });
  $('btnClearToMap').addEventListener('click', renderWorldSelectModal);

  window.addEventListener('keydown', (e) => {
    if (e.code === 'Escape' || e.code === 'KeyP') setPaused(currentState === GAME_STATE.PLAYING);
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) setPaused(true); });
  window.addEventListener('blur', () => { releaseAllInputs(); });
  window.addEventListener('resize', resizeView);
  window.addEventListener('orientationchange', () => setTimeout(resizeView, 200));

  // 터치가 가능한 노트북: 처음 화면을 만지면 터치 조작부를 켠다
  window.addEventListener('touchstart', () => {
    if (!document.body.classList.contains('touch') && !/[?&]touch=0/.test(location.search)) {
      document.body.classList.add('touch');
      resizeView();
    }
  }, { passive: true });
}

// 60fps 고정 스텝 루프 (120Hz 태블릿에서도 같은 속도)
const STEP_MS = 1000 / 60;
let lastFrameTime = null;
let accumulator = 0;

function stepIdle() {
  // 메뉴/클리어 화면에서도 깃발·동전 애니메이션과 입자는 계속 움직인다
  player.animTick++;
  if (currentState === GAME_STATE.TITLE && level) {
    cameraX += 0.8;
    if (cameraX > cameraLimit()) cameraX = 0;
  } else if (currentState === GAME_STATE.CLEARED) {
    if (player.animTick % 18 === 0) {
      const colors = ['#fde047', '#f9a8d4', '#7dd3fc', '#86efac', '#fb923c'];
      spawnParticles(cameraX + 100 + Math.random() * (VIEW_W - 200), 100 + Math.random() * 260, colors[Math.floor(Math.random() * colors.length)], 16);
    }
  }
  if (currentState !== GAME_STATE.PAUSED && currentState !== GAME_STATE.TITLE) {
    const camBefore = cameraX;
    updateEffectsAndCamera();
    if (currentState !== GAME_STATE.CLEARED) cameraX = camBefore;
  }
}

function gameLoop(timestamp) {
  if (lastFrameTime === null) lastFrameTime = timestamp;
  const delta = Math.min(Math.max(0, timestamp - lastFrameTime), 100);
  lastFrameTime = timestamp;
  accumulator += delta;
  while (accumulator + 1e-4 >= STEP_MS) {
    if (currentState === GAME_STATE.PLAYING) updateGame();
    else stepIdle();
    accumulator -= STEP_MS;
  }
  renderGame();
  requestAnimationFrame(gameLoop);
}

function boot() {
  if (isTouchDevice()) document.body.classList.add('touch');
  buildSprites();
  sfx.enabled = saveData.sound !== false;
  setupTouchControls();
  bindUI();
  resizeView();
  renderWorldSelectModal();
  requestAnimationFrame(gameLoop);

  const isLocalDev = ['localhost', '127.0.0.1'].includes(location.hostname);
  if ('serviceWorker' in navigator && location.protocol.startsWith('http') && !isLocalDev) {
    window.addEventListener('load', () => { navigator.serviceWorker.register('./sw.js').catch(() => {}); });
    // 새 버전이 설치되면 한 번만 새로고침해서 바로 새 파일로 바꾼다 (첫 설치 때는 하지 않음)
    const hadController = !!navigator.serviceWorker.controller;
    let reloaded = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!hadController || reloaded || currentState === GAME_STATE.PLAYING) return;
      reloaded = true;
      location.reload();
    });
  }
}

boot();
