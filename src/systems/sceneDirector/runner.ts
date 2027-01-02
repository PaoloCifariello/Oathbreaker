import type { FactValue } from '@/systems/narrative/types';
import { getSceneSequence } from './registry';
import type {
  ActiveSceneUiState,
  SceneDirectorHost,
  SceneSequenceDef,
  SceneStep,
} from './types';

/**
 * Deterministic, pack-agnostic SceneDirector state machine.
 * Owns step progression, timers, cross-map awaits, and atomic 1-click Skip recovery.
 */
export class SceneDirectorRunner {
  private host: SceneDirectorHost;
  private activeSeq: SceneSequenceDef | null = null;
  private stepIndex = 0;
  private uiState: ActiveSceneUiState | null = null;
  private pendingTimer: ReturnType<typeof setTimeout> | null = null;
  private awaiting:
    | null
    | { kind: 'fade' | 'pan' | 'caption' | 'say' }
    | { kind: 'transitionMap'; mapId: string }
    | { kind: 'trigger'; onMapId?: string; onFact?: { fact: string; value: FactValue } } = null;

  constructor(host: SceneDirectorHost) {
    this.host = host;
  }

  isRunning(): boolean {
    return this.activeSeq !== null;
  }

  getUiState(): ActiveSceneUiState | null {
    return this.uiState;
  }

  start(sequenceId: string, startIndex = 0): boolean {
    const seq = getSceneSequence(sequenceId);
    if (!seq || seq.steps.length === 0) return false;

    this.clearPending();
    this.activeSeq = seq;
    this.stepIndex = Math.max(0, Math.min(startIndex, seq.steps.length - 1));
    this.uiState = {
      sequenceId: seq.id,
      stepIndex: this.stepIndex,
      inputLocked: false,
      canSkip: seq.canSkip !== false,
      fadeAlpha: 0,
      fadeDurationMs: 0,
      captionKey: null,
      say: null,
      objectiveKey: null,
    };
    this.emitUi();
    this.runCurrentStep();
    return true;
  }

  /** Starts a sequence directly at its first `awaitTrigger` step (safe mid-prologue reload resume). */
  resumeAtAwaitTrigger(sequenceId: string): boolean {
    const seq = getSceneSequence(sequenceId);
    if (!seq) return false;
    const idx = seq.steps.findIndex((s) => s.type === 'awaitTrigger');
    if (idx < 0) return false;
    return this.start(sequenceId, idx);
  }

  advance(): void {
    if (!this.activeSeq || !this.awaiting) return;
    if (this.awaiting.kind === 'caption') {
      if (this.uiState) this.uiState = { ...this.uiState, captionKey: null };
      this.stepForward();
    } else if (this.awaiting.kind === 'say' && !this.uiState?.say?.choices?.length) {
      if (this.uiState) this.uiState = { ...this.uiState, say: null };
      this.stepForward();
    }
  }

  choose(choiceIndex: number): void {
    if (!this.activeSeq || this.awaiting?.kind !== 'say') return;
    const choices = this.uiState?.say?.choices;
    if (!choices || !choices[choiceIndex]) return;

    const chosen = choices[choiceIndex]!;
    if (chosen.effects) {
      for (const ef of chosen.effects) {
        this.host.setFact(ef.fact, ef.value);
      }
    }
    if (this.uiState) this.uiState = { ...this.uiState, say: null };
    this.stepForward();
  }

  notifyCameraPanDone(): void {
    if (this.awaiting?.kind !== 'pan') return;
    this.clearPending();
    this.stepForward();
  }

  notifyMapEntered(mapId: string): void {
    if (!this.activeSeq || !this.awaiting) return;
    if (this.awaiting.kind === 'transitionMap' && this.awaiting.mapId === mapId) {
      this.clearPending();
      this.stepForward();
    } else if (this.awaiting.kind === 'trigger' && this.awaiting.onMapId === mapId) {
      if (this.uiState) this.uiState = { ...this.uiState, objectiveKey: null };
      this.clearPending();
      this.stepForward();
    }
  }

