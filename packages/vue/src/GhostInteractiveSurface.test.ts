import { mount } from '@vue/test-utils'
import { createSSRApp, h } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { afterEach, describe, expect, expectTypeOf, it, vi } from 'vitest'

import GhostInteractiveSurface from './GhostInteractiveSurface.vue'
import type { GhostCardProps } from './ghost-card'
import type {
  GhostInteractiveSurfaceExposed,
  InteractiveEffect,
  InteractiveSurfaceRest,
} from './ghost-interactive-surface'

afterEach(() => {
  vi.unstubAllGlobals()
})

function stubFinePointer() {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: false,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    media: query,
  }))
  class IdleObserver {
    observe(): void {
      return undefined
    }
    disconnect(): void {
      return undefined
    }
  }
  vi.stubGlobal('IntersectionObserver', IdleObserver)
  vi.stubGlobal('ResizeObserver', IdleObserver)
}

describe('GhostInteractiveSurface', () => {
  it('supports every combination without implicitly activating Spotlight', async () => {
    stubFinePointer()
    const accents = ['spotlight', 'tilt', 'magnetic', 'edge-light'] as const
    const wrapper = mount(GhostInteractiveSurface)
    for (const look of [
      undefined,
      'x-ray',
      'deep-space',
      'holographic',
    ] as const) {
      for (let bits = 0; bits < 16; bits++) {
        const effects: InteractiveEffect[] = accents.filter((_, i) =>
          Boolean(bits & (1 << i)),
        )
        if (look) effects.push(look)
        Object.freeze(effects)
        await wrapper.setProps({ effects })
        await wrapper.trigger('pointerenter', { clientX: 8, clientY: 12 })
        expect(wrapper.attributes('data-state')).toBe(
          effects.length ? 'tracking' : 'off',
        )
        expect(wrapper.attributes('data-interactive')).toBe(effects.join(' '))
        expect(
          wrapper.get('[data-part="glow"]').element.hasAttribute('hidden'),
        ).toBe(!effects.includes('spotlight'))
        expect(wrapper.find('[data-part="edge"]').exists()).toBe(
          effects.includes('edge-light'),
        )
        expect(wrapper.find('[data-part="face"]').exists()).toBe(
          look !== undefined ||
            effects.includes('magnetic') ||
            effects.includes('tilt'),
        )
        expect(wrapper.find('[data-part="lens"]').exists()).toBe(
          look === 'x-ray',
        )
        expect(wrapper.find('[data-part="foil"]').exists()).toBe(
          look === 'holographic',
        )
        expect(wrapper.find('[data-part="foreground"]').exists()).toBe(
          look === 'deep-space',
        )
      }
    }
    wrapper.unmount()
    expectTypeOf<InteractiveEffect>().toEqualTypeOf<
      | 'spotlight'
      | 'tilt'
      | 'magnetic'
      | 'edge-light'
      | 'x-ray'
      | 'deep-space'
      | 'holographic'
    >()
    expectTypeOf<GhostCardProps['effects']>().toEqualTypeOf<
      'spotlight'[] | undefined
    >()
  })

  it('keeps the first showcase and all accents without resetting the input or tracking', async () => {
    stubFinePointer()
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const wrapper = mount(GhostInteractiveSurface, {
      attachTo: document.body,
      props: { effects: ['x-ray', 'tilt', 'x-ray', 'tilt'] },
      slots: {
        default: '<input />',
        reveal: '<a href="#hidden">Cutaway</a>',
        foreground: 'Near',
      },
    })
    try {
      const input = wrapper.get('input')
      input.element.focus()
      await input.setValue('Draft')
      await wrapper.trigger('pointerenter', { clientX: 19, clientY: 24 })
      expect(wrapper.attributes('data-interactive')).toBe('x-ray tilt')
      expect(warn).not.toHaveBeenCalled()
      expect(
        wrapper.get('[data-part="lens"][inert][aria-hidden="true"]').text(),
      ).toBe('Cutaway')
      await wrapper.setProps({
        effects: ['deep-space', 'x-ray', 'magnetic', 'edge-light'],
      })
      expect(warn).toHaveBeenCalledWith(expect.stringContaining('GHOST270'))
      expect(wrapper.attributes('data-interactive')).toBe(
        'deep-space magnetic edge-light',
      )
      expect(wrapper.get('[data-part="foreground"]').text()).toBe('Near')
      expect(wrapper.get('[data-part="background"]').text()).toBe('')
      expect(wrapper.find('a').exists()).toBe(false)
      expect(wrapper.attributes('data-state')).toBe('tracking')
      expect(wrapper.attributes('style')).toContain('19px')
      await wrapper.setProps({ effects: [] })
      expect(wrapper.attributes('data-state')).toBe('off')
      expect(wrapper.get('input').element).toBe(document.activeElement)
      expect(input.element.value).toBe('Draft')
    } finally {
      warn.mockRestore()
      wrapper.unmount()
    }
  })

  it('warns once per conflict even when the parent recreates the array', async () => {
    stubFinePointer()
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const wrapper = mount(GhostInteractiveSurface)
    try {
      for (let i = 0; i < 3; i++) {
        await wrapper.setProps({
          effects: ['x-ray', 'deep-space', 'deep-space'],
        })
      }
      await wrapper.setProps({ effects: ['tilt', 'x-ray', 'deep-space'] })
      expect(warn).toHaveBeenCalledTimes(1)
      await wrapper.setProps({ effects: ['deep-space', 'x-ray'] })
      expect(warn).toHaveBeenCalledTimes(2)
      await wrapper.setProps({ effects: [] })
      await wrapper.setProps({ effects: ['deep-space', 'x-ray'] })
      expect(warn).toHaveBeenCalledTimes(3)
    } finally {
      warn.mockRestore()
      wrapper.unmount()
    }
  })

  it('hydrates custom scenery without replacing it', async () => {
    stubFinePointer()
    const app = () =>
      createSSRApp({
        render: () =>
          h(
            GhostInteractiveSurface,
            { effects: ['deep-space', 'edge-light'] },
            {
              background: () => h('em', 'Far'),
              default: () => h('button', 'Read'),
            },
          ),
      })
    const container = document.createElement('div')
    container.innerHTML = await renderToString(app())
    const scene = container.querySelector('em')
    expect(scene?.closest('[inert]')).toBeTruthy()
    const client = app()
    client.mount(container)
    expect(container.querySelector('em')).toBe(scene)
    expect(container.querySelectorAll('button')).toHaveLength(1)
    client.unmount()
  })

  it('marks artwork that shows at rest, and writes nothing by default', async () => {
    stubFinePointer()
    const wrapper = mount(GhostInteractiveSurface, {
      props: { effects: ['deep-space'] },
      slots: { background: '<em>Far</em>' },
    })
    expect(wrapper.attributes()).not.toHaveProperty('data-rest')
    await wrapper.setProps({ rest: 'hidden' })
    expect(wrapper.attributes()).not.toHaveProperty('data-rest')

    const scene = wrapper.get('em').element
    await wrapper.trigger('pointerenter', { clientX: 19, clientY: 24 })
    await wrapper.setProps({ rest: 'visible' })
    expect(wrapper.attributes('data-rest')).toBe('visible')
    expect(wrapper.attributes('data-state')).toBe('tracking')
    expect(wrapper.attributes('style')).toContain('19px')
    expect(wrapper.get('[data-part="face"][inert] em').element).toBe(scene)

    // Without effects there is no artwork to show.
    await wrapper.setProps({ effects: [] })
    expect(wrapper.find('[data-part="face"]').exists()).toBe(false)
    wrapper.unmount()

    expectTypeOf<InteractiveSurfaceRest>().toEqualTypeOf<'hidden' | 'visible'>()
    expectTypeOf<GhostCardProps>().not.toHaveProperty('rest')
  })

  it('keeps the off state of resting artwork where tracking is off', async () => {
    stubFinePointer()
    for (const query of [
      '(prefers-reduced-motion: reduce)',
      '(pointer: coarse)',
    ]) {
      vi.stubGlobal('matchMedia', (media: string) => ({
        matches: media === query,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        media,
      }))
      const wrapper = mount(GhostInteractiveSurface, {
        props: { effects: ['deep-space'], rest: 'visible' },
      })
      await wrapper.trigger('pointerenter', { clientX: 19, clientY: 24 })
      expect(wrapper.attributes('data-state')).toBe('off')
      expect(wrapper.attributes('style')).toContain('--ghost-pointer-nx: 0')
      wrapper.unmount()
    }
  })

  it('ships resting artwork in the server markup', async () => {
    const html = await renderToString(
      h(
        GhostInteractiveSurface,
        { effects: ['deep-space'], rest: 'visible' },
        { background: () => h('em', 'Far') },
      ),
    )
    expect(html).toContain('data-rest="visible"')
    expect(html).toContain('data-state="off"')
    expect(html).toContain('<em>Far</em>')
    expect(
      await renderToString(h(GhostInteractiveSurface, { effects: ['tilt'] })),
    ).not.toContain('data-rest')
  })

  it('renders a glow layer and default spotlight hooks', () => {
    stubFinePointer()
    const wrapper = mount(GhostInteractiveSurface, {
      slots: { default: 'Report' },
    })

    expect(wrapper.get('div').element.tagName).toBe('DIV')
    expect(wrapper.attributes('data-part')).toBe('root')
    expect(wrapper.attributes('data-interactive')).toBe('spotlight')
    expect(wrapper.get('[data-part="glow"]').attributes('aria-hidden')).toBe(
      'true',
    )
    expect(wrapper.text()).toBe('Report')
    wrapper.unmount()
  })

  it('renders the requested root tag and forwards attributes', () => {
    stubFinePointer()
    const wrapper = mount(GhostInteractiveSurface, {
      props: { as: 'article' },
      attrs: { class: 'card', 'data-testid': 'surface' },
      slots: { default: 'Body' },
    })

    expect(wrapper.get('article').element.tagName).toBe('ARTICLE')
    expect(wrapper.classes()).toContain('card')
    expect(wrapper.attributes('data-testid')).toBe('surface')
    wrapper.unmount()
  })

  it('exposes the root element after mount', () => {
    stubFinePointer()
    const wrapper = mount(GhostInteractiveSurface, {
      attachTo: document.body,
      slots: { default: 'Body' },
    })
    const exposed = wrapper.vm as unknown as GhostInteractiveSurfaceExposed

    expect(exposed.element).toBe(wrapper.element)
    wrapper.unmount()
  })

  it('renders deterministic off-state markup during SSR', async () => {
    const html = await renderToString(
      h(GhostInteractiveSurface, null, { default: () => 'Report' }),
    )

    expect(html).toContain('data-part="root"')
    expect(html).toContain('data-interactive="spotlight"')
    expect(html).toContain('data-state="off"')
    expect(html).toContain('data-part="glow"')
    expect(html).toContain('aria-hidden="true"')
    expect(html).toContain('Report')
  })
})
