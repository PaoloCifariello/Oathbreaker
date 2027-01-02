import type { MapDefinition, TimeOfDay } from '@/types/game';
import { audioSystem, type AudioSettings } from './AudioSystem';

export type MusicTrackId =
  | 'silent'
  | 'village_day'
  | 'tavern_hearth'
  | 'night_mystery'
  | 'coast_harbor';

export type PlayableMusicTrackId = Exclude<MusicTrackId, 'silent'>;

/**
 * Optional drop-in external track map (e.g. `public/assets/audio/music/village_day.mp3` or `.ogg`).
 * Leave empty for zero network requests / zero 404 console spam; when populated, streams and loops
 * through the exact same `musicGain` + low-pass muffle bus with transparent acoustic fallback.
 */
export const EXTERNAL_MUSIC_TRACKS: Partial<Record<PlayableMusicTrackId, string>> = {};

export function registerExternalMusicTrack(trackId: PlayableMusicTrackId, url: string): void {
  EXTERNAL_MUSIC_TRACKS[trackId] = url;
}

/** Pure, pack-agnostic resolver mapping current map, time phase, and prologue stage to a theme. */
export function resolveMusicTrack(
  map: MapDefinition,
  timeOfDay: TimeOfDay,
  prologueStage?: unknown,
): MusicTrackId {
  const isMidnight = timeOfDay === 'night' || prologueStage === 'night_pursuit';

  // Taverns (*_inn_int & *_inn_upstairs_int) play warm 3/4 waltz when lively, or tense night_mystery at midnight
  if (map.id.endsWith('_inn_int') || map.id.endsWith('_inn_upstairs_int')) {
    return isMidnight ? 'night_mystery' : 'tavern_hearth';
  }
  if (isMidnight) {
    return 'night_mystery';
  }
  if (
    map.id === 'alderbrook_tower_int' ||
    map.id === 'vault1_cistern' ||
    map.lightingPreset === 'coastal_night' ||
    map.lightingPreset === 'cellar_undercroft' ||
    map.lightingPreset === 'night'
  ) {
    return 'night_mystery';
  }
  if (map.lightingPreset === 'coastal_day') {
    return 'coast_harbor';
  }
  return 'village_day';
}

const CROSSFADE_SEC = 1.1;
const MUFFLE_OPEN_HZ = 18000;
const MUFFLE_CLOSED_HZ = 750;

// Pitch helpers (Hz) for warm D-major / D-minor / G-Mixolydian acoustic progressions
const N: Record<string, number> = {
  A1: 55.0,
  Bb1: 58.27,
  D2: 73.42,
  G2: 98.0,
  A2: 110.0,
  B2: 123.47,
  C3: 130.81,
  D3: 146.83,
  E3: 164.81,
  F3: 174.61,
  Fs3: 185.0,
  G3: 196.0,
  A3: 220.0,
  Bb3: 233.08,
  B3: 246.94,
  C4: 261.63,
  Cs4: 277.18,
  D4: 293.66,
  E4: 329.63,
  F4: 349.23,
  Fs4: 369.99,
  G4: 392.0,
  A4: 440.0,
  Bb4: 466.16,
  B4: 493.88,
  C5: 523.25,
  Cs5: 554.37,
  D5: 587.33,
  E5: 659.25,
  Fs5: 739.99,
  G5: 783.99,
};

interface ActiveTrackSlot {
  runId: number;
  trackId: PlayableMusicTrackId;
  gain: GainNode;
  timerId: number | null;
  audioEl?: HTMLAudioElement;
  mediaSource?: MediaElementAudioSourceNode;
  murmurNodes?: AudioScheduledSourceNode[];
}

/**
 * Decoupled acoustic background music engine sharing AudioSystem's Web Audio context & master limiter.
 * - 5 themes (strictly warm low-pass triangle/sine acoustic plucks, flute, wood-tap & cello pad)
 * - Clean ~1.1s crossfades with zero overlapping double-loops
 * - Smooth low-pass modal/dialogue muffling (`setMuffled`)
 * - Optional drop-in `.mp3`/`.ogg` external track streaming with transparent generative fallback
 */
class AtmosphericMusicSystem {
  private muffleFilter: BiquadFilterNode | null = null;
  private musicBusGain: GainNode | null = null;
  private boundCtx: AudioContext | null = null;

