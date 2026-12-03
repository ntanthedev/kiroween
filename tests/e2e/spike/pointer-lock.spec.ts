import { expect, test } from '@playwright/test';

// Spike (investigation-room/2.6): does real Chromium grant Pointer Lock to a
// click and report mouse movement while locked? A fixture page is served on the
// preview origin with `page.route`, so nothing is added to the build.
const FIXTURE = `<!doctype html>
<html>
  <body style="margin:0">
    <div id="target" style="width:1280px;height:720px;background:#223">click me</div>
    <script>
      window.__lock = { changes: [], errors: 0, movementX: 0, movementY: 0 };
      document.addEventListener('pointerlockchange', () => {
        window.__lock.changes.push(document.pointerLockElement ? document.pointerLockElement.id : null);
      });
      document.addEventListener('pointerlockerror', () => { window.__lock.errors += 1; });
      document.addEventListener('mousemove', (e) => {
        window.__lock.movementX += Math.abs(e.movementX);
        window.__lock.movementY += Math.abs(e.movementY);
      });
      document.getElementById('target').addEventListener('click', () => {
        document.getElementById('target').requestPointerLock();
      });
    </script>
  </body>
</html>`;

type LockProbe = { changes: Array<string | null>; errors: number; movementX: number; movementY: number };
const probe = (page: import('@playwright/test').Page) =>
  page.evaluate(() => (window as unknown as { __lock: LockProbe }).__lock);

test('a click on the target is granted Pointer Lock and mouse movement is reported while locked', async ({
  page,
}) => {
  await page.route('**/pointer-lock-fixture', (route) =>
    route.fulfill({ contentType: 'text/html', body: FIXTURE }),
  );
  await page.goto('/pointer-lock-fixture');

  // Click like a Player: a real mouse press and release on the element.
  await page.mouse.move(640, 360);
  await page.mouse.down();
  await page.mouse.up();

  await expect
    .poll(async () => (await probe(page)).changes, { message: 'pointerlockchange fired with the target' })
    .toEqual(['target']);
  expect(await page.evaluate(() => document.pointerLockElement?.id ?? null)).toBe('target');
  expect((await probe(page)).errors).toBe(0);

  // Mouse look needs non-zero movementX/Y while locked.
  await page.mouse.move(700, 380);
  await page.mouse.move(760, 400);
  await expect
    .poll(async () => (await probe(page)).movementX, { message: 'movementX while locked' })
    .toBeGreaterThan(0);
});
