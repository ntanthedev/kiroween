// Zero-OS-mouse-lock headless Pointer Lock harness for Case #02 E2E suites
// (`case-02-investigation-study` §8, R17.1-R17.3, DD-15).
// Installed via `page.addInitScript` BEFORE `page.goto('/')` so production
// `AppPointerLockPort` (`src/app/pointerLockPort.ts`), `DomPorts` (`src/app/DomPorts.tsx`),
// and `InteractionChannel` (`src/interaction/channel.ts`) run 100% unmodified in
// `chromium-headless` without ever invoking native Win32 `ClipCursor` on the host OS.
import { expect, type Page } from '@playwright/test';

/**
 * Installs a strictly page-local virtual Pointer Lock implementation before navigation.
 * Overrides `Element.prototype.requestPointerLock`, `HTMLElement.prototype.requestPointerLock`,
 * `Document.prototype.exitPointerLock`, and `Document.prototype.pointerLockElement` in the
 * isolated browser context — never capturing the host OS physical cursor and adding zero
 * hooks to `src/**`.
 */
export async function installVirtualPointerLock(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const win = window as unknown as { __case02VirtualPointerLockInstalled?: boolean };
    if (win.__case02VirtualPointerLockInstalled === true) return;
    win.__case02VirtualPointerLockInstalled = true;

    const lockedSet = new Set<Element>();

    const currentLockedElement = (): Element | null => {
      for (const candidate of lockedSet) {
        return candidate.isConnected ? candidate : null;
      }
      return null;
    };

    Object.defineProperty(Document.prototype, 'pointerLockElement', {
      configurable: true,
      enumerable: true,
      get(): Element | null {
        return currentLockedElement();
      },
    });

    function requestVirtualPointerLock(this: Element): Promise<void> {
      if (!this.isConnected) {
        document.dispatchEvent(new Event('pointerlockerror'));
        return Promise.resolve();
      }
      lockedSet.clear();
      lockedSet.add(this);
      document.dispatchEvent(new Event('pointerlockchange'));
      return Promise.resolve();
    }

    Element.prototype.requestPointerLock =
      requestVirtualPointerLock as typeof Element.prototype.requestPointerLock;
    HTMLElement.prototype.requestPointerLock =
      requestVirtualPointerLock as typeof HTMLElement.prototype.requestPointerLock;

    Document.prototype.exitPointerLock = function exitVirtualPointerLock(): void {
      if (currentLockedElement() !== null) {
        lockedSet.clear();
        document.dispatchEvent(new Event('pointerlockchange'));
      } else {
        lockedSet.clear();
      }
    };

    // Match browser-native Escape behavior: pressing Escape while Pointer Lock is held
    // releases Pointer Lock and fires `pointerlockchange` to null.
    window.addEventListener(
      'keydown',
      (event: KeyboardEvent) => {
        if (event.code === 'Escape' && currentLockedElement() !== null) {
          lockedSet.clear();
          document.dispatchEvent(new Event('pointerlockchange'));
        }
      },
      { capture: true },
    );
  });
}

/**
 * Dispatches synthetic relative mouse movement (`movementX`, `movementY`) consumed by
 * `Case02PlayerRig` / `PlayerRig` `document` `mousemove` listeners while virtually locked.
 */
export async function virtualMouseLook(
  page: Page,
  movementX: number,
  movementY: number,
): Promise<void> {
  await page.evaluate(
    ({ dx, dy }) => {
      const target = document.pointerLockElement ?? document;
      target.dispatchEvent(
        new MouseEvent('mousemove', {
          bubbles: true,
          cancelable: true,
          movementX: dx,
          movementY: dy,
        }),
      );
    },
    { dx: movementX, dy: movementY },
  );
}

/** Polls until `document.pointerLockElement !== null` matches `expected`. */
export async function expectVirtualPointerLocked(page: Page, expected: boolean): Promise<void> {
  await expect
    .poll(() => page.evaluate(() => document.pointerLockElement !== null))
    .toBe(expected);
}
