import { BGM_PRESET_TRACKS, BgmPresetTrack, midiToFreq } from './musicGenerator';
import { AmbientSoundProfileId } from '../sim/jetbotLogic';

/**
 * Procedural Web Audio synthesizer for JetBot telemetry, RPLIDAR sonar pings,
 * Nightfall Horror Puzzle atmospheric tension, Live Multi-Track Background Music (BGM),
 * AND Real-Time Procedural Ambient Soundscapes (Howling Horror Wind, Urban City Traffic,
 * Golden Cavern Resonance, Robotics Cleanroom, and Sanctuary Nature Breeze).
 */

interface ActiveAmbientGraph {
  profile: AmbientSoundProfileId;
  noiseSource: AudioBufferSourceNode;
  primaryFilter: BiquadFilterNode;
  secondaryFilter: BiquadFilterNode;
  lfoOsc: OscillatorNode;
  lfoGain: GainNode;
  droneOsc: OscillatorNode;
  droneGain: GainNode;
  masterGain: GainNode;
}

class SoundEngine {
  private ctx: AudioContext | null = null;
  public muted: boolean = false;

  // Live Background Music (BGM) Sequencer & Custom Audio Track State
  public bgmEnabled: boolean = false;
  public bgmVolume: number = 0.55;
  public activeBgmPresetId: string = 'bgm-city-racing';
  public customBgmAudioUrl: string | null = null;
  public customBgmTitle: string | null = null;

  // Live Environmental Ambient Soundscape State (Wind, City Traffic, Cavern, Lab)
  public ambientEnabled: boolean = false;
  public ambientVolume: number = 0.65;
  public activeAmbientProfile: AmbientSoundProfileId = 'city_traffic';

  private bgmTimerId: number | null = null;
  private bgmStepIndex: number = 0;
  private bgmBarIndex: number = 0;
  private customAudioEl: HTMLAudioElement | null = null;

  private ambientNoiseBuffer: AudioBuffer | null = null;
  private ambientGraph: ActiveAmbientGraph | null = null;
  private ambientEventTimerId: number | null = null;
  private ambientStepCount: number = 0;
  private lastWheelRollSoundMs: number = 0;

  public setEnabled(enabled: boolean) {
    this.muted = !enabled;
    if (enabled) {
      this.ensureContext();
    }
    this.syncBgmPlaybackState();
    this.syncAmbientPlaybackState();
  }

  public setAmbientEnabled(enabled: boolean) {
    this.ambientEnabled = enabled;
    if (enabled) {
      this.muted = false;
      this.ensureContext();
    }
    this.syncAmbientPlaybackState();
  }

  public setAmbientVolume(volume: number) {
    this.ambientVolume = Math.max(0, Math.min(1, volume));
    if (this.ambientGraph && this.ctx) {
      this.ambientGraph.masterGain.gain.setTargetAtTime(
        this.ambientVolume * 0.36,
        this.ctx.currentTime,
        0.08
      );
    }
  }

  public setAmbientProfile(profile: AmbientSoundProfileId) {
    if (this.activeAmbientProfile === profile && this.ambientGraph?.profile === profile) {
      return;
    }
    this.activeAmbientProfile = profile;
    if (this.ambientEnabled && !this.muted) {
      this.rebuildAmbientGraph();
    }
  }

  public setBgmEnabled(enabled: boolean) {
    this.bgmEnabled = enabled;
    if (enabled) {
      this.muted = false;
      this.ensureContext();
    }
    this.syncBgmPlaybackState();
  }

  public setBgmVolume(volume: number) {
    this.bgmVolume = Math.max(0, Math.min(1, volume));
    if (this.customAudioEl) {
      this.customAudioEl.volume = this.bgmVolume;
    }
  }

  public setBgmPreset(presetId: string) {
    if (this.activeBgmPresetId === presetId && !this.customBgmAudioUrl) return;
    this.activeBgmPresetId = presetId;
    this.customBgmAudioUrl = null;
    this.customBgmTitle = null;
    if (this.customAudioEl) {
      this.customAudioEl.pause();
    }
    if (this.bgmEnabled) {
      this.restartSequencerTimer();
    }
  }

