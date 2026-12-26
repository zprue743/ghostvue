import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { h, nextTick, ref, shallowReactive } from 'vue'

import type { GhostCitationExposed, GhostCitationProps } from './ghost-citation'
import GhostCitation from './GhostCitation.vue'

const tower = {
  index: 1,
  href: 'https://www.example.org/tower',
  title: 'Tower facts',
  description: 'Height and history.',
}

type Options = Parameters<typeof mount<typeof GhostCitation>>[1]

function cite(options: Options) {
  return mount(GhostCitation, { attachTo: document.body, ...options })
}

function preview(): HTMLElement | null {
  return document.querySelector('.ghost-citation-preview')
}

function part(name: string): string | undefined {
  return preview()?.querySelector(`[data-part="${name}"]`)?.textContent
}

async function wait(ms: number): Promise<void> {
  vi.advanceTimersByTime(ms)
  await nextTick()
  await nextTick()
}

/** Focuses the link and waits for the default open delay. */
async function openPreview(link: Element): Promise<void> {
  ;(link as HTMLElement).focus()
  await wait(700)
}

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  document.body.innerHTML = ''
})

describe('GhostCitation link', () => {
  it('is a named link with the visible number (C1, C6)', () => {
    const wrapper = cite({
      props: tower,
      attrs: { id: 'cite-1', class: 'mine', 'data-kind': 'web' },
    })
    const link = wrapper.get('a')
    expect(link.text()).toBe('[1]')
    expect(link.attributes()).toMatchObject({
      id: 'cite-1',
      class: 'ghost-citation mine',
      'data-kind': 'web',
      'data-part': 'root',
      'data-state': 'closed',
      href: tower.href,
      'aria-label': 'Source 1: Tower facts',
      'aria-haspopup': 'dialog',
      'aria-expanded': 'false',
    })
    for (const name of ['title', 'disabled', 'role', 'tabindex', 'type']) {
      expect(link.attributes(name), name).toBeUndefined()
    }
  })

  it.each<[Partial<GhostCitationProps>, Record<string, string>, string]>([
    [{ title: undefined }, {}, 'Source 1: example.org'],
    [{ title: '' }, {}, 'Source 1: example.org'],
    [{ title: undefined, href: '#source-1' }, {}, 'Source 1'],
    [{}, { target: '_blank' }, 'Source 1: Tower facts (Opens in new tab)'],
    [{ index: 'a' }, {}, 'Source a: Tower facts'],
    [{}, { 'aria-label': 'Tower' }, 'Tower'],
  ])('names %j with %j as %s', (props, attrs, name) => {
    const wrapper = cite({ props: { ...tower, ...props }, attrs })
    expect(wrapper.get('a').attributes('aria-label')).toBe(name)
  })

  it('passes the source and newTab to messages.label', () => {
    const label = vi.fn(() => 'Quelle')
    const wrapper = cite({
      props: { ...tower, messages: { label } },
      attrs: { target: '_blank' },
    })
    expect(label).toHaveBeenCalledWith({
      index: 1,
      title: 'Tower facts',
      host: 'example.org',
      newTab: true,
    })
    expect(wrapper.get('a').attributes('aria-label')).toBe('Quelle')
  })

  it('adds noopener and noreferrer to a new tab and keeps other tokens', () => {
    const wrapper = cite({
      props: tower,
      attrs: { target: '_blank', rel: 'nofollow' },
    })
    expect(wrapper.get('a').attributes('rel')).toBe(
      'nofollow noopener noreferrer',
    )
    expect(cite({ props: tower }).get('a').attributes('rel')).toBeUndefined()
  })

  it('leaves the click to the browser and to a consumer listener (C1)', () => {
    const onClick = vi.fn((event: MouseEvent) => event.defaultPrevented)
    const wrapper = cite({
      props: { ...tower, href: '#source-1' },
      attrs: { onClick },
    })
    wrapper.get('a').element.click()
    expect(onClick).toHaveReturnedWith(false)
    expect(onClick).toHaveBeenCalledTimes(1)
  })

  it('exposes the link, focus and blur', () => {
    const citation = ref<GhostCitationExposed | null>(null)
    const wrapper = mount(() => h(GhostCitation, { ...tower, ref: citation }), {
      attachTo: document.body,
    })
    const link = wrapper.get('a').element
    expect(citation.value?.element).toBe(link)
    citation.value?.focus()
    expect(document.activeElement).toBe(link)
    citation.value?.blur()
    expect(document.activeElement).toBe(document.body)
  })
})

