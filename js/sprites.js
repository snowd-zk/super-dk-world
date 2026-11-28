/*************************************************************************
 * SUPER DK WORLD v3 — 16비트 스타일 오리지널 픽셀아트
 * 모든 그림은 문자 한 칸 = 1픽셀로 직접 찍은 뒤 3배 확대해 그립니다.
 * (이미지 파일이 없어 오프라인·단일 폴더로 바로 실행됩니다)
 *************************************************************************/

const PX = 3; // 원본 1픽셀 -> 화면 3픽셀 (16px 타일 = 48px)

const PAL = {
  k: '#1a1c2c', w: '#ffffff', W: '#dfe6f0', a: '#94a3b8', A: '#566c86', Z: '#333c57',
  s: '#ffd0a0', S: '#e8a070', r: '#ef4444', R: '#b91c1c', o: '#fb923c', O: '#c2570c',
  y: '#fde047', Y: '#eab308', n: '#a16207', g: '#86efac', G: '#22a447', d: '#15703a',
  c: '#7dd3fc', b: '#3b82f6', B: '#1e40af', p: '#c4a0ff', P: '#9a5cf0', q: '#5b2bb6',
  i: '#f9a8d4', I: '#ec4899', t: '#e0b07a', T: '#b07a42', u: '#74471f', U: '#45260f'
};

// 월드 테마별 타일 색 (1~3 풀/윗면, 4~6 흙, 7~9 벽돌)
const THEME_SLOTS = {
  grass:   ['#a3f07a', '#4cc94f', '#1f8f3a', '#d9975a', '#b56f3a', '#8a4f25', '#f2a65a', '#d9772b', '#7a3b10'],
  cave:    ['#7ee8dc', '#2bb5ad', '#167a78', '#6f7fa8', '#4a5680', '#333c5e', '#7c8fc0', '#55669a', '#2a3257'],
  sky:     ['#ffffff', '#dff3ff', '#a9d4f5', '#f5fbff', '#cfe6f7', '#a4c8e6', '#ffd87a', '#f2b23e', '#a8691a'],
  castle:  ['#c9c2d6', '#8f879e', '#5d5670', '#7a6f8a', '#5b5169', '#40384d', '#a39ab5', '#766c8a', '#3a3247'],
  desert:  ['#fff0b0', '#f5d77a', '#d9a94a', '#f0c878', '#d9a550', '#b98232', '#f2c078', '#d99a48', '#8a5a1e'],
  ice:     ['#ffffff', '#d8f1ff', '#9ccdf0', '#b9def7', '#8fc1ea', '#6a9fd0', '#c4e4fa', '#8dbfe6', '#3f6fa3'],
  forest:  ['#8fdc5a', '#3da33a', '#1c6b2a', '#a9744a', '#855430', '#5f3a1f', '#c08a55', '#9a6535', '#553213'],
  sunset:  ['#ffc078', '#f08a3c', '#b8501e', '#c96a4a', '#a54a32', '#7a3020', '#e58a5a', '#c0603a', '#6a2a18'],
  crystal: ['#f0a8ff', '#c060e8', '#7a2fb0', '#8a5cc0', '#6a3f9e', '#4a2a78', '#a87ae0', '#7e52be', '#3a1f66'],
  rainbow: ['#ffffff', '#ffd6ec', '#ff9ccb', '#fff5fb', '#fbdcee', '#f0b6d6', '#ffb3d9', '#f77fb8', '#a8457a']
};

const WORLD_THEME = { 1: 'grass', 2: 'cave', 3: 'sky', 4: 'castle', 5: 'desert', 6: 'ice', 7: 'forest', 8: 'sunset', 9: 'crystal', 10: 'rainbow' };

// ---------------------------------------------------------------- 주인공 DK
// 초록 공룡 후드를 쓴 아이. 머리(10줄) + 몸통을 조합해 프레임을 만든다.
const DK_HEAD = [
  '......kkkkkk....',
  '....kkGGGGGGkk..',
  '.okkGggGGGGGGGk.',
  'ookGGgGGGGGGGGk.',
  '.okGGGGGkkkkkkk.',
  'ookGGGGkssssssk.',
  '.okGGGGksZssZsk.',
  'ookGGGdksZssZsk.',
  '.okdGGdkSsssisk.',
  '..kkdddkkSssskk.'
];