  public playCustomAudioTrackAsBgm(audioUrl: string, title: string) {
    this.customBgmAudioUrl = audioUrl;
    this.customBgmTitle = title;
    this.bgmEnabled = true;
    this.muted = false;
    this.stopSequencerTimer();

    if (typeof window !== 'undefined') {
      if (!this.customAudioEl) {
        this.customAudioEl = new Audio();
        this.customAudioEl.loop = true;
      }
      this.customAudioEl.src = audioUrl;
      this.customAudioEl.volume = this.bgmVolume;
      this.customAudioEl.play().catch(() => {});
    }
  }

  private getOrCreatePinkBrownNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.ambientNoiseBuffer && this.ambientNoiseBuffer.sampleRate === ctx.sampleRate) {
      return this.ambientNoiseBuffer;
    }
    const durationSec = 5;
    const length = ctx.sampleRate * durationSec;
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);

    // Paul Kellet pink-brown noise filter for natural wind & traffic rumble
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    let b3 = 0;
    let b4 = 0;
    let b5 = 0;
    let b6 = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      const pink = b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362;
      b6 = white * 0.115926;
      data[i] = Math.max(-0.98, Math.min(0.98, pink * 0.12));
    }

    this.ambientNoiseBuffer = buffer;
    return buffer;
  }

  private stopAmbientGraph() {
    if (this.ambientEventTimerId !== null && typeof window !== 'undefined') {
      window.clearInterval(this.ambientEventTimerId);
      this.ambientEventTimerId = null;
    }
    if (this.ambientGraph) {
      try {
        this.ambientGraph.noiseSource.stop();
      } catch {}
      try {
        this.ambientGraph.lfoOsc.stop();
      } catch {}
      try {
        this.ambientGraph.droneOsc.stop();
      } catch {}
      try {
        this.ambientGraph.masterGain.disconnect();
      } catch {}
      this.ambientGraph = null;
    }
  }

  private syncAmbientPlaybackState() {
    if (!this.ambientEnabled || this.muted) {
      this.stopAmbientGraph();
      return;
    }
    if (!this.ambientGraph || this.ambientGraph.profile !== this.activeAmbientProfile) {
      this.rebuildAmbientGraph();
    }
  }

  private rebuildAmbientGraph() {
    this.stopAmbientGraph();
    if (typeof window === 'undefined' || !this.ambientEnabled || this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const profile = this.activeAmbientProfile;
    const noiseBuffer = this.getOrCreatePinkBrownNoiseBuffer(ctx);

    const noiseSource = ctx.createBufferSource();
    noiseSource.buffer = noiseBuffer;
    noiseSource.loop = true;

    const primaryFilter = ctx.createBiquadFilter();
    const secondaryFilter = ctx.createBiquadFilter();
    const lfoOsc = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    const droneOsc = ctx.createOscillator();
    const droneGain = ctx.createGain();
    const masterGain = ctx.createGain();

    masterGain.gain.setValueAtTime(0.001, ctx.currentTime);
    masterGain.gain.linearRampToValueAtTime(
      Math.max(0.02, this.ambientVolume * 0.36),
      ctx.currentTime + 0.35
    );

    if (profile === 'horror_wind') {
      // Eerie howling wind through dark corridors: sweeping resonant bandpass + dark sub-drone
      primaryFilter.type = 'bandpass';
      primaryFilter.frequency.setValueAtTime(310, ctx.currentTime);
      primaryFilter.Q.setValueAtTime(5.8, ctx.currentTime);

      secondaryFilter.type = 'lowpass';
      secondaryFilter.frequency.setValueAtTime(920, ctx.currentTime);

      lfoOsc.type = 'sine';
      lfoOsc.frequency.setValueAtTime(0.19, ctx.currentTime); // Slow 5.2s wind gust cycle
      lfoGain.gain.setValueAtTime(175, ctx.currentTime);

      droneOsc.type = 'triangle';
      droneOsc.frequency.setValueAtTime(51.9, ctx.currentTime); // Deep Lab G#1 sub-drone
      droneGain.gain.setValueAtTime(0.18, ctx.currentTime);
    } else if (profile === 'city_traffic') {
      // Urban traffic & boulevard rumble: warm low-passed noise + gentle city flow modulation
      primaryFilter.type = 'lowpass';
      primaryFilter.frequency.setValueAtTime(265, ctx.currentTime);
      primaryFilter.Q.setValueAtTime(1.4, ctx.currentTime);

      secondaryFilter.type = 'peaking';
      secondaryFilter.frequency.setValueAtTime(140, ctx.currentTime);
      secondaryFilter.gain.setValueAtTime(5.5, ctx.currentTime);

      lfoOsc.type = 'sine';
      lfoOsc.frequency.setValueAtTime(0.14, ctx.currentTime);
      lfoGain.gain.setValueAtTime(95, ctx.currentTime);

      droneOsc.type = 'sawtooth';
      droneOsc.frequency.setValueAtTime(65.4, ctx.currentTime); // Distant city power/engine hum
      droneGain.gain.setValueAtTime(0.075, ctx.currentTime);
    } else if (profile === 'gold_cavern') {
      // Deep golden vault cavern draft + resonant mineral hum
      primaryFilter.type = 'bandpass';
      primaryFilter.frequency.setValueAtTime(220, ctx.currentTime);
      primaryFilter.Q.setValueAtTime(4.2, ctx.currentTime);

      secondaryFilter.type = 'lowpass';
      secondaryFilter.frequency.setValueAtTime(680, ctx.currentTime);

      lfoOsc.type = 'sine';
      lfoOsc.frequency.setValueAtTime(0.12, ctx.currentTime);
      lfoGain.gain.setValueAtTime(80, ctx.currentTime);

      droneOsc.type = 'sine';
      droneOsc.frequency.setValueAtTime(110.0, ctx.currentTime);
      droneGain.gain.setValueAtTime(0.14, ctx.currentTime);
    } else if (profile === 'sanctuary_nature') {
      // Soft breeze through restored forest leaves
      primaryFilter.type = 'bandpass';
      primaryFilter.frequency.setValueAtTime(540, ctx.currentTime);
      primaryFilter.Q.setValueAtTime(2.6, ctx.currentTime);

      secondaryFilter.type = 'lowpass';
      secondaryFilter.frequency.setValueAtTime(1250, ctx.currentTime);

      lfoOsc.type = 'sine';
      lfoOsc.frequency.setValueAtTime(0.22, ctx.currentTime);
      lfoGain.gain.setValueAtTime(190, ctx.currentTime);

      droneOsc.type = 'sine';
      droneOsc.frequency.setValueAtTime(196.0, ctx.currentTime); // Warm G3 harmonic
      droneGain.gain.setValueAtTime(0.06, ctx.currentTime);
    } else {
      // lab_cleanroom: Robotics Lab cooling airflow & subtle telemetry hum
      primaryFilter.type = 'bandpass';
      primaryFilter.frequency.setValueAtTime(420, ctx.currentTime);
      primaryFilter.Q.setValueAtTime(1.8, ctx.currentTime);

      secondaryFilter.type = 'lowpass';
      secondaryFilter.frequency.setValueAtTime(880, ctx.currentTime);

      lfoOsc.type = 'sine';
      lfoOsc.frequency.setValueAtTime(0.09, ctx.currentTime);
      lfoGain.gain.setValueAtTime(45, ctx.currentTime);

      droneOsc.type = 'sine';
      droneOsc.frequency.setValueAtTime(120.0, ctx.currentTime);
      droneGain.gain.setValueAtTime(0.055, ctx.currentTime);
    }

    lfoOsc.connect(lfoGain);
    lfoGain.connect(primaryFilter.frequency);

    noiseSource.connect(primaryFilter);
    primaryFilter.connect(secondaryFilter);
    secondaryFilter.connect(masterGain);

    droneOsc.connect(droneGain);
    droneGain.connect(masterGain);

    masterGain.connect(ctx.destination);

    noiseSource.start();
    lfoOsc.start();
    droneOsc.start();

    this.ambientGraph = {
      profile,
      noiseSource,
      primaryFilter,
      secondaryFilter,
      lfoOsc,
      lfoGain,
      droneOsc,
      droneGain,
      masterGain
    };

    // Periodic procedural environmental detail accents (wind howl gusts, distant city horn/passby, cavern sparkle)
    this.ambientEventTimerId = window.setInterval(() => {
      this.playAmbientDetailAccent();
    }, 2900);
  }

  private playAmbientDetailAccent() {
    if (!this.ambientEnabled || this.muted || this.ambientVolume <= 0.01) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    this.ambientStepCount += 1;
    const vol = this.ambientVolume * 0.14;
    const profile = this.activeAmbientProfile;

    if (profile === 'horror_wind') {
      // Eerie high whistle wind gust or distant metallic corridor groan
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      const isWhistle = this.ambientStepCount % 2 === 0;
      osc.type = isWhistle ? 'sine' : 'triangle';
      const startFreq = isWhistle ? 490 + (this.ambientStepCount % 3) * 55 : 128;
      const peakFreq = isWhistle ? startFreq + 145 : 88;
      osc.frequency.setValueAtTime(startFreq, now);
      osc.frequency.linearRampToValueAtTime(peakFreq, now + 0.95);
      osc.frequency.exponentialRampToValueAtTime(startFreq * 0.82, now + 2.1);

      g.gain.setValueAtTime(0.0005, now);
      g.gain.linearRampToValueAtTime(vol * (isWhistle ? 0.55 : 0.7), now + 0.85);
      g.gain.exponentialRampToValueAtTime(0.0005, now + 2.15);

      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 2.2);
    } else if (profile === 'city_traffic') {
      // Distant urban vehicle pass-by doppler or soft dual-tone distant city horn
      if (this.ambientStepCount % 3 === 0) {
        // Distant dual-note city transit horn (F4 + A4) filtered softly
        for (const freq of [349.23, 440.0]) {
          const osc = ctx.createOscillator();
          const filter = ctx.createBiquadFilter();
          const g = ctx.createGain();
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(freq, now);
          filter.type = 'lowpass';
          filter.frequency.setValueAtTime(620, now);

          g.gain.setValueAtTime(0.0005, now);
          g.gain.linearRampToValueAtTime(vol * 0.35, now + 0.08);
          g.gain.exponentialRampToValueAtTime(0.0005, now + 0.52);

          osc.connect(filter);
          filter.connect(g);
          g.connect(ctx.destination);
          osc.start(now);
          osc.stop(now + 0.55);
        }
      } else {
        // Smooth vehicle pass-by doppler pitch drop
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(165, now);
        osc.frequency.exponentialRampToValueAtTime(82, now + 1.45);
        g.gain.setValueAtTime(0.0005, now);
        g.gain.linearRampToValueAtTime(vol * 0.5, now + 0.55);
        g.gain.exponentialRampToValueAtTime(0.0005, now + 1.5);
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 1.55);
      }
    } else if (profile === 'gold_cavern' || profile === 'sanctuary_nature') {
      // Shimmering crystal chime or forest bird harmonic
      const notes =
        profile === 'gold_cavern'
          ? [1046.5, 1318.5, 1567.98, 2093.0]
          : [783.99, 987.77, 1174.66, 1567.98];
      const f = notes[this.ambientStepCount % notes.length];
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now);
      if (profile === 'sanctuary_nature') {
        osc.frequency.exponentialRampToValueAtTime(f * 1.12, now + 0.18);
      }
      g.gain.setValueAtTime(vol * 0.45, now);
      g.gain.exponentialRampToValueAtTime(0.0005, now + 0.9);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.95);
    }
  }

  /**
   * Subtle procedural tire-on-ground & DC geared motor hum when the JetBot wheels spin.
   */
  public playWheelMovementPulse(linearSpeed: number, angularSpeed: number) {
    if (this.muted && !this.ambientEnabled) return;
    const motion = Math.abs(linearSpeed) + Math.abs(angularSpeed) * 0.35;
    if (motion < 0.25) return;

    const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (nowMs - this.lastWheelRollSoundMs < 130) return;
    this.lastWheelRollSoundMs = nowMs;

    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const speedRatio = Math.min(1.5, motion / 3.0);

    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    const baseFreq = 72 + speedRatio * 68;
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.linearRampToValueAtTime(baseFreq * 0.92, now + 0.11);

    const pulseVol = Math.min(0.06, 0.015 + speedRatio * 0.028) * (this.ambientEnabled ? this.ambientVolume : 0.7);
    g.gain.setValueAtTime(pulseVol, now);
    g.gain.exponentialRampToValueAtTime(0.0005, now + 0.12);

    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.125);
  }

  private syncBgmPlaybackState() {
    if (!this.bgmEnabled || this.muted) {
      this.stopSequencerTimer();
      if (this.customAudioEl) {
        this.customAudioEl.pause();
      }
      return;
    }

    if (this.customBgmAudioUrl) {
      this.stopSequencerTimer();
      if (typeof window !== 'undefined') {
        if (!this.customAudioEl) {
          this.customAudioEl = new Audio();
          this.customAudioEl.loop = true;
        }
        if (this.customAudioEl.src !== this.customBgmAudioUrl) {
          this.customAudioEl.src = this.customBgmAudioUrl;
        }
        this.customAudioEl.volume = this.bgmVolume;
        this.customAudioEl.play().catch(() => {});
      }
    } else {
      if (this.customAudioEl) {
        this.customAudioEl.pause();
      }
      this.restartSequencerTimer();
    }
  }

  private stopSequencerTimer() {
    if (this.bgmTimerId !== null && typeof window !== 'undefined') {
      window.clearInterval(this.bgmTimerId);
      this.bgmTimerId = null;
    }
  }

  private restartSequencerTimer() {
    this.stopSequencerTimer();
    if (typeof window === 'undefined' || !this.bgmEnabled || this.muted) return;

    const preset =
      BGM_PRESET_TRACKS.find((p) => p.id === this.activeBgmPresetId) || BGM_PRESET_TRACKS[0];
    const stepMs = Math.max(85, Math.round((60 / preset.bpm / 4) * 1000));

    this.bgmTimerId = window.setInterval(() => {
      this.playBgmSequencerStep(preset);
    }, stepMs);
  }

  private playBgmSequencerStep(preset: BgmPresetTrack) {
    const ctx = this.ensureContext();
    if (!ctx || !this.bgmEnabled || this.muted || this.bgmVolume <= 0.01) return;

    const now = ctx.currentTime;
    const step = this.bgmStepIndex % 16;
    const bar = this.bgmBarIndex % 4;
    this.bgmStepIndex = (this.bgmStepIndex + 1) % 16;
    if (this.bgmStepIndex === 0) {
      this.bgmBarIndex = (this.bgmBarIndex + 1) % 4;
    }

    const stepSec = 60 / preset.bpm / 4;
    const barShift = [0, -3, -5, -2][bar];
    const masterVol = this.bgmVolume * 0.24;

    // 1. Sub-Bass / Synth Bass
    const bassSemi = preset.bassPattern[step];
    if (bassSemi >= 0) {
      const bassOsc = ctx.createOscillator();
      const bassGain = ctx.createGain();
      bassOsc.type = preset.genre === 'lofi_robotics_lab' ? 'triangle' : 'sawtooth';
      const freq = midiToFreq(preset.rootMidi - 12 + bassSemi + barShift);
      bassOsc.frequency.setValueAtTime(freq, now);
      bassGain.gain.setValueAtTime(masterVol * 0.55, now);
      bassGain.gain.exponentialRampToValueAtTime(0.0008, now + stepSec * 0.92);
      bassOsc.connect(bassGain);
      bassGain.connect(ctx.destination);
      bassOsc.start(now);
      bassOsc.stop(now + stepSec);
    }

    // 2. Lead Melody
    const melSemi = preset.melodyPattern[step];
    if (melSemi >= 0) {
      const melOsc = ctx.createOscillator();
      const melGain = ctx.createGain();
      melOsc.type =
        preset.genre === 'sanctuary_healing' || preset.genre === 'lofi_robotics_lab'
          ? 'sine'
          : 'triangle';
      const freq = midiToFreq(preset.rootMidi + melSemi + barShift);
      melOsc.frequency.setValueAtTime(freq, now);
      melGain.gain.setValueAtTime(masterVol * 0.42, now);
      melGain.gain.exponentialRampToValueAtTime(0.0008, now + stepSec * 1.45);
      melOsc.connect(melGain);
      melGain.connect(ctx.destination);
      melOsc.start(now);
      melOsc.stop(now + stepSec * 1.5);
    }

    // 3. Shimmering Arpeggio
    const arpSemi = preset.arpPattern[step];
    if (arpSemi >= 0) {
      const arpOsc = ctx.createOscillator();
      const arpGain = ctx.createGain();
      arpOsc.type = 'sine';
      const freq = midiToFreq(preset.rootMidi + arpSemi + barShift);
      arpOsc.frequency.setValueAtTime(freq, now);
      arpGain.gain.setValueAtTime(masterVol * 0.25, now);
      arpGain.gain.exponentialRampToValueAtTime(0.0008, now + stepSec * 0.8);
      arpOsc.connect(arpGain);
      arpGain.connect(ctx.destination);
      arpOsc.start(now);
      arpOsc.stop(now + stepSec * 0.85);
    }

    // 4. Kick Drum
    if (preset.kickSteps[step]) {
      const kickOsc = ctx.createOscillator();
      const kickGain = ctx.createGain();
      kickOsc.type = 'sine';
      kickOsc.frequency.setValueAtTime(125, now);
      kickOsc.frequency.exponentialRampToValueAtTime(38, now + 0.09);
      kickGain.gain.setValueAtTime(masterVol * 0.85, now);
      kickGain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
      kickOsc.connect(kickGain);
      kickGain.connect(ctx.destination);
      kickOsc.start(now);
      kickOsc.stop(now + 0.12);
    }

    // 5. Snare / Hi-Hat Crisp Click
    if (preset.snareSteps[step]) {
      const snOsc = ctx.createOscillator();
      const snGain = ctx.createGain();
      snOsc.type = 'triangle';
      snOsc.frequency.setValueAtTime(240, now);
      snOsc.frequency.exponentialRampToValueAtTime(95, now + 0.07);
      snGain.gain.setValueAtTime(masterVol * 0.45, now);
      snGain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
      snOsc.connect(snGain);
      snGain.connect(ctx.destination);
      snOsc.start(now);
      snOsc.stop(now + 0.085);
    } else if (preset.hatSteps[step]) {
      const hatOsc = ctx.createOscillator();
      const hatGain = ctx.createGain();
      hatOsc.type = 'square';
      hatOsc.frequency.setValueAtTime(3400, now);
      hatGain.gain.setValueAtTime(masterVol * 0.09, now);
      hatGain.gain.exponentialRampToValueAtTime(0.0005, now + 0.025);
      hatOsc.connect(hatGain);
      hatGain.connect(ctx.destination);
      hatOsc.start(now);
      hatOsc.stop(now + 0.03);
    }
  }

  private ensureContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public playClick() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(720, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(280, ctx.currentTime + 0.045);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.045);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.05);
  }

  public playCoinCollect(combo: number = 1) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const pitchBoost = Math.min(1.35, 1 + (combo - 1) * 0.04);

    // First bright gold note (B5)
    const osc1 = ctx.createOscillator();
    const g1 = ctx.createGain();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(987.77 * pitchBoost, now);
    g1.gain.setValueAtTime(0.16, now);
    g1.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    osc1.connect(g1);
    g1.connect(ctx.destination);
    osc1.start(now);
    osc1.stop(now + 0.095);

    // Second sparkling octave-fifth chime (E6)
    const osc2 = ctx.createOscillator();
    const g2 = ctx.createGain();
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(1318.51 * pitchBoost, now + 0.065);
    g2.gain.setValueAtTime(0.18, now + 0.065);
    g2.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
    osc2.connect(g2);
    g2.connect(ctx.destination);
    osc2.start(now + 0.065);
    osc2.stop(now + 0.36);
  }

  public playCoinWaveComplete() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [587.33, 783.99, 987.77, 1174.66, 1567.98];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + idx * 0.075);
      g.gain.setValueAtTime(0.16, now + idx * 0.075);
      g.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.075 + 0.28);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now + idx * 0.075);
      osc.stop(now + idx * 0.075 + 0.3);
    });
  }

  public playObstacleBump() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(135, now);
    osc.frequency.exponentialRampToValueAtTime(48, now + 0.14);
    g.gain.setValueAtTime(0.12, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.16);
  }

  public playLidarPing() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1380, now);
    osc.frequency.exponentialRampToValueAtTime(640, now + 0.38);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.42);
  }

  public playHeartbeat(intensity: number = 0.5) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const vol = Math.min(0.28, 0.08 + intensity * 0.2);

    // Thump 1
    const osc1 = ctx.createOscillator();
    const g1 = ctx.createGain();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(68, now);
    osc1.frequency.exponentialRampToValueAtTime(32, now + 0.12);
    g1.gain.setValueAtTime(vol, now);
    g1.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    osc1.connect(g1);
    g1.connect(ctx.destination);
    osc1.start(now);
    osc1.stop(now + 0.14);

    // Thump 2
    const osc2 = ctx.createOscillator();
    const g2 = ctx.createGain();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(58, now + 0.16);
    osc2.frequency.exponentialRampToValueAtTime(28, now + 0.3);
    g2.gain.setValueAtTime(vol * 0.75, now + 0.16);
    g2.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
    osc2.connect(g2);
    g2.connect(ctx.destination);
    osc2.start(now + 0.16);
    osc2.stop(now + 0.33);
  }

  public playTerminalSuccess() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + i * 0.07);
      g.gain.setValueAtTime(0.11, now + i * 0.07);
      g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.07 + 0.22);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now + i * 0.07);
      osc.stop(now + i * 0.07 + 0.24);
    });
  }

  public playSuccess() {
    this.playTerminalSuccess();
  }

  public playDamageOrAlarm(intensity: number = 0.8) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const clampedIntensity = Math.min(1, Math.max(0.25, intensity));

    // 1. Sub-bass visceral physical impact slam (78 Hz -> 24 Hz)
    const impactOsc = ctx.createOscillator();
    const impactGain = ctx.createGain();
    impactOsc.type = 'sine';
    impactOsc.frequency.setValueAtTime(78 * (0.85 + clampedIntensity * 0.3), now);
    impactOsc.frequency.exponentialRampToValueAtTime(24, now + 0.32);
    impactGain.gain.setValueAtTime(0.26 * clampedIntensity, now);
    impactGain.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
    impactOsc.connect(impactGain);
    impactGain.connect(ctx.destination);
    impactOsc.start(now);
    impactOsc.stop(now + 0.35);

    // 2. Harsh metallic hull crunch & alarm buzz
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(195 + clampedIntensity * 45, now);
    osc.frequency.linearRampToValueAtTime(82, now + 0.38);
    g.gain.setValueAtTime(0.18 * clampedIntensity, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.42);
  }
}

export const soundEngine = new SoundEngine();
