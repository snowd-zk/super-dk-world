/*************************************************************************
 * SUPER DK WORLD v3 — 월드 정보, 난이도, 코칭 문구, 레벨 빌더
 *************************************************************************/

const WORLD_METADATA = {
  1: { code: '1', name: '햇살 초원', icon: '🌳', desc: '말랑이를 콩! 밟고 별 상자를 열어요' },
  2: { code: '2', name: '반짝 지하 동굴', icon: '💎', desc: '흔들 발판을 건너 동굴을 탐험해요' },
  3: { code: '3', name: '구름 다리 하늘길', icon: '☁️', desc: '구름 발판을 타고 하늘을 건너요' },
  4: { code: '4', name: '심술 용의 성', icon: '🏰', desc: '용 부글이를 지나 빨간 스위치를 눌러요' },
  5: { code: '5', name: '반짝 사막 오아시스', icon: '🌵', desc: '모래 언덕을 지나 오아시스까지!' },
  6: { code: '6', name: '꽁꽁 얼음 나라', icon: '⛄', desc: '얼음 언덕과 얼음 발판을 건너요' },
  7: { code: '7', name: '숲속 나무 위 길', icon: '🌲', desc: '높은 나무 위를 폴짝폴짝 건너요' },
  8: { code: '8', name: '노을 지는 언덕', icon: '🌇', desc: '통나무 속 덥석풀을 조심해요' },
  9: { code: '9', name: '보석 동굴', icon: '🔮', desc: '보석이 빛나는 동굴을 지나가요' },
  10: { code: '10', name: '무지개 구름 대축제', icon: '🌈', desc: '마지막 월드! 무지개 위 대축제' }
};

const MAX_WORLD = 10;
const TILE = 48; // 48px 타일 (15줄 = 720px)

// 난이도 3단계. 기본값은 '쉬움' (만 5~7세가 혼자 끝까지 갈 수 있는 수준)
const DIFFICULTY = {
  easy: {
    label: '쉬움', icon: '🐣', hint: '처음이라면 여기서 시작!',
    hearts: 5, pitCostsHeart: false, enemySpeed: 0.55, enemyThin: 3, gentleEnemies: true,
    plankFrames: 100, cannonEvery: 320, acornSpeed: 2.2, chomperSafe: 130, chomperRise: 1.0,
    firebarSpeed: 0.5, platformSpeed: 0.7, bossHp: 10, starBoxes: 4, starFrames: 900, bossFireEvery: 230, bossShotSpeed: 2.8, bossSpeed: 0.7,
    invincibleFrames: 170, jumpCut: 0.75, checkpoints: 3, respawnPower: 1
  },
  normal: {
    label: '보통', icon: '🦊', hint: '조금 익숙해졌다면',
    hearts: 4, pitCostsHeart: true, enemySpeed: 0.8, enemyThin: 0, gentleEnemies: false,
    plankFrames: 60, cannonEvery: 240, acornSpeed: 3.0, chomperSafe: 90, chomperRise: 1.3,
    firebarSpeed: 0.8, platformSpeed: 0.85, bossHp: 10, starBoxes: 3, starFrames: 780, bossFireEvery: 170, bossShotSpeed: 3.8, bossSpeed: 0.85,
    invincibleFrames: 130, jumpCut: 0.65, checkpoints: 2, respawnPower: 1
  },
  hard: {
    label: '도전', icon: '🦁', hint: '아빠랑 대결할 때',
    hearts: 3, pitCostsHeart: true, enemySpeed: 1.0, enemyThin: 0, gentleEnemies: false,
    plankFrames: 36, cannonEvery: 180, acornSpeed: 3.8, chomperSafe: 64, chomperRise: 1.5,
    firebarSpeed: 1.0, platformSpeed: 1.0, bossHp: 10, starBoxes: 2, starFrames: 660, bossFireEvery: 135, bossShotSpeed: 4.8, bossSpeed: 1.0,
    invincibleFrames: 100, jumpCut: 0.55, checkpoints: 1, respawnPower: 0
  }
};

let DIFF = DIFFICULTY.easy;

// 회복탄력성 코칭 (영재 심리 육아법 6번 기둥: '아직'의 마법 + 과정 칭찬)
const COACHING_DB = {
  pit: {
    icon: '🦘',
    title: '배움의 순간! 구멍 건너기 힌트',
    messages: [
      '점프 버튼을 길~게 누르면 더 높이, 더 멀리 날아가! 방금 그 구멍 위치를 기억했으니 다시 가 볼까?',
      '흔들 발판은 조금 있다가 떨어져. 멈추지 말고 폴짝폴짝 건너가 보자!',
      '달리면서 점프하면 훨씬 멀리 가! 방금 거의 닿았어. 한 번 더!'
    ]
  },
  enemy: {
    icon: '🦔',
    title: '배움의 순간! 친구들 피하기 힌트',
    messages: [
      '고슴도치는 따끔해서 밟을 수 없어! 훌쩍 뛰어넘거나 불꽃으로 물리치자.',
      '덥석풀은 통나무 옆에 딱 붙어 있으면 못 나온대. 들어갔을 때 살짝 지나가 볼까?',
      '말랑이는 위에서 콩! 밟으면 돼. 옆에서 부딪히지만 않으면 괜찮아!'
    ]
  },
  boss: {
    icon: '🐲',
    title: '배움의 순간! 부글이 공략 힌트',
    messages: [
      '부글이가 높이 점프할 때 밑으로 쏙 지나가서 빨간 스위치를 눌러 보자!',
      '부글이 머리를 위에서 콩! 밟아도 되고, 불꽃을 던져도 돼. 방법은 여러 가지야!'
    ]
  }
};

// 실패 직후 화면 아래에 잠깐 뜨는 한 줄 응원 (결과가 아닌 시도와 전략을 칭찬)
const QUICK_CHEERS = [
  '괜찮아, 아직 연습 중이야!',
  '방금 거의 됐어! 한 번 더!',
  '어디가 어려웠는지 이제 알았지?',
  '실수는 배우는 중이라는 뜻이야!',
  '포기하지 않는 게 진짜 멋진 거야!'
];

