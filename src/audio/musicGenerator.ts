/**
 * Pure Procedural Multi-Track Music & 16-Bit PCM WAV Synthesizer + Preset Soundtrack Definitions
 * Supports:
 * 1. Real-time Web Audio API BGM Sequencer presets (6 adaptive game modes/levels)
 * 2. Deterministic Prompt-to-WAV Music Composition (44.1kHz/22.05kHz 16-bit PCM WAV)
 *    with Bassline, Chord Pad, Lead Melody, Arpeggiator, and Electronic Percussion (Kick/Snare/Hat)
 */

export type MusicGenreId =
  | 'synthwave_racing'
  | 'vip_gold_electro'
  | 'lofi_robotics_lab'
  | 'horror_maze_industrial'
  | 'speed_demon_chase'
  | 'sanctuary_healing';

export type LyriaModelId = 'lyria-3-clip-preview' | 'lyria-3-pro-preview';

export interface BgmPresetTrack {
  id: string;
  titleVi: string;
  subtitleVi: string;
  genre: MusicGenreId;
  bpm: number;
  keySignature: string;
  modeTagVi: string;
  accentColor: string;
  descriptionVi: string;
  rootMidi: number;
  scaleIntervals: number[];
  bassPattern: number[];
  melodyPattern: number[];
  arpPattern: number[];
  kickSteps: number[];
  snareSteps: number[];
  hatSteps: number[];
}

export interface GeneratedMusicTrack {
  id: string;
  title: string;
  prompt: string;
  genre: MusicGenreId;
  modelUsed: string;
  bpm: number;
  durationSec: number;
  audioUrl: string;
  lyricsOrNotesVi: string;
  createdAt: string;
}

