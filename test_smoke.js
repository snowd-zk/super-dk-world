// SUPER DK WORLD v3 자동 점검: 브라우저 없이 게임 코드를 불러와 봇으로 전 월드를 플레이한다.
// 실행: node test_smoke.js
const assert = require('assert');
const run = require('./tools/sandbox').makeRunner(__dirname);

// 1) 스프라이트 줄 길이
assert.strictEqual(run('validateSprites().join("; ")'), '', '스프라이트 줄 길이가 맞아야 한다');
console.log('✔ 스프라이트 데이터 정상');

// 2) 봇 플레이: 오른쪽으로 달리며 벽·구멍·적 앞에서 점프
run(`
function botPlay(w, maxFrames) {
  score = 0; coinCount = 0; player.power = 0;
  startWorld(w, {});
  let fails = 0, frames = 0, stuck = 0, lastX = 0, hold = 0, rescues = 0;
  const solidAt = (x, y) => level.blocks.some((b) => !b.broken && !(b.type === 'hidden' && !b.revealed) &&
      !(b.type === 'plank' && (b.falling || b.respawnTimer > 0)) && x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h) ||
    level.movingPlatforms.some((m) => x >= m.x && x < m.x + m.w && y >= m.y && y < m.y + m.h + 30);
  for (frames = 0; frames < maxFrames; frames++) {
    if (currentState === 'CLEARED' || (level.lever && level.lever.triggered)) break;
    if (currentState !== 'PLAYING') { fails++; if (fails > 30) break; startWorld(w, { fromCheckpoint: true, respawn: true }); continue; }
    const wasBubble = player.bubbleTimer > 0;
    keys.right = true;
    const fx = player.x + player.w + 6, feet = player.y + player.h;
    const wall = solidAt(fx + 10, feet - 10) || solidAt(fx + 10, feet - 40);
    const gap = !solidAt(fx + 16, feet + 8) && !solidAt(fx + 16, feet + 56) && !solidAt(fx + 16, feet + 104);
    const danger = level.enemies.some((e) => e.alive && e.x > player.x && e.x - player.x < 120 && Math.abs(e.y + e.h - feet) < 60 && e.state !== 'shell_idle') ||
      level.chompers.some((p) => p.alive && p.x > player.x - 20 && p.x - player.x < 100) ||
      level.acorns.some((a) => a.x > player.x && a.x - player.x < 150 && Math.abs(a.y - player.y) < 60);
    if (player.onGround && (wall || gap || danger)) { triggerJumpInput(); hold = 26; }
    if (hold > 0 && --hold === 0) releaseJumpInput();
    updateGame();
    if (!wasBubble && player.bubbleTimer > 0) rescues++;
    if (Math.abs(player.x - lastX) < 0.5) { if (++stuck > 240 && player.onGround) { triggerJumpInput(); hold = 30; stuck = 180; } } else stuck = 0;
    lastX = player.x;
  }
  keys.right = false;
  return { why: currentState + " x" + Math.round(player.x/TILE) + " y" + Math.round(player.y/TILE) + " bub" + player.bubbleTimer, done: currentState === 'CLEARED' || !!(level.lever && level.lever.triggered), frames, fails, rescues, tile: Math.round(player.x / TILE) };
}
`);

let failed = 0;
for (const diff of ['easy', 'normal', 'hard']) {
  run(`setDifficulty('${diff}')`);
  const row = [];
  for (let w = 1; w <= 10; w++) {
    const r = run(`botPlay(${w}, 30000)`);
    row.push(`${w}:${r.done ? '✔' : '✘@' + r.tile + '[' + r.why + ']'}${r.fails ? `(재도전 ${r.fails})` : ''}`);
    if (!r.done) failed++;
  }
  console.log(`[${diff.padEnd(6)}] ${row.join('  ')}`);
}
assert.strictEqual(failed, 0, '봇이 모든 월드를 끝까지 갈 수 있어야 한다');

// 3) 렌더러가 예외 없이 한 프레임을 그리는지
run(`setDifficulty('easy'); for (let w = 1; w <= 10; w++) { startWorld(w, {}); updateGame(); renderGame(); }`);
console.log('✔ 전 월드 렌더 정상');

// 4) 쉬움 단계의 핵심 규칙: 구멍에 빠져도 하트가 줄지 않고 방울로 돌아온다
const pit = run(`startWorld(1, {}); const h0 = hearts; player.y = VIEW_H + 100; updateGame(); ({ h0, h1: hearts, bubble: player.bubbleTimer > 0, state: currentState })`);
assert.strictEqual(pit.h1, pit.h0);
assert.strictEqual(pit.bubble, true);
assert.strictEqual(pit.state, 'PLAYING');
console.log('✔ 방울 구조 규칙 정상');

// 5) 월드 3: 날아다니는 적·도토리 대포 없음
const w3 = run(`(() => { const l = buildWorldLevel(3); return { fly: l.enemies.filter((e) => e.type === 'flysnail').length, cannons: l.cannons.length, moving: l.movingPlatforms.filter((m) => m.vx || m.vy).length }; })()`);
assert.strictEqual(JSON.stringify(w3), '{"fly":0,"cannons":0,"moving":0}', '월드 3에는 날아다니는 것이 없어야 한다');
console.log('✔ 월드 3 날아다니는 적·움직이는 발판 없음');

// 6) 보스 체력 10, 별 한 번에 즉시 승리하지 않음
for (const d of ['easy', 'normal', 'hard']) {
  const hp = run(`setDifficulty('${d}'); buildWorldLevel(4).boss.hp`);
  assert.strictEqual(hp, 10, d + ' 보스 체력 10');
}
console.log('✔ 보스 체력 10 (전 난이도)');

