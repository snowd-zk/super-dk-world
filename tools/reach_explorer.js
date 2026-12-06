// 도달 가능성 탐색기: 실제 게임 물리(updateGame)로 "갈 수 있는 모든 곳"을 넓이 우선으로 찾는다.
// 적·불기둥·대포는 빼고 지형만 본다. 동전·별 메달·아이템 상자 중 손이 닿지 않는 것을 돌려준다.
// test_smoke.js가 게임 코드와 같은 vm 안에서 불러 쓴다.

function reachCheck(worldId, area, power, opts = {}) {
  const maxStates = opts.maxStates || 6000;
  player.power = power;
  startWorld(worldId, { area });
  stageIntroTimer = 0;
  irisTimer = 0;
  // 지형만 남긴다
  level.enemies = [];
  level.chompers = [];
  level.firebars = [];
  level.cannons = [];
  level.acorns = [];
  if (level.boss) level.boss = null;
  // 통나무 워프가 탐색 중에 일어나지 않도록
  const warpLogs = level.blocks.filter((b) => b.warpTarget);
  warpLogs.forEach((b) => { b._warp = b.warpTarget; b.warpTarget = null; });
  const goalX = level.goal ? level.goal.x : Infinity;

  // 플레이어가 땅에 설 때까지 떨어뜨린다
  for (let i = 0; i < 90 && !player.onGround; i++) updateGame();

  // 큰 DK가 벽돌을 깨면 level.blocks에서 빠지므로, 원래 배열과 상태를 따로 들고 매번 되돌린다
  const allBlocks = level.blocks.slice();
  const boxes = allBlocks.filter((b) => b.type === 'box' || b.type === 'hidden');
  const baseCoins = level.coins.map((c) => c.collected);
  const baseStars = level.starCoins.map((c) => c.collected);
  const baseBlocks = new Map(allBlocks.map((b) => [b, [b.hit, b.broken, b.revealed, b.content, b.x, b.y]]));
  const basePlanks = level.planks.map((p) => ({ ...p }));
  const gotCoins = new Map();
  let curPath = [];
  const gotStars = new Set();
  const gotBoxes = new Set();

  const snap = (path = []) => ({ p: { ...player }, path });
  const restore = (s) => {
    Object.assign(player, s.p);
    level.coins.forEach((c, i) => { c.collected = baseCoins[i]; });
    level.starCoins.forEach((c, i) => { c.collected = baseStars[i]; });
    level.blocks = allBlocks.slice();
    allBlocks.forEach((b) => { [b.hit, b.broken, b.revealed, b.content, b.x, b.y] = baseBlocks.get(b); b.bumpY = 0; });
    level.planks.forEach((p, i) => Object.assign(p, basePlanks[i]));
    level.springs.forEach((s2) => { s2.compress = 0; });
    items = []; fireballs = []; particles = []; floatingTexts = [];
    keys.left = keys.right = keys.down = keys.jumpHeld = keys.dash = false; keys.axis = 0;
    currentState = GAME_STATE.PLAYING;
    player.invincibleTimer = 0;
    player.starTimer = 0;
    player.bubbleTimer = 0;
  };
  const record = () => {
    items = []; // 상자에서 나온 아이템으로 크기가 바뀌지 않게
    level.coins.forEach((c, i) => { if (c.collected && !baseCoins[i] && !gotCoins.has(i)) gotCoins.set(i, curPath); });
    level.starCoins.forEach((c, i) => { if (c.collected && !baseStars[i]) gotStars.add(i); });
    boxes.forEach((b) => { if (b.hit && !baseBlocks.get(b)[0]) gotBoxes.add(b); });
  };
  const logStood = new Set();
  const noteLogs = () => {
    if (!player.onGround) return;
    for (const b of warpLogs) {
      if (Math.abs(player.y + player.h - b.y) <= 4 && Math.abs(player.x + player.w / 2 - (b.x + b.w / 2)) < 28) logStood.add(b);
    }
  };
  const alive = () => currentState === GAME_STATE.PLAYING && player.bubbleTimer === 0 && player.y < 15 * TILE;
  // 아이 기준(kid): 스프링에 닿기 직전에 점프를 눌러 더 높이 뛰는 프레임 단위 요령은 쓰지 않는다
  let frame = 0;
  let jumpFrame = -999;
  const kid = opts.mode !== 'expert';
  const step = () => {
    // margin: 공중에서 중력을 조금 더해 점프·스프링 높이를 낮춘다 (아슬아슬한 길은 실패하게)
    if (opts.margin && !player.onGround) player.vy += 0.58 * opts.margin;
    updateGame(); frame++; record(); noteLogs();
    if (kid && frame - jumpFrame < 16 && level.springs.some((sp) => sp.compress === 14)) return false;
    return alive();
  };

  // 아이가 실제로 하는 동작: 걷기·달리기, 짧게/길게 점프, 공중에서 방향 유지 또는 손 떼기
  const ACTIONS = [];
  for (const dir of [1, -1]) {
    for (const pre of [4, 14]) ACTIONS.push({ dir, dash: false, pre, hold: 0, air: dir }); // 걷기
    ACTIONS.push({ dir, dash: true, pre: 24, hold: 0, air: dir });
    for (const dash of [false, true]) {
      for (const pre of dash ? [16] : [0, 8]) {
        for (const hold of [6, 30]) {
          for (const air of [dir, 0]) ACTIONS.push({ dir, dash, pre, hold, air });
        }
      }
    }
  }
  ACTIONS.push({ dir: 0, dash: false, pre: 0, hold: 30, air: 1 });
  ACTIONS.push({ dir: 0, dash: false, pre: 0, hold: 30, air: -1 });
  ACTIONS.push({ dir: 0, dash: false, pre: 0, hold: 30, air: 0 });

  const keyOf = () => Math.round(player.x / 16) + ',' + Math.round(player.y / 16);
  const seen = new Set([keyOf()]);
  const queue = [snap()];
  let explored = 0;
  while (queue.length && explored < maxStates) {
    const s = queue.shift();
    explored++;
    for (const a of ACTIONS) {
      restore(s);
      curPath = s.path.concat([JSON.stringify(a) + ' from ' + (s.p.x / TILE).toFixed(1) + ',' + ((s.p.y + s.p.h) / TILE).toFixed(1)]);
      const setDir = (d) => { keys.right = d > 0; keys.left = d < 0; };
      setDir(a.dir);
      keys.dash = a.dash;
      let ok = true;
      for (let f = 0; f < a.pre && ok; f++) ok = step();
      if (!ok) continue;
      if (a.hold > 0) {
        triggerJumpInput();
        jumpFrame = frame;
        let f = 0;
        for (; f < a.hold && ok; f++) { if (f === 3) setDir(a.air); ok = step(); }
        releaseJumpInput();
        setDir(a.air);
      }
      // 다시 설 때까지
      let left = false;
      for (let f = 0; f < 240 && ok; f++) {
        ok = step();
        if (!player.onGround) left = true;
        if (player.onGround && (left || a.hold === 0) && f > 2) break;
      }
      keys.left = keys.right = keys.dash = false;
      if (!ok || !player.onGround) continue;
      if (player.x > goalX) continue; // 깃발 너머는 볼 필요 없음
      const k = keyOf();
      if (seen.has(k)) continue;
      seen.add(k);
      player.vx = 0;
      queue.push(snap(curPath));
    }
  }
  restore(queue[0] || snap());
  warpLogs.forEach((b) => { b.warpTarget = b._warp; });

  const T = (o) => Math.round(o.x / TILE) + '@' + Math.round(o.y / TILE);
  return {
    states: seen.size,
    missLogs: warpLogs.filter((b) => !logStood.has(b)).map((b) => Math.round(b.x / TILE) + ':' + b._warp),
    // 화면 맨 위(천장 위나 화면 밖)에 설 수 있는 곳: 방을 벗어나는 길
    offTop: [...seen].map((k) => k.split(',').map(Number)).filter(([, y]) => y * 16 < 0).length,
    high: opts.trace ? [...seen].map((k) => k.split(",").map(Number)).filter(([x, y]) => y * 16 < 9 * TILE).map(([x, y]) => (x * 16 / TILE).toFixed(1) + ":" + (y * 16 / TILE).toFixed(1)).join(" ") : undefined,
    capped: explored >= maxStates,
    missCoins: level.coins.filter((c, i) => !baseCoins[i] && !gotCoins.has(i)).map(T),
    missStars: level.starCoins.filter((c, i) => !baseStars[i] && !gotStars.has(i)).map(T),
    missBoxes: boxes.filter((b) => !baseBlocks.get(b)[0] && !gotBoxes.has(b)).map((b) => T(b) + ':' + (b.content || b.type)),
    coins: level.coins.length,
    how: opts.trace ? [...gotCoins.entries()].filter(([i]) => level.coins[i].y < opts.trace * TILE).slice(0, 2).map(([i, pth]) => T(level.coins[i]) + ' <= ' + pth.join(' | ')) : undefined
  };
}