export const BGM_PRESET_TRACKS: BgmPresetTrack[] = [
  {
    id: 'bgm-city-racing',
    titleVi: 'Cyberpunk Neo-Tokyo Overdrive',
    subtitleVi: 'Nhạc Nền Thành Phố Đua Xe Ăn Vàng (LV.1 – LV.5)',
    genre: 'synthwave_racing',
    bpm: 128,
    keySignature: 'A Minor',
    modeTagVi: 'ĐUA XE THÀNH PHỐ',
    accentColor: '#76B900',
    descriptionVi:
      'Giai điệu Synthwave & Electro Bass 128 BPM sôi động tạo cảm giác lướt xe tốc độ cao qua các đại lộ đèn Neon.',
    rootMidi: 57, // A3
    scaleIntervals: [0, 2, 3, 5, 7, 8, 10, 12],
    bassPattern: [0, 0, 12, 0, 5, 5, 7, 3, 0, 0, 10, 0, 5, 7, 8, 7],
    melodyPattern: [12, -1, 15, 14, 12, -1, 10, 12, 15, -1, 19, 17, 15, 14, 12, 10],
    arpPattern: [0, 3, 7, 12, 7, 3, 0, 3, 5, 8, 12, 17, 12, 8, 5, 7],
    kickSteps: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 0],
    snareSteps: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 1],
    hatSteps: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1]
  },
  {
    id: 'bgm-vip-gold-mine',
    titleVi: 'Hầm Mỏ Hoàng Kim VIP — Jackpot Fever',
    subtitleVi: 'Nhạc Nền Đặc Khu Mưa Tiền & Thỏi Vàng Ròng (VIP MAP)',
    genre: 'vip_gold_electro',
    bpm: 136,
    keySignature: 'C Major / Lydian',
    modeTagVi: 'HẦM MỎ VIP',
    accentColor: '#FACC15',
    descriptionVi:
      'Nhịp điệu Electro-Funk & Chiptune rực rỡ với tiếng chuông vàng lấp lánh khi gom 75+ thỏi vàng ròng.',
    rootMidi: 60, // C4
    scaleIntervals: [0, 2, 4, 6, 7, 9, 11, 12],
    bassPattern: [0, 12, 4, 7, 9, 12, 7, 4, 5, 12, 9, 12, 7, 11, 12, 7],
    melodyPattern: [12, 16, 19, 24, 19, 16, 14, 19, 16, 19, 23, 24, 26, 24, 19, 16],
    arpPattern: [0, 4, 7, 11, 12, 16, 19, 16, 0, 5, 9, 12, 16, 19, 24, 19],
    kickSteps: [1, 0, 1, 0, 1, 0, 0, 1, 1, 0, 1, 0, 1, 1, 0, 1],
    snareSteps: [0, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 1, 0, 1, 0],
    hatSteps: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1]
  },
  {
    id: 'bgm-anatomy-lab',
    titleVi: 'CMU Robotics Studio — Deep Focus',
    subtitleVi: 'Nhạc Nền Phòng Lab Cấu Tạo 3D & Phân Tích Phần Cứng',
    genre: 'lofi_robotics_lab',
    bpm: 96,
    keySignature: 'D Dorian',
    modeTagVi: 'CẤU TẠO 3D',
    accentColor: '#38BDF8',
    descriptionVi:
      'Giai điệu Ambient Lo-Fi êm dịu, hiện đại giúp tập trung quan sát từng bo mạch Jetson Nano và tháp RPLIDAR.',
    rootMidi: 50, // D3
    scaleIntervals: [0, 2, 3, 5, 7, 9, 10, 12],
    bassPattern: [0, -1, 0, 7, 3, -1, 3, 10, 5, -1, 5, 12, 7, -1, 5, 3],
    melodyPattern: [12, -1, 14, 15, -1, 19, 17, -1, 15, -1, 14, 12, -1, 10, 9, -1],
    arpPattern: [0, 3, 7, 10, 14, 10, 7, 3, 5, 9, 12, 14, 17, 14, 12, 9],
    kickSteps: [1, 0, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0, 0, 0, 0],
    snareSteps: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0],
    hatSteps: [1, 0, 1, 1, 1, 0, 1, 0, 1, 0, 1, 1, 1, 0, 1, 0]
  },
  {
    id: 'bgm-horror-maze',
    titleVi: 'Nightfall LIDAR Protocol — Dark Pulse',
    subtitleVi: 'Nhạc Nền Mê Cung Tử Thần & Radar Trong Bóng Tối',
    genre: 'horror_maze_industrial',
    bpm: 110,
    keySignature: 'E Phrygian',
    modeTagVi: 'KINH DỊ & MÊ CUNG',
    accentColor: '#EF4444',
    descriptionVi:
      'Âm trầm Sub-Bass u ám kết hợp xung nhịp Sonar LIDAR căng thẳng khi dò đường giữa bóng tối và bẫy mìn.',
    rootMidi: 40, // E2
    scaleIntervals: [0, 1, 3, 5, 7, 8, 10, 12],
    bassPattern: [0, 0, 1, 0, 0, 0, 8, 7, 0, 0, 1, 0, 3, 1, 0, 0],
    melodyPattern: [12, -1, -1, 13, 12, -1, 19, 18, 12, -1, -1, 15, 13, -1, 12, -1],
    arpPattern: [0, 7, 12, 13, 12, 7, 1, 7, 0, 8, 12, 15, 13, 8, 7, 1],
    kickSteps: [1, 0, 0, 1, 0, 0, 1, 0, 1, 0, 0, 1, 0, 0, 1, 0],
    snareSteps: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 1],
    hatSteps: [1, 0, 1, 0, 1, 0, 1, 1, 1, 0, 1, 0, 1, 0, 1, 1]
  },
  {
    id: 'bgm-speed-demon-chase',
    titleVi: 'Speed Demon & King Alert — Code Red',
    subtitleVi: 'Nhạc Nền Báo Động Đỏ Khi Quái Tốc Độ Truy Sát',
    genre: 'speed_demon_chase',
    bpm: 148,
    keySignature: 'F# Minor',
    modeTagVi: 'TRUY SÁT TỐC ĐỘ CAO',
    accentColor: '#F43F5E',
    descriptionVi:
      'Nhịp trống Darksynth 148 BPM dồn dập khi Quái Tốc Độ hoặc Vua Quái King phát hiện vị trí của JetBot!',
    rootMidi: 42, // F#2
    scaleIntervals: [0, 2, 3, 6, 7, 8, 11, 12],
    bassPattern: [0, 12, 0, 12, 1, 13, 1, 13, 0, 12, 0, 12, 6, 7, 3, 1],
    melodyPattern: [12, 15, 18, 19, 18, 15, 12, 11, 12, 15, 19, 24, 23, 19, 18, 15],
    arpPattern: [0, 3, 6, 12, 15, 18, 15, 12, 1, 4, 7, 13, 16, 19, 16, 13],
    kickSteps: [1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 1, 1, 0],
    snareSteps: [0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 1, 0, 1],
    hatSteps: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1]
  },
  {
    id: 'bgm-sanctuary-bloom',
    titleVi: 'Sanctuary Dawn — Thế Giới Hồi Sinh',
    subtitleVi: 'Nhạc Nền Khi Thắp Sáng Đủ 3 Trạm & Rừng Hoa Nở Rộ',
    genre: 'sanctuary_healing',
    bpm: 92,
    keySignature: 'G Major Pentatonic',
    modeTagVi: 'THẾ GIỚI HỒI SINH',
    accentColor: '#10B981',
    descriptionVi:
      'Hòa âm trong trẻo, ấm áp và tràn đầy sức sống khi bóng tối tan biến, nhường chỗ cho cây xanh và ngôi nhà bình yên.',
    rootMidi: 55, // G3
    scaleIntervals: [0, 2, 4, 7, 9, 12, 14, 16],
    bassPattern: [0, -1, 7, -1, 9, -1, 4, -1, 5, -1, 12, -1, 7, -1, 2, -1],
    melodyPattern: [12, 14, 16, 19, -1, 16, 14, 12, 14, 16, 19, 21, 24, 21, 19, 16],
    arpPattern: [0, 4, 7, 12, 16, 12, 7, 4, 5, 9, 12, 17, 21, 17, 12, 9],
    kickSteps: [1, 0, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0, 0, 0, 0],
    snareSteps: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0],
    hatSteps: [1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0]
  }
];