// 7) 무적 별 상자 개수
for (const d of ['easy', 'normal', 'hard']) {
  const counts = run(`setDifficulty('${d}'); [1,2,3,4,5,6,7,8,9,10].map((w) => buildWorldLevel(w).blocks.filter((b) => b.type === 'box' && b.content === 'star').length)`);
  const need = run('DIFF.starBoxes');
  console.log(`  별 상자 [${d.padEnd(6)}] 목표 ${need}: ${counts.join(' ')}`);
  assert.ok(counts.every((c) => c >= need), d + ' 모든 월드에 별 상자가 목표 이상');
}
console.log('✔ 별 상자 배치');

// 8) 비밀 보물방: 모든 월드에서 아래로 들어갔다가 앞쪽 출구로 나온다
run(`setDifficulty('easy')`);
const secrets = [];
for (let w = 1; w <= 10; w++) {
  const r = run(`(() => {
    startWorld(${w}, {});
    const entry = level.blocks.find((b) => b.type === 'log' && b.warpTarget === 'sublevel');
    if (!entry) return { ok: false, why: '입구 없음' };
    player.x = entry.x + entry.w / 2 - player.w / 2; player.y = entry.y - player.h - 20;
    for (let i = 0; i < 40; i++) updateGame();
    keys.down = true; for (let i = 0; i < 80; i++) updateGame(); keys.down = false;
    if (currentArea !== 'sublevel') return { ok: false, why: '진입 실패' };
    const room = { coins: level.coins.length, star: level.blocks.some((b) => b.type === 'box' && b.content === 'star'), theme: level.theme };
    const exit = level.blocks.find((b) => b.type === 'log' && b.warpTarget === 'main');
    player.x = exit.x + exit.w / 2 - player.w / 2; player.y = exit.y - player.h - 20;
    for (let i = 0; i < 40; i++) updateGame();
    keys.down = true; for (let i = 0; i < 120; i++) updateGame(); keys.down = false;
    for (let i = 0; i < 40; i++) updateGame();
    return { ok: currentArea === 'main' && currentState === 'PLAYING' && player.onGround, entryTx: entry.x / TILE, outTx: Math.round(player.x / TILE), ...room };
  })()`);
  secrets.push(`${w}:${r.ok ? '✔' : '✘ ' + (r.why || '')} ${r.entryTx}→${r.outTx}`);
  assert.ok(r.ok, `월드 ${w} 비밀방 왕복 ` + JSON.stringify(r));
  assert.ok(r.outTx > r.entryTx, `월드 ${w} 출구가 입구보다 앞`);
  assert.ok(r.star && r.coins >= 15, `월드 ${w} 비밀방에 별 상자와 동전`);
}
console.log('✔ 비밀 보물방 왕복: ' + secrets.join('  '));

// 9) 지형 규칙: 블록에 묻힌 동전 없음, 상자 아래 틈이 큰 DK 키보다 좁지 않음 (전 월드·난이도)
for (const diff of ['easy', 'normal', 'hard']) {
  run(`setDifficulty('${diff}')`);
  const bad = run(`(() => {
    const out = [];
    for (let w = 1; w <= 10; w++) for (const sub of [false, true]) {
      const l = buildWorldLevel(w, sub);
      const solid = l.blocks.filter((b) => b.type !== 'hidden');
      for (const c of l.coins) if (solid.some((b) => c.x < b.x + b.w && c.x + c.w > b.x && c.y < b.y + b.h && c.y + c.h > b.y)) out.push(w + (sub ? '비밀' : '') + ' 묻힌 동전 ' + Math.round(c.x / TILE) + '@' + Math.round(c.y / TILE));
      for (const bx of l.blocks.filter((b) => b.type === 'box')) {
        const below = solid.filter((o) => o !== bx && o.x < bx.x + bx.w && o.x + o.w > bx.x && o.y >= bx.y + bx.h);
        if (!below.length) continue;
        const gap = Math.min(...below.map((o) => o.y)) - (bx.y + bx.h);
        if (gap > 0 && gap < 70) out.push(w + (sub ? '비밀' : '') + ' 낮은 상자 ' + Math.round(bx.x / TILE) + '@' + Math.round(bx.y / TILE));
      }
    }
    return out.join(', ');
  })()`);
  assert.strictEqual(bad, '', diff + ' 지형 규칙 위반');
}
console.log('✔ 묻힌 동전·낮은 상자 없음 (전 월드·난이도)');

// 10) 비밀방 3종: 아이 기준(스프링 요령 없이)·6% 여유로 작은/큰 DK 모두 모든 동전·상자·나가는 통나무에 닿는다
//     본 스테이지 전체 검수는 시간이 걸려 따로 돌린다: node tools/reach_check.js
run(`setDifficulty('easy')`);
const rooms = [];
for (const w of [1, 2, 3]) {
  for (const power of [0, 1]) {
    const r = JSON.parse(run(`JSON.stringify(reachCheck(${w}, 'sublevel', ${power}, { margin: 0.06 }))`));
    const miss = [...r.missCoins, ...r.missStars, ...r.missBoxes, ...r.missLogs];
    assert.strictEqual(miss.join(','), '', `비밀방(월드 ${w}) ${power ? '큰' : '작은'} DK가 닿지 못함`);
    assert.strictEqual(r.offTop, 0, `비밀방(월드 ${w}) 천장 위로 빠져나감`);
    rooms.push(`${['DK 글자방', '계단 탑', '스프링방'][secretIdx(w)]} ${power ? '큰' : '작은'}DK ✔`);
  }
}
function secretIdx(w) { return run(`secretVariant(${w})`); }
console.log('✔ 비밀방 도달: ' + rooms.join('  '));
console.log('모든 점검 통과');
