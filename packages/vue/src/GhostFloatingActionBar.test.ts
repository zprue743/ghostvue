import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  createSSRApp,
  defineComponent,
  h,
  nextTick,
  onMounted,
  ref,
  shallowRef,
} from 'vue'
import { renderToString } from 'vue/server-renderer'

import type {
  GhostFloatingActionBarExposed,
  GhostFloatingActionBarProps,
} from './ghost-floating-action-bar'
import GhostDialog from './GhostDialog.vue'
import GhostDialogContent from './GhostDialogContent.vue'
import GhostDialogTitle from './GhostDialogTitle.vue'
import GhostFloatingActionBar from './GhostFloatingActionBar.vue'
import GhostPopover from './GhostPopover.vue'
import GhostPopoverContent from './GhostPopoverContent.vue'

const slots = {
  summary: () => '3 selected',
  default: () => [
    h('button', { id: 'archive' }, 'Archive'),
    h('button', { id: 'clear' }, 'Clear'),
  ],
}

let mounted: { unmount: () => void }[] = []

afterEach(() => {
  for (const wrapper of mounted) wrapper.unmount()
  mounted = []
  document.body.innerHTML = ''
  vi.restoreAllMocks()
})

function track<T extends { unmount: () => void }>(wrapper: T): T {
  mounted.push(wrapper)
  return wrapper
}

function mountBar(
  props: Partial<GhostFloatingActionBarProps> = {},
  attrs: Record<string, unknown> = {},
) {
  return track(
    mount(GhostFloatingActionBar, {
      attachTo: document.body,
      props: { open: false, label: 'File actions', ...props },
      attrs,
      slots,
    }),
  )
}

const exposed = (wrapper: { vm: unknown }) =>
  wrapper.vm as GhostFloatingActionBarExposed

const byId = (id: string) => {
  const element = document.getElementById(id)
  if (!element) throw new Error(`No #${id}`)
  return element
}

const bar = () =>
  document.querySelector<HTMLElement>('.ghost-floating-action-bar')

const status = () => document.querySelector('[role="status"]')

/** Lets the closing update and the check after it run. */
async function settle(): Promise<void> {
  await nextTick()
  await nextTick()
  await nextTick()
}

/** A checkbox before the bar and one after it, around an app-owned state. */
function mountList(
  extra: Partial<GhostFloatingActionBarProps> = {},
  onArchive?: () => void,
) {
  const open = ref(false)
  const isFirstShown = ref(true)
  const isRowShown = ref(true)
  const wrapper = track(
    mount(
      defineComponent({
        setup: () => () => [
          isFirstShown.value ? h('button', { id: 'first' }, 'First') : null,
          isRowShown.value ? h('input', { id: 'row', type: 'checkbox' }) : null,
          h(
            GhostFloatingActionBar,
            { open: open.value, label: 'File actions', ...extra },
            {
              default: () =>
                h('button', { id: 'archive', onClick: onArchive }, 'Archive'),
            },
          ),
          h('button', { id: 'after' }, 'After'),
        ],
      }),
      { attachTo: document.body },
    ),
  )
  return { wrapper, open, isFirstShown, isRowShown }
}

