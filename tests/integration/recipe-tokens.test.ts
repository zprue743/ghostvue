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
  RUNTIME_GHOST_VARS,
  themesSrcDir,
  tokensCssPath,
} from '../support/ghost-tokens'

/** Authored CSS and component source of the themes and vue packages. */
function readPackageSource(): string {
  return ['packages/themes/src', 'packages/vue/src']
    .flatMap((directory) =>
      readdirSync(directory, { recursive: true, encoding: 'utf8' })
        .filter(
          (name) => /\.(css|vue|ts)$/.test(name) && !name.endsWith('.test.ts'),
        )
        .map((name) => readFileSync(join(directory, name), 'utf8')),
    )
    .join('\n')
}

describe('theme recipe token references', () => {
  it('resolves every var(--ghost-...) in theme recipes to an emitted token', () => {
    const emitted = collectEmittedTokens()
    expect(emitted.size).toBeGreaterThan(0)

    const cssFiles = readdirSync(themesSrcDir)
      .filter((name) => name.endsWith('.css'))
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

  it('declares only runtime properties that package source uses', () => {
    const emitted = collectEmittedTokens()
    const manifest = collectManifestProperties()
    const family = collectFamilyProperties()
    const source = readPackageSource()
    const isUsed = (name: string) =>
      new RegExp(`${name}(?![a-z0-9-])`).test(source)

    // A stale or misspelled name would let a recipe read it unnoticed.
    expect(
      [...manifest, ...family].filter(
        (name) => !emitted.has(name) && !isUsed(name),
      ),
    ).toEqual([])
    // A family file holds only what no manifest or token already declares.
    expect(
      [...family].filter((name) => emitted.has(name) || manifest.has(name)),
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
