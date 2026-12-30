import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'

import {
  GhostMeter,
  type GhostMeterExposed,
} from '../../packages/themes/src/ghost-meter'
import {
  defineTheme,
  FLAGSHIP_THEME_INPUTS,
} from '../../packages/themes/scripts/lib/define-theme.js'
import { compileThemeTokens } from '../../packages/themes/scripts/lib/token-files.js'
import { wcagContrastRatio } from '../support/wcag-contrast'

const css = readFileSync(
  resolve(process.cwd(), 'packages/themes/src/ghost-meter.css'),
  'utf8',
)

describe('themed GhostMeter', () => {
  it('forwards the measurement and adds the size hook', async () => {
    const wrapper = mount(GhostMeter, {
      props: {
        value: 47,
        max: 50,
        low: 35,
        high: 45,
        optimum: 0,
        valueText: ({ value, level }) => `${String(value)} ${String(level)}`,
      },
      attrs: { 'aria-label': 'Storage', class: 'mine' },
    })
    const root = wrapper.get('span.ghost-themed-scope > .ghost-meter')
    expect(root.attributes()).toMatchObject({
      role: 'meter',
      'aria-label': 'Storage',
      'aria-valuetext': '47 critical',
      'data-level': 'critical',
    })
    expect(root.classes()).toContain('mine')
    expect(root.attributes('data-size')).toBeUndefined()
    await wrapper.setProps({ size: 'lg', value: 10 })
    expect(root.attributes('data-size')).toBe('lg')
    expect(root.attributes('data-level')).toBe('optimum')
    expect((wrapper.vm as unknown as GhostMeterExposed).element).toBe(
      root.element,
    )
  })

  it('keeps every fill at 3:1 against the track in the four flagships', async () => {
    const track = /background-color: var\((--ghost-[a-z-]+)\)/.exec(css)?.[1]
    const fills = [
      // The fill of the primary tone has a private accent before the token.
      ...css.matchAll(
        /--_ghost-meter-fill: var\((?:\s*--_ghost-accent-primary,\s*var\()?(--ghost-[a-z-]+)\)/g,
      ),
    ].map((match) => match[1])
    expect(track).toBe('--ghost-border-muted')
    expect(fills).toHaveLength(4)

    const catalogs = [
      {
        name: 'default',
        tokens: (
          await compileThemeTokens(
            resolve(process.cwd(), 'packages/themes/tokens'),
          )
        ).tokens,
      },
      ...FLAGSHIP_THEME_INPUTS.map((input) => ({
        name: input.name,
        tokens: defineTheme(input).tokens,
      })),
    ]
    for (const { name, tokens } of catalogs) {
      for (const mode of ['light', 'dark'] as const) {
        const color = (cssVar: string | undefined) =>
          tokens.find((token) => token.cssVar === cssVar)?.value[mode] ?? ''
        for (const fill of fills) {
          expect(
            wcagContrastRatio(color(fill), color(track)),
            `${name} ${mode} ${String(fill)}`,
          ).toBeGreaterThanOrEqual(3)
        }
      }
    }
  })
})
