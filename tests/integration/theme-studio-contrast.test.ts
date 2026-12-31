/** @vitest-environment node */

import { readdirSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'

import { describe, expect, it } from 'vitest'

import {
  passes,
  reportContrast,
  subjectName,
  type ContrastReport,
} from '../../apps/docs/.vitepress/theme/theme-studio/contrast-report'
import { generateTheme } from '../../apps/docs/.vitepress/theme/theme-studio/generate-theme'
import type { MeasuredPair } from '../../apps/docs/.vitepress/theme/theme-studio/measure-contrast'
import type { ThemeSettings } from '../../apps/docs/.vitepress/theme/theme-studio/settings'
import { defineTheme } from '../../packages/themes/scripts/lib/define-theme.js'
import { wcagContrastRatio } from '../support/wcag-contrast'

/*
 * What the contrast report of Theme Studio finds and says. That its numbers are
 * those of a browser is in tests/e2e/docs-theme-studio-contrast.spec.ts.
 */

function measure(settings: ThemeSettings) {
  const answer = generateTheme(defineTheme, settings)
  if ('failures' in answer) throw new Error('The theme is not valid')
  return answer
}

function report(settings: Omit<ThemeSettings, 'name'>): ContrastReport {
  const all = { name: 'my-theme', ...settings }
  const { contrast, colors } = measure(all)
  return reportContrast(contrast, all, colors)
}

const titles = ({ problems }: ContrastReport) =>
  problems.map(({ title, mode }) => `${title}, ${mode}`)

describe('The contrast report', () => {
  it('names the states of a solid button that the generator does not check', () => {
    const found = report({ primary: '#767676' })
    expect(titles(found)).toEqual(['Primary solid button, light'])
    const [problem] = found.problems
    expect(
      problem?.cases.map(({ name, ratio }) => [name, ratio.toFixed(1)]),
    ).toEqual([
      ['Pressed', '4.0'],
      ['Selected', '4.1'],
      ['Hovered', '4.3'],
    ])
    expect(problem?.needed).toBe(4.5)
    expect(problem?.advice).toContain('slightly darker')
    expect(problem?.settings.map(({ id }) => id)).toEqual(['primary'])
    expect(problem?.preview).toEqual({
      specimen: 'Button',
      text: 'solid accent',
      state: 'active',
    })
    // The advice holds.
    expect(titles(report({ primary: '#696969' }))).toEqual([])
  })

  it('has no problem with soft, outline and ghost buttons on a teal', () => {
    const found = report({ primary: '#0f766e' })
    expect(titles(found)).toEqual([])
    expect(found.changed).toEqual([])
    expect(found.passing).toBe(found.total)
  })

  it('names a chosen color that was changed, and what is used', () => {
    const { changed } = report({
      primary: '#F97316',
      neutralTint: '#fef3c7',
      status: { info: '#0369a1', warning: '#facc15' },
    })
    expect(changed.map(({ id }) => id)).toEqual(['primary', 'status.warning'])
    expect(changed[0]).toMatchObject({
      label: 'Primary color',
      chosen: '#F97316',
      usedOn: 'Buttons',
      light: '#b85000',
    })
    // A hue is no color that could be changed.
    expect(report({ primary: 215 }).changed).toEqual([])
  })

  it('measures bright exact buttons as the recipes draw them', () => {
    const yellow = { light: '#facc15', dark: '#fde047' }
    const found = report({
      primary: '#f97316',
      overrides: { 'action.primary.bg': yellow },
    })
    // Links and outlines keep the generated shade in light mode.
    expect(titles(found)).toEqual([])
    const { contrast } = measure({
      name: 'my-theme',
      primary: '#f97316',
      overrides: { 'action.primary.bg': yellow },
    })
    const plain = contrast.filter(
      ({ subject, part }) => subject === 'plain.primary' && part === 'rest',
    )
    expect(plain.map(({ mode, color }) => [mode, color])).toEqual([
      ['light', '#b85000'],
      ['dark', '#fde047'],
    ])
    // The buttons have the color that was chosen for them.
    expect(found.changed).toEqual([])
  })

  it('leads to the exact color of a solid button', () => {
    const label = { light: '#ffffff', dark: '#0f172a' }
    const { problems } = report({
      primary: '#1d4ed8',
      overrides: {
        'action.primary.bg': { light: '#767676', dark: '#93c5fd' },
        'action.primary.fg': label,
      },
    })
    expect(
      problems.map(({ title, settings }) => [
        title,
        settings.map(({ id }) => id),
      ]),
    ).toEqual([
      [
        'Primary solid button',
        ['overrides.action.primary.bg', 'overrides.action.primary.fg'],
      ],
    ])
  })

  it('finds chart colors that a page color hides', () => {
    // Text is readable on it, so the generator takes it.
    const page = { light: '#b0bccd', dark: '#0f172a' }
    const found = report({
      primary: '#1d4ed8',
      overrides: { 'surface.bg': page },
    })
    const chart = found.problems.filter(({ title }) =>
      title.startsWith('Chart'),
    )
    expect(chart.length).toBeGreaterThan(0)
    for (const { needed, cases, mode, settings, preview } of chart) {
      expect(needed).toBe(3)
      expect(mode).toBe('light')
      expect(cases.map(({ name }) => name)).toEqual(['Page'])
      expect(settings.map(({ id }) => id)).toEqual(['overrides.surface.bg'])
      expect(preview?.specimen).toBe('Line chart')
      for (const { color, background, ratio } of cases) {
        expect(background).toBe(page.light)
        expect(ratio).toBeCloseTo(wcagContrastRatio(color, background), 5)
        expect(ratio).toBeLessThan(3)
      }
    }
  })

  it('names only settings that solve the problem', () => {
    const named = (settings: Partial<ThemeSettings>, title: string) => {
      const { problems } = report({ primary: '#1d4ed8', ...settings })
      const problem = problems.find(
        (one) => `${one.title}, ${one.mode}` === title,
      )
      return [problem?.advice, problem?.settings.map(({ id }) => id)]
    }
    // In dark mode, the generator chooses how light the brand color is.
    expect(
      named(
        { overrides: { 'surface.bg': { light: '#ffffff', dark: '#334155' } } },
        'Primary soft button and badge, dark',
      ),
    ).toEqual(['A darker background passes.', ['overrides.surface.bg']])
    // Menus have the page color in light mode.
    expect(
      named(
        { overrides: { 'surface.bg': { light: '#b0bccd', dark: '#0f172a' } } },
        'Danger menu item, light',
      ),
    ).toEqual([
      'A darker color or a lighter background passes.',
      ['overrides.surface.bg', 'status.danger'],
    ])
    // They have the status color, so the fill of a danger button is no cause.
    expect(
      named(
        {
          overrides: {
            'surface.bg': { light: '#b0bccd', dark: '#0f172a' },
            'action.danger.bg': { light: '#b91c1c', dark: '#b91c1c' },
          },
        },
        'Danger menu item, light',
      ),
    ).toEqual([
      'A darker color or a lighter background passes.',
      ['overrides.surface.bg', 'status.danger'],
    ])
    expect(named({ neutralTint: '#767676' }, 'Secondary text, light')).toEqual([
      'A darker color passes.',
      ['neutralTint'],
    ])
    expect(
      titles(report({ primary: '#1d4ed8', neutralTint: '#6c6c6c' })),
    ).not.toContain('Secondary text, light')
  })

  it('finds button text that only raised surfaces make hard to read', () => {
    const raised = { light: '#ffffff', dark: '#4a5160' }
    const { problems } = report({
      primary: '#1d4ed8',
      overrides: { 'elevation.3.bg': raised, 'elevation.4.bg': raised },
    })
    const problem = problems.find(
      ({ title }) => title === 'Primary outline and ghost button',
    )
    // One entry for each look, with all surfaces that have it.
    expect(problem?.cases.map(({ name }) => name)).toEqual([
      'Pressed (Raised 3, Raised 4)',
      'Selected (Raised 3, Raised 4)',
    ])
    expect(problem).toMatchObject({
      mode: 'dark',
      advice: 'A darker background passes.',
      preview: { specimen: 'Button', text: 'outline accent', state: 'active' },
    })
    expect(problem?.settings.map(({ id }) => id)).toEqual([
      'overrides.elevation.3.bg',
      'overrides.elevation.4.bg',
    ])
  })

  it('finds a quiet field edge, also a translucent one', () => {
    const edge = (light: string) =>
      report({
        primary: '#1d4ed8',
        overrides: { 'control.border': { light, dark: '#94a3b8' } },
      })
    expect(titles(edge('#e2e8f0'))).toEqual(['Field edge, light'])
    expect(titles(edge('#0f172a33'))).toEqual(['Field edge, light'])
    expect(titles(edge('#0f172aff'))).toEqual([])
    expect(edge('#0f172a33').problems[0]?.settings.map(({ id }) => id)).toEqual(
      ['overrides.control.border'],
    )
  })

  it('leaves the result to WCAG alone', () => {
    const settings: ThemeSettings = { name: 'my-theme', primary: '#767676' }
    const { contrast, colors } = measure(settings)
    const without = contrast.map((pair) => ({ ...pair, apca: 0 }))
    const summary = (pairs: readonly MeasuredPair[]) => {
      const { problems, passing, total } = reportContrast(
        pairs,
        settings,
        colors,
      )
      return [problems.map(({ id }) => id), passing, total]
    }
    expect(summary(without)).toEqual(summary(contrast))
    expect(contrast.every(({ apca }) => Number.isFinite(apca))).toBe(true)
  })

  it('lists everything it checked once, with words for each', () => {
    const { contrast } = measure({ name: 'my-theme', primary: '#1d4ed8' })
    const { groups, passing, total } = report({ primary: '#1d4ed8' })
    const rows = groups.flatMap((group) => group.rows)
    expect(new Set(rows.map(({ subject }) => subject))).toEqual(
      new Set(contrast.map(({ subject }) => subject)),
    )
    expect(rows).toHaveLength(new Set(rows.map(({ name }) => name)).size)
    for (const { subject, light, dark } of rows) {
      expect(subjectName(subject)).toMatch(/^[A-Z][A-Za-z0-9 ]+$/)
      for (const lowest of [light, dark]) {
        const same = contrast.filter(
          (pair) => pair.subject === subject && pair.mode === lowest.mode,
        )
        expect(lowest.ratio / lowest.needed, subject).toBe(
          Math.min(...same.map(({ ratio, needed }) => ratio / needed)),
        )
      }
    }
    expect(total).toBe(contrast.length)
    expect(passing).toBe(contrast.filter(passes).length)
    // The states of the three treatments, in both modes. Outline and ghost
    // buttons are on the page and on four raised surfaces.
    for (const [treatment, count] of [
      ['solid', 8],
      ['soft', 8],
      ['plain', 40],
    ] as const) {
      expect(
        contrast.filter(({ subject }) => subject === `${treatment}.primary`),
      ).toHaveLength(count)
    }
  })

  it('points to cards that the Components view has', () => {
    const folder = resolve(process.cwd(), 'apps/docs/showcases/components')
    const cards = readdirSync(folder)
      .filter((file) => file.endsWith('Group.vue'))
      .map((file) => readFileSync(resolve(folder, file), 'utf8'))
      .join('\n')
    // As if everything were too low.
    const settings: ThemeSettings = { name: 'my-theme', primary: '#1d4ed8' }
    const { contrast, colors } = measure(settings)
    const { problems } = reportContrast(
      contrast.map((pair) => ({ ...pair, ratio: 1 })),
      settings,
      colors,
    )
    const specimens = new Set(
      problems.flatMap(({ preview }) => preview?.specimen ?? []),
    )
    expect(specimens).toEqual(
      new Set(['Button', 'Dropdown menu', 'Heatmap', 'Input', 'Line chart']),
    )
    for (const specimen of specimens) {
      expect(cards).toContain(`<GallerySpecimen title="${specimen}"`)
    }
  })
})