const DK_SMALL_BODY = {
  idle: [
    '....kkrrrrrrk...',
    '...ksRrrrrrrsk..',
    '...kkBbbbbbbkk..',
    '....kBbbkkbbk...',
    '...kuuuk.kuuuk..',
    '...kkkkk.kkkkk..'
  ],
  walkA: [
    '....kkrrrrrrk...',
    '..ksRrrrrrrrrsk.',
    '...kkBbbbbbbkk..',
    '...kBbbkkkbbbk..',
    '..kuuuk...kuuuk.',
    '..kkkkk...kkkkk.'
  ],
  walkB: [
    '....kkrrrrrrk...',
    '....kRrrrrrsk...',
    '....kBbbbbbbk...',
    '.....kBbbbbk....',
    '.....kuuuuuk....',
    '.....kkkkkkk....'
  ],
  jump: [
    '.ksk.krrrrrrksk.',
    '..kkkRrrrrrrkk..',
    '....kBbbbbbbk...',
    '...kBbbkkkbbbkk.',
    '..kuuuk....kuuuk',
    '..kkkk......kkkk'
  ]
};

const DK_BIG_TOP = [
  '....kkrrrrrrkk..',
  '..kkkRrrrrrrrrk.',
  '.kyYkRrrrrrrrsk.',
  'kyyYksrrrrrrksk.',
  'kyyYkkrrrrrrkkk.',
  'kyyYYknnnnnnk...',
  '.kyYYkBbbbbbk...',
  '.kkyYkBbbbbbk...'
];

const DK_BIG_LEGS = {
  idle: [
    '...kkkBbbkbbk...',
    '....kBbbkkbbk...',
    '....kBbk.kbbk...',
    '...kuuuk.kuuuk..',
    '...kuuuk.kuuuk..',
    '...kkkkk.kkkkk..'
  ],
  walkA: [
    '...kkBbbkkbbbk..',
    '..kBbbk..kbbbk..',
    '.kBbbk....kbbbk.',
    '.kuuuk....kuuuk.',
    'kuuuk......kuuuk',
    'kkkkk......kkkkk'
  ],
  walkB: [
    '....kBbbbbbbk...',
    '....kBbbbbbbk...',
    '.....kBbbbbk....',
    '.....kuuuuuk....',
    '....kuuuuuuuk...',
    '....kkkkkkkkk...'
  ],
  jump: [
    '...kkBbbkkbbbkk.',
    '..kBbbk..kbbbuuk',
    '.kuubk....kkuuuk',
    '.kuuk.......kkk.',
    '.kkk............',
    '................'
  ]
};

// 불꽃 DK: 후드가 불꽃색, 옷이 흰색으로 바뀐다
const DK_FIRE_PAL = { G: '#fb923c', g: '#fde047', d: '#c2570c', o: '#ef4444', r: '#ffffff', R: '#dfe6f0', y: '#ef4444', Y: '#b91c1c' };

