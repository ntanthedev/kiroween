// An AudioPort for tests (design "Fakes"). Each handle's `positionMs` follows the
// FakeClock and advances only while the handle is resumed. Every call is logged.
import type { AudioPort, CueId, SoundHandle } from '../ports';
import type { FakeClock } from './FakeClock';

export type FakeAudioOp = 'play' | 'pause' | 'resume' | 'stop';

export type FakeAudioCall = {
  readonly op: FakeAudioOp;
  readonly cue: CueId;
  /** Index of the handle in `FakeAudio.handles`, in play order. */
  readonly handleId: number;
  /** The clock time of the call. */
  readonly atMs: number;
};

export interface FakeSoundHandle extends SoundHandle {
  readonly id: number;
  readonly cue: CueId;
  readonly loop: boolean;
  /** A started handle is `playing`. `stop` is final: a stopped handle ignores later calls. */
  readonly state: 'playing' | 'paused' | 'stopped';
}

export interface FakeAudio extends AudioPort {
  play(cue: CueId, opts?: { loop?: boolean }): FakeSoundHandle;
  /** Every `play`, `pause`, `resume` and `stop` call in order, repeated calls included. */
  readonly calls: readonly FakeAudioCall[];
  /** Every handle `play` returned, in order. */
  readonly handles: readonly FakeSoundHandle[];
}

export function createFakeAudio(clock: FakeClock): FakeAudio {
  const calls: FakeAudioCall[] = [];
  const handles: FakeSoundHandle[] = [];

  function play(cue: CueId, opts?: { loop?: boolean }): FakeSoundHandle {
    const id = handles.length;
    let state: FakeSoundHandle['state'] = 'playing';
    let banked = 0;
    let resumedAt = clock.now();
    const log = (op: FakeAudioOp): void => {
      calls.push({ op, cue, handleId: id, atMs: clock.now() });
    };
    const bank = (): void => {
      banked += clock.now() - resumedAt;
    };
    log('play');
    const handle: FakeSoundHandle = {
      id,
      cue,
      loop: opts?.loop === true,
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
