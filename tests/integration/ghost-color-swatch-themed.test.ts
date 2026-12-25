import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'

import { GhostColorSwatch } from '../../packages/themes/src/index'

describe('themed GhostColorSwatch', () => {
  it('scopes the recipe and forwards the color and native attributes', () => {
    const wrapper = mount(GhostColorSwatch, {
      props: { color: '--brand' },
      attrs: { id: 'brand', 'aria-label': 'Brand' },
    })
    expect(wrapper.classes()).toContain('ghost-themed-scope')
    const swatch = wrapper.get('span.ghost-color-swatch')
    expect(swatch.attributes()).toMatchObject({
      id: 'brand',
      role: 'img',
      'aria-label': 'Brand',
      style: '--ghost-color-swatch-color: var(--brand);',
    })
  })

  it('writes data-size only for sizes other than md', async () => {
    const wrapper = mount(GhostColorSwatch, { props: { color: 'red' } })
    const size = () =>
      wrapper.get('.ghost-color-swatch').attributes('data-size')
    expect(size()).toBeUndefined()
    await wrapper.setProps({ size: 'sm' })
    expect(size()).toBe('sm')
    await wrapper.setProps({ size: 'lg' })
    expect(size()).toBe('lg')
    await wrapper.setProps({ size: 'md' })
    expect(size()).toBeUndefined()
  })
})