// ---------------------------------------------------------------- 스프라이트 원본
const SPR = {
  // 말랑이 (밟으면 납작)
  slime: [
    '................',
    '................',
    '................',
    '.....kkkkkk.....',
    '...kkppppppkk...',
    '..kpwwpppppppk..',
    '.kpwpppppppppPk.',
    '.kpkkpppppkkpPk.',
    'kppwkpppppwkppPk',
    'kppwkpppppwkppPk',
    'kpppppppppppppPk',
    'kppppkkkkkkpppPk',
    'kPpppppppppppPPk',
    'kPPPPPPPPPPPPPqk',
    '.kkkkkkkkkkkkkk.',
    '................'
  ],
  // 데굴 달팽이 (왼쪽을 봄)
  snail: [
    '................',
    '..........kkkk..',
    '........kkcccckk',
    '.kk.kk.kccbbbbck',
    'kwwkwwkcbbccccbk',
    'kwZkwZkcbcbbbcbk',
    '.kk.kkkcbcbcbcbk',
    '.kykkykcbcbbbcbk',
    '.kyyyykBbccccbBk',
    'kyyyyyykBbbbbBkk',
    'kyyyyyyykBBBBkyk',
    'kyyyyyyyykkkkyyk',
    'kYyyyyyyyyyyyyYk',
    '.kYYYYYYYYYYYYk.',
    '..kkkkkkkkkkkk..',
    '................'
  ],
  shell: [
    '................',
    '................',
    '................',
    '.....kkkkkk.....',
    '...kkcccccckk...',
    '..kccbbbbbbcck..',
    '.kcbbccccccbbck.',
    '.kcbcbbbbbbcbck.',
    'kcbcbbccccbbcbck',
    'kcbcbcbbbbcbcbck',
    'kcbcbcbccbcbcbck',
    'kBbcbbbbbbbbcbBk',
    'kBBbccccccccbBBk',
    '.kBBBBBBBBBBBBk.',
    '..kkkkkkkkkkkk..',
    '................'
  ],
  wing: [
    '..kkk...',
    '.kwwwk..',
    'kwwwwwk.',
    'kwWwWwwk',
    '.kwWwwk.',
    '..kkkk..'
  ],
  // 따끔 고슴도치 (밟을 수 없음)
  hedgehog: [
    '................',
    '................',
    '.....k..k..k....',
    '....kWkkWkkWk.k.',
    '...kkakkakkakkWk',
    '..kuuauuauuauuak',
    '.kuuuuuuuuuuuuuk',
    '.kuTuuTuuTuuTuuk',
    'kkkkuuuuuuuuuuuk',
    'ktttkkuuuuuuuuuk',
    'kwZttkuuuuuuuuuk',
    'kttttkuuuuuuuuUk',
    'kZtttttkuuuuuUUk',
    '.kkttttkkkkkkkk.',
    '..kkkkk.kk..kk..',
    '................'
  ],
  // 덥석풀 (통나무에서 올라옴)
  chomperOpen: [
    '..kk........kk..',
    '.kPPk......kPPk.',
    'kPpPPk....kPPpPk',
    'kPpPPPk..kPPPpPk',
    'kPPPPywkkwyPPPPk',
    'kPPPPPywwyPPPPPk',
    'kPPPPPPyyPPPPPPk',
    '.kPPpPPPPPPpPPk.',
    '.kqPPPPPPPPPPqk.',
    '..kqqPPPPPPqqk..',
    '...kkqqqqqqkk...',
    '.....kGGGGk.....',
    '..kkkkGddGkkkk..',
    '.kGGGkGddGkGGGk.',
    '..kkkkGddGkkkk..',
    '.....kGddGk.....'
  ],
  chomperClosed: [
    '................',
    '......kkkk......',
    '....kkPPPPkk....',
    '...kPpPPPPPPk...',
    '..kPpPPPPPPPPk..',
    '.kPPPPPPPPPPPPk.',
    '.kyyyyyyyyyyyyk.',
    '.kPPPPPPPPPPPPk.',
    '.kqPPPPPPPPPPqk.',
    '..kqqPPPPPPqqk..',
    '...kkqqqqqqkk...',
    '.....kGGGGk.....',
    '..kkkkGddGkkkk..',
    '.kGGGkGddGkGGGk.',
    '..kkkkGddGkkkk..',
    '.....kGddGk.....'
  ],
  // 대왕 도토리 (대포에서 발사, 왼쪽을 봄)
  acorn: [
    '....kkkkkkkkk...',
    '..kkttttttkuukk.',
    '.ktttttttttkuuUk',
    'kttkktttkktkuuUk',
    'ktttwZttwZtkuUUk',
    'kTtttttttttkuuUk',
    'kTTtttkkkttkuUUk',
    '.kTTTttttttkuuUk',
    '..kkTTTTTTkuukk.',
    '....kkkkkkkkk...'
  ],
  cannonTop: [
    '..kkkkkkkkkkkk..',
    '.kAAAAAAAAAAAAk.',
    'kAaaaaaaaaaaaaAk',
    'kAaWaaaaaaaaaZAk',
    'kkkkkAaaaaZkkkkk',
    'kZZZkAaaaaZkZZZk',
    'kZkZkAaWaaZkZkZk',
    'kZkZkAaaaaZkZkZk',
    'kZZZkAaaaaZkZZZk',
    'kkkkkAaaaaZkkkkk',
    'kAaaaaaaaaaaaZAk',
    'kAZZZZZZZZZZZZAk',
    '.kkkkkkkkkkkkkk.',
    '...kuTTTTTTuk...',
    '...kuTtTTtTuk...',
    '...kuTTTTTTuk...'
  ],
  cannonBase: [
    '...kuTTTTTTuk...',
    '...kuTtTTtTuk...',
    '...kuTTTTTTuk...',
    '...kuTTTTTTuk...',
    '...kuTtTTtTuk...',
    '...kuTTTTTTuk...',
    '...kuTTTTTTuk...',
    '...kuTtTTtTuk...',
    '...kuTTTTTTuk...',
    '...kuTTTTTTuk...',
    '..kkuTTTTTTukk..',
    '.kAAAAAAAAAAAAk.',
    'kAaaaaaaaaaaaZAk',
    'kAaaaaaaaaaaaZAk',
    'kAZZZZZZZZZZZZAk',
    'kkkkkkkkkkkkkkkk'
  ],
  // 심술 용 "부글이" (28 x 32, 왼쪽을 봄)
  boss: [
    '......ko........ko..........',
    '.....kook......kook.........',
    '.....kooYkkkkkkkoYk....k....',
    '....kkkkPPPPPPPPkkk...kok...',
    '...kPPPPPpPPPPPPPPPk..kook..',
    '..kPPPpppPPPPPPPPPPPkkoook..',
    '.kPPPPPPPPkkkPPPPPPPPkkook..',
    '.kPPPPPPPkwwwkPPPPPPPPkok...',
    'kPPPPPPPPkwZZkPPPPPPPPPkk...',
    'kPkPPkPPPkwZZkPPPPPPPPPPk...',
    'kPPPPPPPPPkkkPPPPPPPPPPPkok.',
    'kPPPPPPPPPPPPPPPPPPPPPPPkook',
    '.kkkkkkkkkPPPPPPPPPPPPPPkok.',
    '.kwrwrwrwkqPPPPPPPPPPPPPPk..',
    '..kkkkkkkqqPPPPPPPPPPPPPPkk.',
    '....kqqqqqPPPPPPPPPPPPPPPkok',
    '...kkyyyyyyPPPPPPPPPPPPPPkok',
    '..kPkyyyyyyyPPPkkPPPPPPPPPk.',
    '.kPPkyyyyyyyyPkPPkPPPPPPPPk.',
    '.kPPkYyyyyyyykPPPPkPPPPPPPkk',
    '..kkkyyyyyyyykPPPPkPPPPPPPPk',
    '....kYyyyyyyyykkkkPPPPPPPPPk',
    '....kyyyyyyyyyyPPPPPPPPPPPPk',
    '....kYyyyyyyyyyPPPPPPPPPPqqk',
    '....kyyyyyyyyyyPPPPPPPPqqqk.',
    '....kYYyyyyyyyPPPPPPPqqqkk..',
    '.....kYYYYYYYPPPPPPqqqkk....',
    '....kkPPPkkkkkkPPPPPkk......',
    '...kPPPPPk....kPPPPPPk......',
    '..kwPwPPPk...kwPwPPPPk......',
    '..kkkkkkkk...kkkkkkkkk......',
    '............................'
  ],
  bossFire: [
    '....kkkkkk..',
    '..kkoooooyk.',
    '.kooyyyyywyk',
    'koyywwwwwwyk',
    '.kooyyyyywyk',
    '..kkoooooyk.',
    '....kkkkkk..'
  ],
  // 다리 스위치 (빨간 버튼)
  button: [
    '................',
    '................',
    '....kkkkkkkk....',
    '..kkrrrrrrrrkk..',
    '.krrwwrrrrrrrrk.',
    '.krwrrrrrrrrrRk.',
    'krrrrrrrrrrrrRRk',
    'krrrrrrrrrrrrRRk',
    'kRrrrrrrrrrrRRRk',
    'kkRRRRRRRRRRRRkk',
    'kakkkkkkkkkkkkAk',
    'kaaaaaaaaaaaaaAk',
    'kaWaaaaaaaaaaZAk',
    'kaaaaaaaaaaaaZAk',
    'kAZZZZZZZZZZZZAk',
    'kkkkkkkkkkkkkkkk'
  ],
  buttonDown: [
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '..kkkkkkkkkkkk..',
    'kkRRRRRRRRRRRRkk',
    'kakkkkkkkkkkkkAk',
    'kaaaaaaaaaaaaaAk',
    'kaWaaaaaaaaaaZAk',
    'kaaaaaaaaaaaaZAk',
    'kAZZZZZZZZZZZZAk',
    'kkkkkkkkkkkkkkkk'
  ],
  // ---------------- 아이템
  apple: [
    '......kk....',
    '.....kGGk...',
    '..kkkuGkkk..',
    '.krrrurrrrk.',
    'krwwrrrrrrRk',
    'krwrrrrrrrRk',
    'krrrrrrrrrRk',
    'krrrrrrrrRRk',
    'kRrrrrrrrRRk',
    '.kRrrrrrRRk.',
    '..kRRkkRRk..',
    '...kk..kk...'
  ],
  flame: [
    '......k.....',
    '.....kok....',
    '.....kook...',
    '....kooook..',
    '..k.koyyook.',
    '.kokooyyyok.',
    '.kooyyyyyook',
    'kooyywwyyook',
    'kooywwwwyook',
    'kOoyywwyyoOk',
    '.kOooyyooOk.',
    '..kkkkkkkk..'
  ],
  star: [
    '.....kk.....',
    '....kyyk....',
    '....kyyk....',
    'kkkkyyyykkkk',
    'kywyyyyyyyYk',
    '.kyywyyyyYk.',
    '..kyyyyyYk..',
    '..kyyyyyYk..',
    '.kyyyYYyyYk.',
    '.kyyYkkYyYk.',
    'kyYkk..kkYYk',
    'kkk......kkk'
  ],
  heart: [
    '............',
    '..kk....kk..',
    '.krrk..krrk.',
    'krwrrkkrrrRk',
    'krwrrrrrrrRk',
    'krrrrrrrrrRk',
    'kRrrrrrrrRRk',
    '.kRrrrrrRRk.',
    '..kRrrrRRk..',
    '...kRrRRk...',
    '....kRRk....',
    '.....kk.....'
  ],
  coin: [
    '...kkkk...',
    '.kkyyyykk.',
    '.kywyyyYk.',
    'kywyYYyyYk',
    'kyyyYnyyYk',
    'kyyyYnyyYk',
    'kyyyYnyyYk',
    '.kyyyyyYk.',
    '.kkYYYYkk.',
    '...kkkk...'
  ],
  medal: [
    '....kkkkkk....',
    '..kkyyyyyykk..',
    '.kyywyyyyyyYk.',
    '.kywyyyyyyyYk.',
    'kyyyyynnyyyyYk',
    'kyyyyynnyyyyYk',
    'kyynnnnnnnnyYk',
    'kyyynnnnnnyyYk',
    'kyyyynnnnyyyYk',
    'kyyynnyynnyyYk',
    '.kyynyyyynyYk.',
    '.kYyyyyyyyYYk.',
    '..kkYYYYYYkk..',
    '....kkkkkk....'
  ],
  fireball: [
    '.kkkk.',
    'koyyok',
    'kyywyk',
    'kyyyyk',
    'koyyok',
    '.kkkk.'
  ],
  // ---------------- 타일 (숫자는 테마 색 슬롯)
  groundTop: [
    '1111111111111111',
    '2122212221222122',
    '2222222222222222',
    '2232223222322232',
    '3323332333233323',
    '5335535335535335',
    '5555555555555555',
    '5545555555655555',
    '5555556555554555',
    '5655555545555555',
    '5555455555555655',
    '5555555556555555',
    '5455565555545555',
    '5555555555555565',
    '5556555455655555',
    '5555555555555555'
  ],
  ground: [
    '5555555555555555',
    '5545555565555555',
    '5555655555554555',
    '5555555455555556',
    '6555555555655555',
    '5554555555555455',
    '5555556555545555',
    '5655555555555555',
    '5555545556555565',
    '5555555555555555',
    '5456555555545555',
    '5555555655555555',
    '5555455555556555',
    '5565555545555555',
    '5555555555565545',
    '5555655555555555'
  ],
  brick: [
    '9999999999999999',
    '7777777977777779',
    '7888888978888889',
    '7888888978888889',
    '7888888978888889',
    '7888888978888889',
    '7888888978888889',
    '9999999999999999',
    '7779777777797777',
    '8889788888897888',
    '8889788888897888',
    '8889788888897888',
    '8889788888897888',
    '8889788888897888',
    '8889788888897888',
    '9999999999999999'
  ],
  hard: [
    'kkkkkkkkkkkkkkkk',
    'kWWWWWWWWWWWWWAk',
    'kWaaaaaaaaaaaaAk',
    'kWaaaaaaaaaaaaAk',
    'kWaaAaaaaaaWaaAk',
    'kWaaaaaaaaaaaaAk',
    'kWaaaaaaaaaaaaAk',
    'kWaaaaaaAaaaaaAk',
    'kWaaaaaaaaaaaaAk',
    'kWaaaaaaaaaaaaAk',
    'kWaaWaaaaaaaaaAk',
    'kWaaaaaaaaaAaaAk',
    'kWaaaaaaaaaaaaAk',
    'kWaaaaaaaaaaaaAk',
    'kAAAAAAAAAAAAAAk',
    'kkkkkkkkkkkkkkkk'
  ],
  box: [
    'kkkkkkkkkkkkkkkk',
    'kyyyyyyyyyyyyyYk',
    'kywYYYYYYYYYYwnk',
    'kyYYYYYwwYYYYYnk',
    'kyYYYYYwwYYYYYnk',
    'kyYYYYwwwwYYYYnk',
    'kyYwwwwwwwwwwYnk',
    'kyYYwwwwwwwwYYnk',
    'kyYYYwwwwwwYYYnk',
    'kyYYYwwwwwwYYYnk',
    'kyYYwwwYYwwwYYnk',
    'kyYYwwYYYYwwYYnk',
    'kyYYYYYYYYYYYYnk',
    'kywYYYYYYYYYYwnk',
    'kYnnnnnnnnnnnnnk',
    'kkkkkkkkkkkkkkkk'
  ],
  plank: [
    'kkkkkkkkkkkkkkkk',
    'kttttttttttttttk',
    'ktTTTTTTTTTTTTuk',
    'ktTTTuTTTTTTTTuk',
    'ktTTTTuTTTTuTTuk',
    'ktTTTTuTTTuTTTuk',
    'kTuuuuuuuuuuuuuk',
    'kkkkkkkkkkkkkkkk',
    'kttttttttttttttk',
    'ktTTTTTTTTTTTTuk',
    'ktTTTTTTuTTTTTuk',
    'ktTuTTTTTuTTTTuk',
    'ktTTuTTTTTTTTTuk',
    'ktTTTTTTTTTTTTuk',
    'kTuuuuuuuuuuuuuk',
    'kkkkkkkkkkkkkkkk'
  ],
  bridge: [
    'kkkkkkkkkkkkkkkk',
    'ttttttktttttttkt',
    'TTTTTTkTTTTTTTkT',
    'TTTTTTkTTTTTTTkT',
    'uuuuuukuuuuuuuku',
    'kkkkkkkkkkkkkkkk',
    '..kUk......kUk..',
    '..kUk......kUk..',
    '...k........k...',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................'
  ],
  spring: [
    'kkkkkkkkkkkkkkkk',
    'krrrrrrrrrrrrrRk',
    'krwwrrrrrrrrrRRk',
    'kkkkkkkkkkkkkkkk',
    '....kaaaaaak....',
    '...kAkkkkkkAk...',
    '....kaaaaaak....',
    '...kAkkkkkkAk...',
    '....kaaaaaak....',
    '...kAkkkkkkAk...',
    '....kaaaaaak....',
    '...kAkkkkkkAk...',
    'kkkkkkkkkkkkkkkk',
    'kAaaaaaaaaaaaZAk',
    'kAZZZZZZZZZZZZAk',
    'kkkkkkkkkkkkkkkk'
  ],
  // ---------------- 장식
  bush: [
    '....kkkk..kkk...',
    '..kk2222kk222k..',
    '.k21222222122k..',
    'k21222222222222k',
    'k22222322222322k',
    'k22322222322223k',
    'k32222322222323k',
    'kkkkkkkkkkkkkkkk'
  ],
  flower: [
    '..kkk...',
    '.kiiik..',
    'kiiyiik.',
    '.kiiik..',
    '..kGk...',
    '.kGGk...',
    '..kGk...',
    '..kGk...'
  ],
  rock: [
    '...kkkkkk...',
    '..kWaaaaAk..',
    '.kWaaaaaaAk.',
    'kWaaaAaaaaAk',
    'kaaaaaaaAAAk',
    'kAAAAAAAAAZk',
    'kkkkkkkkkkkk'
  ],
  crystal: [
    '....kk....',
    '...kcwk...',
    '..kccwck..',
    '..kcbwck..',
    '.kccbccbk.',
    '.kcbbcbbk.',
    '.kcbbcbBk.',
    '.kcbbbbBk.',
    'kkbbbbBBkk',
    'kcbkbBBkbk',
    'kbBkBBkkBk',
    'kkkkkkkkkk'
  ],
  cactus: [
    '....kk....',
    '...kGGk...',
    '...kGgk...',
    '.k.kGGk...',
    'kGkkGGk.k.',
    'kGkkGgkkGk',
    'kGGGGGkkGk',
    '.kkkGGGGGk',
    '...kGgkkk.',
    '...kGGk...',
    '...kGgk...',
    '...kGGk...',
    '...kGGk...',
    '...kkkk...'
  ]
};

