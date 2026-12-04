// RD-M1 news links journey (task 7.5; R15.1, R15.2, R15.3, R21.1, R22.9,
// R22.11, R22.13):
// Plays to Debrief_Screen and verifies both News_Links match `case01.newsLinks`
// (imported as plain data), carry `target="_blank"` with `noopener` &
// `noreferrer`, and open new pages at those exact URLs while external traffic is
// stubbed/blocked and the Game's own page sends zero foreign-origin requests.
import { expect, test } from '@playwright/test';
import { case01 } from '../../../src/cases/case-01';
import {
  debriefScreen,
  finishJourney,
  playToDebrief,
  startJourney,
} from './helpers';

const STUB_ARTICLE_HTML =
  '<!doctype html><html><head><meta charset="utf-8"><link rel="icon" href="data:,"><title>Stub news article</title></head><body>Stub article</body></html>';

test('R22.9 news links: both debrief links match Case_Data, use _blank + noopener noreferrer, and open stubbed tabs with zero game-page foreign requests', async ({
  page,
  baseURL,
}) => {
  test.setTimeout(240_000);
  expect(baseURL).toBeDefined();
  const allowedOrigin = new URL(baseURL!).origin;

  // Track requests initiated by the Game's own page separately so opened external
  // news tabs do not mask any foreign request sent by the Game page itself.
  const gamePageUrls: string[] = [];
  page.on('request', (request) => {
    gamePageUrls.push(request.url());
  });
  page.on('websocket', (socket) => {
    gamePageUrls.push(socket.url());
  });

  const network = await startJourney(page, { language: 'EN' });
  await playToDebrief(page, 'answer');

  // Before clicking external links, zero foreign-origin requests occurred anywhere in the context.
  finishJourney(network, baseURL);

  const debrief = debriefScreen(page);
  await expect(debrief).toBeVisible();

  const expectedUrls = case01.newsLinks;
  expect(expectedUrls).toHaveLength(2);

  const links = debrief.getByTestId('debrief-news-link');
  await expect(links).toHaveCount(expectedUrls.length);
  // R15.1: in EN, each Vietnamese official article carries its language note.
  await expect(debrief.getByTestId('debrief-news-note')).toHaveCount(expectedUrls.length);

  // R15.3: News_Links are the only anchors leading to a foreign origin.
  const foreignHrefs = await page.locator('a[href]').evaluateAll(
    (anchors, origin) =>
      anchors
        .map((anchor) => anchor.getAttribute('href') ?? '')
        .filter((href) => {
          try {
            return new URL(href, origin).origin !== origin;
          } catch {
            return false;
          }
        }),
    allowedOrigin,
  );
  expect(foreignHrefs).toEqual([...expectedUrls]);

  // Verify attributes of each News_Link before clicking (R15.2).
  for (let i = 0; i < expectedUrls.length; i++) {
    const link = links.nth(i);
    await expect(link).toBeVisible();
    await expect(link).toHaveAttribute('href', expectedUrls[i]!);
    await expect(link).toHaveAttribute('target', '_blank');
    const rel = (await link.getAttribute('rel')) ?? '';
    const relTokens = rel.trim().split(/\s+/);
    expect(relTokens).toContain('noopener');
    expect(relTokens).toContain('noreferrer');
  }

  // Intercept every foreign-origin request in the context so zero real network leaves the test:
  // fulfill only top-level popup navigations to the expected News_Links with a local HTML stub,
  // and abort anything else.
  const context = page.context();
  const expectedUrlSet = new Set<string>(expectedUrls);
  const stubbedNavigations: string[] = [];

  await context.route('**/*', async (route) => {
    const request = route.request();
    const url = request.url();
    const { protocol, origin } = new URL(url);
    if (protocol === 'data:' || protocol === 'blob:' || origin === allowedOrigin) {
      await route.continue();
      return;
    }
    let fromGamePage: boolean;
    try {
      fromGamePage = request.frame().page() === page;
    } catch {
      fromGamePage = false;
    }
    if (!fromGamePage && request.isNavigationRequest() && expectedUrlSet.has(url)) {
      stubbedNavigations.push(url);
      await route.fulfill({
        status: 200,
        contentType: 'text/html; charset=utf-8',
        body: STUB_ARTICLE_HTML,
      });
      return;
    }
    await route.abort('blockedbyclient');
  });

  try {
    for (let i = 0; i < expectedUrls.length; i++) {
      const expectedUrl = expectedUrls[i]!;
      const [openedPage] = await Promise.all([context.waitForEvent('page'), links.nth(i).click()]);
      await openedPage.waitForLoadState('domcontentloaded');
      expect(openedPage.url()).toBe(expectedUrl);
      expect(await openedPage.evaluate(() => window.opener)).toBeNull();
      expect(await openedPage.evaluate(() => document.referrer)).toBe('');
      await openedPage.close();
    }
  } finally {
    await context.unroute('**/*');
  }

  expect(stubbedNavigations).toEqual([...expectedUrls]);
  await expect(debrief).toBeVisible();

  // R21.1 & R22.11: the Game's own page sent zero foreign-origin requests across the entire journey.
  finishJourney({ urls: gamePageUrls }, baseURL);

  // Across the whole browser context, the only foreign-origin requests were the two clicked News_Links tabs.
  const foreignContextUrls = network.urls.filter((url) => {
    const { protocol, origin } = new URL(url);
    return protocol !== 'data:' && protocol !== 'blob:' && origin !== allowedOrigin;
  });
  expect(foreignContextUrls).toEqual([...expectedUrls]);
});
