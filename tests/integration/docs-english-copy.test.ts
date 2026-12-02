/** @vitest-environment node */

import { readdirSync, readFileSync } from 'node:fs'
import { extname, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

import { describe, expect, it } from 'vitest'

/*
 * Docs pages, runnable examples, and showcases are written in English only.
 * Right-to-left and locale demos keep their behavior with English copy:
 * `dir="rtl"` mirrors the layout without Arabic or Hebrew text, and locale
 * demos use English-language locales (`en-GB`) or number formats (`de-DE`
 * grouping) that need no translated labels. Unit tests that exercise
 * localized strings live under `packages/` and are out of scope here.
 *
 * The check flags any letter outside ASCII, which catches non-Latin scripts
 * and accented words. ASCII-only foreign words still need review.
 */

const repoRoot = fileURLToPath(new URL('../..', import.meta.url))
const roots = ['docs', 'examples', 'apps/docs']
const extensions = new Set(['.md', '.vue', '.ts', '.mts', '.css', '.json'])
const skippedDirectories = new Set(['node_modules', 'dist', 'cache', '.temp'])
// A letter outside the Basic Latin block (U+0000 to U+007F).
const nonAsciiLetter = /(?=\p{L})[^\p{ASCII}]/u

function* files(directory: string): Generator<string> {
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name)
    if (entry.isDirectory()) {
      if (!skippedDirectories.has(entry.name)) yield* files(path)
    } else if (extensions.has(extname(entry.name))) {
      yield path
    }
  }
}

describe('docs and examples copy', () => {
  it('uses English only', () => {
    const findings: string[] = []
    let scanned = 0
    for (const root of roots) {
      for (const path of files(join(repoRoot, root))) {
        scanned += 1
        const lines = readFileSync(path, 'utf8').split('\n')
        lines.forEach((line, index) => {
          if (nonAsciiLetter.test(line)) {
            findings.push(
              `${relative(repoRoot, path)}:${String(index + 1)}: ${line.trim()}`,
            )
          }
        })
      }
    }
    expect(scanned).toBeGreaterThan(100)
    expect(findings).toEqual([])
  })
})
