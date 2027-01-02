import type { GroundTileType, RuneElement, WeaponAnimStyle } from '@/types/game';
import './audioLocales';

export interface AudioSettings {
  muted: boolean;
  master: number; // 0..1
  music: number; // 0..1
  sfx: number; // 0..1
  ambience: number; // 0..1
}

export type AmbientSceneProfile =
  | 'silent'
  | 'village_outdoors'
  | 'woods_outdoors'
  | 'interior_hearth'
  | 'interior_draft'
  | 'vault_cistern'
  | 'coastal_day'
  | 'coastal_alley'
  | 'shadow_cellar';

export type NamedAudioEvent =
  | 'door_latch'
  | 'cloak_rustle'
  | 'candle_puff'
  | 'floor_bed_creak'
  | 'hearth_crackle'
  | 'dawn_chime'
  | 'fishing_splash'
  | 'fishing_reel'
  | 'dice_roll'
  | 'coin_clink'
  | 'anvil_strike'
  | 'clue_unlock'
  | 'quest_advance'
  | 'quest_complete'
  | 'backstab_crit'
  | 'smoke_poof'
  | 'kunai_throw'
  | 'kunai_clink'
  | 'lantern_snuff'
  | 'guard_suspicious'
  | 'guard_alert'
  | 'cider_pour'
  | 'lute_pluck'
  | 'window_shatter'
  | 'smoke_bomb'
  | 'bell_toll';

export type CombatAudioKind =
  | 'windup_bow'
  | 'slash'
  | 'shoot'
  | 'dodge'
  | 'perfect_dodge'
  | 'hit'
  | 'crit'
  | 'guard'
  | 'posture_break'
  | 'shatter'
  | 'enemy_telegraph'
  | 'playerHurt'
  | 'rune';

const AUDIO_STORAGE_KEY = 'oath_and_vault_audio_v1';

export const DEFAULT_AUDIO_SETTINGS: AudioSettings = {
  muted: false,
  master: 0.85,
  music: 0.48,
  sfx: 0.85,
  ambience: 0.65,
};

function clamp01(v: unknown, fallback: number): number {
  if (typeof v !== 'number' || Number.isNaN(v)) return fallback;
  return Math.max(0, Math.min(1, v));
}

