import { readFileSync } from 'node:fs'
import { join } from 'node:path'

import { mount, type VueWrapper } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { nextTick } from 'vue'
import { compileStyle, parse } from 'vue/compiler-sfc'

import ScopedStylesExample from '../../examples/radio-group/scoped-styles.vue'
import { ghostExampleSourcePath } from '../../examples/registry'

/**
 * Guards the "Styling themed components from your app" section of
 * docs/themes/default.md through its example. If GhostRadioGroup,
 * GhostToolbar, GhostLink or GhostCard stops putting the scope attribute on
 * the element that receives `class`, these fail and the table there needs the
 * same update.
 */

let wrapper: VueWrapper | undefined

afterEach(() => {
  wrapper?.unmount()
  wrapper = undefined
  document.body.innerHTML = ''
})

function scopeAttributeOf(element: Element): string {
  const attribute = [...element.attributes].find(({ name }) =>
    name.startsWith('data-v-'),
  )
  if (!attribute) throw new Error('Expected a scoped root element')
  return attribute.name
}

function only(selector: string): Element {
  const matches = document.querySelectorAll(selector)
  expect(matches, selector).toHaveLength(1)
  const [match] = matches
  if (!match) throw new Error(`No element for ${selector}`)
  return match
}

/** Selectors from a style block after Vue's scoped compilation. */
function compiledSelectors(source: string, scopeAttribute: string): string[] {
  const { descriptor } = parse(source)
  const block = descriptor.styles.find((style) => style.scoped)
  if (!block) throw new Error('Expected a scoped style block')
  const { code, errors } = compileStyle({
    source: block.content,
    filename: 'scoped-styles.vue',
    id: scopeAttribute,
    scoped: true,
  })
  expect(errors).toEqual([])
  return [...code.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{/g)]
    .flatMap((match) => (match[1] ?? '').split(','))
    .map((selector) => selector.trim())
    .filter(Boolean)
}

describe('radio-group/scoped-styles example', () => {
  it('has an element for every selector in its scoped block', async () => {
    wrapper = mount(ScopedStylesExample, { attachTo: document.body })
    await nextTick()
    const scopeAttribute = scopeAttributeOf(only('.billing'))
    const source = readFileSync(
      join(process.cwd(), ghostExampleSourcePath('radio-group/scoped-styles')),
      'utf8',
    )
    const selectors = compiledSelectors(source, scopeAttribute)

    expect(selectors).toContain(`.billing__plans[${scopeAttribute}]`)
    for (const selector of selectors) {
      expect(document.querySelector(selector), selector).not.toBeNull()
    }
  })

  it('matches plain scoped selectors on wrapped components and the card', async () => {
    wrapper = mount(ScopedStylesExample, { attachTo: document.body })
    await nextTick()
    const scopeAttribute = scopeAttributeOf(only('.billing'))

    for (const name of ['plans', 'actions', 'help']) {
      const target = only(`.billing__${name}`)
      expect(target.hasAttribute(scopeAttribute), name).toBe(true)
      // The `display: contents` recipe span keeps its own copy.
      expect(
        target.closest('.ghost-themed-scope')?.hasAttribute(scopeAttribute),
        name,
      ).toBe(true)
    }
    expect(only('.billing__summary').hasAttribute(scopeAttribute)).toBe(true)
  })
})