function buildWorldLevelRaw(worldId, isSubLevel = false) {
  const blocks = [];
  const enemies = [];
  const coins = [];
  const starCoins = [];
  const springs = [];
  const movingPlatforms = [];
  const firebars = [];
  const planks = [];
  const cannons = [];
  const chompers = [];
  const acorns = [];
  let checkpoint = { x: 44 * TILE, y: 10 * TILE, reached: false };
  let goal = { x: 86 * TILE, y: 3 * TILE, height: 10 * TILE };
  let boss = null;
  let lever = null;
  let bridgeBlocks = [];

  const addGroundRange = (startX, endX, topRow = 13) => {
    for (let tx = startX; tx <= endX; tx++) {
      for (let ty = topRow; ty < 15; ty++) {
        blocks.push({
          x: tx * TILE,
          y: ty * TILE,
          w: TILE,
          h: TILE,
          type: ty === topRow ? 'groundTop' : 'ground'
        });
      }
    }
  };

  const addLog = (tx, heightTiles = 2, topRow = 13, hasChomper = false, warpTarget = null, warpReturnX = 0, warpReturnY = 0) => {
    const yTop = (topRow - heightTiles) * TILE;
    const logBlock = {
      x: tx * TILE,
      y: yTop,
      w: TILE * 2,
      h: heightTiles * TILE,
      type: 'log',
      warpTarget,
      warpReturnX,
      warpReturnY
    };
    blocks.push(logBlock);

    if (hasChomper) {
      chompers.push({
        logX: tx * TILE,
        logCenterX: tx * TILE + TILE,
        logTopY: yTop,
        x: tx * TILE + 8,
        y: yTop,
        w: 32,
        h: 44,
        state: 'hidden',
        timer: 60,
        mouthFrame: 0,
        alive: true
      });
    }
  };

  const addBox = (tx, ty, content = 'coin') => {
    blocks.push({
      x: tx * TILE,
      y: ty * TILE,
      w: TILE,
      h: TILE,
      type: 'box',
      content,
      hit: false,
      bumpY: 0
    });
  };

  const addHiddenBlock = (tx, ty, content = 'heart') => {
    blocks.push({
      x: tx * TILE,
      y: ty * TILE,
      w: TILE,
      h: TILE,
      type: 'hidden',
      content,
      revealed: false,
      hit: false,
      bumpY: 0
    });
  };

  const addBrick = (tx, ty, content = null) => {
    blocks.push({
      x: tx * TILE,
      y: ty * TILE,
      w: TILE,
      h: TILE,
      type: 'brick',
      content,
      hit: false,
      bumpY: 0
    });
  };

  const addHardBlock = (tx, ty) => {
    blocks.push({
      x: tx * TILE,
      y: ty * TILE,
      w: TILE,
      h: TILE,
      type: 'hard'
    });
  };

  const addPlank = (tx, ty) => {
    const d = {
      x: tx * TILE,
      y: ty * TILE,
      origX: tx * TILE,
      origY: ty * TILE,
      w: TILE,
      h: TILE,
      type: 'plank',
      falling: false,
      shaking: false,
      shakeTimer: 0,
      vy: 0,
      respawnTimer: 0
    };
    planks.push(d);
    blocks.push(d);
  };

  const addCannon = (tx, ty) => {
    const b = {
      x: tx * TILE,
      y: ty * TILE,
      w: TILE,
      h: TILE * 2,
      type: 'cannon',
      shootTimer: 140
    };
    cannons.push(b);
    blocks.push(b);
  };

  const addCoinArc = (startTx, ty, count = 5) => {
    for (let i = 0; i < count; i++) {
      const offset = Math.sin((i / (count - 1)) * Math.PI) * 1.1;
      coins.push({
        x: (startTx + i) * TILE + 12,
        y: (ty - offset) * TILE + 12,
        w: 24,
        h: 24,
        collected: false
      });
    }
  };

  const alreadySavedStars = saveData.starCoins[worldId] || [false, false, false];

  if (isSubLevel) {
    // ==================== 비밀 보물방 (월드마다 3가지 모양 중 하나) ====================
    const variant = secretVariant(worldId);
    addGroundRange(0, 33);
    for (let tx = 0; tx <= 33; tx++) addBrick(tx, 0);
    const coinAt = (cx, cy) => coins.push({ x: cx * TILE + 12, y: cy * TILE + 12, w: 24, h: 24, collected: false });

    if (variant === 0) {
      // DK 글자 동전방: 돌계단을 밟고 돌 선반 위에서 점프해 글자 동전을 모은다
      addHardBlock(4, 12);
      for (let tx = 6; tx <= 15; tx++) addHardBlock(tx, 9);
      const dCoins = [[6, 4], [6, 5], [6, 6], [6, 7], [6, 8], [7, 4], [8, 5], [8, 6], [8, 7], [7, 8]];
      const kCoins = [[11, 4], [11, 5], [11, 6], [11, 7], [11, 8], [14, 4], [13, 5], [12, 6], [13, 7], [14, 8]];
      [...dCoins, ...kCoins].forEach(([cx, cy]) => coinAt(cx, cy));
      addBox(18, 8, 'star');
      addBox(19, 8, 'flame');
      addCoinArc(20, 5, 5);
    } else if (variant === 1) {
      // 계단 보물탑: 돌계단을 올라 꼭대기 상자를 연다
      for (let step = 0; step < 6; step++) {
        for (let h = 0; h <= step; h++) addHardBlock(6 + step, 12 - h);
        coinAt(6 + step, 11 - step - 1);
      }
      for (let tx = 12; tx <= 17; tx++) addHardBlock(tx, 7);
      for (let tx = 12; tx <= 17; tx++) coinAt(tx, 6);
      addBox(14, 3, 'star');
      addBox(16, 3, 'apple');
      for (let tx = 19; tx <= 23; tx++) { coinAt(tx, 12); coinAt(tx, 11); }
    } else {
      // 스프링 하늘방: 스프링을 그냥 밟기만 해도(보잉~) 돌 선반 위로 올라간다
      // 스프링 최고 높이는 발 기준 약 6칸 위 → 선반은 그보다 1칸 이상 낮게
      addBox(4, 9, 'star');
      springs.push({ x: 6 * TILE, y: 12 * TILE, w: TILE, h: TILE, compress: 0 });
      springs.push({ x: 15 * TILE, y: 12 * TILE, w: TILE, h: TILE, compress: 0 });
      for (let tx = 8; tx <= 12; tx++) { addHardBlock(tx, 8); coinAt(tx, 7); coinAt(tx, 6); }
      for (let tx = 17; tx <= 21; tx++) { addHardBlock(tx, 7); coinAt(tx, 6); coinAt(tx, 5); }
      addBox(19, 10, 'heart');
      addCoinArc(22, 11, 4);
    }

    // 나가는 통나무 (돌아갈 위치는 buildWorldLevel이 본 맵의 출구 통나무로 채운다)
    addLog(26, 3, 13, false, 'main', 58 * TILE, 10 * TILE);

    checkpoint = null;
    goal = null;

    return {
      worldId,
      isSubLevel: true,
      meta: WORLD_METADATA[worldId],
      blocks,
      enemies: [],
      coins,
      starCoins: [],
      springs,
      movingPlatforms: [],
      firebars: [],
      planks,
      cannons,
      chompers,
      acorns,
      checkpoint,
      goal,
      boss: null,
      lever: null,
      bridgeBlocks: []
    };
  }

  if (worldId === 1) {
    // ==================== WORLD 1-1: 햇살 초원 ====================
    addGroundRange(0, 26);
    addBox(8, 9, 'apple');
    addBrick(11, 9);
    addBox(12, 9, 'coin');
    addBrick(13, 9);
    addBox(14, 9, 'flame');
    addBrick(15, 9);
    addBox(13, 5, 'coin');

    starCoins.push({ index: 0, x: 13 * TILE + 4, y: 3 * TILE, w: 40, h: 40, collected: alreadySavedStars[0] });

    addLog(18, 2);
    // Warp Log to Sub-level at tx=24!
    addLog(24, 3, 13, false, 'sublevel');

    addGroundRange(29, 54);
    addPlank(27, 11);
    addPlank(28, 11);

    addBrick(33, 9);
    addBox(34, 9, 'apple');
    addBrick(35, 9);
    addBox(38, 5, 'star');

    starCoins.push({ index: 1, x: 40 * TILE + 4, y: 4 * TILE, w: 40, h: 40, collected: alreadySavedStars[1] });

    checkpoint = { x: 44 * TILE, y: 10 * TILE, reached: false };

    addLog(49, 3, 13, true); // Chomper Plant!
    addHiddenBlock(52, 8, 'heart'); // 숨은 하트 상자

    addGroundRange(57, 94);
    addLog(58, 3, 13, false); // Return log from sublevel
    addLog(65, 3, 13, true); // Second Chomper Plant

    addBox(68, 9, 'flame');

    starCoins.push({ index: 2, x: 78 * TILE + 4, y: 4 * TILE, w: 40, h: 40, collected: alreadySavedStars[2] });

    for (let step = 0; step < 6; step++) {
      for (let h = 0; h <= step; h++) {
        addHardBlock(75 + step, 12 - h);
      }
    }
    goal = { x: 86 * TILE, y: 3 * TILE, height: 10 * TILE };

    enemies.push({ type: 'slime', x: 16 * TILE, y: 11 * TILE, vx: -1.4 });
    enemies.push({ type: 'slime', x: 21 * TILE, y: 11 * TILE, vx: -1.4 });
    enemies.push({ type: 'snail', x: 36 * TILE, y: 11 * TILE, vx: -1.5 });
    enemies.push({ type: 'slime', x: 46 * TILE, y: 11 * TILE, vx: -1.5 });
    enemies.push({ type: 'snail', x: 63 * TILE, y: 11 * TILE, vx: -1.6 });
    enemies.push({ type: 'slime', x: 70 * TILE, y: 11 * TILE, vx: -1.5 });

  } else if (worldId === 2) {
    // ==================== WORLD 1-2: 신비한 지하 동굴 ====================
    addGroundRange(0, 22);
    for (let tx = 4; tx <= 40; tx++) {
      if (tx < 15 || tx > 20) addBrick(tx, 2); // 15~20은 천장 위 비밀길로 올라가는 구멍
    }
    addBox(7, 9, 'apple');
    addBox(10, 9, 'flame');

    addPlank(18, 12);
    addPlank(19, 12);

    addHardBlock(13, 10);
    addHardBlock(14, 8);
    addHardBlock(15, 6);
    addHardBlock(16, 4);
    addHardBlock(19, 3); // 천장 위로 올라서는 디딤돌 (큰 DK도 머리가 안 걸리게)

    starCoins.push({ index: 0, x: 26 * TILE + 4, y: 0.6 * TILE, w: 40, h: 40, collected: alreadySavedStars[0] });
    addCoinArc(21, 1, 5);

    addGroundRange(26, 48);
    addPlank(23, 11);
    addPlank(24, 11);
    addPlank(25, 11);

    addLog(35, 3, 13, true); // Underground Chomper

    checkpoint = { x: 44 * TILE, y: 10 * TILE, reached: false };

    addGroundRange(52, 94);
    addPlank(49, 11);
    addPlank(50, 11);
    addPlank(51, 11);

    for (let tx = 54; tx <= 60; tx++) addBrick(tx, 8);
    for (let tx = 63; tx <= 69; tx++) addBrick(tx, 5);

    starCoins.push({ index: 1, x: 57 * TILE + 4, y: 10 * TILE, w: 40, h: 40, collected: alreadySavedStars[1] });

    addHiddenBlock(62, 5, 'heart');
    addBox(66, 2, 'flame');
    addBox(71, 9, 'star');

    springs.push({ x: 74 * TILE, y: 12 * TILE, w: TILE, h: TILE, compress: 0 });
    starCoins.push({ index: 2, x: 74 * TILE + 4, y: 4 * TILE, w: 40, h: 40, collected: alreadySavedStars[2] });

    for (let step = 0; step < 5; step++) {
      for (let h = 0; h <= step; h++) {
        addHardBlock(79 + step, 12 - h);
      }
    }
    goal = { x: 88 * TILE, y: 3 * TILE, height: 10 * TILE };

    enemies.push({ type: 'slime', x: 12 * TILE, y: 11 * TILE, vx: -1.5 });
    enemies.push({ type: 'snail', x: 30 * TILE, y: 11 * TILE, vx: -1.6 });
    enemies.push({ type: 'hedgehog', x: 39 * TILE, y: 11 * TILE, vx: -1.3 }); // Spiny 1
    enemies.push({ type: 'hedgehog', x: 57 * TILE, y: 6 * TILE, vx: -1.3 });  // Spiny 2
    enemies.push({ type: 'slime', x: 67 * TILE, y: 11 * TILE, vx: -1.6 });

  } else if (worldId === 3) {
    // ==================== WORLD 1-3: 구름 다리 하늘길 (날아다니는 적·대포 없음) ====================
    addGroundRange(0, 14);
    addBox(6, 9, 'apple');
    addBox(9, 9, 'flame');
    springs.push({ x: 13 * TILE, y: 12 * TILE, w: TILE, h: TILE, compress: 0 });

    addGroundRange(17, 25, 10);
    addCoinArc(18, 7, 5);

    starCoins.push({ index: 0, x: 21 * TILE + 4, y: 5 * TILE, w: 40, h: 40, collected: alreadySavedStars[0] });

    addHardBlock(25, 8); addHardBlock(25, 9); // 돌기둥 (날아오는 도토리 없음)

    // 움직이지 않는 구름 발판 두 개 (공중에서 움직이는 것 없음)
    const cloud = (tx, ty) => movingPlatforms.push({ x: tx * TILE, y: ty * TILE, w: TILE * 3.5, h: 24, minX: tx * TILE, maxX: tx * TILE, minY: ty * TILE, maxY: ty * TILE, vx: 0, vy: 0 });
    cloud(27, 10);
    cloud(31.5, 10);

    addGroundRange(36, 46, 11);
    addBox(39, 7, 'flame');
    checkpoint = { x: 42 * TILE, y: 8 * TILE, reached: false };

    addHardBlock(46, 9); addHardBlock(46, 10);

    cloud(47.25, 9);

    starCoins.push({ index: 1, x: 49 * TILE + 4, y: 6 * TILE, w: 40, h: 40, collected: alreadySavedStars[1] });

    addPlank(52, 9);
    addPlank(53, 9);
    addGroundRange(54, 66, 9);
    addHardBlock(63, 7); addHardBlock(63, 8);

    springs.push({ x: 65 * TILE, y: 8 * TILE, w: TILE, h: TILE, compress: 0 });
    starCoins.push({ index: 2, x: 68 * TILE + 4, y: 2 * TILE, w: 40, h: 40, collected: alreadySavedStars[2] });

    addGroundRange(69, 92, 12);
    addCoinArc(72, 9, 6);

    for (let step = 0; step < 5; step++) {
      for (let h = 0; h <= step; h++) {
        addHardBlock(80 + step, 11 - h);
      }
    }
    goal = { x: 88 * TILE, y: 2 * TILE, height: 10 * TILE };

    enemies.push({ type: 'slime', x: 22 * TILE, y: 8 * TILE, vx: -1.2 });
    enemies.push({ type: 'hedgehog', x: 38 * TILE, y: 9 * TILE, vx: -1.4 });
    enemies.push({ type: 'snail', x: 58 * TILE, y: 7 * TILE, vx: -1.2 });
    enemies.push({ type: 'hedgehog', x: 74 * TILE, y: 10 * TILE, vx: -1.4 });

  } else if (worldId === 4) {
    // ==================== WORLD 1-4: 심술 용의 성 ====================
    addGroundRange(0, 18);
    addBox(6, 9, 'apple');
    addBox(9, 9, 'flame');

    for (let tx = 0; tx <= 95; tx++) addHardBlock(tx, 0);

    addPlank(19, 12);
    addPlank(20, 12);
    addGroundRange(21, 36);
    firebars.push({ x: 28 * TILE + 24, y: 10 * TILE + 24, angle: 0, speed: 0.032, length: 3 });

    addHardBlock(23, 9);
    addBrick(26, 6);
    addBrick(27, 6);
    addBrick(28, 6);
    starCoins.push({ index: 0, x: 27 * TILE + 4, y: 4 * TILE, w: 40, h: 40, collected: alreadySavedStars[0] });

    addCannon(33, 11);
    movingPlatforms.push({
      x: 38 * TILE,
      y: 11 * TILE,
      w: TILE * 3.5,
      h: 24,
      minX: 37 * TILE,
      maxX: 43 * TILE,
      minY: 11 * TILE,
      maxY: 11 * TILE,
      vx: 1.6,
      vy: 0
    });

    addGroundRange(45, 62);
    firebars.push({ x: 47 * TILE + 24, y: 10 * TILE + 24, angle: 1.5, speed: -0.034, length: 3 });
    checkpoint = { x: 48 * TILE, y: 10 * TILE, reached: false };
    addBox(51, 9, 'apple');
    addBox(54, 9, 'flame');
    addLog(58, 3, 13, true); // Castle Chomper

    starCoins.push({ index: 1, x: 52.5 * TILE, y: 5 * TILE, w: 40, h: 40, collected: alreadySavedStars[1] });

    addHardBlock(61, 10);
    for (let tx = 65; tx <= 71; tx++) addHardBlock(tx, 7);
    starCoins.push({ index: 2, x: 68 * TILE + 4, y: 5 * TILE, w: 40, h: 40, collected: alreadySavedStars[2] });

    for (let tx = 63; tx <= 78; tx++) {
      const b = { x: tx * TILE, y: 12 * TILE, w: TILE, h: TILE, type: 'bridge' };
      blocks.push(b);
      bridgeBlocks.push(b);
    }

    addGroundRange(79, 92);
    lever = { x: 81 * TILE, y: 12 * TILE, w: 48, h: 48, triggered: false };

    boss = {
      x: 73 * TILE,
      y: 9 * TILE,
      w: 84,
      h: 96,
      vx: -1.2,
      vy: 0,
      hp: 5,
      maxHp: 5,
      minX: 64 * TILE,
      maxX: 76 * TILE,
      jumpTimer: 90,
      fireTimer: 130,
      hurtTimer: 0,
      alive: true,
      fallingInLava: false
    };

    goal = null;

    enemies.push({ type: 'hedgehog', x: 24 * TILE, y: 11 * TILE, vx: -1.4 });
    enemies.push({ type: 'hedgehog', x: 50 * TILE, y: 11 * TILE, vx: -1.4 });
  } else if (worldId >= 5 && worldId <= MAX_WORLD) {
    // ==================== WORLD 1-5 ~ 1-10: 3단계 난이도 맵 다양성 확장  ====================
    const F = (n, o = {}) => ({ t: 'F', n, ...o });
    const G = (n) => ({ t: 'G', n });
    const D = (n) => ({ t: 'D', n });
    const M = (n) => ({ t: 'M', n });
    const L = (o = {}) => ({ t: 'L', stairs: [1, 5], ...o });
    const SEGS = {
      5: [ // 사막 오아시스: 평지 위주 + 파이프 + 도넛
        F(12, { qs: [[5, 4, 'apple']], en: [['slime', 9]] }),
        G(2),
        F(9, { logs: [[3, 2, false]], en: [['snail', 6]], star: [4, 4.5] }),
        G(2),
        F(10, { br: [[3, 3, 4]], qs: [[4, 4, 'coin']], coins: [[6, 4, 3]], en: [['slime', 8]] }),
        D(3),
        F(10, { logs: [[4, 3, true]], star: [4, 6], en: [['slime', 8]] }),
        G(2),
        F(9, { en: [['hedgehog', 6]], qs: [[3, 4, 'flame']] }),
        M(5),
        F(10, { en: [['snail', 5]], star: [6, 4], spring: 2 }),
        D(3),
        L({ qs: [[0, 4, 'star']] })
      ],
      6: [ // 꽁꽁 얼음 나라: 높낮이 변화 + 도넛 얼음 발판
        F(10, { qs: [[5, 4, 'apple']], en: [['slime', 8]] }),
        D(3),
        F(8, { top: 12, star: [3, 4], en: [['snail', 5]] }),
        G(2),
        F(9, { top: 13, logs: [[3, 2, true]], coins: [[6, 4, 3]] }),
        D(3),
        F(8, { top: 12, br: [[2, 4, 4]], qs: [[3, 4, 'flame']], en: [['slime', 6]] }),
        G(2),
        F(8, { top: 13, en: [['hedgehog', 5]], star: [3, 6] }),
        M(5),
        F(10, { top: 13, hidden: [4, 4], en: [['snail', 7]] }),
        D(3),
        F(8, { top: 13, spring: 3, star: [5, 5], en: [['slime', 6]] }),
        L({ qs: [[0, 4, 'flame']] })
      ],
      7: [ // 숲속 나무 위: 날개 달팽이 + 스프링 + 벽돌 발판
        F(11, { qs: [[4, 4, 'apple']], en: [['slime', 8], ['flysnail', 6]] }),
        G(2),
        F(8, { top: 12, br: [[2, 3, 4]], star: [3, 5], en: [['snail', 5]] }),
        G(2),
        F(9, { top: 13, logs: [[3, 3, true]], en: [['flysnail', 7]] }),
        D(3),
        F(8, { top: 12, qs: [[5, 4, 'coin']], star: [5, 6.5] }),
        G(2),
        F(9, { top: 13, en: [['hedgehog', 6], ['slime', 3]] }),
        M(5),
        F(10, { br: [[2, 4, 4]], qs: [[3, 4, 'flame']], en: [['flysnail', 6]], star: [7, 4] }),
        G(2),
        F(8, { top: 12, en: [['snail', 5]] }),
        L({})
      ],
      8: [ // 노을 지는 언덕: 덥석풀 많은 통나무 길
        F(10, { qs: [[4, 4, 'apple']], logs: [[3, 2, true]] }),
        G(2),
        F(10, { en: [['slime', 4], ['slime', 7]], star: [5, 4] }),
        D(3),
        F(11, { logs: [[3, 3, true], [6, 2, false]], star: [3, 6] }),
        G(2),
        F(8, { top: 12, br: [[2, 3, 4]], qs: [[3, 4, 'flame']], en: [['snail', 5]] }),
        G(2),
        F(10, { top: 13, logs: [[4, 2, true]], en: [['slime', 8]], hidden: [7, 4] }),
        M(5),
        F(10, { en: [['snail', 6]], star: [4, 4] }),
        D(3),
        F(8, { logs: [[3, 2, true]] }),
        L({ qs: [[0, 4, 'star']] })
      ],
      9: [ // 반짝 보석 동굴: 도넛 구간 많음 + 가시돌이
        F(10, { qs: [[4, 4, 'apple']], en: [['slime', 8]] }),
        D(3),
        F(7, { br: [[1, 4, 4]], star: [3, 5] }),
        D(3),
        F(8, { top: 12, en: [['hedgehog', 5]], qs: [[3, 4, 'flame']] }),
        G(2),
        F(9, { top: 13, logs: [[3, 2, true]], en: [['snail', 6]] }),
        D(4),
        F(8, { br: [[2, 4, 4]], star: [4, 4.5], en: [['slime', 5]] }),
        M(5),
        F(9, { hidden: [4, 4], en: [['hedgehog', 6]], coins: [[2, 4, 3]] }),
        D(3),
        F(8, { star: [3, 6], logs: [[3, 3, false]], en: [['snail', 6]] }),
        L({})
      ],
      10: [ // 무지개 구름 대축제: 코인 잔치 + 공중 이동 발판 (마지막 월드)
        F(11, { qs: [[4, 4, 'apple'], [6, 4, 'flame']], coins: [[2, 4, 5]], en: [['slime', 9]] }),
        M(5),
        F(9, { coins: [[1, 4, 5]], star: [4, 4.5], en: [['flysnail', 6]] }),
        G(2),
        F(9, { top: 12, br: [[2, 3, 4]], qs: [[3, 4, 'star']], en: [['snail', 6]] }),
        D(3),
        F(9, { top: 13, logs: [[3, 3, true]], star: [3, 6], coins: [[6, 4, 3]] }),
        G(2),
        F(8, { en: [['hedgehog', 5]], hidden: [5, 4] }),
        M(5),
        F(9, { top: 12, qs: [[3, 4, 'flame']], en: [['flysnail', 6]], star: [6, 4] }),
        D(3),
        F(8, { top: 13, coins: [[1, 4, 6]], en: [['slime', 5], ['snail', 7]] }),
        L({ coins: [[2, 4, 5]], qs: [[0, 4, 'star']] })
      ]
    };

    let x = 0;
    let top = 13;
    let starIdx = 0;
    let cpSet = false;
    for (const sg of SEGS[worldId]) {
      if (sg.t === 'G') { x += sg.n; continue; }
      if (sg.t === 'D') {
        for (let k = 0; k < sg.n; k++) addPlank(x + k, top - 1);
        x += sg.n;
        continue;
      }
      if (sg.t === 'M') {
        movingPlatforms.push({
          x: (x - 1) * TILE, y: top * TILE, w: TILE * 3.5, h: 24,
          minX: (x - 1) * TILE, maxX: (x + 2) * TILE, minY: top * TILE, maxY: top * TILE, vx: 1.6, vy: 0
        });
        x += sg.n;
        continue;
      }
      const n = sg.t === 'L' ? 95 - x : sg.n;
      if (sg.top) top = sg.top;
      if (sg.t === 'L') top = 13;
      const s = x;
      addGroundRange(s, s + n - 1, top);
      (sg.logs || []).forEach(([o, h, pir]) => addLog(s + o, h, top, pir));
      (sg.qs || []).forEach(([o, up, c]) => addBox(s + o, top - up, c));
      (sg.br || []).forEach(([o, len, up]) => { for (let k = 0; k < len; k++) addBrick(s + o + k, top - up); });
      (sg.hidden ? [sg.hidden] : []).forEach(([o, up]) => addHiddenBlock(s + o, top - up, 'heart'));
      (sg.coins || []).forEach(([o, c, up]) => addCoinArc(s + o, top - up, c));
      if (sg.spring !== undefined) springs.push({ x: (s + sg.spring) * TILE, y: (top - 1) * TILE, w: TILE, h: TILE, compress: 0 });
      if (sg.star) {
        starCoins.push({ index: starIdx, x: (s + sg.star[0]) * TILE + 4, y: (top - sg.star[1]) * TILE, w: 40, h: 40, collected: alreadySavedStars[starIdx] });
        starIdx++;
      }
      (sg.en || []).forEach(([type, o]) => {
        if (type === 'flysnail') {
          enemies.push({ type, x: (s + o) * TILE, y: (top - 5) * TILE, baseY: (top - 5) * TILE, vx: -1.2, phase: o });
        } else {
          enemies.push({ type, x: (s + o) * TILE, y: (top - 2) * TILE, vx: type === 'hedgehog' ? -1.3 : -1.4 });
        }
      });
      if (sg.t === 'L') {
        const [so, sn] = sg.stairs;
        for (let step = 0; step < sn; step++) {
          for (let h = 0; h <= step; h++) addHardBlock(s + so + step, top - 1 - h);
        }
        goal = { x: (s + so + sn + 4) * TILE, y: (top - 10) * TILE, height: 10 * TILE };
      }
      if (!cpSet && s >= 40 && sg.t === 'F') {
        checkpoint = { x: (s + 1) * TILE, y: (top - 3) * TILE, reached: false };
        cpSet = true;
      }
      x += n;
    }
  }


  return {
    worldId,
    isSubLevel: false,
    meta: WORLD_METADATA[worldId],
    blocks,
    enemies: enemies.map((e) => ({
      ...e,
      w: 42,
      h: 42,
      vy: 0,
      alive: true,
      state: 'walk',
      shellCooldown: 0,
      squishTimer: 0
    })),
    coins,
    starCoins,
    springs,
    movingPlatforms,
    firebars,
    planks,
    cannons,
    chompers,
    acorns,
    checkpoint,
    goal,
    boss,
    lever,
    bridgeBlocks
  };
}


