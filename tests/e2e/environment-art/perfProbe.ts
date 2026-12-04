// Test-only WebGL + rAF performance probe for `case-01-environment-art` (R11.2, design "Measurement").
// Injected through Playwright `page.addInitScript`; adds zero production code.
import type { Page } from '@playwright/test';

export type PerfRunRaw = {
  readonly p50Ms: number;
  readonly p95Ms: number;
  readonly drawCalls: number;
  readonly triangles: number;
  readonly programsLinked: number;
  readonly renderer: string;
  readonly frameCount: number;
};

export type PerfShotSummary = {
  readonly p50Ms: number;
  readonly p95Ms: number;
  readonly spreadMs: number;
  readonly drawCalls: number;
  readonly triangles: number;
  readonly programsLinked: number;
  readonly renderer: string;
  readonly runs: readonly PerfRunRaw[];
};

export type SamplePerfOptions = {
  readonly discardFrames?: number;
  readonly recordFrames?: number;
  readonly repeats?: number;
};

/** Nearest-rank percentile for an already-sorted non-empty numeric array. */
export function percentile(sorted: readonly number[], p: number): number {
  if (sorted.length === 0) return 0;
  const idx = Math.min(sorted.length - 1, Math.max(0, Math.ceil((p / 100) * sorted.length) - 1));
  return sorted[idx]!;
}

/** Median of a non-empty numeric array. */
export function median(values: readonly number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1 ? sorted[mid]! : (sorted[mid - 1]! + sorted[mid]!) / 2;
}

/** Aggregates repeated runs of one Shot into design "Measurement" summary fields. */
export function summarizePerfRuns(runs: readonly PerfRunRaw[]): PerfShotSummary {
  const p50s = runs.map((r) => r.p50Ms);
  const p95s = runs.map((r) => r.p95Ms);
  const minP95 = p95s.length === 0 ? 0 : Math.min(...p95s);
  const maxP95 = p95s.length === 0 ? 0 : Math.max(...p95s);
  const last = runs.at(-1);
  return {
    p50Ms: Number(median(p50s).toFixed(3)),
    p95Ms: Number(median(p95s).toFixed(3)),
    spreadMs: Number((maxP95 - minP95).toFixed(3)),
    drawCalls: last?.drawCalls ?? 0,
    triangles: last?.triangles ?? 0,
    programsLinked: last?.programsLinked ?? 0,
    renderer: last?.renderer ?? 'unknown',
    runs,
  };
}

/**
 * Browser-side init script wrapping `HTMLCanvasElement.prototype.getContext`
 * to count WebGL draw calls, triangles, `linkProgram` calls, and rAF frame times.
 */