describe('GhostFloatingActionBar', () => {
  it('renders only the empty status while closed', () => {
    const wrapper = mountBar()
    expect(bar()).toBeNull()
    expect(status()?.textContent).toBe('')
    expect(exposed(wrapper).element).toBeNull()
    exposed(wrapper).focus()
    expect(document.activeElement).toBe(document.body)
  })

  it('names the toolbar, and describes it with the summary', () => {
    const wrapper = mountBar({ open: true }, { id: 'bar', class: 'mine' })
    const root = bar()
    expect(root?.id).toBe('bar')
    expect([...(root?.classList ?? [])].sort()).toEqual([
      'ghost-floating-action-bar',
      'mine',
    ])
    expect(root?.dataset['part']).toBe('root')
    expect(root?.dataset['state']).toBe('open')
    expect(root?.hasAttribute('inert')).toBe(false)
    expect(exposed(wrapper).element).toBe(root)

    const toolbar = wrapper.get('[role="toolbar"]')
    const summary = wrapper.get('[data-part="summary"]')
    expect(toolbar.attributes('data-part')).toBe('toolbar')
    expect(toolbar.attributes('aria-label')).toBe('File actions')
    expect(summary.text()).toBe('3 selected')
    expect(toolbar.attributes('aria-describedby')).toBe(summary.element.id)
  })

  it('leaves out the summary and its reference without the slot', () => {
    const wrapper = track(
      mount(GhostFloatingActionBar, {
        props: { open: true, label: 'File actions' },
      }),
    )
    expect(wrapper.find('[data-part="summary"]').exists()).toBe(false)
    expect(
      wrapper.get('[role="toolbar"]').attributes('aria-describedby'),
    ).toBeUndefined()
  })

  it('is one Tab stop, and focus() goes to the current one', async () => {
    const wrapper = mountBar({ open: true })
    const [archive, clear] = [byId('archive'), byId('clear')]
    expect([archive.tabIndex, clear.tabIndex]).toEqual([0, -1])
    exposed(wrapper).focus()
    expect(document.activeElement).toBe(archive)
    await wrapper.get('#archive').trigger('keydown', { key: 'ArrowRight' })
    expect(document.activeElement).toBe(clear)
    archive.blur()
    clear.blur()
    exposed(wrapper).focus()
    expect(document.activeElement).toBe(clear)
  })

  describe('announcement', () => {
    it('is made once per opening, and not on load', async () => {
      const wrapper = mountBar({ open: true })
      expect(status()?.textContent).toBe('')
      await wrapper.setProps({ open: false })
      await wrapper.setProps({ open: true })
      expect(status()?.textContent).toBe('File actions available')
      // A changed name is not a new bar.
      await wrapper.setProps({ label: 'Photo actions' })
      expect(status()?.textContent).toBe('File actions available')
      await wrapper.setProps({ open: false })
      expect(status()?.textContent).toBe('')
    })

    it('uses messages.opened', async () => {
      const wrapper = mountBar({
        messages: { opened: (label) => `${label}: press A` },
      })
      await wrapper.setProps({ open: true })
      expect(status()?.textContent).toBe('File actions: press A')
    })
  })

  describe('focus', () => {
    it('stays where it is when the bar opens', async () => {
      const { open } = mountList()
      byId('row').focus()
      open.value = true
      await settle()
      expect(bar()).not.toBeNull()
      expect(document.activeElement).toBe(byId('row'))
    })

    it('goes back to where it came from when the bar closes', async () => {
      const { open } = mountList()
      open.value = true
      await settle()
      byId('first').focus()
      byId('archive').focus()
      open.value = false
      await settle()
      expect(document.activeElement).toBe(byId('first'))
    })

    it('goes to returnFocus first, called once per close', async () => {
      const returnFocus = vi.fn(() => byId('after'))
      const { open } = mountList({ returnFocus })
      for (const times of [1, 2]) {
        open.value = true
        await settle()
        byId('row').focus()
        byId('archive').focus()
        open.value = false
        await settle()
        expect(document.activeElement).toBe(byId('after'))
        expect(returnFocus).toHaveBeenCalledTimes(times)
      }
    })

    it.each([
      ['null', () => null],
      ['a detached element', () => document.createElement('button')],
    ])('skips returnFocus when it returns %s', async (_name, returnFocus) => {
      const { open } = mountList({ returnFocus })
      open.value = true
      await settle()
      byId('row').focus()
      byId('archive').focus()
      open.value = false
      await settle()
      expect(document.activeElement).toBe(byId('row'))
    })

    it('goes to the nearest focusable element before the bar when the rest is gone', async () => {
      const { open, isRowShown } = mountList()
      open.value = true
      await settle()
      byId('row').focus()
      byId('archive').focus()
      isRowShown.value = false
      open.value = false
      await settle()
      expect(document.activeElement).toBe(byId('first'))
    })

    it('stays where a handler moved it', async () => {
      const returnFocus = vi.fn(() => byId('first'))
      const { open } = mountList({ returnFocus }, () => {
        open.value = false
        byId('after').focus()
      })
      open.value = true
      await settle()
      byId('row').focus()
      byId('archive').focus()
      byId('archive').click()
      await settle()
      expect(document.activeElement).toBe(byId('after'))
      expect(returnFocus).not.toHaveBeenCalled()
    })

    it('stays where it is when the bar closes without it', async () => {
      const returnFocus = vi.fn(() => byId('first'))
      const { open } = mountList({ returnFocus })
      open.value = true
      await settle()
      byId('archive').focus()
      byId('after').focus()
      await settle()
      open.value = false
      await settle()
      expect(document.activeElement).toBe(byId('after'))
      byId('after').blur()
      await settle()
      expect(document.activeElement).toBe(document.body)
      expect(returnFocus).not.toHaveBeenCalled()
    })

    it('waits for an overlay that was opened from the bar', async () => {
      const open = ref(true)
      const isOverlayOpen = ref(false)
      track(
        mount(
          defineComponent({
            setup: () => () => [
              h('input', { id: 'row' }),
              h(
                GhostFloatingActionBar,
                { open: open.value, label: 'File actions' },
                () => h('button', { id: 'archive' }, 'Archive'),
              ),
              h(GhostPopover, { open: isOverlayOpen.value }, () =>
                h(GhostPopoverContent, { ariaLabel: 'Sure?' }, () =>
                  h('button', { id: 'yes' }, 'Yes'),
                ),
              ),
            ],
          }),
          { attachTo: document.body },
        ),
      )
      await settle()
      byId('row').focus()
      byId('archive').focus()
      isOverlayOpen.value = true
      await settle()
      byId('yes').focus()
      open.value = false
      await settle()
      expect(document.activeElement).toBe(byId('yes'))
      isOverlayOpen.value = false
      await settle()
      expect(document.activeElement).toBe(byId('row'))
    })

    it('follows the same order inside a modal dialog', async () => {
      // Browsers ignore focus() on inert elements. jsdom does not.
      const original = Reflect.get(HTMLElement.prototype, 'focus')
      vi.spyOn(HTMLElement.prototype, 'focus').mockImplementation(function (
        this: HTMLElement,
        options,
      ) {
        if (!this.closest('[inert]')) original.call(this, options)
      })
      const open = ref(true)
      const isConfirming = ref(false)
      track(
        mount(
          () =>
            h(GhostDialog, { open: true }, () =>
              h(GhostDialogContent, () => [
                h(GhostDialogTitle, () => 'Files'),
                h('button', { id: 'first' }, 'First'),
                h('input', { id: 'row' }),
                h(
                  GhostFloatingActionBar,
                  { open: open.value, label: 'File actions' },
                  () => h('button', { id: 'archive' }, 'Archive'),
                ),
                h(GhostDialog, { open: isConfirming.value }, () =>
                  h(GhostDialogContent, () => [
                    h(GhostDialogTitle, () => 'Sure?'),
                    h('button', { id: 'yes' }, 'Yes'),
                  ]),
                ),
              ]),
            ),
          { attachTo: document.body },
        ),
      )
      await settle()
      byId('row').focus()
      byId('archive').focus()
      isConfirming.value = true
      await settle()
      expect(document.activeElement).toBe(byId('yes'))
      open.value = false
      await settle()
      isConfirming.value = false
      await settle()
      // Not the first control, where the outer dialog puts lost focus.
      expect(document.activeElement).toBe(byId('row'))
    })

    it('is left alone in an overlay that was open before the bar was entered', async () => {
      const open = ref(true)
      const isOverlayOpen = ref(true)
      track(
        mount(
          defineComponent({
            setup: () => () => [
              h('input', { id: 'row' }),
              h(GhostPopover, { open: isOverlayOpen.value }, () =>
                h(GhostPopoverContent, { ariaLabel: 'Help' }, () =>
                  h('button', { id: 'yes' }, 'Yes'),
                ),
              ),
              h(
                GhostFloatingActionBar,
                { open: open.value, label: 'File actions' },
                () => h('button', { id: 'archive' }, 'Archive'),
              ),
            ],
          }),
          { attachTo: document.body },
        ),
      )
      await settle()
      byId('row').focus()
      byId('archive').focus()
      byId('yes').focus()
      await settle()
      open.value = false
      await settle()
      expect(document.activeElement).toBe(byId('yes'))
    })

    it('stays in a bar that opens again right away', async () => {
      const { open } = mountList()
      open.value = true
      await settle()
      byId('row').focus()
      byId('archive').focus()
      open.value = false
      await nextTick()
      open.value = true
      await settle()
      expect(bar()?.hasAttribute('inert')).toBe(false)
      expect(document.activeElement).not.toBe(document.body)
    })
  })

  it('is inert during its exit motion, and then goes', async () => {
    const wrapper = mountBar({ open: true })
    const root = bar()
    if (!root) throw new Error('No bar')
    let finish: () => void = () => undefined
    const finished = new Promise<void>((resolve) => {
      finish = resolve
    })
    root.getAnimations = () => [
      {
        effect: {
          target: root,
          getComputedTiming: () => ({ endTime: 100, localTime: 0 }),
        },
        playState: 'running',
        playbackRate: 1,
        finished,
      } as unknown as Animation,
    ]
    await wrapper.setProps({ open: false })
    expect(bar()).toBe(root)
    expect(root.hasAttribute('inert')).toBe(true)
    expect(root.dataset['state']).toBe('closed')
    expect(exposed(wrapper).element).toBeNull()
    exposed(wrapper).focus()
    expect(root.contains(document.activeElement)).toBe(false)
    finish()
    await settle()
    expect(bar()).toBeNull()
  })

  describe('scroll padding', () => {
    const padding = (id = 'scroller') =>
      byId(id).style.getPropertyValue('scroll-padding-bottom')

    /** Bars of the given heights in one scroll container. */
    function mountScroller(heights: number[], style = '') {
      vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockImplementation(
        function (this: HTMLElement) {
          return Number(this.dataset['height'] ?? 0)
        },
      )
      const open = shallowRef(heights.map(() => false))
      const wrapper = track(
        mount(
          defineComponent({
            setup() {
              // Set by the app, not by Vue, so a render does not put it back.
              onMounted(() => {
                byId('scroller').style.cssText = `overflow-y: auto; ${style}`
              })
              return () =>
                h('div', { id: 'scroller' }, [
                  h('div', { id: 'inner' }, [
                    ...heights.map((height, index) =>
                      h(GhostFloatingActionBar, {
                        key: index,
                        open: open.value[index] ?? false,
                        label: 'File actions',
                        'data-height': height,
                      }),
                    ),
                  ]),
                ])
            },
          }),
          { attachTo: document.body },
        ),
      )
      const set = async (...next: boolean[]) => {
        open.value = next
        await settle()
      }
      return { wrapper, set }
    }

    it('reserves the height of the bar on its scroll container while open', async () => {
      const { set } = mountScroller([48])
      expect(padding()).toBe('')
      await set(true)
      expect(padding()).toBe('48px')
      expect(padding('inner')).toBe('')
      await set(false)
      expect(padding()).toBe('')
    })

    // jsdom writes `max(12px, 48px)` back as `calc(48px)`.
    it.each([
      ['a smaller', '12px', 'calc(48px)'],
      ['a larger', '60px', 'calc(60px)'],
    ])(
      'reserves the larger of the two and puts back %s value of the app',
      async (_name, own, reserved) => {
        const { set } = mountScroller([48], `scroll-padding-bottom: ${own}`)
        await set(true)
        expect(padding()).toBe(reserved)
        await set(false)
        expect(padding()).toBe(own)
      },
    )

    it('keeps a value that the app set while the bar was open', async () => {
      const { set } = mountScroller([48])
      await set(true)
      byId('scroller').style.setProperty('scroll-padding-bottom', '99px')
      await set(false)
      expect(padding()).toBe('99px')
    })

    it.each([
      ['the first', [false, true], '30px'],
      ['the second', [true, false], '48px'],
    ])(
      'serves two bars in one container when %s closes first',
      async (_name, next, left) => {
        const { set } = mountScroller([48, 30], 'scroll-padding-bottom: 5px')
        await set(true, true)
        expect(padding()).toBe('calc(48px)')
        await set(...next)
        expect(padding()).toBe(`calc(${left})`)
        await set(false, false)
        expect(padding()).toBe('5px')
      },
    )

    it('is off while focus is in the bar, which lies in the reserved space', async () => {
      const wrapper = mountBar({ open: true })
      await settle()
      const { style } = document.documentElement
      exposed(wrapper).focus()
      expect(style.getPropertyValue('scroll-padding-bottom')).toBe('')
      byId('clear').focus()
      expect(style.getPropertyValue('scroll-padding-bottom')).toBe('')
      byId('clear').blur()
      expect(style.getPropertyValue('scroll-padding-bottom')).toBe('0px')
    })

    it('is given back when the bar unmounts, and falls back to the page', async () => {
      const wrapper = mountBar({ open: true })
      await settle()
      const { style } = document.documentElement
      expect(style.getPropertyValue('scroll-padding-bottom')).toBe('0px')
      wrapper.unmount()
      expect(style.getPropertyValue('scroll-padding-bottom')).toBe('')
    })
  })

  it('renders on the server, open or closed', async () => {
    const render = (open: boolean) =>
      renderToString(
        createSSRApp({
          render: () =>
            h(GhostFloatingActionBar, { open, label: 'File actions' }, slots),
        }),
      )
    const html = await render(true)
    expect(html).toContain('role="toolbar"')
    expect(html).toContain('3 selected')
    expect(html).not.toContain('available')
    expect(await render(false)).not.toContain('role="toolbar"')
    expect(await render(false)).toContain('role="status"')
  })
})