// 5x7 픽셀 숫자 폰트 (HUD)
const DIGIT_FONT = {
  0: ['01110', '10001', '10011', '10101', '11001', '10001', '01110'],
  1: ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
  2: ['01110', '10001', '00001', '00010', '00100', '01000', '11111'],
  3: ['11110', '00001', '00001', '01110', '00001', '00001', '11110'],
  4: ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
  5: ['11111', '10000', '11110', '00001', '00001', '10001', '01110'],
  6: ['00110', '01000', '10000', '11110', '10001', '10001', '01110'],
  7: ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
  8: ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
  9: ['01110', '10001', '10001', '01111', '00001', '00010', '01100'],
  x: ['00000', '00000', '10001', '01010', '00100', '01010', '10001'],
  '/': ['00001', '00010', '00010', '00100', '01000', '01000', '10000']
};

// ---------------------------------------------------------------- 빌더
function newCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function makeSprite(rows, palOverride, scale = PX) {
  const w = rows[0].length;
  const h = rows.length;
  const c = newCanvas(w * scale, h * scale);
  const g = c.getContext('2d');
  for (let y = 0; y < h; y++) {
    const row = rows[y];
    for (let x = 0; x < w; x++) {
      const ch = row[x];
      if (!ch || ch === '.') continue;
      const col = (palOverride && palOverride[ch]) || PAL[ch];
      if (!col) continue;
      g.fillStyle = col;
      g.fillRect(x * scale, y * scale, scale, scale);
    }
  }
  return c;
}

