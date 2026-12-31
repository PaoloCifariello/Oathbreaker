import { useGameStore } from '@/store/gameStore';
import type { GroundTileType, RuneElement } from '@/types/game';

/**
 * Lightweight procedural Web Audio synthesizer for tactile RPG foley & chimes.
 * Zero external audio assets; lazy-initializes on user gesture and respects HUD mute toggle.
 */
class ProceduralAudioSystem {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private lastStepAt = 0;

  private ensureContext(): AudioContext | null {
    if (useGameStore.getState().audioMuted) return null;
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      try {
        this.ctx = new AudioCtx();
      } catch {
        return null;
      }
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (!this.noiseBuffer && this.ctx) {
      const len = Math.floor(this.ctx.sampleRate * 0.45);
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = buf;
    }
    return this.ctx;
  }

  private playTone(
    freq: number,
    endFreq: number,
    duration: number,
    type: OscillatorType,
    volume: number,
    delay = 0,
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  private playNoise(
    filterFreq: number,
    q: number,
    duration: number,
    volume: number,
    filterType: BiquadFilterType = 'bandpass',
    delay = 0,
  ): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.noiseBuffer) return;
    const now = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(filterFreq, now);
    filter.Q.setValueAtTime(q, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
    src.stop(now + duration + 0.02);
  }

  playStep(tile: GroundTileType): void {
    const nowMs = performance.now();
    if (nowMs - this.lastStepAt < 265) return;
    this.lastStepAt = nowMs;

    const jitter = 0.92 + Math.random() * 0.16;
    if (tile === 'cobble' || tile === 'stone_floor' || tile === 'stone_plaza') {
      this.playTone(195 * jitter, 110 * jitter, 0.045, 'triangle', 0.032);
      this.playNoise(1400 * jitter, 2.2, 0.03, 0.018);
    } else if (tile === 'bridge' || tile === 'wood_floor') {
      this.playTone(135 * jitter, 82 * jitter, 0.06, 'triangle', 0.04);
    } else {
      // Soft grass / dirt / rug rustle
      this.playNoise(680 * jitter, 1.0, 0.05, 0.022, 'lowpass');
    }
  }

  playDoor(): void {
    this.playTone(150, 220, 0.12, 'sawtooth', 0.028);
    this.playTone(110, 75, 0.08, 'triangle', 0.05, 0.09);
  }

  playSlash(): void {
    this.playNoise(1250, 1.3, 0.11, 0.075, 'bandpass');
    this.playTone(540, 190, 0.09, 'triangle', 0.045);
  }

  playShoot(): void {
    this.playTone(420, 175, 0.09, 'triangle', 0.06);
    this.playNoise(2100, 2.0, 0.07, 0.035);
  }

  playDodge(): void {
    this.playNoise(480, 0.8, 0.15, 0.055, 'lowpass');
    this.playTone(230, 140, 0.11, 'sine', 0.035);
  }

  playHit(isCrit = false): void {
    this.playTone(isCrit ? 190 : 155, 58, 0.11, 'square', isCrit ? 0.075 : 0.055);
    this.playNoise(920, 1.2, 0.07, 0.06);
    if (isCrit) {
      this.playTone(660, 880, 0.16, 'triangle', 0.05, 0.03);
    }
  }

  playPlayerHurt(): void {
    this.playTone(180, 72, 0.18, 'sawtooth', 0.07);
    this.playNoise(420, 1.0, 0.12, 0.05, 'lowpass');
  }

  playRune(element: Exclude<RuneElement, 'none'>): void {
    if (element === 'fire') {
      this.playNoise(780, 0.9, 0.22, 0.08, 'bandpass');
      this.playTone(240, 480, 0.16, 'sawtooth', 0.04);
    } else if (element === 'frost') {
      this.playTone(880, 1320, 0.18, 'sine', 0.055);
      this.playTone(1174, 1568, 0.22, 'triangle', 0.04, 0.05);
    } else {
      // Shadow Echo harmonic
      this.playTone(293, 220, 0.28, 'sine', 0.055);
      this.playTone(440, 330, 0.26, 'triangle', 0.035, 0.04);
    }
  }

  playPuzzleClick(): void {
    this.playTone(140, 92, 0.09, 'square', 0.05);
    this.playTone(523, 659, 0.18, 'triangle', 0.055, 0.06);
  }

  playWaterDrain(): void {
    this.playNoise(360, 0.7, 0.42, 0.075, 'lowpass');
    this.playTone(130, 82, 0.34, 'triangle', 0.065);
    this.playTone(392, 523, 0.22, 'sine', 0.045, 0.16);
  }

  playChest(): void {
    this.playTone(523.25, 523.25, 0.12, 'triangle', 0.06, 0);
    this.playTone(659.25, 659.25, 0.12, 'triangle', 0.06, 0.09);
    this.playTone(783.99, 783.99, 0.24, 'triangle', 0.07, 0.18);
  }

  playUiBlip(): void {
    this.playTone(460, 520, 0.04, 'triangle', 0.028);
  }
}

export const audioSystem = new ProceduralAudioSystem();
