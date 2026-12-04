// Deterministic Case02AudioPort fake for tests (case-02-rewind-and-notebook/1.1).
// Logs every operation with clock timestamp and advances `positionMs` strictly
// while a handle is in the `'playing'` state.
import type {
  Case02AudioPort,
  Case02CueId,
  Case02PlayOptions,
  SoundHandle,
} from '../ports';
import type { FakeClock } from './FakeClock';

export type FakeCase02AudioOp = 'play' | 'pause' | 'resume' | 'stop';

export type FakeCase02AudioCall = {
  readonly op: FakeCase02AudioOp;
  readonly cue: Case02CueId;
  readonly handleId: number;
  readonly atMs: number;
  readonly loop?: boolean;
  readonly reduceEffects?: boolean;
};

export interface FakeCase02SoundHandle extends SoundHandle {
  readonly id: number;
  readonly cue: Case02CueId;
  readonly loop: boolean;
  readonly reduceEffects: boolean;
  readonly state: 'playing' | 'paused' | 'stopped';
}

export interface FakeCase02Audio extends Case02AudioPort {
  play(cue: Case02CueId, opts?: Case02PlayOptions): FakeCase02SoundHandle;
  readonly calls: readonly FakeCase02AudioCall[];
  readonly handles: readonly FakeCase02SoundHandle[];
}

export function createFakeCase02Audio(clock: FakeClock): FakeCase02Audio {
  const calls: FakeCase02AudioCall[] = [];
  const handles: FakeCase02SoundHandle[] = [];

  function play(cue: Case02CueId, opts?: Case02PlayOptions): FakeCase02SoundHandle {
    const id = handles.length;
    const loop = opts?.loop === true;
    const reduceEffects = opts?.reduceEffects === true;
    let state: FakeCase02SoundHandle['state'] = 'playing';
    let banked = 0;
    let resumedAt = clock.now();

    const log = (op: FakeCase02AudioOp): void => {
      calls.push({
        op,
        cue,
        handleId: id,
        atMs: clock.now(),
        ...(op === 'play' ? { loop, reduceEffects } : {}),
      });
    };

    const bank = (): void => {
      banked += clock.now() - resumedAt;
    };

    log('play');
    const handle: FakeCase02SoundHandle = {
      id,
      cue,
      loop,
      reduceEffects,
      get state() {
        return state;
      },
      get positionMs() {
        return state === 'playing' ? banked + (clock.now() - resumedAt) : banked;
      },
      pause() {
        log('pause');
        if (state !== 'playing') return;
        bank();
        state = 'paused';
      },
      resume() {
        log('resume');
        if (state !== 'paused') return;
        resumedAt = clock.now();
        state = 'playing';
      },
      stop() {
        log('stop');
        if (state === 'stopped') return;
        if (state === 'playing') bank();
        state = 'stopped';
      },
    };

    handles.push(handle);
    return handle;
  }

  return { play, calls, handles };
}