  private desiredTrack: MusicTrackId = 'silent';
  private activeSlot: ActiveTrackSlot | null = null;
  private runSeq = 1;
  private uiMuffled = false;
  private roomMuffled = false;
  private musicLevel = audioSystem.getSettings().music;

  constructor() {
    audioSystem.onContextUnlocked(() => {
      if (this.desiredTrack !== 'silent' && this.activeSlot?.trackId !== this.desiredTrack) {
        this.startTrack(this.desiredTrack);
      }
    });
    audioSystem.onSettingsChange((settings: AudioSettings) => {
      this.musicLevel = settings.music;
      this.syncBusGain();
    });
  }

  getTrack(): MusicTrackId {
    return this.desiredTrack;
  }

  setTrack(trackId: MusicTrackId): void {
    if (trackId === this.desiredTrack) return;
    this.desiredTrack = trackId;

    if (trackId === 'silent') {
      this.fadeOutActive();
      return;
    }

    const shared = audioSystem.getSharedOutput();
    if (!shared) {
      // Deferred cleanly until first user interaction unlocks AudioContext
      return;
    }
    this.startTrack(trackId);
  }

  setMuffled(muffled: boolean): void {
    if (this.uiMuffled === muffled) return;
    this.uiMuffled = muffled;
    this.syncMuffleFilter();
  }

  /** Applies diegetic room acoustics muffling (e.g. tavern music heard through upstairs floorboards). */
  setRoomMuffled(muffled: boolean): void {
    if (this.roomMuffled === muffled) return;
    this.roomMuffled = muffled;
    this.syncMuffleFilter();
  }

  private syncMuffleFilter(): void {
    if (!this.boundCtx || !this.muffleFilter) return;
    const isMuffled = this.uiMuffled || this.roomMuffled;
    const now = this.boundCtx.currentTime;
    this.muffleFilter.frequency.setTargetAtTime(
      isMuffled ? MUFFLE_CLOSED_HZ : MUFFLE_OPEN_HZ,
      now,
      0.14,
    );
  }

  private ensureBus(): { ctx: AudioContext; input: AudioNode } | null {
    const shared = audioSystem.getSharedOutput();
    if (!shared) return null;

    if (this.boundCtx !== shared.ctx || !this.muffleFilter || !this.musicBusGain) {
      this.boundCtx = shared.ctx;
      const filter = shared.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.Q.value = 0.7;
      filter.frequency.value =
        this.uiMuffled || this.roomMuffled ? MUFFLE_CLOSED_HZ : MUFFLE_OPEN_HZ;

      const bus = shared.ctx.createGain();
      bus.gain.value = this.musicLevel;

      filter.connect(bus);
      bus.connect(shared.destination);

      this.muffleFilter = filter;
      this.musicBusGain = bus;
    }

    return { ctx: shared.ctx, input: this.muffleFilter };
  }

  private syncBusGain(): void {
    if (!this.boundCtx || !this.musicBusGain) return;
    this.musicBusGain.gain.setTargetAtTime(this.musicLevel, this.boundCtx.currentTime, 0.045);
  }

  private fadeOutActive(): void {
    const prev = this.activeSlot;
    this.activeSlot = null;
    if (!prev) return;

    if (prev.timerId !== null) {
      window.clearTimeout(prev.timerId);
      prev.timerId = null;
    }

    const ctx = this.boundCtx;
    if (ctx) {
      const now = ctx.currentTime;
      try {
        // Capture current ramp gain BEFORE cancelling scheduled values so rapid switches never pop
        const currentGain = Math.max(0.0001, prev.gain.gain.value);
        prev.gain.gain.cancelScheduledValues(now);
        prev.gain.gain.setValueAtTime(currentGain, now);
        prev.gain.gain.linearRampToValueAtTime(0.0001, now + CROSSFADE_SEC);
      } catch {
        // Ignore if context closed
      }
      const stopAt = now + CROSSFADE_SEC + 0.08;
      for (const node of prev.murmurNodes ?? []) {
        try {
          node.stop(stopAt);
        } catch {
          // Already stopped
        }
      }
    }

    window.setTimeout(() => {
      try {
        prev.audioEl?.pause();
        if (prev.audioEl) prev.audioEl.src = '';
        prev.mediaSource?.disconnect();
        prev.gain.disconnect();
      } catch {
        // Ignore teardown race
      }
    }, Math.round((CROSSFADE_SEC + 0.14) * 1000));
  }