describe('GhostCitation without a web address (C2)', () => {
  it('renders text with the title, no link and no preview, and warns', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const onClick = vi.fn()
    const citation = ref<GhostCitationExposed | null>(null)
    const wrapper = mount(
      () =>
        h(GhostCitation, {
          ...tower,
          ref: citation,
          href: 'javascript:alert(1)',
          target: '_blank',
          rel: 'nofollow',
          class: 'mine',
          onClick,
        }),
      { attachTo: document.body },
    )
    expect(wrapper.find('a').exists()).toBe(false)
    const root = wrapper.get('.ghost-citation')
    expect(root.element.tagName).toBe('SPAN')
    expect(root.classes()).toContain('mine')
    expect(root.text()).toBe('[1] Tower facts')
    expect(root.get('.ghost-visually-hidden').text()).toBe('Tower facts')
    expect(Object.keys(root.attributes()).sort()).toEqual([
      'class',
      'data-part',
      'data-unlinked',
    ])
    expect(document.body.innerHTML).not.toContain('javascript:')

    await root.trigger('click')
    await root.trigger('pointerenter')
    await root.trigger('focusin')
    await wait(1000)
    expect(onClick).not.toHaveBeenCalled()
    expect(preview()).toBeNull()
    citation.value?.focus()
    citation.value?.blur()
    expect(document.activeElement).toBe(document.body)
    expect(citation.value?.element).toBeNull()

    expect(warn).toHaveBeenCalledTimes(1)
    expect(warn.mock.calls[0]?.[0]).toContain('GHOST180')
  })

  it('uses a consumer aria-label as the hidden text', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const wrapper = cite({
      props: { ...tower, href: 'data:text/html,x' },
      attrs: { 'aria-label': 'Tower brochure' },
    })
    expect(wrapper.text()).toBe('[1] Tower brochure')
    expect(wrapper.find('[aria-label]').exists()).toBe(false)
  })

  it('adds no hidden text when there is none to add', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const wrapper = cite({ props: { index: 2, href: '' } })
    expect(wrapper.text()).toBe('[2]')
    expect(wrapper.find('.ghost-visually-hidden').exists()).toBe(false)
  })

  it('closes for good when an open citation gets a refused address', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const wrapper = cite({ props: tower })
    await openPreview(wrapper.get('a').element)
    expect(preview()).not.toBeNull()
    await wrapper.setProps({ href: 'javascript:alert(1)' })
    expect(preview()).toBeNull()
    await wrapper.setProps({ href: tower.href })
    await wait(1000)
    expect(preview()).toBeNull()
  })
})