/*************************************************************************
 * 난이도 적용 래퍼: 원본 레벨을 만든 뒤 난이도에 맞게 다듬는다
 *************************************************************************/
function groundTopAt(level, tx) {
  let best = null;
  for (const b of level.blocks) {
    if (b.type === 'groundTop' && b.x === tx * TILE) best = best === null ? b.y : Math.min(best, b.y);
  }
  return best;
}

function columnIsOpen(level, tx, topY, rows = 4) {
  const x0 = tx * TILE;
  return !level.blocks.some((b) =>
    b.type !== 'groundTop' && b.type !== 'ground' &&
    b.x < x0 + TILE && b.x + b.w > x0 && b.y + b.h > topY - rows * TILE && b.y < topY);
}

function findCheckpointSpot(level, targetTx, taken) {
  for (let d = 0; d <= 9; d++) {
    for (const tx of [targetTx + d, targetTx - d]) {
      const y = groundTopAt(level, tx);
      if (y === null) continue;
      if (groundTopAt(level, tx - 1) !== y || groundTopAt(level, tx + 1) !== y) continue;
      if (!columnIsOpen(level, tx, y) || !columnIsOpen(level, tx + 1, y)) continue;
      if (taken.some((c) => Math.abs(c.x - tx * TILE) < 10 * TILE)) continue;
      return { x: tx * TILE, y: y - 3 * TILE, reached: false };
    }
  }
  return null;
}

