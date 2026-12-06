// 전체 도달 가능성 검수: 10개 월드 × 3개 난이도 × 작은/큰 DK + 비밀방 3종을 여러 프로세스로 나눠 돌린다.
// 동전·별 메달·아이템 상자·비밀 통나무 중 "아이 기준 + 6% 여유"로 닿지 않는 것을 모두 보여 준다.
// 실행: node tools/reach_check.js        (10코어 기준 약 5분)
const { fork } = require('child_process');
const os = require('os');
const path = require('path');

if (process.argv[2] === '--job') {
  const [area, w, power, diff] = process.argv.slice(3);
  const run = require('./sandbox').makeRunner(path.join(__dirname, '..'));
  run(`setDifficulty('${diff}')`);
  const r = run(`JSON.stringify(reachCheck(${w}, '${area}', ${power}, { margin: 0.06 }))`);
  process.send(JSON.parse(r));
  process.exit(0);
}

const jobs = [];
for (const diff of ['easy', 'normal', 'hard']) for (const power of [0, 1]) for (let w = 1; w <= 10; w++) jobs.push(['main', w, power, diff]);
for (const power of [0, 1]) for (const w of [1, 2, 3]) jobs.push(['sublevel', w, power, 'easy']); // 비밀방 3종 (월드 1·2·3이 각 모양)

const problems = [];
let done = 0;
const next = () => {
  const job = jobs.shift();
  if (!job) return null;
  return new Promise((resolve) => {
    const child = fork(__filename, ['--job', ...job.map(String)], { silent: true });
    child.on('message', (r) => {
      const label = `${job[3]} ${job[0] === 'main' ? '월드' : '비밀방'} ${job[1]} ${job[2] ? '큰' : '작은'} DK`;
      const miss = [...r.missCoins.map((c) => '동전 ' + c), ...r.missStars.map((c) => '별 메달 ' + c), ...r.missBoxes.map((c) => '상자 ' + c), ...r.missLogs.map((c) => '통나무 ' + c)];
      if (r.offTop) miss.push(`화면 위로 벗어나는 자리 ${r.offTop}곳`);
      if (r.capped) miss.push('탐색 한도 도달');
      if (miss.length) problems.push(`${label}: ${miss.join(', ')}`);
    });
    child.on('exit', () => { done++; process.stdout.write(`\r${done}건 완료`); resolve(next()); });
  });
};
Promise.all(Array.from({ length: Math.max(1, os.cpus().length - 1) }, next)).then(() => {
  console.log('');
  if (problems.length) {
    console.log('✘ 닿을 수 없는 것:');
    problems.forEach((p) => console.log('  - ' + p));
    process.exit(1);
  }
  console.log('✔ 모든 월드·난이도·크기에서 동전·별 메달·상자·비밀 통나무에 닿을 수 있음');
});