describe('GhostCitation preview', () => {
  it('shows title, description and the parsed host after the delay (C4)', async () => {
    const wrapper = cite({
      props: { ...tower, title: 'example.com', href: 'https://evil.test/a' },
    })
    const link = wrapper.get('a')
    link.element.focus()
    await wait(699)
    expect(preview()).toBeNull()
    await wait(1)
    expect(part('preview-title')).toBe('example.com')
    expect(part('preview-description')).toBe('Height and history.')
    expect(part('preview-host')).toBe('evil.test')
    expect(link.attributes('aria-expanded')).toBe('true')
    expect(link.attributes('data-state')).toBe('open')
    expect(link.attributes('aria-controls')).toBe(preview()?.id)
    expect(preview()?.getAttribute('role')).toBe('dialog')
    expect(preview()?.getAttribute('aria-labelledby')).toBe(
      link.attributes('id'),
    )
  })

  it('leaves out the parts it has nothing for', async () => {
    const wrapper = cite({
      props: { index: 1, href: '#source-1', description: 'Only this.' },
    })
    await openPreview(wrapper.get('a').element)
    expect(preview()?.textContent).toBe('Only this.')
    expect(part('preview-title')).toBeUndefined()
    expect(part('preview-host')).toBeUndefined()
  })

  it('is a plain link with nothing to show (C3)', async () => {
    const onFocusin = vi.fn()
    const onPointerenter = vi.fn()
    const wrapper = cite({
      props: { index: 1, href: tower.href },
      attrs: { onFocusin, onPointerenter },
    })
    const link = wrapper.get('a')
    expect(Object.keys(link.attributes()).sort()).toEqual([
      'aria-label',
      'class',
      'data-part',
      'href',
    ])
    await link.trigger('pointerenter')
    await openPreview(link.element)
    expect(preview()).toBeNull()
    // The consumer's own listeners do not depend on the preview.
    expect(onFocusin).toHaveBeenCalledTimes(1)
    expect(onPointerenter).toHaveBeenCalledTimes(1)
  })

  it('calls a consumer hover listener once when there is a preview', async () => {
    const onPointerenter = vi.fn()
    const wrapper = cite({ props: tower, attrs: { onPointerenter } })
    await wrapper.get('a').trigger('pointerenter')
    expect(onPointerenter).toHaveBeenCalledTimes(1)
  })

  it('keeps the link and its focus when data arrives late (C5)', async () => {
    const wrapper = cite({ props: { index: 1, href: tower.href } })
    const link = wrapper.get('a').element
    link.focus()
    await wrapper.setProps({ title: 'Tower facts' })
    await wrapper.setProps({ href: 'https://example.net/' })
    expect(wrapper.get('a').element).toBe(link)
    expect(document.activeElement).toBe(link)
    expect(link.getAttribute('aria-haspopup')).toBe('dialog')
    await wait(1000)
    expect(preview()).toBeNull()
    link.blur()
    await openPreview(link)
    expect(part('preview-host')).toBe('example.net')
  })

  it('closes when its data goes and stays closed when it returns (C9)', async () => {
    const wrapper = cite({ props: { ...tower, description: undefined } })
    const link = wrapper.get('a').element
    await openPreview(link)
    await wrapper.setProps({ title: undefined })
    expect(preview()).toBeNull()
    expect(link.hasAttribute('aria-expanded')).toBe(false)
    await wrapper.setProps({ title: 'Tower facts' })
    await wait(1000)
    expect(preview()).toBeNull()
    expect(link.getAttribute('aria-expanded')).toBe('false')
    expect(document.activeElement).toBe(link)
  })

  it('does the same for a preview slot that goes and returns (C9)', async () => {
    const state = shallowReactive({ custom: true })
    const wrapper = mount(
      () =>
        h(
          GhostCitation,
          { index: 1, href: tower.href },
          state.custom ? { preview: () => h('button', 'Save') } : {},
        ),
      { attachTo: document.body },
    )
    const link = wrapper.get('a').element
    await openPreview(link)
    preview()?.querySelector('button')?.focus()
    state.custom = false
    await nextTick()
    expect(preview()).toBeNull()
    expect(document.activeElement).toBe(link)
    state.custom = true
    await nextTick()
    await wait(1000)
    expect(preview()).toBeNull()
  })

  it('leaves nothing behind when it is removed while open (C9)', async () => {
    const wrapper = cite({ props: tower })
    await openPreview(wrapper.get('a').element)
    expect(preview()).not.toBeNull()
    wrapper.unmount()
    expect(preview()).toBeNull()
  })

  it('gives both slots the source', async () => {
    const wrapper = mount(
      () =>
        h(GhostCitation, tower, {
          default: ({ index, title, host }: Record<string, unknown>) =>
            [index, title, host].join('|'),
          preview: ({ description, host }: Record<string, unknown>) =>
            [description, host].join('|'),
        }),
      { attachTo: document.body },
    )
    const link = wrapper.get('a')
    expect(link.text()).toBe('1|Tower facts|example.org')
    expect(link.attributes('aria-label')).toBe('Source 1: Tower facts')
    await openPreview(link.element)
    expect(preview()?.textContent).toBe('Height and history.|example.org')
  })
})
