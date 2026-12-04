import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { describe, expect, test } from 'vitest';

const root = resolve(__dirname, '..', '..', '..');
const propsDir = 'src/engine/case02/props';

const exampleFiles = [
  'src/engine/case02/core-types.test.ts',
  'src/engine/case02/state.test.ts',
  'src/engine/case02/textkeys.test.ts',
  'src/engine/case02/store.test.ts',
  'src/engine/case02/engine.test.ts',
  'src/engine/case02/boundary.test.ts',
  'src/engine/case02/key-exposure.test.ts',
  'src/cases/case-02.test.ts',
  'src/locales/case02.test.ts',
  'src/app/case02Bridge.test.ts',
  'src/app/compose.test.ts',
];

const TAG = /^\s*\/\/ Feature: case-02-the-other-end, Property (\d+):/gm;

function collectCase02PropertyTags(): Map<number, string[]> {
  const found = new Map<number, string[]>();
  const abs = join(root, propsDir);
  if (!existsSync(abs)) return found;

  for (const name of readdirSync(abs)) {
    if (!name.endsWith('.test.ts')) continue;
    const text = readFileSync(join(abs, name), 'utf8');
    for (const match of text.matchAll(TAG)) {
      const n = Number(match[1]);
      found.set(n, [...(found.get(n) ?? []), `${propsDir}/${name}`]);
    }
  }
  return found;
}

describe('case-02-the-other-end spec coverage', () => {
  test('each property tag 1-22 appears exactly once across src/engine/case02/props', () => {
    const tags = collectCase02PropertyTags();
    const problems: string[] = [];

    for (let n = 1; n <= 22; n += 1) {
      const where = tags.get(n) ?? [];
      if (where.length === 0) {
        problems.push(`Property ${n}: missing`);
      } else if (where.length > 1) {
        problems.push(`Property ${n}: duplicated in ${where.join(', ')}`);
      }
    }
    for (const n of tags.keys()) {
      if (n < 1 || n > 22) {
        problems.push(`Property ${n}: out of range`);
      }
    }

    expect(problems).toEqual([]);
  });

  test('every named Case #02 example and boundary test file exists', () => {
    const missing = exampleFiles.filter((f) => !existsSync(join(root, f)));
    expect(missing).toEqual([]);
  });
});