  notifyFactChanged(fact: string, value: FactValue): void {
    if (!this.activeSeq || this.awaiting?.kind !== 'trigger') return;
    const expected = this.awaiting.onFact;
    if (expected && expected.fact === fact && expected.value === value) {
      if (this.uiState) this.uiState = { ...this.uiState, objectiveKey: null };
      this.clearPending();
      this.stepForward();
    }
  }

  /** True only while paused inside a locked non-interactive cutscene beat (never during playable awaitTrigger). */
  canSkipCurrentBeat(): boolean {
    const seq = this.activeSeq;
    if (!seq || seq.canSkip === false || !this.uiState) return false;
    if (this.awaiting?.kind === 'trigger') return false;
    return Boolean(this.uiState.inputLocked || this.uiState.captionKey || this.uiState.say);
  }

  /**
   * Beat-only Skip: fast-forwards ONLY through the current contiguous locked cutscene block,
   * applying any state mutations (setFact / setTimePhase / transitionMap) inside that block,
   * and stops cleanly at the next unlockInput / awaitTrigger step so playable gameplay is never skipped.
   */
  skipCurrentBeat(): void {
    const seq = this.activeSeq;
    if (!seq || !this.canSkipCurrentBeat()) return;

    this.clearPending();
    this.host.cancelCamera();

    const steps = seq.steps;
    let i = this.stepIndex + 1;
    let pendingTransition: { mapId: string; spawnId: string } | null = null;

    while (i < steps.length) {
      const s = steps[i]!;
      if (s.type === 'unlockInput') {
        i += 1;
        break;
      }
      if (s.type === 'awaitTrigger') {
        break;
      }
      if (s.type === 'setFact') {
        this.host.setFact(s.fact, s.value);
      } else if (s.type === 'setTimePhase') {
        this.host.setTimePhase(s.timeOfDay);
      } else if (s.type === 'transitionMap') {
        pendingTransition = { mapId: s.mapId, spawnId: s.spawnId };
      }
      i += 1;
    }

    if (this.uiState) {
      this.uiState = {
        ...this.uiState,
        inputLocked: false,
        fadeAlpha: 0,
        fadeDurationMs: 0,
        captionKey: null,
        say: null,
      };
    }

    if (pendingTransition) {
      this.host.travelToMap(pendingTransition.mapId, pendingTransition.spawnId);
    }

    if (i >= steps.length) {
      this.finish();
      return;
    }

    this.stepIndex = i;
    this.emitUi();
    this.runCurrentStep();
  }

  /** Full-sequence Skip (reserved for explicit DEV helpers, never live [Esc]). */
  skipFullSequence(): void {
    const seq = this.activeSeq;
    if (!seq || seq.canSkip === false) return;

    this.clearPending();
    this.host.cancelCamera();
    this.activeSeq = null;
    this.stepIndex = 0;
    this.uiState = null;
    this.emitUi();

    const res = seq.skipResolution;
    if (res.facts) {
      for (const [k, v] of Object.entries(res.facts)) {
        this.host.setFact(k, v);
      }
    }
    if (res.timeOfDay) {
      this.host.setTimePhase(res.timeOfDay);
    }
    if (res.mapId && res.spawnId) {
      this.host.travelToMap(res.mapId, res.spawnId);
    }
  }

  stop(): void {
    if (!this.activeSeq && !this.uiState) return;
    this.clearPending();
    this.host.cancelCamera();
    this.activeSeq = null;
    this.stepIndex = 0;
    this.uiState = null;
    this.emitUi();
  }

  private stepForward(): void {
    this.awaiting = null;
    this.stepIndex += 1;
    this.runCurrentStep();
  }

