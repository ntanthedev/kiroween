// Pointer Lock call-site boundary (R9.3, DD-12, design "Exact click-to-request
// mapping"). A source-tree test: it fails if a click handler starts requesting
// the lock where the table of R9.3 does not allow it, if a native Pointer Lock
// call appears outside the one port, or if the pure reducer regains a DOM
// dependency. Production files only; test files may name these tokens.
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, test } from 'vitest';

const srcRoot = path.resolve(import.meta.dirname, '..');

function productionFiles(dir: string): string[] {
  const files: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === '__fixtures__' || entry.name === 'node_modules') continue;
      files.push(...productionFiles(full));
    } else if (/\.(ts|tsx)$/.test(entry.name) && !/\.test\.(ts|tsx)$/.test(entry.name)) {
      files.push(full);
    }
  }
  return files;
}

const rel = (file: string) => path.relative(srcRoot, file).split(path.sep).join('/');
const files = productionFiles(srcRoot).map((file) => ({ file: rel(file), text: readFileSync(file, 'utf8') }));
const filesWith = (needle: string | RegExp) =>
  files
    .filter(({ text }) => (typeof needle === 'string' ? text.includes(needle) : needle.test(text)))
    .map(({ file }) => file)
    .sort();

/**
 * Every production file that calls `pointerLock.request(`, with the R9.3 row it
 * belongs to. 9.6 and 15.1 add their call sites here.
 */
const REQUEST_CALL_SITES: Readonly<Record<string, string>> = {
  'ui/hud/ClickToContinue.tsx': 'R9.3: the Click_To_Continue button, in Room_Mode without lock',
  'world/PointerLockGate.tsx': 'R9.3: the Lock_Target itself (the Canvas), in Room_Mode without lock',
  'ui/overlays/closeOverlay.ts': 'R9.5: X on the last open Overlay, closing to Room_Mode',
  'ui/overlays/DeductionBoard.tsx': 'R9.5: X on the Deduction_Board, closing ACT2 back to Room_Mode',
  'ui/case02/Case02Board.tsx': 'Case #02: X on the Case02Board, closing ACT2 back to Room_Mode',
  'ui/pause/PauseMenu.tsx': 'R9.5: Resume and X of the Pause_Menu, when the click returns the Game to Room_Mode',
};

describe('Pointer Lock call sites', () => {
  test('the scan sees the source tree', () => {
    expect(files.length).toBeGreaterThan(20);
    expect(files.map((f) => f.file)).toContain('interaction/channel.ts');
  });

  test('the native requestPointerLock and exitPointerLock calls appear only in src/app/pointerLockPort.ts', () => {
    expect(filesWith('requestPointerLock')).toEqual(['app/pointerLockPort.ts']);
    expect(filesWith('exitPointerLock')).toEqual(['app/pointerLockPort.ts']);
  });

  test('the pure reducer file has no document, requestPointerLock or exitPointerLock token', () => {
    const reducer = files.find((f) => f.file === 'interaction/pointerLock.ts');
    expect(reducer, 'src/interaction/pointerLock.ts exists').toBeDefined();
    expect(reducer!.text).not.toMatch(/\bdocument\b/);
    expect(reducer!.text).not.toContain('requestPointerLock');
    expect(reducer!.text).not.toContain('exitPointerLock');
  });

  test('channel.pointerLock.request( is called only from the enumerated R9.3 sites', () => {
    expect(filesWith('pointerLock.request(')).toEqual(Object.keys(REQUEST_CALL_SITES).sort());
  });

  test('every listed call site still exists (a stale allow-list entry fails)', () => {
    const present = new Set(files.map((f) => f.file));
    for (const site of Object.keys(REQUEST_CALL_SITES)) expect(present.has(site), site).toBe(true);
  });
});
