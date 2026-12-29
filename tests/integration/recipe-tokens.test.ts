import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { h } from 'vue'

import { GhostCard } from '../../packages/themes/src'
import {
  collectEmittedTokens,
  collectFamilyProperties,
  collectManifestProperties,
  readPackageSource,
  RUNTIME_GHOST_VARS,
  themesSrcDir,
  tokensCssPath,
} from '../support/ghost-tokens'

describe('theme recipe token references', () => {
  it('resolves every var(--ghost-...) in theme recipes to an emitted token', () => {
    const emitted = collectEmittedTokens()
    expect(emitted.size).toBeGreaterThan(0)

    const cssFiles = readdirSync(themesSrcDir)
      .filter((name) => name.endsWith('.css'))
      // The recipes have a copy of its rules, with the name of their own chart.
      .filter((name) => name !== 'chart-parts.css')
      .sort()
    expect(cssFiles.length).toBeGreaterThan(0)

    const unresolved: string[] = []
    for (const file of cssFiles) {
      const content = readFileSync(join(themesSrcDir, file), 'utf8')
      const lines = content.split(/\r?\n/)
      lines.forEach((line, index) => {
        for (const match of line.matchAll(/var\(\s*(--ghost-[a-z0-9-]+)/g)) {
          const token = match[1]
          if (token && !emitted.has(token) && !RUNTIME_GHOST_VARS.has(token)) {
            unresolved.push(`${file}:${String(index + 1)} -> ${token}`)
          }
        }
      })
    }

    expect(unresolved).toEqual([])
  })

  it('keeps compiler tokens out of the runtime properties', () => {
    const emitted = collectEmittedTokens()
    // Otherwise a recipe could go on reading a token after its removal.
    expect([...RUNTIME_GHOST_VARS].filter((name) => emitted.has(name))).toEqual(
      [],
    )
  })

  it('keeps only used names in the family files that no manifest covers', () => {
    const manifest = collectManifestProperties()
    const source = readPackageSource()
    expect(
      [...collectFamilyProperties()].filter(
        (name) =>
          manifest.has(name) ||
          !new RegExp(`${name}(?![a-z0-9-])`).test(source),
      ),
    ).toEqual([])
  })

  it('uses authored spacing tokens in GhostCard so padding and margins resolve', () => {
    const tokensCss = readFileSync(tokensCssPath, 'utf8')
    const cardCss = readFileSync(join(themesSrcDir, 'ghost-card.css'), 'utf8')

    expect(cardCss).toContain('var(--ghost-space-inset-md)')
    expect(cardCss).toContain('var(--ghost-space-stack-sm)')
    expect(cardCss).toContain('var(--ghost-space-stack-md)')
    expect(tokensCss).toMatch(/--ghost-space-inset-md:\s*[^;]+;/)
    expect(tokensCss).toMatch(/--ghost-space-stack-sm:\s*[^;]+;/)
    expect(tokensCss).toMatch(/--ghost-space-stack-md:\s*[^;]+;/)

    const wrapper = mount(GhostCard, {
      slots: {
        default: () => [
          h('div', { 'data-part': 'header' }, 'Header'),
          h('div', { 'data-part': 'content' }, 'Body'),
          h('div', { 'data-part': 'footer' }, 'Footer'),
        ],
      },
    })

    expect(wrapper.classes()).toContain('ghost-card')
    expect(wrapper.attributes('data-themed')).toBe('')
    wrapper.unmount()
  })
})
