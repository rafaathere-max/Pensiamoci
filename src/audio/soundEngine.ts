import { AudioSettings, CityId } from '../types/game';

export type SoundSceneTheme = 'title' | CityId;

interface ThemeSpec {
  stepMs: number;
  chords: number[][];
  melodyNotes: (number | null)[];
  bassNotes: number[];
  noiseFreq: number;
  noiseGain: number;
}

const THEMES: Record<SoundSceneTheme, ThemeSpec> = {
  // Warm twilight title motif (Cmaj9 -> Am9 -> Fmaj7 -> G6)
  title: {
    stepMs: 420,
    chords: [
      [261.63, 329.63, 392.0, 493.88],
      [220.0, 261.63, 329.63, 493.88],
      [174.61, 220.0, 261.63, 329.63],
      [196.0, 246.94, 293.66, 329.63],
    ],
    melodyNotes: [
      523.25, null, 659.25, null,
      493.88, null, 587.33, 523.25,
      440.0, null, 523.25, null,
      392.0, 440.0, 493.88, null,
    ],
    bassNotes: [130.81, 110.0, 87.31, 98.0],
    noiseFreq: 420,
    noiseGain: 0.012,
  },
  // Cozy Northgate harbor lo-fi / acoustic keys (Am7 -> Fmaj7 -> Cmaj7 -> G6)
  northgate: {
    stepMs: 390,
    chords: [
      [220.0, 261.63, 329.63, 392.0],
      [174.61, 220.0, 261.63, 329.63],
      [261.63, 329.63, 392.0, 493.88],
      [196.0, 246.94, 293.66, 329.63],
    ],
    melodyNotes: [
      659.25, null, 587.33, 523.25,
      440.0, null, 523.25, null,
      523.25, null, 659.25, 783.99,
      659.25, null, 587.33, null,
    ],
    bassNotes: [110.0, 87.31, 130.81, 98.0],
    noiseFreq: 380,
    noiseGain: 0.015,
  },
  // Brisk urban twilight Meridian synth lo-fi (Cm9 -> Abmaj7 -> Ebmaj7 -> Bb6)
  meridian: {
    stepMs: 320,
    chords: [
      [261.63, 311.13, 392.0, 466.16],
      [207.65, 261.63, 311.13, 392.0],
      [155.56, 196.0, 233.08, 293.66],
      [233.08, 293.66, 349.23, 392.0],
    ],
    melodyNotes: [
      587.33, 622.25, null, 783.99,
      698.46, null, 622.25, 523.25,
      587.33, null, 466.16, 523.25,
      622.25, 587.33, null, 466.16,
    ],
    bassNotes: [130.81, 103.83, 77.78, 116.54],
    noiseFreq: 680,
    noiseGain: 0.014,
  },
};

