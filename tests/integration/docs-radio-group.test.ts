import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'

import DocsRadioGroup from '../../apps/docs/.vitepress/theme/DocsRadioGroup.vue'

/*
 * The docs chrome's single-choice control, shared by the nav theme switcher
 * and the example page toolbar. Browser focus movement is covered in
 * `tests/e2e/docs-theme-switcher.spec.ts` and `docs-example-page.spec.ts`;
 * these pin the ARIA state and which value each key selects.
 */

const options = [
  { value: 'compact', label: 'Compact' },
  { value: 'comfortable', label: 'Comfortable' },
  { value: 'spacious', label: 'Spacious' },
] as const

function mountGroup(modelValue: string, testIdPrefix?: string) {
  return mount(DocsRadioGroup, {
    props: {
      label: 'Density',
      options,
      modelValue,
      ...(testIdPrefix === undefined ? {} : { testIdPrefix }),
    },
    attachTo: document.body,
  })
}

describe('DocsRadioGroup', () => {
  it('names the group and exposes one checked radio as the single Tab stop', () => {
    const group = mountGroup('comfortable')
    expect(group.attributes('role')).toBe('radiogroup')
    expect(group.attributes('aria-label')).toBe('Density')
    const radios = group.findAll('[role="radio"]')
    expect(radios.map((radio) => radio.attributes('aria-checked'))).toEqual([
      'false',
      'true',
      'false',
    ])
    expect(radios.map((radio) => radio.attributes('tabindex'))).toEqual([
      '-1',
      '0',
      '-1',
    ])
    expect(radios.every((radio) => radio.attributes('type') === 'button')).toBe(
      true,
    )
    group.unmount()
  })

  it('adds test ids only when a prefix is given', () => {
    const plain = mountGroup('compact')
    expect(plain.find('[data-testid]').exists()).toBe(false)
    plain.unmount()
    const prefixed = mountGroup('compact', 'density')
    expect(prefixed.find('[data-testid="density-spacious"]').exists()).toBe(
      true,
    )
    prefixed.unmount()
  })

  it.each([
    ['ArrowRight', 'compact', 'comfortable'],
    ['ArrowDown', 'compact', 'comfortable'],
    ['ArrowLeft', 'compact', 'spacious'],
    ['ArrowUp', 'compact', 'spacious'],
    ['ArrowRight', 'spacious', 'compact'],
    ['Home', 'spacious', 'compact'],
    ['End', 'compact', 'spacious'],
  ])('%s from %s selects %s', async (key, from, to) => {
    const group = mountGroup(from)
    await group.trigger('keydown', { key })
    expect(group.emitted('update:modelValue')).toEqual([[to]])
    group.unmount()
  })

  it('ignores other keys so typing and Tab pass through', async () => {
    const group = mountGroup('compact')
    await group.trigger('keydown', { key: 'Tab' })
    await group.trigger('keydown', { key: 'a' })
    expect(group.emitted('update:modelValue')).toBeUndefined()
    group.unmount()
  })

  it('selects the clicked option', async () => {
    const group = mountGroup('compact')
    await group.findAll('[role="radio"]')[2]?.trigger('click')
    expect(group.emitted('update:modelValue')).toEqual([['spacious']])
    group.unmount()
  })
})