// 비밀 보물방 모양: 월드 1은 DK 글자방, 나머지는 세 가지를 돌아가며
function secretVariant(worldId) {
  return worldId === 1 ? 0 : [1, 2, 0][(worldId - 2) % 3];
}

const SECRET_THEMES = ['cave', 'crystal', 'cave'];

// 통나무 두 개(입구·출구)를 놓을 평평하고 빈 땅 찾기
// 땅 위 tx 칸에 2칸 높이 통나무를 세워도 길을 막지 않는지 본다.
// relax 0: 엄격 / 1: 동전·적은 치우고 놓기 / 2: 머리 위 여유를 3칸으로 완화
function logSpotY(level, tx, avoidTx, relax) {
  const near = (arr, r) => arr.some((o) => Math.abs(o.x / TILE - tx) < r);
  const y = groundTopAt(level, tx);
  if (y === null) return null;
  for (let k = -1; k <= 2; k++) {
    if (groundTopAt(level, tx + k) !== y) return null;
    const rows = k === -1 || k === 2 ? 3 : relax >= 2 ? 3 : 4; // 통나무 위에 설 자리, 양옆은 다가갈 자리
    if (!columnIsOpen(level, tx + k, y, rows)) return null;
  }
  // 구덩이 바로 앞은 점프 도움닫기 자리라 피한다
  if (groundTopAt(level, tx - 2) === null || groundTopAt(level, tx + 3) === null) return null;
  if (avoidTx.some((a) => Math.abs(a - tx) < 4)) return null;
  if (level.chompers.some((p) => Math.abs(p.logX / TILE - tx) < 5)) return null;
  if (near(level.planks, 3) || near(level.cannons, 4)) return null;
  // 스프링·움직이는 발판으로 뛰어오르는 도움닫기 구간은 비워 둔다
  if (level.springs.some((o) => tx + 2 >= o.x / TILE - 7 && tx - 1 <= o.x / TILE + 3)) return null;
  if (level.firebars.some((f) => Math.abs(f.x / TILE - tx) < 5)) return null;
  if (near(level.starCoins, 2)) return null;
  if (level.movingPlatforms.some((m) => tx + 2 >= m.minX / TILE - 7 && tx - 1 <= (m.maxX + m.w) / TILE + 3)) return null;
  if (relax === 0) {
    if (near(level.enemies, 2)) return null;
    if (level.coins.some((c) => c.x >= (tx - 1) * TILE && c.x < (tx + 3) * TILE && c.y > y - 5 * TILE)) return null;
  }
  return y;
}

