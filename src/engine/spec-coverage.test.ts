import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { describe, expect, test } from 'vitest'

const root = resolve(__dirname, '..', '..')

const propDirs = ['src/engine/props', 'src/cases/props']

const exampleFiles = [
  'src/engine/state.test.ts',
  'src/engine/boundary.test.ts',
  'src/engine/core-types.test.ts',
  'src/engine/store.test.ts',
  'src/engine/handlers/menu.test.ts',
  'src/engine/handlers/obj01.test.ts',
  'src/engine/handlers/investigation.test.ts',
  'src/engine/handlers/flashback.test.ts',
  'src/engine/hints.test.ts',
  'src/engine/hud.test.ts',
  'src/engine/scoring.test.ts',
  'src/engine/selectors.test.ts',
  'src/engine/key-exposure.test.ts',
  'src/engine/textkeys.test.ts',
  'src/cases/validate.test.ts',
  'src/cases/crossref.test.ts',
  'src/cases/case-01.test.ts',
  'src/app/compose.test.ts',
  'src/app/notebook-store.integration.test.ts',
]

const TAG = /^\s*\/\/ Feature: case-engine, Property (\d+):/gm

function collectTags(): Map<number, string[]> {
  const found = new Map<number, string[]>()
  for (const dir of propDirs) {
    const abs = join(root, dir)
    if (!existsSync(abs)) continue
    for (const name of readdirSync(abs)) {
      if (!name.endsWith('.test.ts')) continue
      const text = readFileSync(join(abs, name), 'utf8')
      for (const m of text.matchAll(TAG)) {
        const n = Number(m[1])
        found.set(n, [...(found.get(n) ?? []), `${dir}/${name}`])
      }
    }
  }
  return found
}

describe('case-engine spec coverage', () => {
  const tags = collectTags()

  test('each property tag 1-38 appears exactly once', () => {
    const problems: string[] = []
    for (let n = 1; n <= 38; n++) {
      const where = tags.get(n) ?? []
      if (where.length === 0) problems.push(`Property ${n}: missing`)
      else if (where.length > 1) problems.push(`Property ${n}: duplicated in ${where.join(', ')}`)
    }
    for (const n of tags.keys()) {
      if (n < 1 || n > 38) problems.push(`Property ${n}: out of range`)
    }
    expect(problems).toEqual([])
  })

  test('every named example test file exists', () => {
    const missing = exampleFiles.filter((f) => !existsSync(join(root, f)))
    expect(missing).toEqual([])
  })
})
