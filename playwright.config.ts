import { defineConfig } from '@playwright/test';

// The e2e journeys run against the built static game served by `vite preview`
// (design "Playwright strategy", DD-8). Two Chromium projects are defined so
// the Pointer Lock spike can compare them; see the pinned choice below.
//
// PINNED MODE (spike investigation-room/2.6): `chromium-headless` (Chromium's new headless mode).
// Pointer Lock was granted by a real click, and movementX was reported while locked, in both
// headless and headed (xvfb) mode on ubuntu-latest and headless and headed on Windows.
// CI run: https://github.com/ntanthedev/kiroween/actions/runs/47088739937
// Every spec under tests/e2e runs in `chromium-headless` by default. A file named
// `*.headed.spec.ts` runs only in `chromium-headed` (a CI step with `xvfb-run -a` would be needed).
export default defineConfig({
  testDir: 'tests/e2e',
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  // Cold software-WebGL (SwiftShader/llvmpipe) first-frame shader compile plus ENTRY_MOVE_MS (1500 ms)
  // can exceed Playwright's default 5 s expect timeout on loaded CI runners.
  expect: { timeout: process.env.CI ? 15_000 : 10_000 },
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: 'http://localhost:4173',
    viewport: { width: 1280, height: 720 },
    // Recorded only on the retry, so a passing first attempt costs no trace; a failure still has one on CI.
    trace: 'on-first-retry',
  },
  webServer: {
    command: 'npm run preview',
    url: 'http://localhost:4173',
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
  },
  projects: [
    // `channel: 'chromium'` selects Chromium's new headless mode, which shares
    // the headed code path; the default headless shell is a separate binary.
    {
      name: 'chromium-headless',
      testIgnore: /.*\.headed\.spec\.ts/,
      use: { browserName: 'chromium', channel: 'chromium', headless: true },
    },
    {
      name: 'chromium-headed',
      testMatch: /.*\.headed\.spec\.ts/,
      use: { browserName: 'chromium', headless: false },
    },
  ],
});