// 자동 배치로는 길을 막기 쉬운 하늘길 월드는 손으로 정한 자리 [입구, 출구]
const SECRET_LOG_FIXED = { 3: [4, 56] };

function addSecretLogs(level, worldId) {
  const isLog = (b) => b.type === 'log';
  if (worldId === 1) { // 월드 1은 원래 레벨에 입구(24)·출구(58)가 있다
    const exit = level.blocks.find((b) => isLog(b) && !b.warpTarget && b.x === 58 * TILE);
    level.secretExit = exit ? { x: exit.x } : null;
    return;
  }
  const endTx = Math.floor((level.goal ? level.goal.x : level.lever ? level.lever.x : 88 * TILE) / TILE);
  const avoid = level.blocks.filter(isLog).map((b) => b.x / TILE);
  if (level.checkpoint) avoid.push(level.checkpoint.x / TILE);
  // 입구는 앞쪽 1/4 즈음, 출구는 입구보다 9칸 이상 앞(6할 즈음). 자리가 없으면 규칙을 조금씩 완화
  let pick = null;
  const fixed = SECRET_LOG_FIXED[worldId];
  if (fixed) pick = { entry: { tx: fixed[0], y: groundTopAt(level, fixed[0]) }, exit: { tx: fixed[1], y: groundTopAt(level, fixed[1]) } };
  for (let relax = 0; relax <= 2 && !pick; relax++) {
    const spots = [];
    for (let tx = 6; tx <= endTx - 12; tx++) {
      const y = logSpotY(level, tx, avoid, relax);
      if (y !== null) spots.push({ tx, y });
    }
    const entryTarget = endTx * 0.28;
    const entries = spots.filter((s) => s.tx <= endTx * 0.55).sort((p, q) => Math.abs(p.tx - entryTarget) - Math.abs(q.tx - entryTarget));
    for (const entry of entries) {
      const exitTarget = Math.max(entry.tx + 12, endTx * 0.6);
      const exits = spots.filter((s) => s.tx > entry.tx + 8).sort((p, q) => Math.abs(p.tx - exitTarget) - Math.abs(q.tx - exitTarget));
      if (exits.length) { pick = { entry, exit: exits[0] }; break; }
    }
  }
  if (!pick) return;
  const mk = (spot, warp) => ({ x: spot.tx * TILE, y: spot.y - 2 * TILE, w: 2 * TILE, h: 2 * TILE, type: 'log', warpTarget: warp, warpReturnX: 0, warpReturnY: 0 });
  for (const spot of [pick.entry, pick.exit]) {
    // 통나무에 겹치는 동전은 통나무 위로 올리고, 바로 옆 적은 비켜 준다
    const x0 = (spot.tx - 1) * TILE;
    const x1 = (spot.tx + 3) * TILE;
    level.coins = level.coins.filter((c) => !(c.x >= x0 && c.x < x1 && c.y > spot.y - 5 * TILE));
    level.enemies = level.enemies.filter((e) => Math.abs(e.x / TILE - spot.tx) >= 2);
  }
  level.blocks.push(mk(pick.entry, 'sublevel'));
  level.blocks.push(mk(pick.exit, null));
  level.secretExit = { x: pick.exit.tx * TILE };
}