function browserPerfProbeInit(): void {
  type ProbeHandle = {
    getRenderer: () => string;
    sample: (discardFrames: number, recordFrames: number) => Promise<PerfRunRaw>;
  };

  const w = window as unknown as { __artPerfProbe?: ProbeHandle };
  if (w.__artPerfProbe !== undefined) return;

  let programsLinked = 0;
  let renderer = 'unknown';
  let currentDrawCalls = 0;
  let currentTriangles = 0;
  let lastFrameDrawCalls = 0;
  let lastFrameTriangles = 0;
  const wrappedContexts = new WeakSet<object>();

  const trianglesFor = (gl: WebGLRenderingContext | WebGL2RenderingContext, mode: number, count: number): number => {
    if (count <= 0) return 0;
    if (mode === gl.TRIANGLES) return Math.floor(count / 3);
    if (mode === gl.TRIANGLE_STRIP || mode === gl.TRIANGLE_FAN) return Math.max(0, count - 2);
    return 0;
  };

  const wrapContext = (ctx: WebGLRenderingContext | WebGL2RenderingContext): void => {
    if (wrappedContexts.has(ctx)) return;
    wrappedContexts.add(ctx);

    try {
      const dbg = ctx.getExtension('WEBGL_debug_renderer_info');
      const raw = dbg ? ctx.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : ctx.getParameter(ctx.RENDERER);
      if (typeof raw === 'string' && raw.length > 0) renderer = raw;
    } catch {
      // Keep fallback renderer string.
    }

    const origLink = ctx.linkProgram.bind(ctx);
    ctx.linkProgram = ((program: WebGLProgram) => {
      programsLinked += 1;
      return origLink(program);
    }) as typeof ctx.linkProgram;

    const origDrawArrays = ctx.drawArrays.bind(ctx);
    ctx.drawArrays = ((mode: number, first: number, count: number) => {
      currentDrawCalls += 1;
      currentTriangles += trianglesFor(ctx, mode, count);
      return origDrawArrays(mode, first, count);
    }) as typeof ctx.drawArrays;

    const origDrawElements = ctx.drawElements.bind(ctx);
    ctx.drawElements = ((mode: number, count: number, type: number, offset: number) => {
      currentDrawCalls += 1;
      currentTriangles += trianglesFor(ctx, mode, count);
      return origDrawElements(mode, count, type, offset);
    }) as typeof ctx.drawElements;

    if ('drawArraysInstanced' in ctx && typeof ctx.drawArraysInstanced === 'function') {
      const gl2 = ctx as WebGL2RenderingContext;
      const origDAI = gl2.drawArraysInstanced.bind(gl2);
      gl2.drawArraysInstanced = ((mode: number, first: number, count: number, instanceCount: number) => {
        currentDrawCalls += 1;
        currentTriangles += trianglesFor(gl2, mode, count) * Math.max(0, instanceCount);
        return origDAI(mode, first, count, instanceCount);
      }) as typeof gl2.drawArraysInstanced;

      const origDEI = gl2.drawElementsInstanced.bind(gl2);
      gl2.drawElementsInstanced = ((
        mode: number,
        count: number,
        type: number,
        offset: number,
        instanceCount: number,
      ) => {
        currentDrawCalls += 1;
        currentTriangles += trianglesFor(gl2, mode, count) * Math.max(0, instanceCount);
        return origDEI(mode, count, type, offset, instanceCount);
      }) as typeof gl2.drawElementsInstanced;

      if (typeof gl2.drawRangeElements === 'function') {
        const origDRE = gl2.drawRangeElements.bind(gl2);
        gl2.drawRangeElements = ((
          mode: number,
          start: number,
          end: number,
          count: number,
          type: number,
          offset: number,
        ) => {
          currentDrawCalls += 1;
          currentTriangles += trianglesFor(gl2, mode, count);
          return origDRE(mode, start, end, count, type, offset);
        }) as typeof gl2.drawRangeElements;
      }
    }
  };

  const origGetContext = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function patchedGetContext(
    this: HTMLCanvasElement,
    contextId: string,
    options?: unknown,
  ) {
    const ctx = origGetContext.call(this, contextId as 'webgl2', options as WebGLContextAttributes);
    if (
      ctx !== null &&
      (contextId === 'webgl' || contextId === 'webgl2' || contextId === 'experimental-webgl')
    ) {
      wrapContext(ctx as WebGLRenderingContext | WebGL2RenderingContext);
    }
    return ctx;
  } as typeof HTMLCanvasElement.prototype.getContext;

  // Track completed-frame draw call & triangle snapshots on each animation frame.
  const stepSnapshot = () => {
    if (currentDrawCalls > 0) {
      lastFrameDrawCalls = currentDrawCalls;
      lastFrameTriangles = currentTriangles;
      currentDrawCalls = 0;
      currentTriangles = 0;
    }
    requestAnimationFrame(stepSnapshot);
  };
  requestAnimationFrame(stepSnapshot);

  w.__artPerfProbe = {
    getRenderer: () => renderer,
    sample: (discardFrames: number, recordFrames: number) =>
      new Promise<PerfRunRaw>((resolve) => {
        const frameTimes: number[] = [];
        let seen = 0;
        let lastTs = 0;
        const total = discardFrames + recordFrames;

        const tick = (ts: number) => {
          if (lastTs > 0 && seen > discardFrames) {
            frameTimes.push(ts - lastTs);
          }
          lastTs = ts;
          seen += 1;
          if (seen <= total) {
            requestAnimationFrame(tick);
            return;
          }
          const sorted = [...frameTimes].sort((a, b) => a - b);
          const pick = (p: number) => {
            if (sorted.length === 0) return 0;
            const i = Math.min(sorted.length - 1, Math.max(0, Math.ceil((p / 100) * sorted.length) - 1));
            return sorted[i]!;
          };
          resolve({
            p50Ms: Number(pick(50).toFixed(3)),
            p95Ms: Number(pick(95).toFixed(3)),
            drawCalls: lastFrameDrawCalls,
            triangles: lastFrameTriangles,
            programsLinked,
            renderer,
            frameCount: frameTimes.length,
          });
        };
        requestAnimationFrame(tick);
      }),
  };
}

/** Installs the WebGL + rAF performance probe on `page` before navigation. */
export async function installPerfProbe(page: Page): Promise<void> {
  await page.addInitScript(browserPerfProbeInit);
}

/**
 * Samples one settled 3D Shot per design "Measurement":
 * discards `discardFrames` (default 60), records `recordFrames` (default 600),
 * repeats `repeats` times (default 3), and returns the summary.
 */
export async function sampleShotPerf(page: Page, opts: SamplePerfOptions = {}): Promise<PerfShotSummary> {
  const discardFrames = opts.discardFrames ?? 60;
  const recordFrames = opts.recordFrames ?? 600;
  const repeats = opts.repeats ?? 3;
  const runs: PerfRunRaw[] = [];
  for (let i = 0; i < repeats; i += 1) {
    const raw = await page.evaluate(
      ([discard, record]) => {
        const probe = (
          window as unknown as {
            __artPerfProbe?: { sample: (d: number, r: number) => Promise<PerfRunRaw> };
          }
        ).__artPerfProbe;
        if (probe === undefined) throw new Error('perfProbe was not installed before navigation');
        return probe.sample(discard, record);
      },
      [discardFrames, recordFrames] as const,
    );
    runs.push(raw);
  }
  return summarizePerfRuns(runs);
}
