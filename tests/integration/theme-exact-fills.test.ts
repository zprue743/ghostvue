import { describe, expect, it } from 'vitest'

import { readRecipeFiles } from '../support/recipe-styles'

/*
 * A theme can give a button an exact color that is hard to read on the page
 * (ADR 0008, "Button fills"). A recipe reads that color only behind a label.
 * Everywhere else it reads `--_ghost-accent-<tone>`, with the token as fallback.
 */

const recipes = await readRecipeFiles(process.cwd())

/** The declarations of each rule, without nested rules and comments. */
function readRules(css: string): string[] {
  const text = css.replaceAll(/\/\*[\s\S]*?\*\//gu, '')
  const rules: string[] = []
  const open: string[] = ['']
  let start = 0
  for (const match of text.matchAll(/[{};]/gu)) {
    const chunk = text.slice(start, match.index)
    start = match.index + 1
    if (match[0] === '{') open.push('')
    else if (match[0] === ';') open.push(`${open.pop() ?? ''}${chunk};`)
    else rules.push(`${open.pop() ?? ''}${chunk}`)
  }
  return rules
    .map((rule) => rule.replaceAll(/\s+/gu, ' '))
    .filter((rule) => rule.includes('--ghost-action-'))
}

const TONES = ['primary', 'neutral', 'danger'] as const

/** Rules that read a tone as it is, by recipe. */
function exactRules(css: string, tone: (typeof TONES)[number]) {
  const accent = new RegExp(
    `var\\( ?--_ghost-accent-${tone}, var\\(--ghost-action-${tone}-(?:bg|bg-hover|bg-active|border)\\) ?\\)`,
    'gu',
  )
  return readRules(css).filter((rule) =>
    new RegExp(`--ghost-action-${tone}-(?:bg|border)`, 'u').test(
      rule.replaceAll(accent, ''),
    ),
  )
}

describe('recipes and exact button fills', () => {
  it('read the exact fill only where a label of the same tone is on it', () => {
    // Filled areas whose label color is set in another rule.
    const filled: Record<string, RegExp> = {
      'file-upload': /^ --_ghost-file-upload-trigger-bg: \S+;/u,
      'tags-input': /^ background: var\(--ghost-action-neutral-bg-hover\)/u,
      tag: /^ --_ghost-tag-background: \S+; --_ghost-tag-border: \S+; (?:--_ghost-tag-color: var\(--_ghost-tag-contrast\); )?$/u,
      tree: /^ background-color: \S+; border-color: \S+; $/u,
    }
    const wrong = Object.entries(recipes).flatMap(([name, css]) =>
      TONES.flatMap((tone) =>
        exactRules(css, tone)
          .filter(
            (rule) =>
              !rule.includes(`--ghost-action-${tone}-fg`) &&
              !rule.includes(`--ghost-gradient-action-${tone}`) &&
              !filled[name]?.test(rule),
          )
          .map((rule) => `${name}: ${rule}`),
      ),
    )
    expect(wrong).toEqual([])
  })

  it('draw every label of a tone on its exact fill', () => {
    const labelled = Object.entries(recipes).flatMap(([name, css]) =>
      TONES.filter((tone) => css.includes(`--ghost-action-${tone}-fg`)).map(
        (tone) => ({ name, tone, css }),
      ),
    )
    expect(labelled.length).toBeGreaterThan(20)
    for (const { name, tone, css } of labelled) {
      expect(exactRules(css, tone), `${name} ${tone}`).not.toEqual([])
    }
  })
})
