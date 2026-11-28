/*************************************************************************
 * SUPER DK WORLD v3 — 사운드 엔진 (Web Audio 합성, 외부 파일 없음)
 * 배경음악과 효과음은 모두 이 게임을 위해 새로 만든 오리지널입니다.
 *************************************************************************/

const NOTE_INDEX = { C: 0, 'C#': 1, Db: 1, D: 2, 'D#': 3, Eb: 3, E: 4, F: 5, 'F#': 6, Gb: 6, G: 7, 'G#': 8, Ab: 8, A: 9, 'A#': 10, Bb: 10, B: 11 };

function noteFreq(name) {
  if (!name || name === '-') return 0;
  const m = /^([A-G][#b]?)(\d)$/.exec(name);
  if (!m) return 0;
  const semis = NOTE_INDEX[m[1]] + (Number(m[2]) - 4) * 12 - 9; // A4 = 440Hz
  return 440 * Math.pow(2, semis / 12);
}

const seq = (str) => str.replace(/\|/g, ' ').trim().split(/\s+/).map(noteFreq);

// 드럼 패턴: k = 킥, h = 하이햇, s = 스네어, - = 쉼
const BGM_SONGS = {
  meadow: {
    stepMs: 150, lead: 'square', leadVol: 0.05, bassVol: 0.075,
    melody: seq(`E5 - G5 E5 C5 - D5 - | E5 - - C5 A4 - - - | F5 - A5 F5 D5 - E5 - | G5 - - E5 D5 - - -
                 C5 - E5 G5 A5 - G5 - | E5 - D5 C5 D5 - - - | A4 - C5 E5 F5 - E5 - | D5 - C5 B4 C5 - - -`),
    bass: seq(`C3 - G3 - C3 - G3 - | A2 - E3 - A2 - E3 - | F2 - C3 - F2 - C3 - | G2 - D3 - G2 - D3 -
               C3 - G3 - C3 - G3 - | G2 - D3 - G2 - D3 - | F2 - C3 - F2 - C3 - | G2 - D3 - C3 - G2 -`),
    drums: 'k-h-s-h-k-h-s-hh'
  },
  cave: {
    stepMs: 175, lead: 'triangle', leadVol: 0.085, bassVol: 0.07,
    melody: seq(`A4 - - C5 - E5 - - | D5 - - B4 - G4 - - | A4 - - C5 - E5 - A5 | G5 - E5 - D5 - - -
                 F4 - - A4 - C5 - - | E5 - - D5 - B4 - - | C5 - - E5 - D5 - B4 | A4 - - - E4 - A4 -`),
    bass: seq(`A2 - - - E3 - - - | G2 - - - D3 - - - | A2 - - - E3 - - - | E2 - - - B2 - - -
               F2 - - - C3 - - - | E2 - - - B2 - - - | A2 - - - G2 - - - | A2 - - - E2 - - -`),
    drums: 'k---h---k-h-h---'
  },
  sky: {
    stepMs: 135, lead: 'square', leadVol: 0.045, bassVol: 0.07,
    melody: seq(`F5 A5 C6 A5 F5 A5 C6 - | G5 Bb5 D6 Bb5 G5 - - - | A5 C6 F6 C6 A5 - G5 - | F5 - E5 - F5 - - -
                 D5 F5 A5 F5 D5 F5 A5 - | C5 E5 G5 E5 C5 - - - | Bb4 D5 F5 D5 G5 - E5 - | F5 - - - C5 - F5 -`),
    bass: seq(`F2 - C3 - F2 - C3 - | G2 - D3 - G2 - D3 - | F2 - C3 - A2 - C3 - | C3 - G2 - F2 - C3 -
               D3 - A2 - D3 - A2 - | C3 - G2 - C3 - G2 - | Bb2 - F2 - C3 - G2 - | F2 - C3 - F2 - - -`),
    drums: 'k-hhs-h-k-hhs-hh'
  },
  castle: {
    stepMs: 140, lead: 'sawtooth', leadVol: 0.04, bassVol: 0.085,
    melody: seq(`D4 - D4 F4 - D4 A4 - | Ab4 - - F4 - D4 - - | D4 - D4 F4 - D4 C5 - | Bb4 - A4 - F4 - D4 -
                 G4 - G4 Bb4 - G4 D5 - | C5 - - A4 - F4 - - | D5 - C5 - Bb4 - A4 - | D4 - - - A3 - D4 -`),
    bass: seq(`D2 - D2 - D3 - D2 - | D2 - D2 - Ab2 - D2 - | D2 - D2 - D3 - D2 - | Bb1 - Bb1 - A1 - A1 -
               G2 - G2 - G3 - G2 - | F2 - F2 - F3 - F2 - | Bb1 - Bb1 - A1 - A1 - | D2 - D2 - A1 - D2 -`),
    drums: 'k-k-s-hhk-k-s-ss'
  },
  desert: {
    stepMs: 160, lead: 'square', leadVol: 0.045, bassVol: 0.075,
    melody: seq(`D5 - Eb5 F#5 - Eb5 D5 - | C5 - D5 Eb5 - D5 - - | G5 - F#5 Eb5 - D5 Eb5 - | D5 - - - A4 - D5 -
                 A5 - G5 F#5 - Eb5 D5 - | Eb5 - F#5 G5 - F#5 - - | A5 - Bb5 A5 - G5 F#5 - | D5 - - - - - - -`),
    bass: seq(`D3 - A2 - D3 - A2 - | C3 - G2 - C3 - G2 - | Eb3 - Bb2 - Eb3 - Bb2 - | D3 - A2 - D3 - A2 -
               D3 - A2 - D3 - A2 - | Eb3 - Bb2 - Eb3 - Bb2 - | G2 - D3 - A2 - E3 - | D3 - A2 - D2 - - -`),
    drums: 'k--hs-k-k--hs-hh'
  },
  ice: {
    stepMs: 165, lead: 'triangle', leadVol: 0.085, bassVol: 0.06,
    melody: seq(`B5 - D6 - G5 - - B5 | A5 - C6 - E5 - - - | G5 - B5 - D6 - B5 - | A5 - F#5 - G5 - - -
                 E5 - G5 - C6 - - E6 | D6 - B5 - G5 - - - | C6 - A5 - F#5 - A5 - | G5 - - - D5 - G5 -`),
    bass: seq(`G2 - D3 - G3 - D3 - | A2 - E3 - A3 - E3 - | G2 - D3 - B2 - D3 - | D3 - A2 - G2 - D3 -
               C3 - G3 - C3 - G3 - | G2 - D3 - G2 - D3 - | A2 - E3 - D3 - A2 - | G2 - D3 - G2 - - -`),
    drums: 'h---h-h-h---h-hh'
  }
};

// 월드 번호 -> 곡
const WORLD_SONG = { 1: 'meadow', 2: 'cave', 3: 'sky', 4: 'castle', 5: 'desert', 6: 'ice', 7: 'meadow', 8: 'desert', 9: 'cave', 10: 'sky' };
const WORLD_SONG_TEMPO = { 7: 0.9, 8: 1.12, 9: 0.92, 10: 0.9 };

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.enabled = true;
    this.bgmPlaying = false;
    this.bgmWorld = 1;
    this.bgmStep = 0;
    this.bgmTimer = null;
    this.noiseBuffer = null;
  }

  init() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.9;
      if (this.ctx.createDynamicsCompressor) {
        const comp = this.ctx.createDynamicsCompressor();
        this.master.connect(comp);
        comp.connect(this.ctx.destination);
      } else {
        this.master.connect(this.ctx.destination);
      }
      const len = Math.floor(this.ctx.sampleRate * 0.25);
      this.noiseBuffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = this.noiseBuffer.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
  }

  tone(freq, type, duration, startTime = 0, vol = 0.16, slideTo = null) {
    if (!this.enabled || !this.ctx || freq <= 0) return;
    const now = this.ctx.currentTime + startTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  noise(duration, vol = 0.1, startTime = 0, highpass = 0) {
    if (!this.enabled || !this.ctx || !this.noiseBuffer) return;
    const now = this.ctx.currentTime + startTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    if (highpass > 0) {
      const f = this.ctx.createBiquadFilter();
      f.type = 'highpass';
      f.frequency.value = highpass;
      src.connect(f);
      f.connect(gain);
    } else {
      src.connect(gain);
    }
    gain.connect(this.master);
    src.start(now);
    src.stop(now + duration + 0.02);
  }

  arp(notes, type, each, gap, vol) {
    this.init();
    notes.forEach((n, i) => this.tone(n, type, each, i * gap, vol));
  }

  startBGM(worldId = 1) {
    this.stopBGM();
    this.bgmWorld = worldId;
    this.bgmStep = 0;
    this.bgmPlaying = true;
    if (!this.enabled) return;
    this.init();
    this.scheduleBGM();
  }

  scheduleBGM() {
    clearTimeout(this.bgmTimer);
    if (!this.bgmPlaying || !this.enabled) return;
    const song = BGM_SONGS[WORLD_SONG[this.bgmWorld] || 'meadow'];
    const stepMs = song.stepMs / (WORLD_SONG_TEMPO[this.bgmWorld] || 1);
    const idx = this.bgmStep % song.melody.length;
    const dur = (stepMs / 1000) * 0.9;

    if (this.ctx && this.ctx.state === 'running') {
      const lead = song.melody[idx];
      const bass = song.bass[idx % song.bass.length];
      if (lead > 0) {
        this.tone(lead, song.lead, dur * 1.6, 0, song.leadVol);
        this.tone(lead, song.lead, dur, (stepMs / 1000) * 1.5, song.leadVol * 0.28); // 메아리
      }
      if (bass > 0) this.tone(bass, 'triangle', dur * 1.8, 0, song.bassVol);
      const d = song.drums[idx % song.drums.length];
      if (d === 'k') this.tone(120, 'sine', 0.11, 0, 0.16, 45);
      else if (d === 'h') this.noise(0.035, 0.03, 0, 6000);
      else if (d === 's') this.noise(0.09, 0.055, 0, 1800);
    }

    this.bgmStep++;
    this.bgmTimer = setTimeout(() => this.scheduleBGM(), stepMs);
  }

  stopBGM() {
    this.bgmPlaying = false;
    if (this.bgmTimer) {
      clearTimeout(this.bgmTimer);
      this.bgmTimer = null;
    }
  }

  pauseBGM() {
    if (this.bgmTimer) {
      clearTimeout(this.bgmTimer);
      this.bgmTimer = null;
    }
  }

  resumeBGM() {
    if (this.bgmPlaying && this.enabled && !this.bgmTimer) this.scheduleBGM();
  }

  setEnabled(on) {
    this.enabled = on;
    if (!on) this.pauseBGM();
    else this.resumeBGM();
  }

  // ---------- 효과음 ----------
  jump(isBig = false) { this.init(); this.tone(isBig ? 240 : 300, 'square', 0.16, 0, 0.1, isBig ? 560 : 640); }
  coin() { this.init(); this.tone(1046.5, 'square', 0.06, 0, 0.09); this.tone(1568, 'square', 0.2, 0.055, 0.09); }
  starCoin() { this.arp([659, 784, 988, 1175, 1568], 'triangle', 0.18, 0.065, 0.18); }
  powerUp() { this.arp([392, 494, 587, 494, 587, 740, 880], 'square', 0.1, 0.06, 0.11); }
  powerDown() { this.arp([587, 466, 370, 277], 'sawtooth', 0.11, 0.07, 0.1); }
  oneUp() { this.arp([523, 659, 784, 1047, 1319], 'triangle', 0.14, 0.075, 0.18); }
  fireball() { this.init(); this.tone(720, 'sawtooth', 0.1, 0, 0.08, 200); this.noise(0.06, 0.04, 0, 2500); }
  stomp() { this.init(); this.tone(200, 'square', 0.1, 0, 0.12, 480); this.noise(0.05, 0.06); }
  kick() { this.init(); this.tone(260, 'square', 0.09, 0, 0.13, 700); }
  bump() { this.init(); this.tone(150, 'triangle', 0.09, 0, 0.16, 85); }
  breakBlock() { this.init(); this.noise(0.16, 0.12, 0, 600); this.tone(180, 'square', 0.08, 0, 0.08, 90); }
  checkpoint() { this.arp([523, 659, 784, 1047], 'triangle', 0.16, 0.08, 0.17); }
  hurt() { this.init(); this.tone(420, 'sawtooth', 0.2, 0, 0.11, 140); }
  bubble() { this.arp([330, 440, 554, 740], 'sine', 0.14, 0.06, 0.16); }
  loseLife() { this.pauseBGM(); this.arp([494, 440, 370, 330, 247], 'triangle', 0.2, 0.13, 0.17); }
  gameOver() { this.loseLife(); }
  stageClear() {
    this.stopBGM();
    this.init();
    const notes = [523, 659, 784, 659, 784, 1047, 784, 1047, 1319, 1568];
    const times = [0, 0.11, 0.22, 0.38, 0.49, 0.6, 0.78, 0.89, 1.0, 1.2];
    notes.forEach((n, i) => {
      this.tone(n, 'square', i === notes.length - 1 ? 0.6 : 0.16, times[i], 0.12);
      this.tone(n / 2, 'triangle', 0.16, times[i], 0.1);
    });
  }
  bossHit() { this.init(); this.tone(150, 'sawtooth', 0.2, 0, 0.18, 60); this.noise(0.12, 0.09); }
  warp() { this.arp([392, 330, 262, 196, 147], 'triangle', 0.09, 0.06, 0.15); }
  cannon() { this.init(); this.tone(110, 'sawtooth', 0.18, 0, 0.16, 40); this.noise(0.14, 0.1); }
  plankShake() { this.init(); this.tone(95, 'triangle', 0.05, 0, 0.12, 60); }
  spring() { this.init(); this.tone(220, 'square', 0.22, 0, 0.11, 880); }
  uiTap() { this.init(); this.tone(660, 'square', 0.05, 0, 0.07); }
}

const sfx = new SoundEngine();