// 무적 별 상자를 난이도 목표 개수만큼 고르게 채운다
function addStarBoxes(level) {
  const starBoxes = () => level.blocks.filter((b) => b.type === 'box' && b.content === 'star');
  const endTx = Math.floor((level.goal ? level.goal.x : level.lever ? level.lever.x : 88 * TILE) / TILE);
  for (const f of [0.14, 0.4, 0.62, 0.84, 0.28, 0.72]) {
    if (starBoxes().length >= DIFF.starBoxes) break;
    const target = Math.round(endTx * f);
    if (starBoxes().some((b) => Math.abs(b.x / TILE - target) < 10)) continue;
    for (let d = 0; d <= 18; d++) {
      const tx = target + (d % 2 ? -Math.ceil(d / 2) : Math.ceil(d / 2));
      const y = groundTopAt(level, tx);
      if (y === null || tx < 4 || tx > endTx - 6) continue;
      if (groundTopAt(level, tx - 1) !== y || groundTopAt(level, tx + 1) !== y) continue;
      if (!columnIsOpen(level, tx, y, 6) || !columnIsOpen(level, tx - 1, y, 6) || !columnIsOpen(level, tx + 1, y, 6)) continue;
      const by = y - 4 * TILE;
      if (level.coins.some((c) => Math.abs(c.x - tx * TILE) < TILE && Math.abs(c.y - by) < TILE * 1.5)) continue;
      if (level.starCoins.some((c) => Math.abs(c.x - tx * TILE) < TILE * 1.5 && Math.abs(c.y - by) < TILE * 2)) continue;
      if (level.checkpoints && level.checkpoints.some((c) => Math.abs(c.x - tx * TILE) < TILE * 2)) continue;
      if (level.springs.some((o) => Math.abs(o.x - tx * TILE) < TILE * 2.5)) continue; // 스프링 위를 막지 않게
      if (level.blocks.some((o) => (o.type === 'log' || o.type === 'plank' || o.type === 'cannon') && o.x < (tx + 2) * TILE && o.x + o.w > (tx - 1) * TILE)) continue;
      level.blocks.push({ x: tx * TILE, y: by, w: TILE, h: TILE, type: 'box', content: 'star', hit: false, bumpY: 0 });
      break;
    }
  }
  // 빈 땅이 모자라면 동전 상자를 별 상자로 바꾼다 (서로 떨어진 것부터)
  const coinBoxes = level.blocks.filter((b) => b.type === 'box' && b.content === 'coin');
  for (const b of coinBoxes) {
    if (starBoxes().length >= DIFF.starBoxes) break;
    if (starBoxes().some((sb) => Math.abs(sb.x - b.x) < 8 * TILE)) continue;
    b.content = 'star';
  }
  for (const b of coinBoxes) {
    if (starBoxes().length >= DIFF.starBoxes) break;
    if (b.content === 'coin') b.content = 'star';
  }
  // 그래도 모자라면 다른 별과 멀리 떨어진 불꽃 상자를 별 상자로 바꾼다
  for (const b of level.blocks.filter((o) => o.type === 'box' && o.content === 'flame')) {
    if (starBoxes().length >= DIFF.starBoxes) break;
    if (!starBoxes().some((sb) => Math.abs(sb.x - b.x) < 8 * TILE)) b.content = 'star';
  }
}

