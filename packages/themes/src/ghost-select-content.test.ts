import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { defineComponent, h, nextTick, ref } from 'vue'

import contentManifest from '../manifests/ghost-select-content.manifest.json'

import {
  GhostSelect,
  GhostSelectContent,
  GhostSelectOption,
  GhostSelectTrigger,
  GhostSelectValue,
  type GhostSelectContentExposed,
} from './index'

const attached: ReturnType<typeof mount>[] = []

afterEach(() => {
  while (attached.length > 0) attached.pop()?.unmount()
  document.body.innerHTML = ''
})

describe('ghost-select-content theme wrapper', () => {
  it('merges consumer classes, forwards attrs and as, and marks the content themed', async () => {
    const wrapper = mount(
      defineComponent({
        setup: () => () =>
          h(
            GhostSelect,
            { defaultOpen: true },
            {
              default: () => [
                h(GhostSelectTrigger, { 'aria-label': 'Fruit' }, () =>
                  h(GhostSelectValue),
                ),
                h(
                  GhostSelectContent,
                  {
                    as: 'section',
                    id: 'fruit-content',
                    class: ['custom-content', { 'is-wide': true }],
                    style: { minWidth: '12rem' },
                    'data-testid': 'fruit-panel',
                    portal: false,
                  },
                  () => [
                    h(GhostSelectOption, { value: 'apple' }, () => 'Apple'),
                  ],
                ),
              ],
            },
          ),
      }),
    )
    attached.push(wrapper)
    await flushPromises()

    const content = wrapper.get('#fruit-content')
    expect(content.element.tagName).toBe('SECTION')
    expect(content.attributes('data-part')).toBe('content')
    expect(content.attributes('data-themed')).toBe('')
    expect(content.attributes('data-state')).toBe('open')
    expect(content.attributes('data-testid')).toBe('fruit-panel')
    expect((content.element as HTMLElement).style.minWidth).toBe('12rem')
    expect(content.classes()).toEqual(
      expect.arrayContaining([
        'ghost-select-content',
        'custom-content',
        'is-wide',
      ]),
    )
    expect(content.get('[role="listbox"]').text()).toBe('Apple')
    // A custom id still names the listbox the trigger controls.
    const listboxId = content.get('[role="listbox"]').attributes('id')
    expect(
      wrapper.get('[data-part="trigger"]').attributes('aria-controls'),
    ).toBe(listboxId)
  })

  it('starts at the trigger edge by default', async () => {
    const wrapper = mount(
      () =>
        h(GhostSelect, { defaultOpen: true }, () => [
          h(GhostSelectTrigger, { 'aria-label': 'Fruit' }, () =>
            h(GhostSelectValue),
          ),
          h(GhostSelectContent, { portal: false }, () =>
            h(GhostSelectOption, { value: 'apple' }, () => 'Apple'),
          ),
        ]),
      { attachTo: document.body },
    )
    attached.push(wrapper)
    await flushPromises()

    expect(
      wrapper.get('[data-part="content"]').attributes('data-placement'),
    ).toBe('bottom-start')
  })

  // The headless default is `bottom`. Without a themed record, MCP and the
  // reference pages would give that default for the themed list.
  it('records its own default placement in the themed manifest', () => {
    const placement = contentManifest.props.find(
      (prop) => prop.name === 'placement',
    )
    expect(placement?.default).toBe('bottom-start')
  })

  it('forwards placement and portals to the requested target by default', async () => {
    const target = document.createElement('div')
    target.id = 'select-portal-target'
    document.body.append(target)

    const wrapper = mount(
      defineComponent({
        setup: () => () =>
          h(
            GhostSelect,
            { defaultOpen: true },
            {
              default: () => [
                h(GhostSelectTrigger, { 'aria-label': 'Fruit' }, () =>
                  h(GhostSelectValue),
                ),
                h(
                  GhostSelectContent,
                  { placement: 'top', portalTo: '#select-portal-target' },
                  () => [
                    h(GhostSelectOption, { value: 'apple' }, () => 'Apple'),
                  ],
                ),
              ],
            },
          ),
      }),
      { attachTo: document.body },
    )
    attached.push(wrapper)
    await flushPromises()

    const content = target.querySelector<HTMLElement>('[data-part="content"]')
    expect(content).not.toBeNull()
    expect(content?.getAttribute('data-themed')).toBe('')
    expect(content?.getAttribute('data-placement')).toBe('top')
    expect(wrapper.find('[data-part="content"]').exists()).toBe(false)
  })

  it('exposes element, focus, and blur on the inner content and returns null after unmount', async () => {
    const contentRef = ref<GhostSelectContentExposed | null>(null)
    const show = ref(true)
    const wrapper = mount(
      defineComponent({
        setup: () => () =>
          show.value
            ? h(
                GhostSelect,
                { defaultOpen: true },
                {
                  default: () => [
                    h(GhostSelectTrigger, { 'aria-label': 'Fruit' }, () =>
                      h(GhostSelectValue),
                    ),
                    h(
                      GhostSelectContent,
                      { ref: contentRef, portal: false },
                      () => [
                        h(GhostSelectOption, { value: 'apple' }, () => 'Apple'),
                      ],
                    ),
                  ],
                },
              )
            : null,
      }),
      { attachTo: document.body },
    )
    attached.push(wrapper)
    await flushPromises()

    const content = wrapper.get('[data-part="content"]').element as HTMLElement
    expect(contentRef.value?.element).toBe(content)

    // The positioning wrapper is not focusable on its own; give it a tab
    // stop so focus() has an observable effect on the exposed element.
    content.tabIndex = -1
    contentRef.value?.focus({ preventScroll: true })
    expect(document.activeElement).toBe(content)

    contentRef.value?.blur()
    expect(document.activeElement).not.toBe(content)

    show.value = false
    await nextTick()
    expect(contentRef.value).toBeNull()
  })
})
