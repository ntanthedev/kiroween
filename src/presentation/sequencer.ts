// The step scheduler of one ACT3 sequence (design "Sequencer", "Time model",
// "Error Handling", DD-1). It reaches the steps of a `SequenceDef` in order and
// once each, starts each step's cues when the step is reached, and holds all of
// that still while the Pause_Menu is open. It reads time and plays sound only
// through the `Clock` and `AudioPort` ports.
import type { AudioPort, Clock, SoundHandle, TimerHandle } from './ports';
import type { SequenceDef, StepCue, StepDef } from './sequences';

export type { SequenceDef, StepCue, StepDef } from './sequences';

export type SequencerStatus = 'idle' | 'running' | 'held' | 'done' | 'cancelled';

export interface Sequencer {
  /** Starts the sequence. Only the first call does anything. */
  start(): void;
  /** Holds the sequence: no timer, no step, every live sound paused. */
  pause(): void;
  /** Continues a held sequence with its remaining time and resumes the same sounds. */
  resume(): void;
  /** Stops timers and every sound this sequencer started, loops included. */
  cancel(): void;
  /** Index of the last step reached; -1 before the first one. */
  readonly reached: number;
  readonly status: SequencerStatus;
  /** Presentation time of this sequence: counts only while running. */
  elapsedMs(): number;
  /**
   * The live handles of the loops marked `stopAt: 'never'` (the ringtone). They stay
   * playing when the sequence ends, so the controller can take them over (task 9.1).
   * Returns a copy; `cancel()` still stops them.
   */
  outlivingLoops(): readonly SoundHandle[];
}

type LiveSound = {
  readonly handle: SoundHandle;
  readonly loop: boolean;
  readonly stopAt: 'sequenceEnd' | 'never';
};

/** One scheduled timer. `cancelled` is its own flag: a callback that fires anyway returns. */
type PendingTimer = { cancelled: boolean; readonly handle: TimerHandle };

/** Runs a port call. A failing sound never stops the step schedule (design "Error Handling"). */
function attempt(call: () => void): void {
  try {
    call();
  } catch {
    // Audio is optional: no error text, no retry.
  }
}

export function createSequencer(args: {
  def: SequenceDef;
  runId: number;
  isCurrentRun: (runId: number) => boolean;
  clock: Clock;
  audio: AudioPort;
  onStep: (index: number, step: StepDef) => void;
}): Sequencer {
  const { def, runId, isCurrentRun, clock, audio, onStep } = args;
  const lastIndex = def.steps.length - 1;

  let status: SequencerStatus = 'idle';
  let reached = -1;
  /** Running time folded in at each pause, finish and cancel. */
  let elapsed = 0;
  let runningSince = 0;
  let pending: PendingTimer | null = null;
  let sounds: LiveSound[] = [];

  function elapsedMs(): number {
    return status === 'running' ? elapsed + (clock.now() - runningSince) : elapsed;
  }

  function foldElapsed(): void {
    elapsed = elapsedMs();
  }

  function cancelTimer(): void {
    if (pending === null) return;
    const timer = pending;
    pending = null;
    timer.cancelled = true;
    attempt(() => timer.handle.cancel());
  }

  function startCue(cue: StepCue): void {
    const loop = cue.loop === true;
    let handle: SoundHandle;
    try {
      handle = audio.play(cue.cue, loop ? { loop: true } : undefined);
    } catch {
      return;
    }
    sounds.push({ handle, loop, stopAt: cue.stopAt ?? 'sequenceEnd' });
  }

  /** Ends the sequence: loops that end with it stop, `stopAt: 'never'` sounds stay live. */
  function finish(): void {
    foldElapsed();
    status = 'done';
    cancelTimer();
    for (const sound of sounds) {
      if (sound.loop && sound.stopAt === 'sequenceEnd') attempt(() => sound.handle.stop());
    }
    sounds = sounds.filter((sound) => sound.stopAt === 'never');
  }

  /** Reaches every step with `atMs <= elapsed`, in order, once each. */
  function reachDue(): void {
    const now = elapsedMs();
    while (status === 'running') {
      const next = def.steps[reached + 1];
      if (next === undefined || next.atMs > now) return;
      if (!isCurrentRun(runId)) {
        cancel();
        return;
      }
      reached += 1;
      for (const cue of next.cues ?? []) startCue(cue);
      if (reached === lastIndex) finish();
      onStep(reached, next);
    }
  }

  /** One timer for the next due step, set for the time that remains. */
  function schedule(): void {
    cancelTimer();
    if (status !== 'running') return;
    const next = def.steps[reached + 1];
    if (next === undefined) return;
    const delay = Math.max(0, next.atMs - elapsedMs());
    const timer: PendingTimer = { cancelled: false, handle: clock.setTimer(delay, () => onTimer(timer)) };
    pending = timer;
  }

  function onTimer(timer: PendingTimer): void {
    if (timer.cancelled) return;
    if (!isCurrentRun(runId)) {
      cancel();
      return;
    }
    if (pending === timer) pending = null;
    advance();
  }

  function advance(): void {
    try {
      reachDue();
    } finally {
      schedule();
    }
  }

  function start(): void {
    if (status !== 'idle') return;
    if (!isCurrentRun(runId)) {
      status = 'cancelled';
      return;
    }
    status = 'running';
    runningSince = clock.now();
    if (lastIndex < 0) {
      finish();
      return;
    }
    advance();
  }

  function pause(): void {
    if (status !== 'running') return;
    foldElapsed();
    status = 'held';
    cancelTimer();
    for (const sound of sounds) attempt(() => sound.handle.pause());
  }

  function resume(): void {
    if (status !== 'held') return;
    if (!isCurrentRun(runId)) {
      cancel();
      return;
    }
    status = 'running';
    runningSince = clock.now();
    for (const sound of sounds) attempt(() => sound.handle.resume());
    advance();
  }

  function cancel(): void {
    if (status === 'cancelled') return;
    foldElapsed();
    status = 'cancelled';
    cancelTimer();
    const live = sounds;
    sounds = [];
    for (const sound of live) attempt(() => sound.handle.stop());
  }

  return {
    start,
    pause,
    resume,
    cancel,
    get reached() {
      return reached;
    },
    get status() {
      return status;
    },
    elapsedMs,
    outlivingLoops() {
      return sounds.filter((sound) => sound.stopAt === 'never').map((sound) => sound.handle);
    },
  };
}