class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private musicFilter: BiquadFilterNode | null = null;
  private noiseNode: AudioBufferSourceNode | null = null;
  private noiseFilter: BiquadFilterNode | null = null;
  private noiseGain: GainNode | null = null;

  private loopTimer: number | null = null;
  private stepIndex = 0;
  private currentTheme: SoundSceneTheme = 'title';
  private insideInterior = false;

  private settings: AudioSettings = {
    muted: false,
    volume: 0.45,
    ambienceEnabled: true,
    reducedMotion: false,
  };

  private ensureContext() {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.settings.muted ? 0 : this.settings.volume;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  unlockFromGesture() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (!this.settings.muted && this.settings.ambienceEnabled && !this.loopTimer) {
      this.startAmbience();
    }
  }

  setSceneContext(theme: SoundSceneTheme, isInterior: boolean) {
    const themeChanged = this.currentTheme !== theme;
    this.currentTheme = theme;
    this.insideInterior = isInterior;

    if (this.ctx && this.musicFilter) {
      const targetCutoff = isInterior ? 980 : theme === 'meridian' ? 2150 : 1750;
      this.musicFilter.frequency.setTargetAtTime(
        targetCutoff,
        this.ctx.currentTime,
        0.35
      );
    }

    if (this.ctx && this.noiseFilter && this.noiseGain) {
      const spec = THEMES[theme];
      this.noiseFilter.frequency.setTargetAtTime(
        isInterior ? spec.noiseFreq * 0.65 : spec.noiseFreq,
        this.ctx.currentTime,
        0.35
      );
      this.noiseGain.gain.setTargetAtTime(
        isInterior ? spec.noiseGain * 0.6 : spec.noiseGain,
        this.ctx.currentTime,
        0.35
      );
    }

    if (themeChanged && this.loopTimer !== null) {
      this.stopAmbience();
      this.startAmbience();
    }
  }

  updateSettings(next: AudioSettings) {
    this.settings = next;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(
        next.muted ? 0 : next.volume,
        this.ctx.currentTime,
        0.05
      );
    }
    if (!next.ambienceEnabled || next.muted) {
      this.stopAmbience();
    } else if (this.ctx && this.loopTimer === null) {
      this.startAmbience();
    }
  }

  private startAirBed(ctx: AudioContext, target: AudioNode) {
    if (this.noiseNode) return;
    try {
      const bufferSize = ctx.sampleRate * 2;
      const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const output = noiseBuffer.getChannelData(0);
      let lastOut = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        output[i] = (lastOut + 0.03 * white) / 1.03;
        lastOut = output[i];
      }

      const noise = ctx.createBufferSource();
      noise.buffer = noiseBuffer;
      noise.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      const spec = THEMES[this.currentTheme];
      filter.frequency.value = this.insideInterior
        ? spec.noiseFreq * 0.65
        : spec.noiseFreq;

      const gain = ctx.createGain();
      gain.gain.value = this.insideInterior ? spec.noiseGain * 0.6 : spec.noiseGain;

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(target);
      noise.start();

      this.noiseNode = noise;
      this.noiseFilter = filter;
      this.noiseGain = gain;
    } catch {
      // ignore audio node setup issues
    }
  }

  private playMusicVoice(
    freq: number,
    durationSec: number,
    wave: OscillatorType,
    peakGain: number,
    attackSec = 0.03
  ) {
    if (!this.ctx || !this.musicFilter || this.settings.muted || !this.settings.ambienceEnabled) {
      return;
    }
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = wave;
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peakGain, now + attackSec);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    osc.connect(gain);
    gain.connect(this.musicFilter);
    osc.start(now);
    osc.stop(now + durationSec + 0.04);
  }

  private tickSequencer = () => {
    if (!this.ctx || this.settings.muted || !this.settings.ambienceEnabled) return;
    if (this.ctx.state === 'suspended') return;

    const spec = THEMES[this.currentTheme];
    const step = this.stepIndex % 16;
    const bar = Math.floor(step / 4);
    const beatInBar = step % 4;

    // Play warm chord pad + bass at start of each 4-beat bar
    if (beatInBar === 0) {
      const chord = spec.chords[bar];
      const barSec = (spec.stepMs * 4) / 1000;
      chord.forEach((f, idx) => {
        this.playMusicVoice(
          f,
          barSec * 0.96,
          idx % 2 === 0 ? 'triangle' : 'sine',
          0.032,
          0.09
        );
      });
      this.playMusicVoice(spec.bassNotes[bar], barSec * 0.9, 'sine', 0.065, 0.05);
    } else if (beatInBar === 2) {
      // Soft off-beat octave/fifth bass pulse for gentle indie momentum
      this.playMusicVoice(
        spec.bassNotes[bar] * 1.5,
        (spec.stepMs * 1.7) / 1000,
        'triangle',
        0.024,
        0.03
      );
    }

    // Play sparse gentle pixel-bell melody note
    const melFreq = spec.melodyNotes[step];
    if (melFreq) {
      this.playMusicVoice(
        melFreq,
        (spec.stepMs * 1.9) / 1000,
        this.currentTheme === 'meridian' ? 'triangle' : 'sine',
        0.036,
        0.02
      );
    }

    this.stepIndex = (this.stepIndex + 1) % 64;
  };

  startAmbience() {
    if (this.settings.muted || !this.settings.ambienceEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.loopTimer !== null) return;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = this.insideInterior
      ? 980
      : this.currentTheme === 'meridian'
      ? 2150
      : 1750;

    const musicGain = ctx.createGain();
    musicGain.gain.value = 0.85;

    filter.connect(musicGain);
    musicGain.connect(this.masterGain);

    this.musicFilter = filter;
    this.musicGain = musicGain;

    this.startAirBed(ctx, this.masterGain);

    const spec = THEMES[this.currentTheme];
    this.tickSequencer();
    this.loopTimer = window.setInterval(this.tickSequencer, spec.stepMs);
  }

  stopAmbience() {
    if (this.loopTimer !== null) {
      window.clearInterval(this.loopTimer);
      this.loopTimer = null;
    }
    try {
      this.noiseNode?.stop();
      this.noiseNode?.disconnect();
      this.noiseFilter?.disconnect();
      this.noiseGain?.disconnect();
      this.musicFilter?.disconnect();
      this.musicGain?.disconnect();
    } catch {
      // ignore if already stopped
    }
    this.noiseNode = null;
    this.noiseFilter = null;
    this.noiseGain = null;
    this.musicFilter = null;
    this.musicGain = null;
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType,
    peakGain: number,
    slideTo?: number
  ) {
    if (this.settings.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(
        slideTo,
        ctx.currentTime + duration
      );
    }

    gain.gain.setValueAtTime(0.001, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(peakGain, ctx.currentTime + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start();
    osc.stop(ctx.currentTime + duration + 0.02);
  }

  playClick() {
    this.playTone(480, 0.06, 'sine', 0.08, 360);
  }

  playTravel() {
    this.playTone(330, 0.14, 'triangle', 0.09, 440);
    setTimeout(() => this.playTone(494, 0.18, 'sine', 0.08), 80);
  }

  playSuccess() {
    this.playTone(440, 0.14, 'sine', 0.1);
    setTimeout(() => this.playTone(554.37, 0.18, 'sine', 0.09), 90);
    setTimeout(() => this.playTone(659.25, 0.24, 'sine', 0.08), 180);
  }

  playDiscovery() {
    this.playTone(392, 0.16, 'triangle', 0.08);
    setTimeout(() => this.playTone(587.33, 0.25, 'sine', 0.09), 110);
  }

  playWarning() {
    this.playTone(246.94, 0.18, 'triangle', 0.09, 210);
  }

  playPageTurn() {
    this.playTone(310, 0.08, 'sine', 0.05, 250);
  }

  playFootstep() {
    this.playTone(185, 0.045, 'triangle', 0.045, 130);
  }

  playDialogueBlip() {
    this.playTone(540 + Math.random() * 80, 0.045, 'square', 0.03);
  }

  playMenuOpen() {
    this.playTone(360, 0.08, 'triangle', 0.06, 520);
  }
}

export const soundEngine = new SoundEngine();