  private startTrack(trackId: PlayableMusicTrackId): void {
    const bus = this.ensureBus();
    if (!bus) return;

    this.fadeOutActive();

    const { ctx, input } = bus;
    const now = ctx.currentTime;
    const trackGain = ctx.createGain();
    trackGain.gain.setValueAtTime(0.0001, now);
    trackGain.gain.linearRampToValueAtTime(1.0, now + CROSSFADE_SEC);
    trackGain.connect(input);

    const slot: ActiveTrackSlot = {
      runId: this.runSeq++,
      trackId,
      gain: trackGain,
      timerId: null,
    };
    this.activeSlot = slot;

    const externalUrl = EXTERNAL_MUSIC_TRACKS[trackId];
    if (externalUrl && typeof Audio !== 'undefined') {
      this.startExternalStream(slot, ctx, externalUrl);
      return;
    }

    this.startGenerativeLoop(slot, ctx);
  }

  private startExternalStream(
    slot: ActiveTrackSlot,
    ctx: AudioContext,
    url: string,
  ): void {
    const audioEl = new Audio(url);
    audioEl.loop = true;
    audioEl.crossOrigin = 'anonymous';
    slot.audioEl = audioEl;

    try {
      const mediaSource = ctx.createMediaElementSource(audioEl);
      mediaSource.connect(slot.gain);
      slot.mediaSource = mediaSource;
    } catch {
      this.startGenerativeLoop(slot, ctx);
      return;
    }

    let fellBack = false;
    const fallback = () => {
      if (fellBack || this.activeSlot?.runId !== slot.runId) return;
      fellBack = true;
      audioEl.pause();
      this.startGenerativeLoop(slot, ctx);
    };

    audioEl.addEventListener('error', fallback, { once: true });
    audioEl.play().catch(fallback);
  }

  // ===========================================================================
  // WARM ACOUSTIC INSTRUMENTS (Strictly Filtered Triangle / Sine — Zero Chiptune)
  // ===========================================================================

  private playPluck(
    ctx: AudioContext,
    dest: AudioNode,
    freq: number,
    volume: number,
    duration = 0.85,
    delay = 0,
  ): void {
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const overtone = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const env = ctx.createGain();
    const overGain = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, t0);
    overtone.type = 'sine';
    overtone.frequency.setValueAtTime(freq * 2, t0);
    overGain.gain.value = 0.22;

    filter.type = 'lowpass';
    filter.Q.value = 0.8;
    filter.frequency.setValueAtTime(Math.min(2600, freq * 5.2), t0);
    filter.frequency.exponentialRampToValueAtTime(Math.max(380, freq * 1.45), t0 + duration);