export const MUSIC_GENRE_OPTIONS: {
  id: MusicGenreId;
  labelVi: string;
  defaultBpm: number;
  samplePromptVi: string;
}[] = [
  {
    id: 'synthwave_racing',
    labelVi: 'Synthwave Đua Xe Thành Phố',
    defaultBpm: 128,
    samplePromptVi: 'Nhạc Synthwave điện tử 128 BPM sôi động để lái xe JetBot ăn vàng quanh thành phố đèn Neon'
  },
  {
    id: 'vip_gold_electro',
    labelVi: 'Electro Jackpot Hầm Mỏ VIP',
    defaultBpm: 136,
    samplePromptVi: 'Nhạc Electro-Funk vui nhộn rực rỡ như mưa tiền vàng trong Hầm Mỏ Hoàng Kim VIP'
  },
  {
    id: 'lofi_robotics_lab',
    labelVi: 'Lo-Fi Chill Phòng Lab 3D',
    defaultBpm: 96,
    samplePromptVi: 'Nhạc Lo-Fi Chill nhẹ nhàng hiện đại khi khám phá cấu tạo 8 linh kiện robot NVIDIA JetBot'
  },
  {
    id: 'horror_maze_industrial',
    labelVi: 'Dark Industrial Mê Cung Kinh Dị',
    defaultBpm: 110,
    samplePromptVi: 'Nhạc nền kinh dị huyền bí với tiếng nhịp tim và xung radar LIDAR quét trong mê cung tối'
  },
  {
    id: 'speed_demon_chase',
    labelVi: 'Darksynth Truy Sát Tốc Độ Cao',
    defaultBpm: 146,
    samplePromptVi: 'Nhạc hành động dồn dập kịch tính khi trốn chạy khỏi Vua Quái King và Quái Tốc Độ'
  },
  {
    id: 'sanctuary_healing',
    labelVi: 'Cinematic Thế Giới Hồi Sinh',
    defaultBpm: 92,
    samplePromptVi: 'Giai điệu trong trẻo bình yên khi phá giải xong 3 trạm mã hóa và thế giới nở hoa'
  }
];

export function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

/**
 * Deterministic hash from a prompt string so different user prompts produce
 * distinct melodic variations, rhythms, and harmonic progressions.
 */
export function hashPromptSeed(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h >>> 0) || 1234567;
}

/**
 * Selects the best matching BGM preset for the current game state when Auto-Sync BGM is active.
 */
export function selectAutoBgmPresetId(params: {
  appMode: 'anatomy' | 'lab' | 'horror' | 'sandbox';
  labLevelId: number;
  isSpeedDemonChasing: boolean;
  worldRestored: boolean;
}): string {
  if (params.appMode === 'anatomy' || params.appMode === 'sandbox') {
    return 'bgm-anatomy-lab';
  }
  if (params.appMode === 'lab') {
    return params.labLevelId === 6 ? 'bgm-vip-gold-mine' : 'bgm-city-racing';
  }
  if (params.worldRestored) {
    return 'bgm-sanctuary-bloom';
  }
  if (params.isSpeedDemonChasing) {
    return 'bgm-speed-demon-chase';
  }
  return 'bgm-horror-maze';
}

