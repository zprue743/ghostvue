import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  defineComponent,
  h,
  nextTick,
  ref,
  shallowRef,
  useTemplateRef,
} from 'vue'

import { useAutoDisclosure } from './use-auto-disclosure'

/*
 * The state behind "opens and closes by itself until the reader chooses",
 * shared by GhostReasoning and GhostToolCall. The policy of each component is
 * tested with the component; here are the facts both build on.
 */
function setup(initial: { open?: boolean; first?: boolean } = {}) {
  const open = ref(initial.open)
  const signal = ref('a')
  const onOpenChange = vi.fn((next: boolean) => {
    if (accept.value && open.value !== undefined) open.value = next
  })
  const accept = ref(true)
  const log: string[] = []
  let api!: ReturnType<typeof useAutoDisclosure>
  const wrapper = mount(
    defineComponent({
      setup() {
        const content = useTemplateRef<HTMLElement>('content')
        api = useAutoDisclosure({
          open,
          initialOpen: () => initial.first ?? false,
          onOpenChange,
          contentElement: content,
          signal,
          onSignal: (next, previous) => {
            log.push(`${previous}>${next} chosen=${String(api.chosen.value)}`)
          },
        })
        return () =>
          h('div', [h('p', { ref: 'content' }, [h('a', { href: '#' })])])
      },
    }),
    { attachTo: document.body },
  )
  return { accept, api, log, onOpenChange, open, signal, wrapper }
}

afterEach(() => {
  document.body.innerHTML = ''
})

describe('useAutoDisclosure', () => {
  it('starts from initialOpen without emitting or counting it as a choice', () => {
    const { api, onOpenChange } = setup({ first: true })
    expect(api.isOpen.value).toBe(true)
    expect(api.chosen.value).toBe(false)
    expect(onOpenChange).not.toHaveBeenCalled()
  })

  it('records a toggle as a choice and a request as none', () => {
    const { api, onOpenChange } = setup()
    api.request(true)
    expect(api.isOpen.value).toBe(true)
    expect(api.chosen.value).toBe(false)
    api.request(true)
    expect(onOpenChange).toHaveBeenCalledTimes(1)
    api.toggle()
    expect(api.isOpen.value).toBe(false)
    expect(api.chosen.value).toBe(true)
  })

  it('does not count a parent that accepts a request as a choice', async () => {
    const { api, open } = setup({ open: false })
    api.request(true)
    await nextTick()
    expect(open.value).toBe(true)
    expect(api.chosen.value).toBe(false)
  })

  it('counts a value the parent set by itself as a choice', async () => {
    const { api, open } = setup({ open: false })
    open.value = true
    await nextTick()
    expect(api.chosen.value).toBe(true)
  })

  it('lets an ignored request lapse, so the same value set later is a choice', async () => {
    const { accept, api, open } = setup({ open: false })
    accept.value = false
    api.request(true)
    await nextTick()
    expect(api.isOpen.value).toBe(false)
    open.value = true
    await nextTick()
    expect(api.chosen.value).toBe(true)
  })

  it('handles open before the signal when both change together', async () => {
    const { log, open, signal } = setup({ open: false })
    open.value = true
    signal.value = 'b'
    await nextTick()
    expect(log).toEqual(['a>b chosen=true'])
  })

  it('knows whether focus is inside the content', () => {
    const { api, wrapper } = setup({ first: true })
    expect(api.focusInside()).toBe(false)
    wrapper.get('a').element.focus()
    expect(api.focusInside()).toBe(true)
  })

  it('finds focus inside a shadow root', () => {
    const host = document.createElement('div')
    document.body.append(host)
    const shadow = host.attachShadow({ mode: 'open' })
    const element = document.createElement('p')
    const link = document.createElement('a')
    link.href = '#'
    element.append(link)
    shadow.append(element)
    let api!: ReturnType<typeof useAutoDisclosure>
    mount(
      defineComponent({
        setup() {
          api = useAutoDisclosure({
            open: undefined,
            initialOpen: () => true,
            contentElement: shallowRef(element),
            signal: () => 0,
            onSignal: () => undefined,
          })
          return () => null
        },
      }),
    )
    link.focus()
    expect(api.focusInside()).toBe(true)
  })
})