function flipSprite(c) {
  if (c._flip) return c._flip;
  const f = newCanvas(c.width, c.height);
  const g = f.getContext('2d');
  g.translate(c.width, 0);
  g.scale(-1, 1);
  g.drawImage(c, 0, 0);
  c._flip = f;
  return f;
}

// 단색 실루엣 (피격 번쩍임 등)
function tintSprite(c, color) {
  const key = '_tint' + color;
  if (c[key]) return c[key];
  const t = newCanvas(c.width, c.height);
  const g = t.getContext('2d');
  g.drawImage(c, 0, 0);
  g.globalCompositeOperation = 'source-atop';
  g.fillStyle = color;
  g.fillRect(0, 0, c.width, c.height);
  c[key] = t;
  return t;
}

function slotPalette(themeKey) {
  const slots = THEME_SLOTS[themeKey] || THEME_SLOTS.grass;
  const p = {};
  slots.forEach((col, i) => { p[String(i + 1)] = col; });
  return p;
}

const GFX = { ready: false, themes: {} };

function buildSprites() {
  const dk = (head, body, pal) => makeSprite(head.concat(body), pal);
  const dkSet = (pal) => ({
    small: {
      idle: dk(DK_HEAD, DK_SMALL_BODY.idle, pal),
      walkA: dk(DK_HEAD, DK_SMALL_BODY.walkA, pal),
      walkB: dk(DK_HEAD, DK_SMALL_BODY.walkB, pal),
      jump: dk(DK_HEAD, DK_SMALL_BODY.jump, pal)
    },
    big: {
      idle: dk(DK_HEAD, DK_BIG_TOP.concat(DK_BIG_LEGS.idle), pal),
      walkA: dk(DK_HEAD, DK_BIG_TOP.concat(DK_BIG_LEGS.walkA), pal),
      walkB: dk(DK_HEAD, DK_BIG_TOP.concat(DK_BIG_LEGS.walkB), pal),
      jump: dk(DK_HEAD, DK_BIG_TOP.concat(DK_BIG_LEGS.jump), pal)
    }
  });
  GFX.dk = dkSet(null);
  GFX.dkFire = dkSet(DK_FIRE_PAL);

  const plain = ['slime', 'snail', 'shell', 'wing', 'hedgehog', 'chomperOpen', 'chomperClosed', 'acorn',
    'cannonTop', 'cannonBase', 'boss', 'bossFire', 'button', 'buttonDown', 'apple', 'flame', 'star', 'heart',
    'coin', 'medal', 'fireball', 'hard', 'box', 'plank', 'bridge', 'spring', 'flower', 'rock', 'crystal', 'cactus'];
  for (const name of plain) GFX[name] = makeSprite(SPR[name]);

  GFX.boxUsed = makeSprite(SPR.box, { y: '#d9b38c', Y: '#b07a42', n: '#74471f', w: '#9a6a3a' });
  GFX.heartEmpty = makeSprite(SPR.heart, { r: '#333c57', R: '#262b44', w: '#566c86' });
  GFX.medalEmpty = makeSprite(SPR.medal, { y: '#566c86', Y: '#333c57', n: '#333c57', w: '#94a3b8' });

  // 동전 회전 프레임 (가로로 눌러서 만든다)
  GFX.coinFrames = [1, 0.6, 0.2, 0.6].map((sx) => {
    const c = newCanvas(GFX.coin.width, GFX.coin.height);
    const g = c.getContext('2d');
    g.imageSmoothingEnabled = false;
    const w = Math.max(PX, Math.round((GFX.coin.width * sx) / PX) * PX);
    g.drawImage(GFX.coin, (GFX.coin.width - w) / 2, 0, w, GFX.coin.height);
    return c;
  });

  GFX.digits = {};
  for (const ch of Object.keys(DIGIT_FONT)) {
    const rows = DIGIT_FONT[ch].map((r) => r.replace(/0/g, '.').replace(/1/g, 'w'));
    GFX.digits[ch] = makeSprite(rows);
    GFX.digits[ch + '_s'] = makeSprite(rows, { w: '#1a1c2c' });
  }
  GFX.ready = true;
}