/**
 * Synthesizes a complete, multi-layered 16-bit mono PCM WAV file (`Uint8Array` with 44-byte RIFF header)
 * from a prompt, genre, BPM, and duration. Works in both Node.js (`server.ts`) and browser!
 */
export function synthesizePromptTrackWavBytes(options: {
  prompt: string;
  genre: MusicGenreId;
  bpm: number;
  durationSec?: number;
  sampleRate?: number;
}): {
  wavBytes: Uint8Array;
  title: string;
  lyricsOrNotesVi: string;
  bpm: number;
  durationSec: number;
} {
  const preset =
    BGM_PRESET_TRACKS.find((p) => p.genre === options.genre) || BGM_PRESET_TRACKS[0];
  const bpm = Math.max(70, Math.min(180, Math.round(options.bpm || preset.bpm)));
  const durationSec = Math.max(4, Math.min(30, options.durationSec ?? 16));
  const sampleRate = options.sampleRate ?? 22050;
  const totalSamples = Math.floor(sampleRate * durationSec);
  const seed = hashPromptSeed(`${options.prompt}|${options.genre}|${bpm}`);

  // Build custom prompt-mutated 16-step patterns so every prompt creates a unique composition
  const scale = preset.scaleIntervals;
  const rootMidi = preset.rootMidi + ((seed % 5) - 2);
  const stepDurationSec = 60 / bpm / 4; // 16th note

  const customMelody: number[] = [];
  const customArp: number[] = [];
  const customBass: number[] = [];

  for (let s = 0; s < 16; s++) {
    const r1 = (seed >>> (s % 16)) + s * 31;
    const baseMel = preset.melodyPattern[s];
    if (baseMel < 0 && r1 % 4 !== 0) {
      customMelody.push(-1);
    } else {
      const degree = scale[(r1 + s) % scale.length];
      customMelody.push(12 + degree);
    }
    const arpDegree = scale[(r1 * 3 + s * 2) % scale.length];
    customArp.push(arpDegree + (s % 2 === 0 ? 0 : 12));
    const bassDegree = preset.bassPattern[s];
    customBass.push(bassDegree);
  }

  // Allocate buffer for 44-byte WAV header + 16-bit signed PCM samples
  const buffer = new ArrayBuffer(44 + totalSamples * 2);
  const view = new DataView(buffer);

  const writeAscii = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  // RIFF / WAVE Header
  writeAscii(0, 'RIFF');
  view.setUint32(4, 36 + totalSamples * 2, true);
  writeAscii(8, 'WAVE');
  writeAscii(12, 'fmt ');
  view.setUint32(16, 16, true); // PCM chunk size
  view.setUint16(20, 1, true); // AudioFormat = 1 (PCM)
  view.setUint16(22, 1, true); // NumChannels = 1 (Mono)
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true); // ByteRate
  view.setUint16(32, 2, true); // BlockAlign
  view.setUint16(34, 16, true); // BitsPerSample
  writeAscii(36, 'data');
  view.setUint32(40, totalSamples * 2, true);

  let bassPhase = 0;
  let melPhase = 0;
  let arpPhase = 0;
  let padPhase1 = 0;
  let padPhase2 = 0;
  let noiseState = seed || 1;

  const twoPi = Math.PI * 2;
  const isHorror =
    options.genre === 'horror_maze_industrial' || options.genre === 'speed_demon_chase';
  const isCalm =
    options.genre === 'lofi_robotics_lab' || options.genre === 'sanctuary_healing';

  for (let i = 0; i < totalSamples; i++) {
    const t = i / sampleRate;
    const totalStepFloat = t / stepDurationSec;
    const stepIndex = Math.floor(totalStepFloat) % 16;
    const barIndex = Math.floor(totalStepFloat / 16);
    const stepFrac = totalStepFloat - Math.floor(totalStepFloat);
    const stepTime = stepFrac * stepDurationSec;

    // Bar chord transposition (4-bar harmonic loop: I - VI - IV - V)
    const barShift = [0, -3, -5, -2][barIndex % 4];

    // 1. Sub-Bass + Saw Bassline
    const bassSemi = customBass[stepIndex];
    let bassSample = 0;
    if (bassSemi >= 0) {
      const bassFreq = midiToFreq(rootMidi - 12 + bassSemi + barShift);
      bassPhase = (bassPhase + (twoPi * bassFreq) / sampleRate) % twoPi;
      const env = Math.exp(-stepFrac * (isCalm ? 2.4 : 4.2));
      const subSine = Math.sin(bassPhase);
      const saw = 2 * (bassPhase / twoPi) - 1;
      bassSample = (subSine * 0.72 + saw * 0.28) * env * 0.34;
    }

    // 2. Lead Melody
    const melSemi = customMelody[stepIndex];
    let melSample = 0;
    if (melSemi >= 0) {
      const melFreq = midiToFreq(rootMidi + melSemi + barShift);
      melPhase = (melPhase + (twoPi * melFreq) / sampleRate) % twoPi;
      const env = Math.min(1, stepFrac * 18) * Math.exp(-stepFrac * 2.8);
      const vibrato = Math.sin(t * 6.5 * twoPi) * 0.004;
      const tri = (2 / Math.PI) * Math.asin(Math.sin(melPhase * (1 + vibrato)));
      const pulse = Math.sin(melPhase) >= 0 ? 0.5 : -0.5;
      melSample = (isCalm ? tri : tri * 0.65 + pulse * 0.35) * env * 0.24;
    }

    // 3. Fast Shimmering Arpeggiator
    const arpSemi = customArp[stepIndex];
    const arpFreq = midiToFreq(rootMidi + arpSemi + barShift);
    arpPhase = (arpPhase + (twoPi * arpFreq) / sampleRate) % twoPi;
    const arpEnv = Math.exp(-stepFrac * 5.2);
    const arpSample = Math.sin(arpPhase) * arpEnv * 0.16;

    // 4. Warm Stereo-Style Chord Pad
    const padFreq1 = midiToFreq(rootMidi + barShift);
    const padFreq2 = midiToFreq(rootMidi + barShift + (isHorror ? 6 : 7));
    padPhase1 = (padPhase1 + (twoPi * padFreq1) / sampleRate) % twoPi;
    padPhase2 = (padPhase2 + (twoPi * padFreq2) / sampleRate) % twoPi;
    const padSample = (Math.sin(padPhase1) + Math.sin(padPhase2)) * 0.08;

    // 5. Electronic Percussion (Kick + Snare + Hi-Hat)
    let drumSample = 0;
    if (preset.kickSteps[stepIndex]) {
      const kickFreq = 46 + 115 * Math.exp(-stepTime * 38);
      const kickEnv = Math.exp(-stepTime * 15);
      drumSample += Math.sin(twoPi * kickFreq * stepTime) * kickEnv * 0.38;
    }

    // Xorshift PRNG for snare/hi-hat noise
    noiseState ^= noiseState << 13;
    noiseState ^= noiseState >>> 17;
    noiseState ^= noiseState << 5;
    const whiteNoise = ((noiseState & 0xffff) / 32768 - 1);

    if (preset.snareSteps[stepIndex]) {
      const snareEnv = Math.exp(-stepTime * 22);
      const snareBody = Math.sin(twoPi * 185 * stepTime) * Math.exp(-stepTime * 28);
      drumSample += (whiteNoise * 0.65 + snareBody * 0.35) * snareEnv * 0.22;
    }

    if (preset.hatSteps[stepIndex]) {
      const hatEnv = Math.exp(-stepTime * 55);
      drumSample += whiteNoise * hatEnv * 0.08;
    }

    // Master Fade-In (first 0.25s) & Smooth Loop Fade-Out (last 0.4s)
    const fadeIn = Math.min(1, t / 0.25);
    const fadeOut = Math.min(1, (durationSec - t) / 0.4);
    const masterGain = fadeIn * fadeOut * 0.88;

    const mixed = Math.max(
      -0.98,
      Math.min(0.98, (bassSample + melSample + arpSample + padSample + drumSample) * masterGain)
    );
    view.setInt16(44 + i * 2, Math.round(mixed * 32767), true);
  }

  const trimmedPrompt = options.prompt.trim() || preset.titleVi;
  const title =
    trimmedPrompt.length > 42 ? `${trimmedPrompt.slice(0, 42)}...` : trimmedPrompt;
  const lyricsOrNotesVi = `Hòa âm 4 lớp (Sub-Bass + Lead Synth + Arpeggio + Drum ${bpm} BPM) • Tone ${preset.keySignature} • Phong cách: ${preset.modeTagVi}.`;

  return {
    wavBytes: new Uint8Array(buffer),
    title,
    lyricsOrNotesVi,
    bpm,
    durationSec
  };
}
