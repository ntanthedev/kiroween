// Shared network recorder for the browser journeys (R26.2, R26.3, R27.8). A journey
// calls `recordNetwork(page)` before its first navigation and `expectSameOrigin`
// at its end: the Static_Build must not request anything from another origin.
import { expect, type Page, type Request, type WebSocket } from '@playwright/test';

export type NetworkRecorder = {
  /** Every URL requested so far, in order, WebSocket connections included. */
  readonly urls: readonly string[];
};

/**
 * Collect every request the page makes. The listener sits on the browser context so a
 * request from a service worker or from a window the page opens is recorded too.
 */
export function recordNetwork(page: Page): NetworkRecorder {
  const urls: string[] = [];
  const context = page.context();
  context.on('request', (request: Request) => {
    urls.push(request.url());
  });
  page.on('websocket', (socket: WebSocket) => {
    urls.push(socket.url());
  });
  return { urls };
}

/** `ws(s):` is compared as `http(s):`, so a socket to the serving origin is the same origin. */
function originOf(url: string): string {
  const parsed = new URL(url);
  if (parsed.protocol === 'ws:') parsed.protocol = 'http:';
  if (parsed.protocol === 'wss:') parsed.protocol = 'https:';
  return parsed.origin;
}

/**
 * Fail the test when any recorded request went to an origin other than `baseURL`'s
 * (`data:` and `blob:` URLs are allowed). The failure message lists the offending URLs.
 * It also fails when no request to `baseURL` was recorded, because then the recorder
 * was attached too late to prove anything.
 */
export function expectSameOrigin(recorder: NetworkRecorder, baseURL: string | undefined): void {
  if (baseURL === undefined) throw new Error('expectSameOrigin needs the baseURL of the Playwright project');
  const allowed = new URL(baseURL).origin;
  const external = recorder.urls.filter((url) => {
    const { protocol } = new URL(url);
    return protocol !== 'data:' && protocol !== 'blob:' && originOf(url) !== allowed;
  });
  expect(external, `requests to an origin other than ${allowed}:\n${external.join('\n')}`).toEqual([]);
  expect(
    recorder.urls.some((url) => !url.startsWith('data:') && !url.startsWith('blob:') && originOf(url) === allowed),
    `no request to ${allowed} was recorded: attach recordNetwork(page) before the first navigation`,
  ).toBe(true);
}