function themeTiles(themeKey) {
  if (GFX.themes[themeKey]) return GFX.themes[themeKey];
  const pal = slotPalette(themeKey);
  const t = {
    groundTop: makeSprite(SPR.groundTop, pal),
    ground: makeSprite(SPR.ground, pal),
    brick: makeSprite(SPR.brick, pal),
    bush: makeSprite(SPR.bush, pal)
  };
  GFX.themes[themeKey] = t;
  return t;
}

// 스프라이트 줄 길이 검사 (개발용)
function validateSprites() {
  const bad = [];
  const check = (name, rows) => {
    rows.forEach((r, i) => { if (r.length !== rows[0].length) bad.push(`${name} row ${i}: ${r.length} != ${rows[0].length}`); });
  };
  Object.keys(SPR).forEach((n) => check(n, SPR[n]));
  check('DK_HEAD', DK_HEAD);
  check('DK_BIG_TOP', DK_BIG_TOP);
  Object.keys(DK_SMALL_BODY).forEach((n) => check('small.' + n, DK_HEAD.concat(DK_SMALL_BODY[n])));
  Object.keys(DK_BIG_LEGS).forEach((n) => check('big.' + n, DK_HEAD.concat(DK_BIG_TOP, DK_BIG_LEGS[n])));
  return bad;
}

if (typeof module !== 'undefined' && module.exports) module.exports = { validateSprites, SPR, PAL, DK_HEAD, DK_SMALL_BODY, THEME_SLOTS };