  private runCurrentStep(): void {
    while (this.activeSeq) {
      const step: SceneStep | undefined = this.activeSeq.steps[this.stepIndex];
      if (!step) {
        this.finish();
        return;
      }

      if (this.uiState) {
        this.uiState = { ...this.uiState, stepIndex: this.stepIndex };
      }

      switch (step.type) {
        case 'lockInput':
          if (this.uiState) this.uiState = { ...this.uiState, inputLocked: true };
          this.emitUi();
          this.stepIndex += 1;
          break;

        case 'unlockInput':
          if (this.uiState) this.uiState = { ...this.uiState, inputLocked: false };
          this.emitUi();
          this.stepIndex += 1;
          break;

        case 'setFact':
          this.host.setFact(step.fact, step.value);
          this.stepIndex += 1;
          break;

        case 'setTimePhase':
          this.host.setTimePhase(step.timeOfDay);
          this.stepIndex += 1;
          break;

        case 'fade': {
          const durationMs = Math.max(0, step.durationMs ?? 380);
          const fadeAlpha = step.direction === 'out' ? 1 : 0;
          if (this.uiState) {
            this.uiState = { ...this.uiState, fadeAlpha, fadeDurationMs: durationMs };
          }
          this.emitUi();
          if (durationMs === 0) {
            this.stepIndex += 1;
            break;
          }
          this.awaiting = { kind: 'fade' };
          this.pendingTimer = setTimeout(() => {
            this.pendingTimer = null;
            if (this.awaiting?.kind === 'fade') this.stepForward();
          }, durationMs + 30);
          return;
        }

        case 'panCamera': {
          const durationMs = Math.max(0, step.durationMs ?? 1200);
          const snap = Boolean(step.snap) || durationMs === 0;
          this.awaiting = { kind: 'pan' };
          this.host.panCamera(step.target, durationMs, snap);
          if (snap) {
            this.stepIndex += 1;
            this.awaiting = null;
            break;
          }
          // Safety guard so a missed camera callback can never soft-lock progression
          this.pendingTimer = setTimeout(() => {
            this.pendingTimer = null;
            if (this.awaiting?.kind === 'pan') this.stepForward();
          }, durationMs + 450);
          return;
        }

        case 'transitionMap': {
          this.awaiting = { kind: 'transitionMap', mapId: step.mapId };
          this.host.travelToMap(step.mapId, step.spawnId);
          this.pendingTimer = setTimeout(() => {
            this.pendingTimer = null;
            if (this.awaiting?.kind === 'transitionMap') this.stepForward();
          }, 2200);
          return;
        }

        case 'caption':
          if (this.uiState) {
            this.uiState = { ...this.uiState, captionKey: step.textKey, say: null };
          }
          this.awaiting = { kind: 'caption' };
          this.emitUi();
          return;

        case 'say':
          if (this.uiState) {
            this.uiState = {
              ...this.uiState,
              captionKey: null,
              say: {
                speakerId: step.speakerId,
                textKey: step.textKey,
                choices: step.choices,
              },
            };
          }
          this.awaiting = { kind: 'say' };
          this.emitUi();
          return;

        case 'awaitTrigger': {
          const mapMatched = Boolean(step.onMapId && this.host.getCurrentMapId() === step.onMapId);
          const factMatched = Boolean(
            step.onFact && this.host.getFact(step.onFact.fact) === step.onFact.value,
          );
          if (mapMatched || factMatched) {
            if (this.uiState) {
              this.uiState = { ...this.uiState, inputLocked: false, objectiveKey: null };
            }
            this.emitUi();
            this.stepIndex += 1;
            break;
          }
          if (this.uiState) {
            this.uiState = {
              ...this.uiState,
              inputLocked: false,
              captionKey: null,
              say: null,
              objectiveKey: step.objectiveKey ?? null,
            };
          }
          this.awaiting = { kind: 'trigger', onMapId: step.onMapId, onFact: step.onFact };
          this.emitUi();
          return;
        }
      }
    }
  }

  private finish(): void {
    this.clearPending();
    this.activeSeq = null;
    this.stepIndex = 0;
    this.uiState = null;
    this.emitUi();
  }

  private clearPending(): void {
    this.awaiting = null;
    if (this.pendingTimer !== null) {
      clearTimeout(this.pendingTimer);
      this.pendingTimer = null;
    }
  }

  private emitUi(): void {
    this.host.onUiStateChange(this.uiState ? { ...this.uiState } : null);
  }
}
