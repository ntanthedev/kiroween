// Feature: case-02-investigation-study, Property 6: Once-per-`EventId` scare playback and stale-`runId` discard (`C2_SCARE_01`–`C2_SCARE_05`)
//
// **Validates: Requirements 1.4, 3.4, 3.5, 3.6, 9.1**

import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import type { Case02EvidenceId, Case02Event, Case02ScareId } from '../../../engine/case02';
import {
  case02ScarePlan,
  createCase02ScarePlayback,
  isCase02RoomScare,
  type Case02RoomScareId,
  type Scheduler,
} from '../case02ScarePlayback';
import type { Case02WorldSoundCue } from '../sound';

type Step =
  | {
      readonly kind: 'event';
      readonly event: Case02Event;
      readonly reduceEffects: boolean;
    }
  | { readonly kind: 'flushTimers' }
  | { readonly kind: 'restart'; readonly newRunId: number; readonly callCancel: boolean };

const scareIdArb = fc.constantFrom<Case02ScareId>(
  'C2_SCARE_01',
  'C2_SCARE_02',
  'C2_SCARE_03',
  'C2_SCARE_04',
  'C2_SCARE_05',
  'C2_SCARE_06',
);
const evidenceIdArb = fc.constantFrom<Case02EvidenceId>('E1', 'E2', 'E3', 'E4', 'E5', 'E6');

const eventArb: fc.Arbitrary<Case02Event> = fc.oneof(
  fc.record({
    kind: fc.constant('C2_SCARE' as const),
    scare: scareIdArb,
    id: fc.record({ runId: fc.integer({ min: 1, max: 5 }), seq: fc.integer({ min: 1, max: 8 }) }),
  }),
  fc.record({
    kind: fc.constant('EVIDENCE_COLLECTED' as const),
    evidenceId: evidenceIdArb,
    id: fc.record({ runId: fc.integer({ min: 1, max: 5 }), seq: fc.integer({ min: 1, max: 8 }) }),
  }),
  fc.record({
    kind: fc.constant('CASE02_RECONSTRUCTED' as const),
    id: fc.record({ runId: fc.integer({ min: 1, max: 5 }), seq: fc.integer({ min: 1, max: 8 }) }),
  }),
);

const stepArb: fc.Arbitrary<Step> = fc.oneof(
  fc.record({ kind: fc.constant('event' as const), event: eventArb, reduceEffects: fc.boolean() }),
  fc.constant({ kind: 'flushTimers' } as const),
  fc.record({
    kind: fc.constant('restart' as const),
    newRunId: fc.integer({ min: 1, max: 6 }),
    callCancel: fc.boolean(),
  }),
);

describe('Property 6: once-per-EventId scare playback and stale-runId discard', () => {
  test.prop([fc.array(stepArb, { minLength: 1, maxLength: 60 })], { numRuns: 150 })(
    'starts tracks and plays cues at most once per active EventId, ignores C2_SCARE_06, and drops stale delayed cues',
    (steps) => {
      let currentRunId = 1;
      let nextHandle = 1;
      const pendingTimers = new Map<number, () => void>();
      const scheduler: Scheduler = {
        set(cb) {
          const id = nextHandle++;
          pendingTimers.set(id, cb);
          return id;
        },
        clear(handle) {
          pendingTimers.delete(handle as number);
        },
      };

      const started: Array<{ runId: number; scare: Case02RoomScareId }> = [];
      const reported: Array<{ runId: number; scare: Case02RoomScareId }> = [];
      const playedCues: Array<{ runIdAtPlay: number; cue: Case02WorldSoundCue }> = [];

      let acceptedKeys = new Set<string>();
      const expectedStarts: Array<{ runId: number; scare: Case02RoomScareId }> = [];
      const expectedCues: Array<{ runIdAtPlay: number; cue: Case02WorldSoundCue }> = [];
      let expectedDelayed: Array<{ eventRunId: number; cue: Case02WorldSoundCue }> = [];

      const playback = createCase02ScarePlayback({
        currentRunId: () => currentRunId,
        scheduler,
        sound: {
          play: (cue) => playedCues.push({ runIdAtPlay: currentRunId, cue }),
          stopAll: () => undefined,
        },
        start: (scare) => started.push({ runId: currentRunId, scare }),
        onScarePlayed: (scare) => reported.push({ runId: currentRunId, scare }),
      });

      for (const step of steps) {
        if (step.kind === 'event') {
          const ev = step.event;
          const key = `${ev.id.runId}:${ev.id.seq}`;
          if (
            ev.kind === 'C2_SCARE' &&
            isCase02RoomScare(ev.scare) &&
            ev.id.runId === currentRunId &&
            !acceptedKeys.has(key)
          ) {
            acceptedKeys.add(key);
            expectedStarts.push({ runId: currentRunId, scare: ev.scare });
            const plan = case02ScarePlan(ev.scare, step.reduceEffects)!;
            for (const s of plan.sounds) {
              if (s.atMs <= 0) {
                expectedCues.push({ runIdAtPlay: currentRunId, cue: s.cue });
              } else {
                expectedDelayed.push({ eventRunId: ev.id.runId, cue: s.cue });
              }
            }
          }
          playback.handle(ev, step.reduceEffects);
        } else if (step.kind === 'flushTimers') {
          for (const d of expectedDelayed) {
            if (d.eventRunId === currentRunId) {
              expectedCues.push({ runIdAtPlay: currentRunId, cue: d.cue });
            }
          }
          expectedDelayed = [];
          for (const [id, cb] of [...pendingTimers.entries()]) {
            pendingTimers.delete(id);
            cb();
          }
        } else {
          currentRunId = step.newRunId;
          if (step.callCancel) {
            acceptedKeys = new Set();
            expectedDelayed = [];
            playback.cancel();
            expect(pendingTimers.size).toBe(0);
          }
        }
      }

      expect(started).toEqual(expectedStarts);
      expect(reported).toEqual(expectedStarts);
      expect(playedCues).toEqual(expectedCues);
    },
  );
});