export function loadSavedAudioSettings(): AudioSettings {
  if (typeof window === 'undefined') return { ...DEFAULT_AUDIO_SETTINGS };
  try {
    const raw = window.localStorage.getItem(AUDIO_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_AUDIO_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<AudioSettings>;
    return {
      muted: Boolean(parsed.muted),
      master: clamp01(parsed.master, DEFAULT_AUDIO_SETTINGS.master),
      music: clamp01(parsed.music, DEFAULT_AUDIO_SETTINGS.music),
      sfx: clamp01(parsed.sfx, DEFAULT_AUDIO_SETTINGS.sfx),
      ambience: clamp01(parsed.ambience, DEFAULT_AUDIO_SETTINGS.ambience),
    };
  } catch {
    return { ...DEFAULT_AUDIO_SETTINGS };
  }
}

export function persistAudioSettings(settings: AudioSettings): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(AUDIO_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

interface ActiveAmbientBed {
  profile: AmbientSceneProfile;
  bedGain: GainNode;
  waterGain?: GainNode;
  forgeGain?: GainNode;
  sources: AudioScheduledSourceNode[];
  timers: number[];
}

/**
 * Pure Web Audio procedural SFX, surface-aware foley, combat duel audio,
 * crossfaded per-map ambient beds, and future-proof DLC named event hooks.
 * - Zero external audio files or native deps
 * - Soft dynamics limiter prevents clipping/stacking spam
 * - Unlocks cleanly on first user gesture
 */
class ProceduralAudioSystem {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private ambienceGain: GainNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;

  private whiteNoiseBuf: AudioBuffer | null = null;
  private pinkNoiseBuf: AudioBuffer | null = null;

  private settings: AudioSettings = loadSavedAudioSettings();
  private lastPlayedByTag = new Map<string, number>();
  private unlockListenersBound = false;
  private unlockCallbacks = new Set<() => void>();
  private settingsCallbacks = new Set<(settings: AudioSettings) => void>();

  private activeBed: ActiveAmbientBed | null = null;
  private desiredProfile: AmbientSceneProfile = 'silent';
  private desiredWaterLevel: 'high' | 'low' = 'high';
  private waterProximity = 0.35;
  private forgeProximity = 0;

  constructor() {
    this.bindGestureUnlock();
  }

  getSettings(): AudioSettings {
    return { ...this.settings };
  }

  applySettings(next: Partial<AudioSettings>): AudioSettings {
    this.settings = {
      muted: next.muted !== undefined ? Boolean(next.muted) : this.settings.muted,
      master: next.master !== undefined ? clamp01(next.master, this.settings.master) : this.settings.master,
      music: next.music !== undefined ? clamp01(next.music, this.settings.music) : this.settings.music,
      sfx: next.sfx !== undefined ? clamp01(next.sfx, this.settings.sfx) : this.settings.sfx,
      ambience:
        next.ambience !== undefined
          ? clamp01(next.ambience, this.settings.ambience)
          : this.settings.ambience,
    };
    persistAudioSettings(this.settings);
    this.syncBusGains();
    const snapshot = { ...this.settings };
    this.settingsCallbacks.forEach((cb) => cb(snapshot));
    return snapshot;
  }

  /** Shared Web Audio context + soft-limiter bus for sibling systems like MusicSystem. */
  getSharedOutput(): { ctx: AudioContext; destination: AudioNode } | null {
    if (!this.ctx || !this.compressor || this.ctx.state !== 'running') return null;
    return { ctx: this.ctx, destination: this.compressor };
  }

  onContextUnlocked(cb: () => void): () => void {
    this.unlockCallbacks.add(cb);
    return () => {
      this.unlockCallbacks.delete(cb);
    };
  }

  onSettingsChange(cb: (settings: AudioSettings) => void): () => void {
    this.settingsCallbacks.add(cb);
    return () => {
      this.settingsCallbacks.delete(cb);
    };
  }

  private bindGestureUnlock(): void {
    if (typeof window === 'undefined' || this.unlockListenersBound) return;
    this.unlockListenersBound = true;
    let notified = false;
    const onUnlocked = () => {
      if (notified) return;
      notified = true;
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('click', unlock);
      window.removeEventListener('touchend', unlock);
      window.removeEventListener('keydown', unlock);
      if (this.desiredProfile !== 'silent' && this.activeBed?.profile !== this.desiredProfile) {
        this.startAmbientBed(this.desiredProfile, this.desiredWaterLevel);
      }
      this.unlockCallbacks.forEach((cb) => cb());
    };
    const unlock = () => {
      const ctx = this.ensureContext(true);
      if (!ctx) return;
      if (ctx.state === 'running') {
        onUnlocked();
      } else {
        ctx
          .resume()
          .then(() => {
            if (ctx.state === 'running') onUnlocked();
          })
          .catch(() => {});
      }
    };
    window.addEventListener('pointerdown', unlock, { passive: true });
    window.addEventListener('click', unlock, { passive: true });
    window.addEventListener('touchend', unlock, { passive: true });
    window.addEventListener('keydown', unlock, { passive: true });
  }

  private syncBusGains(): void {
    if (!this.ctx || !this.masterGain || !this.sfxGain || !this.ambienceGain) return;
    const now = this.ctx.currentTime;
    const masterTarget = this.settings.muted ? 0 : this.settings.master;
    this.masterGain.gain.setTargetAtTime(masterTarget, now, 0.035);
    this.sfxGain.gain.setTargetAtTime(this.settings.sfx, now, 0.035);
    this.ambienceGain.gain.setTargetAtTime(this.settings.ambience, now, 0.06);
  }

  private ensureContext(allowWhenMuted = false): AudioContext | null {
    if (!allowWhenMuted && (this.settings.muted || this.settings.master <= 0.001)) return null;
    if (typeof window === 'undefined') return null;

    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      try {
        const ctx = new AudioCtx();
        this.ctx = ctx;

        // Clean mixing bus: sfxGain + ambienceGain -> soft limiter compressor -> masterGain -> destination
        this.sfxGain = ctx.createGain();
        this.ambienceGain = ctx.createGain();
        this.compressor = ctx.createDynamicsCompressor();
        this.compressor.threshold.value = -14;
        this.compressor.knee.value = 12;
        this.compressor.ratio.value = 4;
        this.compressor.attack.value = 0.005;
        this.compressor.release.value = 0.12;
        this.masterGain = ctx.createGain();

        this.sfxGain.connect(this.compressor);
        this.ambienceGain.connect(this.compressor);
        this.compressor.connect(this.masterGain);
        this.masterGain.connect(ctx.destination);

        this.masterGain.gain.value = this.settings.muted ? 0 : this.settings.master;
        this.sfxGain.gain.value = this.settings.sfx;
        this.ambienceGain.gain.value = this.settings.ambience;

        this.buildNoiseBuffers(ctx);
      } catch {
        return null;
      }
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private buildNoiseBuffers(ctx: AudioContext): void {
    // 2s white noise buffer for crisp transient SFX & bursts
    const wLen = Math.floor(ctx.sampleRate * 1.2);
    const wBuf = ctx.createBuffer(1, wLen, ctx.sampleRate);
    const wData = wBuf.getChannelData(0);
    for (let i = 0; i < wLen; i++) {
      wData[i] = Math.random() * 2 - 1;
    }
    this.whiteNoiseBuf = wBuf;

    // 3s soft pink-ish noise buffer (Paul Kellet filter) for warm natural ambient wind/water loops
    const pLen = Math.floor(ctx.sampleRate * 3.0);
    const pBuf = ctx.createBuffer(1, pLen, ctx.sampleRate);
    const pData = pBuf.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < pLen; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      pData[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.09;
      b6 = white * 0.115926;
    }
    // Crossfade loop seam (last 80ms blended into first 80ms) so ambient loops never click
    const fade = Math.min(Math.floor(ctx.sampleRate * 0.08), Math.floor(pLen / 4));
    for (let i = 0; i < fade; i++) {
      const t = i / fade;
      pData[i] = pData[i]! * t + pData[pLen - fade + i]! * (1 - t);
    }
    this.pinkNoiseBuf = pBuf;
  }

  private throttle(tag: string, minGapMs: number): boolean {
    const now = performance.now();
    const prev = this.lastPlayedByTag.get(tag) ?? 0;
    if (now - prev < minGapMs) return true;
    this.lastPlayedByTag.set(tag, now);
    return false;
  }

  private jitter(spread = 0.1): number {
    return 1 + (Math.random() * 2 - 1) * spread;
  }

  private playTone(
    freq: number,
    endFreq: number,
    duration: number,
    type: OscillatorType,
    volume: number,
    delay = 0,
    bus: 'sfx' | 'ambience' = 'sfx',
  ): void {
    const ctx = this.ensureContext();
    const targetBus = bus === 'ambience' ? this.ambienceGain : this.sfxGain;
    if (!ctx || !targetBus || (bus === 'sfx' && this.settings.sfx <= 0.001)) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(20, freq), now);
    if (endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + Math.min(0.012, duration * 0.25));
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(targetBus);
    osc.start(now);
    osc.stop(now + duration + 0.025);
  }

  private playNoise(
    filterFreq: number,
    q: number,
    duration: number,
    volume: number,
    filterType: BiquadFilterType = 'bandpass',
    delay = 0,
    usePink = false,
    bus: 'sfx' | 'ambience' = 'sfx',
    endFilterFreq?: number,
  ): void {
    const ctx = this.ensureContext();
    const targetBus = bus === 'ambience' ? this.ambienceGain : this.sfxGain;
    const buf = usePink ? this.pinkNoiseBuf : this.whiteNoiseBuf;
    if (!ctx || !targetBus || !buf || (bus === 'sfx' && this.settings.sfx <= 0.001)) return;

    const now = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = buf;

    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(Math.max(40, filterFreq), now);
    if (endFilterFreq !== undefined && endFilterFreq !== filterFreq) {
      filter.frequency.exponentialRampToValueAtTime(Math.max(40, endFilterFreq), now + duration);
    }
    filter.Q.setValueAtTime(q, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + Math.min(0.012, duration * 0.25));
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(targetBus);
    const maxOffset = Math.max(0, buf.duration - duration - 0.05);
    src.start(now, Math.random() * maxOffset, duration + 0.02);
  }

  // ===========================================================================
  // 2. SURFACE-AWARE FOOTSTEPS & WORLD FOLEY
  // ===========================================================================

  playStep(tile: GroundTileType, isCisternVault = false): void {
    if (this.throttle('step', 255)) return;
    const j = this.jitter(0.11);
    const fj = this.jitter(0.14);

    if (tile === 'cobble' || tile === 'stone_plaza' || tile === 'sandstone_road') {
      // Crisp cobblestone / sun-baked sandstone tap
      this.playTone(230 * j, 125 * j, 0.042, 'triangle', 0.036);
      this.playNoise(1850 * fj, 2.4, 0.028, 0.026, 'bandpass');
    } else if (tile === 'coastal_sand') {
      // Soft dry beach-sand crunch
      this.playNoise(1550 * fj, 0.9, 0.06, 0.028, 'bandpass', 0, true, 'sfx', 980 * fj);
      this.playTone(104 * j, 68 * j, 0.04, 'sine', 0.018);
    } else if (tile === 'wet_cobble') {
      // Rain-slicked coastal cobblestone tap with soft damp splash
      this.playTone(210 * j, 118 * j, 0.04, 'triangle', 0.03);
      this.playNoise(2400 * fj, 1.8, 0.042, 0.028, 'bandpass');
    } else if (tile === 'stone_floor') {
      if (isCisternVault) {
        // Echoing damp stone step inside Vault I Cistern!
        this.playTone(215 * j, 118 * j, 0.05, 'triangle', 0.042);
        this.playNoise(1600 * fj, 2.0, 0.035, 0.028, 'bandpass');
        // Soft damp cistern slapback echoes
        this.playTone(195 * j, 108 * j, 0.055, 'sine', 0.015, 0.095);
        this.playNoise(1050 * fj, 1.4, 0.045, 0.012, 'lowpass', 0.095);
        this.playNoise(820 * fj, 1.2, 0.05, 0.007, 'lowpass', 0.185);
      } else {
        this.playTone(205 * j, 112 * j, 0.045, 'triangle', 0.032);
        this.playNoise(1450 * fj, 2.0, 0.03, 0.02, 'bandpass');
      }
    } else if (tile === 'bridge' || tile === 'wood_floor' || tile === 'dock_plank' || tile === 'catwalk_wood') {
      // Hollow timber plank tap + subtle intermittent wood creak
      this.playTone(138 * j, 78 * j, 0.068, 'triangle', 0.048);
      this.playNoise(720 * fj, 1.6, 0.04, 0.018, 'bandpass');
      if (Math.random() < 0.36) {
        this.playTone(340 * j, 275 * j, 0.095, 'sawtooth', 0.011, 0.02);
      }
    } else if (tile === 'dirt') {
      // Muted earthy thud on packed dirt
      this.playTone(115 * j, 62 * j, 0.052, 'sine', 0.04);
      this.playNoise(490 * fj, 0.9, 0.048, 0.028, 'lowpass', 0, true);
    } else if (tile === 'rug') {
      // Soft muffled woven rug step
      this.playNoise(360 * fj, 0.8, 0.045, 0.018, 'lowpass', 0, true);
    } else {
      // Soft leafy rustle on grass / tall_grass / flowers
      const lush = tile === 'tall_grass' ? 1.35 : 1.0;
      this.playNoise(1080 * fj, 1.2, 0.065, 0.026 * lush, 'bandpass', 0, true, 'sfx', 720 * fj);
      this.playTone(95 * j, 65 * j, 0.035, 'sine', 0.014);
    }
  }

  playWaterEdge(): void {
    if (this.throttle('water_edge', 420)) return;
    const j = this.jitter(0.14);
    this.playNoise(920 * j, 1.8, 0.14, 0.032, 'bandpass', 0, true, 'sfx', 480 * j);
    this.playTone(620 * j, 980 * j, 0.075, 'sine', 0.018, 0.02);
  }

  playDoor(): void {
    if (this.throttle('door', 180)) return;
    // Wooden latch click + brief warm creak + soft settle thud
    this.playTone(540, 320, 0.035, 'square', 0.028, 0);
    this.playTone(165, 235, 0.13, 'sawtooth', 0.024, 0.03);
    this.playNoise(520, 1.4, 0.1, 0.022, 'bandpass', 0.04, true);
    this.playTone(112, 68, 0.085, 'triangle', 0.048, 0.13);
  }

  playChest(): void {
    if (this.throttle('chest', 220)) return;
    // Iron latch pop + warm treasure arpeggio
    this.playTone(280, 160, 0.05, 'square', 0.035, 0);
    this.playTone(523.25, 523.25, 0.12, 'triangle', 0.06, 0.04);
    this.playTone(659.25, 659.25, 0.12, 'triangle', 0.06, 0.13);
    this.playTone(783.99, 783.99, 0.26, 'triangle', 0.07, 0.22);
  }

  playLootChime(): void {
    if (this.throttle('loot', 110)) return;
    this.playTone(659.25, 659.25, 0.09, 'triangle', 0.045, 0);
    this.playTone(987.77, 987.77, 0.18, 'sine', 0.05, 0.07);
  }

  playCoin(): void {
    if (this.throttle('coin', 90)) return;
    const j = this.jitter(0.06);
    this.playTone(2380 * j, 2520 * j, 0.09, 'sine', 0.04, 0);
    this.playTone(3140 * j, 3260 * j, 0.14, 'triangle', 0.038, 0.045);
  }

  playAnvil(): void {
    if (this.throttle('anvil', 160)) return;
    const j = this.jitter(0.05);
    // Heavy hammer strike + bright ringing steel partials
    this.playTone(145 * j, 62 * j, 0.11, 'triangle', 0.07, 0);
    this.playNoise(1800, 1.5, 0.06, 0.055, 'bandpass', 0);
    this.playTone(1160 * j, 1145 * j, 0.34, 'sine', 0.055, 0.008);
    this.playTone(1745 * j, 1730 * j, 0.26, 'triangle', 0.038, 0.008);
    this.playTone(2680 * j, 2650 * j, 0.18, 'sine', 0.022, 0.01);
  }

  playClueChord(): void {
    if (this.throttle('clue', 260)) return;
    this.playTone(587.33, 587.33, 0.22, 'sine', 0.048, 0); // D5
    this.playTone(880.0, 880.0, 0.26, 'triangle', 0.042, 0.08); // A5
    this.playTone(739.99, 739.99, 0.34, 'sine', 0.045, 0.16); // F#5
  }

  playQuestChord(completed = false): void {
    if (this.throttle('quest', 320)) return;
    this.playTone(392.0, 392.0, 0.15, 'triangle', 0.05, 0); // G4
    this.playTone(493.88, 493.88, 0.15, 'triangle', 0.05, 0.09); // B4
    this.playTone(587.33, 587.33, 0.24, 'triangle', 0.058, 0.18); // D5
    if (completed) {
      this.playTone(783.99, 783.99, 0.42, 'sine', 0.068, 0.28); // G5 resolve
    }
  }

  playUiHover(): void {
    if (this.throttle('ui_hover', 75)) return;
    const j = this.jitter(0.05);
    this.playTone(540 * j, 590 * j, 0.026, 'sine', 0.014);
  }

  playUiBlip(): void {
    if (this.throttle('ui_blip', 45)) return;
    const j = this.jitter(0.05);
    this.playTone(460 * j, 540 * j, 0.042, 'triangle', 0.028);
  }

  // ===========================================================================
  // 3. COMBAT SFX TIED TO `animStyle` & TACTICAL DUELS
  // ===========================================================================

  playWeaponSwing(animStyle: WeaponAnimStyle, comboVariant: 0 | 1 | 2 = 0): void {
    if (this.throttle('swing', 65)) return;
    const j = this.jitter(0.06);

    if (animStyle === 'daggers_dual') {
      // Quick twin high-pitched zip/flick
      this.playNoise(2550 * j, 2.2, 0.065, 0.062, 'bandpass', 0, false, 'sfx', 1500 * j);
      this.playTone(940 * j, 480 * j, 0.055, 'triangle', 0.036, 0);
      this.playNoise(3100 * j, 2.4, 0.065, 0.058, 'bandpass', 0.058, false, 'sfx', 1800 * j);
      this.playTone(1120 * j, 560 * j, 0.055, 'triangle', 0.034, 0.058);
    } else if (animStyle === 'greatsword') {
      // Heavy low air-cleave + ground thump
      this.playNoise(520 * j, 0.9, 0.21, 0.095, 'lowpass', 0, true, 'sfx', 240 * j);
      this.playTone(230 * j, 78 * j, 0.19, 'sawtooth', 0.055, 0);
      this.playTone(92 * j, 44 * j, 0.16, 'sine', 0.075, 0.06);
    } else if (animStyle === 'staff') {
      // Airy arcane pulse hum
      this.playTone(360 * j, 640 * j, 0.17, 'sine', 0.055, 0);
      this.playTone(720 * j, 960 * j, 0.15, 'triangle', 0.034, 0.03);
      this.playNoise(1650 * j, 2.8, 0.13, 0.028, 'bandpass', 0.02, true);
    } else if (animStyle === 'bow') {
      // Crisp arrow release twang + feathered air zip
      this.playTone(285 * j, 125 * j, 0.11, 'triangle', 0.065, 0);
      this.playTone(540 * j, 220 * j, 0.075, 'sine', 0.035, 0.01);
      this.playNoise(2600 * j, 2.5, 0.08, 0.042, 'bandpass', 0.015, false, 'sfx', 1400 * j);
    } else {
      // Longsword: crisp steel whoosh rising slightly across the 3-hit combo!
      const comboPitch = comboVariant === 2 ? 1.24 : comboVariant === 1 ? 1.12 : 1.0;
      this.playNoise(
        1350 * comboPitch * j,
        1.4,
        comboVariant === 2 ? 0.14 : 0.11,
        0.075,
        'bandpass',
        0,
        false,
        'sfx',
        680 * comboPitch * j,
      );
      this.playTone(540 * comboPitch * j, 195 * comboPitch * j, 0.095, 'triangle', 0.048, 0);
      if (comboVariant === 2) {
        // Extra crisp steel ring on 3rd-hit piercing thrust
        this.playTone(1320 * j, 1180 * j, 0.13, 'sine', 0.03, 0.02);
      }
    }
  }

  playBowDraw(): void {
    if (this.throttle('bow_draw', 120)) return;
    const j = this.jitter(0.06);
    // Subtle taut wood/string creak during bow draw anticipation
    this.playTone(190 * j, 265 * j, 0.1, 'triangle', 0.024, 0);
    this.playNoise(1100 * j, 2.0, 0.085, 0.018, 'bandpass', 0, true);
  }

  playSlash(): void {
    this.playWeaponSwing('longsword', 0);
  }

  playShoot(): void {
    this.playWeaponSwing('bow', 0);
  }

  playDodge(): void {
    if (this.throttle('dodge', 120)) return;
    const j = this.jitter(0.09);
    // Cloth roll whoosh
    this.playNoise(540 * j, 0.9, 0.16, 0.06, 'lowpass', 0, true, 'sfx', 280 * j);
    this.playTone(230 * j, 135 * j, 0.11, 'sine', 0.032);
  }

  playPerfectDodge(): void {
    if (this.throttle('perfect', 160)) return;
    // Crisp resonant PERFECT! chime (octave fifth shimmer)
    this.playTone(880, 880, 0.16, 'sine', 0.062, 0);
    this.playTone(1318.5, 1318.5, 0.22, 'triangle', 0.058, 0.045);
    this.playTone(1760, 1760, 0.26, 'sine', 0.042, 0.09);
  }

  playGuardClang(): void {
    if (this.throttle('guard', 70)) return;
    const j = this.jitter(0.07);
    // Metallic GUARD clang (inharmonic steel ring)
    this.playTone(760 * j, 710 * j, 0.16, 'square', 0.045, 0);
    this.playTone(1210 * j, 1180 * j, 0.2, 'triangle', 0.055, 0);
    this.playTone(1740 * j, 1690 * j, 0.15, 'sine', 0.035, 0.008);
    this.playNoise(2200 * j, 2.2, 0.055, 0.048, 'bandpass');
  }

  playPostureBreak(): void {
    if (this.throttle('break', 120)) return;
    // Punchy BREAK! posture shatter
    this.playTone(140, 48, 0.22, 'sawtooth', 0.085, 0);
    this.playNoise(1450, 1.1, 0.16, 0.085, 'bandpass', 0, false, 'sfx', 480);
    this.playTone(620, 930, 0.18, 'triangle', 0.055, 0.04);
    this.playTone(1240, 1560, 0.22, 'sine', 0.042, 0.08);
  }

  playIceShatter(): void {
    if (this.throttle('shatter', 120)) return;
    // Cascading crystalline SHATTER! ice burst
    this.playNoise(3400, 1.6, 0.19, 0.078, 'highpass', 0);
    const notes = [1760, 2349, 2793, 3520];
    notes.forEach((f, idx) => {
      this.playTone(f * this.jitter(0.05), f * 0.72, 0.14, 'triangle', 0.045, idx * 0.025);
    });
    this.playTone(175, 72, 0.14, 'sine', 0.06, 0);
  }

  playEnemyTelegraph(): void {
    if (this.throttle('telegraph', 170)) return;
    const j = this.jitter(0.05);
    // Subtle high glint tick you can react to by ear
    this.playTone(1480 * j, 1980 * j, 0.075, 'sine', 0.032, 0);
    this.playTone(2220 * j, 2480 * j, 0.05, 'triangle', 0.02, 0.025);
  }

  playHit(isCrit = false): void {
    if (this.throttle('hit', 55)) return;
    const j = this.jitter(0.09);
    this.playTone((isCrit ? 195 : 158) * j, 58 * j, 0.11, 'square', isCrit ? 0.072 : 0.052);
    this.playNoise(920 * j, 1.2, 0.07, 0.058);
    if (isCrit) {
      this.playTone(660 * j, 920 * j, 0.16, 'triangle', 0.052, 0.025);
    }
  }

  playPlayerHurt(): void {
    if (this.throttle('player_hurt', 140)) return;
    this.playTone(180, 68, 0.19, 'sawtooth', 0.072);
    this.playNoise(420, 1.0, 0.13, 0.055, 'lowpass', 0, true);
  }

  playRune(element: Exclude<RuneElement, 'none'>): void {
    if (this.throttle('rune', 90)) return;
    const j = this.jitter(0.06);
    if (element === 'fire') {
      // Warm fire flare + ember crackle
      this.playNoise(820 * j, 0.9, 0.24, 0.082, 'bandpass', 0, true, 'sfx', 380);
      this.playTone(230 * j, 510 * j, 0.16, 'sawtooth', 0.042, 0);
      this.playNoise(2800 * j, 3.0, 0.05, 0.032, 'bandpass', 0.09);
      this.playNoise(3300 * j, 3.0, 0.045, 0.028, 'bandpass', 0.15);
    } else if (element === 'frost') {
      // Crystalline high chime cast
      this.playTone(988 * j, 1480 * j, 0.18, 'sine', 0.055, 0);
      this.playTone(1318 * j, 1760 * j, 0.22, 'triangle', 0.045, 0.045);
      this.playNoise(3200 * j, 3.2, 0.11, 0.026, 'highpass', 0.02);
    } else {
      // Shadow low phase-whoosh
      this.playNoise(420 * j, 1.2, 0.24, 0.068, 'bandpass', 0, true, 'sfx', 180);
      this.playTone(260 * j, 145 * j, 0.28, 'sine', 0.06, 0);
      this.playTone(390 * j, 220 * j, 0.24, 'triangle', 0.035, 0.04);
    }
  }

  playCombatEvent(
    kind: CombatAudioKind,
    opts?: {
      element?: Exclude<RuneElement, 'none'>;
      animStyle?: WeaponAnimStyle;
      comboVariant?: 0 | 1 | 2;
    },
  ): void {
    switch (kind) {
      case 'windup_bow':
        this.playBowDraw();
        break;
      case 'slash':
        this.playWeaponSwing(opts?.animStyle ?? 'longsword', opts?.comboVariant ?? 0);
        break;
      case 'shoot':
        this.playWeaponSwing(opts?.animStyle ?? 'bow', opts?.comboVariant ?? 0);
        break;
      case 'dodge':
        this.playDodge();
        break;
      case 'perfect_dodge':
        this.playPerfectDodge();
        break;
      case 'hit':
        this.playHit(false);
        break;
      case 'crit':
        this.playHit(true);
        break;
      case 'guard':
        this.playGuardClang();
        break;
      case 'posture_break':
        this.playPostureBreak();
        break;
      case 'shatter':
        this.playIceShatter();
        break;
      case 'enemy_telegraph':
        this.playEnemyTelegraph();
        break;
      case 'playerHurt':
        this.playPlayerHurt();
        break;
      case 'rune':
        if (opts?.element) this.playRune(opts.element);
        break;
    }
  }

  playPuzzleClick(): void {
    if (this.throttle('puzzle_click', 100)) return;
    this.playTone(140, 92, 0.09, 'square', 0.05);
    this.playTone(523, 659, 0.18, 'triangle', 0.055, 0.06);
  }

  playWaterDrain(): void {
    if (this.throttle('water_drain', 250)) return;
    this.playNoise(360, 0.7, 0.52, 0.078, 'lowpass', 0, true, 'sfx', 180);
    this.playTone(130, 76, 0.4, 'triangle', 0.065);
    this.playTone(392, 523, 0.24, 'sine', 0.045, 0.18);
    // Quiet Vault cistern rush immediately when sluice drains!
    this.setVaultWaterLevel('low');
  }

  // ===========================================================================
  // 4. SUBTLE PROCEDURAL AMBIENT BEDS (Crossfaded Per Map!)
  // ===========================================================================

  setAmbientScene(profile: AmbientSceneProfile, waterLevel: 'high' | 'low' = 'high'): void {
    this.desiredProfile = profile;
    this.desiredWaterLevel = waterLevel;

    if (this.activeBed?.profile === profile) {
      this.setVaultWaterLevel(waterLevel);
      return;
    }

    if (!this.ctx || this.ctx.state !== 'running') {
      // Will start automatically on first user gesture via bindGestureUnlock()
      return;
    }

    this.startAmbientBed(profile, waterLevel);
  }

  setVaultWaterLevel(waterLevel: 'high' | 'low'): void {
    this.desiredWaterLevel = waterLevel;
    if (!this.ctx || !this.activeBed || this.activeBed.profile !== 'vault_cistern') return;
    if (this.activeBed.waterGain) {
      const target = waterLevel === 'low' ? 0.014 : 0.048;
      this.activeBed.waterGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.45);
    }
  }

  /** Smoothly adjusts local water/forge ambience in Alderbrook based on player proximity (0..1) */
  updateOutdoorProximity(waterProx: number, forgeProx: number): void {
    this.waterProximity = Math.max(0, Math.min(1, waterProx));
    this.forgeProximity = Math.max(0, Math.min(1, forgeProx));
    if (!this.ctx || !this.activeBed || this.activeBed.profile !== 'village_outdoors') return;
    const now = this.ctx.currentTime;
    if (this.activeBed.waterGain) {
      this.activeBed.waterGain.gain.setTargetAtTime(0.014 + this.waterProximity * 0.028, now, 0.25);
    }
    if (this.activeBed.forgeGain) {
      this.activeBed.forgeGain.gain.setTargetAtTime(this.forgeProximity * 0.028, now, 0.25);
    }
  }

  private stopAmbientBed(bed: ActiveAmbientBed | null, fadeSec = 0.85): void {
    if (!bed || !this.ctx) return;
    for (const id of bed.timers) window.clearTimeout(id);
    bed.timers.length = 0;

    const now = this.ctx.currentTime;
    try {
      bed.bedGain.gain.cancelScheduledValues(now);
      bed.bedGain.gain.setValueAtTime(Math.max(0.0001, bed.bedGain.gain.value), now);
      bed.bedGain.gain.linearRampToValueAtTime(0.0001, now + fadeSec);
    } catch {
      // Ignore if context already closed
    }

    const stopAt = now + fadeSec + 0.06;
    for (const src of bed.sources) {
      try {
        src.stop(stopAt);
      } catch {
        // Already stopped
      }
    }
  }

  private startAmbientBed(profile: AmbientSceneProfile, waterLevel: 'high' | 'low'): void {
    const ctx = this.ensureContext(true);
    if (!ctx || !this.ambienceGain || !this.pinkNoiseBuf) return;

    const prev = this.activeBed;
    this.stopAmbientBed(prev, 0.9);
    this.activeBed = null;

    if (profile === 'silent') return;

    const now = ctx.currentTime;
    const bedGain = ctx.createGain();
    bedGain.gain.setValueAtTime(0.0001, now);
    bedGain.gain.linearRampToValueAtTime(1.0, now + 1.0);
    bedGain.connect(this.ambienceGain);

    const sources: AudioScheduledSourceNode[] = [];
    const timers: number[] = [];

    const addLoopLayer = (
      filterType: BiquadFilterType,
      freq: number,
      q: number,
      level: number,
      lfoRate?: number,
      lfoDepth?: number,
    ): GainNode => {
      const src = ctx.createBufferSource();
      src.buffer = this.pinkNoiseBuf;
      src.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = filterType;
      filter.frequency.value = freq;
      filter.Q.value = q;

      const g = ctx.createGain();
      g.gain.value = level;

      if (lfoRate && lfoDepth) {
        const lfo = ctx.createOscillator();
        const lfoGain = ctx.createGain();
        lfo.type = 'sine';
        lfo.frequency.value = lfoRate;
        lfoGain.gain.value = lfoDepth;
        lfo.connect(lfoGain);
        lfoGain.connect(filter.frequency);
        lfo.start(now);
        sources.push(lfo);
      }

      src.connect(filter);
      filter.connect(g);
      g.connect(bedGain);
      src.start(now, Math.random() * 1.5);
      sources.push(src);
      return g;
    };

    const schedulePeriodic = (minMs: number, maxMs: number, fn: () => void) => {
      const tick = () => {
        if (this.activeBed?.bedGain !== bedGain) return;
        if (!this.settings.muted && this.settings.ambience > 0.01) {
          fn();
        }
        const nextId = window.setTimeout(tick, minMs + Math.random() * (maxMs - minMs));
        timers.push(nextId);
      };
      const firstId = window.setTimeout(tick, minMs * 0.6 + Math.random() * minMs);
      timers.push(firstId);
    };

    let waterGain: GainNode | undefined;
    let forgeGain: GainNode | undefined;

    if (profile === 'village_outdoors') {
      // Soft breeze through Alderbrook leaves + nearby brook murmur + forge warmth near smithy
      addLoopLayer('bandpass', 340, 0.85, 0.032, 0.14, 95);
      waterGain = addLoopLayer('bandpass', 720, 1.1, 0.016 + this.waterProximity * 0.025, 0.22, 110);
      forgeGain = addLoopLayer('lowpass', 240, 0.9, this.forgeProximity * 0.028);
      schedulePeriodic(1100, 2600, () => {
        if (this.forgeProximity > 0.22) {
          this.playNoise(2600 * this.jitter(0.2), 3.2, 0.028, 0.016 * this.forgeProximity, 'bandpass', 0, false, 'ambience');
        }
      });
    } else if (profile === 'woods_outdoors') {
      // Forest wind canopy + stream murmur + rare soft woodland bird note
      addLoopLayer('bandpass', 390, 0.9, 0.038, 0.16, 120);
      waterGain = addLoopLayer('bandpass', 780, 1.2, 0.02, 0.25, 120);
      schedulePeriodic(4500, 9500, () => {
        const f = 1750 * this.jitter(0.15);
        this.playTone(f, f * 1.18, 0.075, 'sine', 0.012, 0, 'ambience');
        this.playTone(f * 1.15, f * 0.96, 0.09, 'sine', 0.01, 0.11, 'ambience');
      });
    } else if (profile === 'interior_hearth') {
      // Cozy muffled room warmth + intermittent subtle hearth/coal crackles
      addLoopLayer('lowpass', 180, 0.7, 0.024);
      addLoopLayer('bandpass', 260, 1.0, 0.016, 0.35, 55);
      schedulePeriodic(650, 2100, () => {
        this.playNoise(2400 * this.jitter(0.25), 3.4, 0.024, 0.018, 'bandpass', 0, false, 'ambience');
        if (Math.random() < 0.3) {
          this.playNoise(3100 * this.jitter(0.2), 3.8, 0.018, 0.013, 'bandpass', 0.07, false, 'ambience');
        }
      });
    } else if (profile === 'interior_draft') {
      // Watchtower quiet room stillness + occasional eerie draft through stone slit
      addLoopLayer('lowpass', 160, 0.8, 0.02);
      addLoopLayer('bandpass', 480, 2.2, 0.011, 0.11, 140);
    } else if (profile === 'vault_cistern') {
      // Echoing subterranean stone resonance + rushing water (quiets when sluice drains!) + water drips
      const drone = ctx.createOscillator();
      const droneGain = ctx.createGain();
      drone.type = 'sine';
      drone.frequency.value = 68;
      droneGain.gain.value = 0.018;
      drone.connect(droneGain);
      droneGain.connect(bedGain);
      drone.start(now);
      sources.push(drone);

      addLoopLayer('lowpass', 210, 0.9, 0.026);
      const waterLvl = waterLevel === 'low' ? 0.014 : 0.048;
      waterGain = addLoopLayer('bandpass', 580, 0.95, waterLvl, 0.28, 130);

      schedulePeriodic(2400, 6200, () => {
        // Distant echoing cistern water drip!
        const baseF = 1180 * this.jitter(0.22);
        this.playTone(baseF, baseF * 1.48, 0.065, 'sine', 0.022, 0, 'ambience');
        this.playTone(baseF * 0.98, baseF * 1.42, 0.07, 'sine', 0.009, 0.14, 'ambience');
      });
    } else if (profile === 'coastal_day') {
      // Rhythmic sunlit ocean surf swell + airy cliff breeze + sparse distant gull call
      waterGain = addLoopLayer('bandpass', 460, 0.75, 0.036, 0.14, 190);
      addLoopLayer('bandpass', 1150, 0.9, 0.014, 0.11, 210);
      schedulePeriodic(5500, 11500, () => {
        const f = 1480 * this.jitter(0.12);
        this.playTone(f * 1.15, f * 0.78, 0.22, 'sine', 0.014, 0, 'ambience');
        this.playTone(f * 1.05, f * 0.72, 0.18, 'sine', 0.01, 0.28, 'ambience');
      });
    } else if (profile === 'coastal_alley') {
      // Soft harbor tide lap + fine drizzle hush + occasional creaking mooring timber
      waterGain = addLoopLayer('bandpass', 520, 0.9, 0.032, 0.18, 160);
      addLoopLayer('highpass', 1800, 0.7, 0.011, 0.12, 220);
      schedulePeriodic(3200, 7400, () => {
        // Slow creaking dock timber / mooring rope groan
        const baseF = 148 * this.jitter(0.14);
        this.playTone(baseF, baseF * 0.84, 0.28, 'sawtooth', 0.012, 0, 'ambience');
      });
    } else if (profile === 'shadow_cellar') {
      // Muffled subterranean cellar hush + low candle draft + sparse stone drip
      addLoopLayer('lowpass', 175, 0.85, 0.022);
      addLoopLayer('bandpass', 320, 1.5, 0.01, 0.15, 70);
      schedulePeriodic(3600, 8200, () => {
        const f = 980 * this.jitter(0.2);
        this.playTone(f, f * 1.38, 0.055, 'sine', 0.016, 0, 'ambience');
      });
    }

    this.activeBed = {
      profile,
      bedGain,
      waterGain,
      forgeGain,
      sources,
      timers,
    };
  }

  // ===========================================================================
  // 5. FUTURE-PROOF NAMED EVENT HOOK API (For Future DLCs & Cutscenes)
  // ===========================================================================

  playEvent(event: NamedAudioEvent): void {
    switch (event) {
      case 'door_latch':
        this.playDoor();
        break;
      case 'cloak_rustle':
        this.playNoise(980 * this.jitter(0.1), 1.1, 0.18, 0.036, 'bandpass', 0, true, 'sfx', 540);
        break;
      case 'candle_puff':
        this.playNoise(1350, 1.3, 0.16, 0.038, 'bandpass', 0, true, 'sfx', 420);
        this.playTone(220, 130, 0.1, 'sine', 0.016, 0.02);
        break;
      case 'floor_bed_creak':
        this.playTone(185 * this.jitter(0.08), 135, 0.22, 'sawtooth', 0.018, 0);
        this.playTone(290 * this.jitter(0.08), 240, 0.18, 'triangle', 0.015, 0.06);
        break;
      case 'hearth_crackle':
        this.playNoise(2600 * this.jitter(0.2), 3.4, 0.035, 0.03, 'bandpass');
        this.playNoise(1950 * this.jitter(0.2), 3.0, 0.03, 0.022, 'bandpass', 0.06);
        break;
      case 'dawn_chime':
        this.playTone(523.25, 523.25, 0.28, 'sine', 0.042, 0);
        this.playTone(659.25, 659.25, 0.3, 'sine', 0.042, 0.14);
        this.playTone(783.99, 783.99, 0.42, 'triangle', 0.048, 0.28);
        this.playTone(1046.5, 1046.5, 0.55, 'sine', 0.044, 0.44);
        break;
      case 'fishing_splash':
        this.playNoise(1150, 1.6, 0.22, 0.055, 'bandpass', 0, true, 'sfx', 420);
        this.playTone(460, 880, 0.09, 'sine', 0.032, 0.04);
        break;
      case 'fishing_reel':
        for (let i = 0; i < 4; i++) {
          this.playTone(880 + i * 70, 620, 0.03, 'square', 0.022, i * 0.045);
        }
        break;
      case 'dice_roll':
        for (let i = 0; i < 4; i++) {
          this.playTone(640 * this.jitter(0.2), 420, 0.032, 'triangle', 0.03, i * 0.048);
          this.playNoise(1800 * this.jitter(0.15), 2.2, 0.024, 0.022, 'bandpass', i * 0.048);
        }
        break;
      case 'coin_clink':
        this.playCoin();
        break;
      case 'anvil_strike':
        this.playAnvil();
        break;
      case 'clue_unlock':
        this.playClueChord();
        break;
      case 'quest_advance':
        this.playQuestChord(false);
        break;
      case 'quest_complete':
        this.playQuestChord(true);
        break;
      case 'backstab_crit':
        // Crisp muffled steel draw + sharp high glint + deep impact thump
        this.playNoise(2800, 2.4, 0.09, 0.055, 'bandpass', 0, false, 'sfx', 1100);
        this.playTone(1320, 880, 0.075, 'triangle', 0.062, 0.015);
        this.playTone(165, 58, 0.14, 'sine', 0.085, 0.02);
        break;
      case 'smoke_poof':
        // Soft dense alchemical powder burst + swirling hiss
        this.playTone(180, 62, 0.14, 'sine', 0.075, 0);
        this.playNoise(920, 0.9, 0.32, 0.075, 'lowpass', 0.01, true, 'sfx', 280);
        break;
      case 'kunai_throw':
        // Fast metallic air-whip flick
        this.playNoise(3400 * this.jitter(0.1), 3.0, 0.065, 0.045, 'bandpass', 0, false, 'sfx', 1800);
        this.playTone(1450, 780, 0.06, 'sine', 0.032, 0);
        break;
      case 'kunai_clink':
        // Crisp metallic stone/iron lure clink!
        this.playTone(2180 * this.jitter(0.08), 1920, 0.075, 'triangle', 0.048, 0);
        this.playTone(3240 * this.jitter(0.08), 2860, 0.05, 'sine', 0.03, 0.02);
        break;
      case 'lantern_snuff':
        // Glass ping + flame hiss puff
        this.playTone(1680, 1220, 0.055, 'sine', 0.036, 0);
        this.playNoise(1500, 1.4, 0.18, 0.05, 'bandpass', 0.02, true, 'sfx', 420);
        break;
      case 'guard_suspicious':
        // Low crisp wooden tension pip (`?`)
        this.playTone(390, 480, 0.08, 'triangle', 0.042, 0);
        break;
      case 'guard_alert':
        // Sharp metallic alert sting (`!`)
        this.playTone(587.33, 880, 0.09, 'sawtooth', 0.048, 0);
        this.playTone(880, 1174.66, 0.11, 'triangle', 0.052, 0.06);
        break;
      case 'cider_pour':
        // Warm tavern cask pour + cozy pewter tankard clink
        this.playNoise(780, 1.4, 0.24, 0.042, 'bandpass', 0, true, 'sfx', 320);
        this.playTone(340, 520, 0.14, 'sine', 0.022, 0.04);
        this.playTone(1180 * this.jitter(0.06), 980, 0.08, 'triangle', 0.032, 0.22);
        break;
      case 'lute_pluck': {
        // Gentle medieval tavern lute 2-note pentatonic pluck (D major / Dorian warmth)
        const scale = [293.66, 329.63, 369.99, 440.0, 493.88, 587.33];
        const root = scale[Math.floor(Math.random() * scale.length)] ?? 329.63;
        const fifth = scale[Math.min(scale.length - 1, Math.floor(Math.random() * scale.length))] ?? 440;
        this.playTone(root, root * 0.996, 0.26, 'triangle', 0.022, 0, 'ambience');
        this.playTone(root * 2, root * 1.99, 0.12, 'sine', 0.01, 0, 'ambience');
        this.playTone(fifth, fifth * 0.996, 0.28, 'triangle', 0.018, 0.22, 'ambience');
        break;
      }
      case 'window_shatter': {
        // Sharp window-pane fracture + cascading crystalline glass shards
        this.playNoise(3400, 1.4, 0.14, 0.09, 'highpass', 0);
        this.playNoise(1950, 1.8, 0.22, 0.065, 'bandpass', 0.02, false, 'sfx', 950);
        this.playTone(210, 78, 0.12, 'triangle', 0.06, 0);
        const shards = [2150, 3180, 2640, 3890, 2940, 4220];
        shards.forEach((f, idx) => {
          const j = this.jitter(0.08);
          this.playTone(f * j, f * 0.84 * j, 0.085, 'triangle', 0.04, 0.03 + idx * 0.045);
        });
        break;
      }
      case 'smoke_bomb': {
        // Crisp alchemical pop + dense swirling shadow-smoke hiss
        this.playTone(195, 54, 0.16, 'sine', 0.09, 0);
        this.playNoise(2600, 1.6, 0.06, 0.065, 'bandpass', 0);
        this.playNoise(1020, 0.85, 0.42, 0.085, 'lowpass', 0.015, true, 'sfx', 240);
        this.playTone(340, 145, 0.26, 'triangle', 0.03, 0.03);
        break;
      }
      case 'bell_toll': {
        // Deep resonant bronze watchtower bell toll with metallic overtones
        this.playTone(220, 218, 1.25, 'sine', 0.075, 0);
        this.playTone(261.63, 259, 0.95, 'triangle', 0.042, 0);
        this.playTone(330, 327, 0.82, 'sine', 0.038, 0.01);
        this.playTone(660, 648, 0.35, 'triangle', 0.03, 0);
        this.playNoise(1600, 3.0, 0.05, 0.035, 'bandpass', 0);
        break;
      }
    }
  }

  /** Muffled cloth-sole footstep while crouching in stealth */
  playStealthStep(): void {
    if (this.throttle('stealth_step', 360)) return;
    this.playNoise(540 * this.jitter(0.15), 1.0, 0.055, 0.016, 'lowpass', 0, true);
  }
}

export const audioSystem = new ProceduralAudioSystem();