    env.gain.setValueAtTime(0.0001, t0);
    env.gain.linearRampToValueAtTime(volume, t0 + 0.012);
    env.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);

    osc.connect(filter);
    overtone.connect(overGain);
    overGain.connect(filter);
    filter.connect(env);
    env.connect(dest);

    osc.start(t0);
    overtone.start(t0);
    osc.stop(t0 + duration + 0.03);
    overtone.stop(t0 + duration + 0.03);
  }

  private playFlute(
    ctx: AudioContext,
    dest: AudioNode,
    freq: number,
    volume: number,
    duration = 0.72,
    delay = 0,
  ): void {
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    const env = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, t0);

    // Subtle acoustic breath vibrato
    lfo.type = 'sine';
    lfo.frequency.value = 4.6;
    lfoGain.gain.value = freq * 0.0055;
    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);

    filter.type = 'lowpass';
    filter.frequency.value = 1650;

    env.gain.setValueAtTime(0.0001, t0);
    env.gain.linearRampToValueAtTime(volume, t0 + 0.09);
    env.gain.setValueAtTime(volume * 0.85, t0 + Math.max(0.14, duration * 0.65));
    env.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);

    osc.connect(filter);
    filter.connect(env);
    env.connect(dest);

    osc.start(t0);
    lfo.start(t0);
    osc.stop(t0 + duration + 0.04);
    lfo.stop(t0 + duration + 0.04);
  }

  private playWoodTap(ctx: AudioContext, dest: AudioNode, volume: number, delay = 0): void {
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(132, t0);
    osc.frequency.exponentialRampToValueAtTime(66, t0 + 0.085);

    env.gain.setValueAtTime(0.0001, t0);
    env.gain.linearRampToValueAtTime(volume, t0 + 0.006);
    env.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.095);

    osc.connect(env);
    env.connect(dest);
    osc.start(t0);
    osc.stop(t0 + 0.11);
  }

  private playCelloPad(
    ctx: AudioContext,
    dest: AudioNode,
    freq: number,
    volume: number,
    duration = 2.4,
  ): void {
    const t0 = ctx.currentTime;
    const oscA = ctx.createOscillator();
    const oscB = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const env = ctx.createGain();

    oscA.type = 'triangle';
    oscA.frequency.setValueAtTime(freq, t0);
    oscB.type = 'sine';
    oscB.frequency.setValueAtTime(freq * 1.003, t0);

    filter.type = 'lowpass';
    filter.frequency.value = 480;

    env.gain.setValueAtTime(0.0001, t0);
    env.gain.linearRampToValueAtTime(volume, t0 + 0.45);
    env.gain.setValueAtTime(volume * 0.85, t0 + duration * 0.65);
    env.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);

    oscA.connect(filter);
    oscB.connect(filter);
    filter.connect(env);
    env.connect(dest);

    oscA.start(t0);
    oscB.start(t0);
    oscA.stop(t0 + duration + 0.05);
    oscB.stop(t0 + duration + 0.05);
  }

  /** Subtle warm low-level tavern room warmth underneath the 3/4 lute waltz. */
  private attachTavernMurmur(slot: ActiveTrackSlot, ctx: AudioContext): void {
    const len = Math.floor(ctx.sampleRate * 2.5);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    let acc = 0;
    for (let i = 0; i < len; i++) {
      acc = acc * 0.96 + (Math.random() * 2 - 1) * 0.04;
      data[i] = acc;
    }
    // Crossfade loop seam (80ms) so the warm tavern room murmur loops without clicks
    const seam = Math.min(Math.floor(ctx.sampleRate * 0.08), Math.floor(len / 4));
    for (let i = 0; i < seam; i++) {
      const t = i / seam;
      data[i] = data[i]! * t + data[len - seam + i]! * (1 - t);
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 310;
    filter.Q.value = 0.8;

    const g = ctx.createGain();
    g.gain.value = 0.032;

    src.connect(filter);
    filter.connect(g);
    g.connect(slot.gain);
    src.start(ctx.currentTime);
    slot.murmurNodes = [src];
  }

  // ===========================================================================
  // 4 GENERATIVE ACOUSTIC THEME SEQUENCERS
  // ===========================================================================

  private startGenerativeLoop(slot: ActiveTrackSlot, ctx: AudioContext): void {
    if (slot.trackId === 'tavern_hearth') {
      this.attachTavernMurmur(slot, ctx);
    }

    let step = 0;
    const stepMs =
      slot.trackId === 'tavern_hearth'
        ? 520 // Cozy 3/4 waltz (~115 BPM quarter notes)
        : slot.trackId === 'coast_harbor'
          ? 340 // Breezy folk eighth-note arpeggio (~88 BPM)
          : slot.trackId === 'night_mystery'
            ? 960 // Sparse moody midnight pulse (~62 BPM)
            : 360; // Warm village_day arpeggio (~83 BPM)

    const tick = () => {
      if (this.activeSlot?.runId !== slot.runId) return;
      if (this.musicLevel > 0.001 && !audioSystem.getSettings().muted) {
        this.triggerThemeStep(slot.trackId, step, ctx, slot.gain);
      }
      step += 1;
      slot.timerId = window.setTimeout(tick, stepMs);
    };

    tick();
  }

  private triggerThemeStep(
    trackId: PlayableMusicTrackId,
    step: number,
    ctx: AudioContext,
    dest: AudioNode,
  ): void {
    if (trackId === 'village_day') {
      // Warm D major / Dorian harp arpeggio + gentle floating flute motif
      const chords: Array<[string, string, string, string]> = [
        ['D3', 'A3', 'Fs4', 'A4'],
        ['G3', 'D4', 'B4', 'D4'],
        ['A3', 'E4', 'Cs5', 'A4'],
        ['B3', 'Fs4', 'D5', 'A4'],
      ];
      const bar = Math.floor(step / 8) % chords.length;
      const beat = step % 8;
      const chord = chords[bar]!;
      const arpNote = chord[beat % 4]!;
      this.playPluck(ctx, dest, N[arpNote]!, beat === 0 ? 0.095 : 0.068, 1.05);

      const fluteLine: Record<number, [string, number]> = {
        0: ['Fs5', 0.95],
        4: ['E5', 0.7],
        6: ['D5', 0.85],
        8: ['B4', 1.1],
        12: ['D5', 0.8],
        16: ['E5', 0.95],
        20: ['Cs5', 0.75],
        24: ['D5', 1.25],
      };
      const phrasePos = step % 32;
      const flute = fluteLine[phrasePos];
      if (flute) {
        this.playFlute(ctx, dest, N[flute[0]]!, 0.048, flute[1], 0.04);
      }
      return;
    }

    if (trackId === 'tavern_hearth') {
      // Lively cozy 3/4 acoustic lute waltz + soft wood-tap on beat 1
      const waltzChords: Array<{ bass: string; mid: string; top: string; melody?: string }> = [
        { bass: 'D3', mid: 'Fs4', top: 'A4', melody: 'D5' },
        { bass: 'G3', mid: 'B3', top: 'G4', melody: 'B4' },
        { bass: 'A3', mid: 'E4', top: 'Cs5', melody: 'A4' },
        { bass: 'D3', mid: 'A3', top: 'Fs4', melody: 'Fs5' },
      ];
      const bar = Math.floor(step / 3) % waltzChords.length;
      const beat = step % 3;
      const ch = waltzChords[bar]!;
      if (beat === 0) {
        this.playPluck(ctx, dest, N[ch.bass]!, 0.11, 0.95);
        this.playWoodTap(ctx, dest, 0.07);
        if (ch.melody && Math.floor(step / 3) % 2 === 0) {
          this.playFlute(ctx, dest, N[ch.melody]!, 0.046, 0.75, 0.03);
        }
      } else {
        this.playPluck(ctx, dest, N[ch.mid]!, 0.068, 0.55);
        this.playPluck(ctx, dest, N[ch.top]!, 0.058, 0.55, 0.02);
      }
      return;
    }

    if (trackId === 'night_mystery') {
      // Sparse moody D minor plucked harp + low warm cello pedal
      const pedals = ['D2', 'Bb1', 'G2', 'A1'];
      const sparsePlucks: Record<number, string> = {
        0: 'D4',
        2: 'F4',
        3: 'A4',
        6: 'E4',
        8: 'Bb3',
        10: 'D4',
        13: 'Cs4',
        14: 'A3',
      };
      const pos = step % 16;
      if (pos % 4 === 0) {
        const pedal = pedals[Math.floor(pos / 4) % pedals.length]!;
        this.playCelloPad(ctx, dest, N[pedal]!, 0.062, 3.2);
      }
      const note = sparsePlucks[pos];
      if (note) {
        this.playPluck(ctx, dest, N[note]!, 0.066, 1.45);
      }
      return;
    }

    // 'coast_harbor': airy coastal folk motif in G major / Mixolydian
    const coastChords: Array<[string, string, string, string]> = [
      ['G3', 'D4', 'B4', 'D4'],
      ['F3', 'C4', 'A4', 'C4'],
      ['C3', 'G3', 'E4', 'G4'],
      ['D3', 'A3', 'Fs4', 'A4'],
    ];
    const bar = Math.floor(step / 8) % coastChords.length;
    const beat = step % 8;
    const ch = coastChords[bar]!;
    this.playPluck(ctx, dest, N[ch[beat % 4]!]!, beat === 0 ? 0.092 : 0.064, 1.0);

    const seaFlute: Record<number, [string, number]> = {
      0: ['G5', 0.9],
      5: ['E5', 0.72],
      8: ['F4', 0.85],
      12: ['A4', 0.9],
      16: ['E5', 0.95],
      22: ['D5', 0.8],
      24: ['D5', 1.15],
    };
    const fl = seaFlute[step % 32];
    if (fl) {
      this.playFlute(ctx, dest, N[fl[0]]!, 0.045, fl[1], 0.04);
    }
  }
}

export const musicSystem = new AtmosphericMusicSystem();
