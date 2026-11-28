/*************************************************************************
 * SUPER DK WORLD v3 — 터치 조작 (가상 조이스틱 + 큰 점프 영역)
 *
 * 왼쪽: 손가락을 댄 자리에 원판이 따라오는 "떠다니는 조이스틱"
 *        좌우 = 이동(기울인 만큼), 아래 = 웅크리기/통나무 들어가기, 위 = 점프
 * 오른쪽: 화면 오른쪽 아래 어디를 눌러도 점프. 작은 B 버튼만 달리기/불꽃
 *************************************************************************/

const stick = {
  pointerId: null,
  baseX: 0, baseY: 0,   // 조이스틱 중심 (stage 기준 px)
  dx: 0, dy: 0,         // -1 ~ 1
  upHeld: false
};

const STICK_DEAD = 0.24;

function stickRadius() {
  const base = document.getElementById('stickBase');
  return Math.max(30, base.offsetWidth * 0.5);
}

function placeStickBase(x, y) {
  const zone = document.getElementById('stickZone');
  const base = document.getElementById('stickBase');
  const r = stickRadius();
  const zw = zone.clientWidth;
  const zh = zone.clientHeight;
  // 세로로는 조작부 띠 안에 머물게 해서 캐릭터가 걷는 길을 가리지 않는다
  const zonePx = parseFloat(getComputedStyle(document.getElementById('stage')).getPropertyValue('--z')) || 160;
  const minY = Math.max(r, zh - zonePx + r * 0.9);
  stick.baseX = Math.max(r + 4, Math.min(zw - r - 4, x));
  stick.baseY = Math.max(minY, Math.min(zh - r - 4, y));
  base.style.left = stick.baseX + 'px';
  base.style.top = stick.baseY + 'px';
}

function resetStickBase() {
  const zone = document.getElementById('stickZone');
  const r = stickRadius();
  placeStickBase(r + zone.clientWidth * 0.08, zone.clientHeight - r - 10);
  setStickVector(0, 0);
}

function setStickVector(dx, dy) {
  stick.dx = dx;
  stick.dy = dy;
  const knob = document.getElementById('stickKnob');
  const travel = stickRadius() * 0.55;
  knob.style.transform = `translate(calc(-50% + ${dx * travel}px), calc(-50% + ${dy * travel}px))`;

  // 좌우: 죽은 구간을 넘으면 최소 0.55부터 시작해 끝까지 기울이면 1
  const ax = Math.abs(dx);
  keys.axis = ax > STICK_DEAD ? Math.sign(dx) * (0.55 + 0.45 * Math.min(1, (ax - STICK_DEAD) / (0.9 - STICK_DEAD))) : 0;

  // 아래: 웅크리기 / 통나무 들어가기
  keys.down = dy > 0.6 && Math.abs(dy) > Math.abs(dx) * 0.8;

  // 위: 점프 (한 번 올릴 때 한 번만, 내릴 때까지 누르고 있는 것으로 처리)
  const up = dy < -0.6 && Math.abs(dy) > Math.abs(dx) * 0.7;
  if (up && !stick.upHeld) {
    stick.upHeld = true;
    triggerJumpInput();
  } else if (!up && stick.upHeld) {
    stick.upHeld = false;
    releaseJumpInput();
  }
}

function stagePoint(e) {
  const rect = document.getElementById('stickZone').getBoundingClientRect();
  return { x: e.clientX - rect.left, y: e.clientY - rect.top };
}

function setupStick() {
  const zone = document.getElementById('stickZone');
  const base = document.getElementById('stickBase');

  const move = (e) => {
    const p = stagePoint(e);
    const r = stickRadius() * 0.55;
    let vx = p.x - stick.baseX;
    let vy = p.y - stick.baseY;
    const dist = Math.hypot(vx, vy);
    // 손가락이 원판 밖으로 많이 나가면 원판이 따라온다 (놓치지 않게)
    if (dist > r * 1.5) {
      const pull = dist - r * 1.5;
      placeStickBase(stick.baseX + (vx / dist) * pull, stick.baseY + (vy / dist) * pull);
      vx = p.x - stick.baseX;
      vy = p.y - stick.baseY;
    }
    const d2 = Math.hypot(vx, vy);
    const clamp = d2 > r ? r / d2 : 1;
    setStickVector((vx * clamp) / r, (vy * clamp) / r);
  };

  zone.addEventListener('pointerdown', (e) => {
    if (stick.pointerId !== null) return;
    e.preventDefault();
    sfx.init();
    stick.pointerId = e.pointerId;
    try { zone.setPointerCapture(e.pointerId); } catch (_) {}
    const p = stagePoint(e);
    // 원판 안을 눌렀으면 그 자리에서, 밖을 눌렀으면 손가락 자리로 원판을 옮긴다
    if (Math.hypot(p.x - stick.baseX, p.y - stick.baseY) > stickRadius()) placeStickBase(p.x, p.y);
    base.classList.add('active');
    move(e);
  });
  zone.addEventListener('pointermove', (e) => {
    if (e.pointerId !== stick.pointerId) return;
    e.preventDefault();
    move(e);
  });
  const end = (e) => {
    if (e.pointerId !== stick.pointerId) return;
    stick.pointerId = null;
    base.classList.remove('active');
    setStickVector(0, 0);
  };
  zone.addEventListener('pointerup', end);
  zone.addEventListener('pointercancel', end);
  zone.addEventListener('lostpointercapture', end);
}

function setupActionButtons() {
  const zone = document.getElementById('actionZone');
  const btnJump = document.getElementById('btnJump');
  const btnDash = document.getElementById('btnDash');
  const jumpPointers = new Set();
  const dashPointers = new Set();

  const isOnDash = (e) => {
    const r = btnDash.getBoundingClientRect();
    const m = 14; // 넉넉한 판정
    return e.clientX >= r.left - m && e.clientX <= r.right + m && e.clientY >= r.top - m && e.clientY <= r.bottom + m;
  };

  zone.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    sfx.init();
    try { zone.setPointerCapture(e.pointerId); } catch (_) {}
    if (isOnDash(e)) {
      dashPointers.add(e.pointerId);
      btnDash.classList.add('pressed');
      triggerFireballOrDash(true);
    } else {
      jumpPointers.add(e.pointerId);
      btnJump.classList.add('pressed');
      triggerJumpInput();
    }
  });
  const end = (e) => {
    if (dashPointers.delete(e.pointerId) && dashPointers.size === 0) {
      btnDash.classList.remove('pressed');
      triggerFireballOrDash(false);
    }
    if (jumpPointers.delete(e.pointerId) && jumpPointers.size === 0) {
      btnJump.classList.remove('pressed');
      releaseJumpInput();
    }
  };
  zone.addEventListener('pointerup', end);
  zone.addEventListener('pointercancel', end);
  zone.addEventListener('lostpointercapture', end);
}

function releaseAllInputs() {
  keys.left = false;
  keys.right = false;
  keys.down = false;
  keys.dash = false;
  keys.jumpHeld = false;
  keys.axis = 0;
  stick.upHeld = false;
}

function setupTouchControls() {
  setupStick();
  setupActionButtons();
  // 길게 눌렀을 때 뜨는 메뉴·확대 방지
  document.addEventListener('contextmenu', (e) => e.preventDefault());
  document.addEventListener('gesturestart', (e) => e.preventDefault());
}