function buildWorldLevel(worldId, isSubLevel = false) {
  const level = buildWorldLevelRaw(worldId, isSubLevel);
  level.theme = isSubLevel ? SECRET_THEMES[secretVariant(worldId)] : (WORLD_THEME[worldId] || 'grass');
  level.widthTiles = isSubLevel ? 34 : 95;
  level.signs = [];

  // 0) 비밀 보물방 입구·출구 통나무
  if (!isSubLevel) addSecretLogs(level, worldId);
  if (isSubLevel) {
    const main = buildWorldLevel(worldId, false);
    const exitLog = level.blocks.find((b) => b.type === 'log' && b.warpTarget === 'main');
    if (exitLog && main.secretExit) exitLog.warpReturnX = main.secretExit.x;
  }

  // 0.4) 상자 바로 아래 설 곳과의 틈이 큰 DK 키(66px)보다 좁으면 상자를 한 칸 올린다
  //      (작은 DK만 칠 수 있는 상자 방지)
  const standTops = level.blocks.filter((b) => b.type !== 'hidden');
  for (const bx of level.blocks.filter((b) => b.type === 'box')) {
    const below = standTops.filter((o) => o !== bx && o.x < bx.x + bx.w && o.x + o.w > bx.x && o.y >= bx.y + bx.h);
    if (!below.length) continue;
    const top = Math.min(...below.map((o) => o.y));
    const gap = top - (bx.y + bx.h);
    if (gap > 0 && gap < 70) {
      const ny = bx.y - TILE;
      const blocked = level.blocks.some((o) => o !== bx && o.x < bx.x + bx.w && o.x + o.w > bx.x && o.y < ny + TILE && o.y + o.h > ny);
      if (!blocked && ny >= TILE) bx.y = ny;
    }
  }

  // 0.5) 블록 안에 묻힌 동전은 빈칸이 나올 때까지 위로 올린다 (먹을 수 없는 동전 방지)
  const solidHit = (c) => level.blocks.some((b) => b.type !== 'hidden' && c.x < b.x + b.w && c.x + c.w > b.x && c.y < b.y + b.h && c.y + c.h > b.y);
  for (const c of level.coins) {
    for (let k = 0; k < 6 && solidHit(c); k++) c.y -= TILE;
  }

  // 1) 체크포인트: 쉬움일수록 촘촘하게
  const cps = [];
  if (level.checkpoint) cps.push(level.checkpoint);
  if (!isSubLevel) {
    const endTx = Math.floor((level.goal ? level.goal.x : (level.lever ? level.lever.x : 88 * TILE)) / TILE);
    const fractions = DIFF.checkpoints >= 3 ? [0.24, 0.74] : DIFF.checkpoints === 2 ? [0.74] : [];
    for (const f of fractions) {
      const spot = findCheckpointSpot(level, Math.round(endTx * f), cps);
      if (spot) cps.push(spot);
    }
  }
  cps.sort((a, b) => a.x - b.x);
  level.checkpoints = cps;

  // 1.5) 무적 별 상자
  if (!isSubLevel) addStarBoxes(level);

  // 2) 적: 수를 줄이고 느리게
  let enemies = level.enemies;
  if (DIFF.enemyThin > 0) enemies = enemies.filter((e, i) => i % DIFF.enemyThin !== DIFF.enemyThin - 1);
  for (const e of enemies) {
    if (DIFF.gentleEnemies && e.type === 'hedgehog' && worldId <= 2) e.type = 'slime';
    e.vx *= DIFF.enemySpeed;
    e.baseSpeed = Math.abs(e.vx);
  }
  level.enemies = enemies;

  // 3) 장치 속도
  for (const mp of level.movingPlatforms) { mp.vx *= DIFF.platformSpeed; mp.vy *= DIFF.platformSpeed; }
  for (const fb of level.firebars) fb.speed *= DIFF.firebarSpeed;
  for (const c of level.cannons) c.shootTimer = Math.round(DIFF.cannonEvery * 0.8);
  if (level.boss) {
    level.boss.hp = DIFF.bossHp;
    level.boss.maxHp = DIFF.bossHp;
    level.boss.vx *= DIFF.bossSpeed;
    level.boss.fireTimer = DIFF.bossFireEvery;
  }

  // 4) 첫 월드의 그림 안내판 (글을 몰라도 알 수 있게)
  if (worldId === 1 && !isSubLevel) {
    level.signs.push({ x: 4.2 * TILE, y: 13 * TILE, kind: 'move' });
    level.signs.push({ x: 6.4 * TILE, y: 13 * TILE, kind: 'jump' });
    level.signs.push({ x: 14.2 * TILE, y: 13 * TILE, kind: 'stomp' });
    level.signs.push({ x: 22.4 * TILE, y: 13 * TILE, kind: 'down' });
  }
  return level;
}
