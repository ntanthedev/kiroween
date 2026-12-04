// Pause-safe, run-guarded step scheduler for Case #02 ACT3/ACT4 sequences
// (case-02-rewind-and-notebook/1.3; design §2.7, Error Handling, R3.1, R5.3,
// R6.3, R17.3, R17.4).
//
// Reaches each step in ascending order at most once, forwards `reduceEffects` to
// `Case02AudioPort.play`, freezes timers and `SoundHandle`s with zero drift while
// paused, cancels synchronously on `runId` mismatch, and swallows any audio error
// so visual/state progression never stalls.
import type { Case02AudioPort, Clock, SoundHandle, TimerHandle } from './ports';
import type { Case02SequenceDef, Case02StepCue, Case02StepDef } from './sequences';

export type { Case02SequenceDef, Case02StepCue, Case02StepDef } from './sequences';

export type Case02SequencerStatus = 'idle' | 'running' | 'held' | 'done' | 'cancelled';

export interface Case02Sequencer {
  start(): void;
  pause(): void;
  resume(): void;
  cancel(): void;
  /** Index of the latest reached step (`-1` before step `0`). */
  readonly reached: number;
  readonly status: Case02SequencerStatus;
  /** Unpaused presentation milliseconds accrued by this sequence. */
  elapsedMs(): number;
  /** Live `SoundHandle`s marked `stopAt: 'never'` that outlive `finish()`. */
  outlivingLoops(): readonly SoundHandle[];
}

export type CreateCase02SequencerArgs = {
  readonly def: Case02SequenceDef;
  readonly runId: number;
  readonly isCurrentRun: (runId: number) => boolean;
  readonly getReduceEffects?: () => boolean;
  readonly clock: Clock;
  readonly audio: Case02AudioPort;
  readonly onStep: (index: number, step: Case02StepDef) => void;
};

type LiveSound = {
  readonly handle: SoundHandle;
  readonly loop: boolean;
  readonly stopAt: 'sequenceEnd' | 'never';
};

type PendingTimer = {
  cancelled: boolean;
  readonly handle: TimerHandle;
};

function attempt(call: () => void): void {
  try {
    call();
  } catch {
    // Audio and timer cleanup errors degrade silently without halting step schedules.
  }
}

export function createCase02Sequencer(args: CreateCase02SequencerArgs): Case02Sequencer {
  const { def, runId, isCurrentRun, getReduceEffects, clock, audio, onStep } = args;
  const lastIndex = def.steps.length - 1;

  let status: Case02SequencerStatus = 'idle';
  let reached = -1;
  let elapsed = 0;
  let runningSince = 0;
  let pending: PendingTimer | null = null;
  let sounds: LiveSound[] = [];
  let doneSoundsPaused = false;

  function elapsedMs(): number {
    return status === 'running' ? elapsed + Math.max(0, clock.now() - runningSince) : elapsed;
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

  function readReduceEffects(): boolean {
    if (getReduceEffects === undefined) return false;
    try {
      return getReduceEffects() === true;
    } catch {
      return false;
    }
  }

  function startCue(cue: Case02StepCue): void {
    const loop = cue.loop === true;
    const reduceEffects = readReduceEffects();
    let handle: SoundHandle;
    try {
      handle = audio.play(cue.cue, { loop, reduceEffects });
    } catch {
      return;
    }
    sounds.push({ handle, loop, stopAt: cue.stopAt ?? 'sequenceEnd' });
  }

  function finish(): void {
    foldElapsed();
    status = 'done';
    cancelTimer();
    for (const sound of sounds) {
      if (sound.loop && sound.stopAt === 'sequenceEnd') {
        attempt(() => sound.handle.stop());
      }
    }
    sounds = sounds.filter((sound) => !(sound.loop && sound.stopAt === 'sequenceEnd'));
  }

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
      for (const cue of next.cues ?? []) {
        if (status !== 'running' || !isCurrentRun(runId)) {
          cancel();
          return;
        }
        startCue(cue);
      }
      if (reached === lastIndex) finish();
      onStep(reached, next);
    }
  }

  function schedule(): void {
    cancelTimer();
    if (status !== 'running') return;
    const next = def.steps[reached + 1];
    if (next === undefined) return;
    const delay = Math.max(0, next.atMs - elapsedMs());
    const timer: PendingTimer = {
      cancelled: false,
      handle: clock.setTimer(delay, () => onTimer(timer)),
    };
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
    if (status === 'done') {
      if (doneSoundsPaused) return;
      doneSoundsPaused = true;
      for (const sound of sounds) attempt(() => sound.handle.pause());
      return;
    }
    if (status !== 'running') return;
    foldElapsed();
    status = 'held';
    cancelTimer();
    for (const sound of sounds) attempt(() => sound.handle.pause());
  }

  function resume(): void {
    if (status === 'done') {
      if (!doneSoundsPaused) return;
      if (!isCurrentRun(runId)) {
        cancel();
        return;
      }
      doneSoundsPaused = false;
      for (const sound of sounds) attempt(() => sound.handle.resume());
      return;
    }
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
    doneSoundsPaused = false;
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
      return sounds
        .filter((sound) => sound.loop && sound.stopAt === 'never')
        .map((sound) => sound.handle);
    },
  };
}
