import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  defineComponent,
  h,
  nextTick,
  onMounted,
  ref,
  withCtx,
  type Component,
} from 'vue'

import { logGhostCode } from './dev-codes'
import { useFocusScope } from './use-focus-scope'
import { startGhostXray, type GhostXray, type GhostXrayOptions } from './xray'

let running: GhostXray | undefined

function start(options?: GhostXrayOptions): GhostXray {
  running = startGhostXray(options)
  return running
}

afterEach(() => {
  running?.stop()
  vi.restoreAllMocks()
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

const codes = (diagnostics: readonly { code: string }[]) =>
  diagnostics.map(({ code }) => code)

describe('Ghost X-Ray warnings', () => {
  const Warns = defineComponent({
    name: 'GhostSampleTrigger',
    props: { asGroup: Boolean },
    setup(props) {
      logGhostCode('GHOST001', { from: 'a', to: 'b' })
      onMounted(() => {
        logGhostCode('GHOST006')
      })
      return () =>
        h(props.asGroup ? 'div' : 'button', {
          'data-part': 'trigger',
          onClick: () => {
            logGhostCode('GHOST011', { call: 'click' })
          },
        })
    },
  })

  it('attaches a warning only to the component that raised it', async () => {
    vi.spyOn(console, 'warn').mockReturnValue()
    // Raised before the inspector starts.
    const wrapper = mount(
      () => h('section', { 'data-part': 'around' }, [h(Warns), h('p')]),
      { attachTo: document.body },
    )
    const xray = start()
    await wrapper.get('button').trigger('click')

    expect(codes(xray.diagnostics()).slice(0, 3)).toEqual([
      'GHOST011',
      'GHOST006',
      'GHOST001',
    ])
    const part = xray.describe(wrapper.get('button').element)
    expect(part).toMatchObject({ part: 'trigger', scope: 'sample' })
    // Nothing tells which component an event belongs to.
    expect(codes(part?.diagnostics ?? [])).toEqual(['GHOST006', 'GHOST001'])
    expect(xray.describe(wrapper.get('p').element)).toMatchObject({
      part: 'around',
      scope: undefined,
      diagnostics: [],
    })
    wrapper.unmount()
  })

  it('attaches it also through a wrapper that adds no element', () => {
    vi.spyOn(console, 'warn').mockReturnValue()
    const Wrapper = defineComponent(() => {
      logGhostCode('GHOST006')
      return () => h(GhostPlain)
    })
    const GhostPlain = defineComponent({
      name: 'GhostPlain',
      render: () => h('b', { 'data-part': 'root' }),
    })
    const wrapper = mount(Wrapper)
    const part = start().describe(wrapper.element as Element)
    expect(codes(part?.diagnostics ?? [])).toEqual(['GHOST006'])
    expect(part?.scope).toBe('plain')
  })

  it('looks through the scope of a themed component, but not into its slot', () => {
    vi.spyOn(console, 'warn').mockReturnValue()
    const GhostPlain = defineComponent({
      name: 'GhostPlain',
      render: () => h('b', { 'data-part': 'root' }),
    })
    const Themed = defineComponent({
      setup(_, { slots }) {
        logGhostCode('GHOST006')
        return () =>
          h('span', { class: 'ghost-themed-scope' }, [
            h(GhostPlain),
            slots['default']?.(),
          ])
      },
    })
    const AppPlain = defineComponent(() => {
      logGhostCode('GHOST001', { from: 'a', to: 'b' })
      return () => h(Themed)
    })
    const xray = start()
    const describeIn = (component: Component, selector: string) =>
      xray.describe(mount(component).get(selector).element)
    // Also through a component of the application around it.
    expect(codes(describeIn(AppPlain, 'b')?.diagnostics ?? [])).toEqual([
      'GHOST006',
      'GHOST001',
    ])
    const page = defineComponent({
      components: { Themed },
      render: () =>
        h(
          Themed,
          withCtx(() => [
            h('p', { 'data-part': 'note' }),
            h(GhostPlain, { id: 'own' }),
          ]),
        ),
    })
    for (const selector of ['p', '#own']) {
      expect(describeIn(page, selector)?.diagnostics).toEqual([])
    }
  })

  it('does not attach it to a part that the page puts in a slot', () => {
    vi.spyOn(console, 'warn').mockReturnValue()
    const Surface = defineComponent({
      name: 'GhostSurface',
      setup(_, { slots }) {
        logGhostCode('GHOST006')
        return () => h('div', { 'data-part': 'root' }, slots['default']?.())
      },
    })
    const wrapper = mount(
      defineComponent({
        components: { Surface },
        // The slot as a compiled template writes it.
        render: () =>
          h(
            Surface,
            withCtx(() => [h('p', { 'data-part': 'note' })]),
          ),
      }),
    )
    const xray = start()
    expect(xray.describe(wrapper.get('p').element)).toMatchObject({
      scope: undefined,
      diagnostics: [],
    })
    const surface = xray.describe(wrapper.element as Element)
    expect(surface?.scope).toBe('surface')
    expect(codes(surface?.diagnostics ?? [])).toEqual(['GHOST006'])
  })

  it('keeps the last 100', () => {
    vi.spyOn(console, 'warn').mockReturnValue()
    for (let index = 0; index < 105; index++) {
      logGhostCode('GHOST011', { call: String(index) })
    }
    const diagnostics = start().diagnostics()
    expect(diagnostics).toHaveLength(100)
    expect(diagnostics[0]?.message).toContain('104')
    expect(diagnostics.at(-1)?.message).toContain('5')
  })
})

describe('Ghost X-Ray focus trap', () => {
  it('is the innermost active one', async () => {
    const Trap = defineComponent((_, { slots }) => {
      const root = ref<HTMLElement | null>(null)
      useFocusScope(root, { trapped: true })
      return () => h('div', { ref: root, tabindex: -1 }, slots['default']?.())
    })
    const showsInner = ref(true)
    const wrapper = mount(
      () =>
        h(Trap, { id: 'outer' }, () => [
          showsInner.value ? h(Trap, { id: 'inner' }) : null,
        ]),
      { attachTo: document.body },
    )
    const xray = start()
    expect(xray.focusTrap()?.id).toBe('inner')
    showsInner.value = false
    await nextTick()
    expect(xray.focusTrap()?.id).toBe('outer')
    wrapper.unmount()
    expect(xray.focusTrap()).toBeNull()
  })
})

describe('startGhostXray', () => {
  it('describes attributes, and nothing outside of a part', () => {
    document.body.innerHTML = `<i></i><div data-part="item" role="option"
      aria-selected="true" data-state="checked" data-disabled class="x"><b></b></div>`
    const xray = start()
    const inner = document.querySelector('b')
    expect(inner && xray.describe(inner)).toMatchObject({
      element: inner?.parentElement,
      part: 'item',
      states: { 'data-state': 'checked', 'data-disabled': '' },
      aria: { role: 'option', 'aria-selected': 'true' },
    })
    expect(xray.describe(document.body)).toBeUndefined()
  })

  it('returns the running inspector, which the console also has', () => {
    const xray = start()
    expect(startGhostXray({ shortcut: false })).toBe(xray)
    expect(globalThis).toHaveProperty('__GHOST_XRAY__', xray)
    xray.stop()
    expect(globalThis).not.toHaveProperty('__GHOST_XRAY__')
    expect(start()).not.toBe(xray)
    // The stopped one must not remove or open what it no longer owns.
    xray.toggle(true)
    xray.stop()
    expect(xray.active).toBe(false)
    expect(globalThis).toHaveProperty('__GHOST_XRAY__', running)
  })

  it('rejects a shortcut that no key press can match', () => {
    expect(() => startGhostXray({ shortcut: ['alt', 'shift'] })).toThrow(
      /shortcut \["alt","shift"\]/,
    )
    expect(globalThis).not.toHaveProperty('__GHOST_XRAY__')
  })

  it('does nothing on a server', () => {
    vi.stubGlobal('document', undefined)
    const error = vi.spyOn(console, 'error')
    const xray = startGhostXray()
    xray.toggle(true)
    expect(xray.active).toBe(false)
    expect(xray.diagnostics()).toEqual([])
    expect(globalThis).not.toHaveProperty('__GHOST_XRAY__')
    expect(error).not.toHaveBeenCalled()
  })

  it('only says so in a production build', () => {
    vi.stubEnv('NODE_ENV', 'production')
    const error = vi.spyOn(console, 'error').mockReturnValue()
    const xray = startGhostXray()
    xray.toggle(true)
    expect(xray.active).toBe(false)
    expect(xray.focusTrap()).toBeNull()
    expect(xray.describe(document.body)).toBeUndefined()
    expect(globalThis).not.toHaveProperty('__GHOST_XRAY__')
    expect(error).toHaveBeenCalledTimes(1)
    expect(error).toHaveBeenCalledWith(
      expect.stringContaining('does nothing in a production build'),
    )
  })
})
