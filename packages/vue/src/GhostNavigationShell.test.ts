import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  createSSRApp,
  defineComponent,
  h,
  nextTick,
  reactive,
  ref,
  withCtx,
} from 'vue'
import { renderToString } from 'vue/server-renderer'

import {
  GhostDrawerClose,
  GhostNavigationShell,
  GhostNavigationShellContent,
  GhostNavigationShellPanel,
  GhostNavigationShellTrigger,
  ghostNavigationShellBreakpoints,
  type GhostNavigationShellExposed,
  type GhostNavigationShellPanelExposed,
  type GhostNavigationShellTriggerExposed,
} from './index'
import {
  isNavigationClick,
  resolveNavigationShellBreakpoint,
} from './ghost-navigation-shell'

/** A `matchMedia` whose viewport width and print state the test controls. */
function installMatchMedia(initialWidth: number) {
  let width = initialWidth
  let print = false
  const lists = new Set<{ query: string; listeners: Set<() => void> }>()

  function matches(query: string): boolean {
    if (query === 'print') {
      return print
    }
    const [, value, unit] =
      /\(min-width: ([\d.]+)(px|rem|em)\)/.exec(query) ?? []
    return width >= Number(value) * (unit === 'px' ? 1 : 16)
  }

  vi.stubGlobal('matchMedia', (query: string) => {
    const entry = { query, listeners: new Set<() => void>() }
    lists.add(entry)
    return {
      get matches() {
        return matches(query)
      },
      addEventListener: (_type: string, listener: () => void) =>
        entry.listeners.add(listener),
      removeEventListener: (_type: string, listener: () => void) =>
        entry.listeners.delete(listener),
    }
  })

  function change(apply: () => void): void {
    const before = [...lists].map((entry) => matches(entry.query))
    apply()
    ;[...lists].forEach((entry, index) => {
      if (matches(entry.query) !== before[index]) {
        for (const listener of [...entry.listeners]) {
          listener()
        }
      }
    })
  }

  return {
    async resize(next: number) {
      change(() => {
        width = next
      })
      await nextTick()
      await nextTick()
    },
    async setPrint(next: boolean, pageWidth: number) {
      change(() => {
        print = next
        width = pageWidth
      })
      await nextTick()
    },
    listenerCount: () =>
      [...lists].reduce((sum, entry) => sum + entry.listeners.size, 0),
  }
}

const NARROW = 390
const WIDE = 1280

let media: ReturnType<typeof installMatchMedia>

beforeEach(() => {
  media = installMatchMedia(NARROW)
})

afterEach(() => {
  document.body.innerHTML = ''
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

interface HostOptions {
  shell?: Record<string, unknown>
  panel?: Record<string, unknown>
  close?: () => unknown
  extra?: () => unknown
}

function mountShell(options: HostOptions = {}) {
  const shell = ref<GhostNavigationShellExposed | null>(null)
  const panel = ref<GhostNavigationShellPanelExposed | null>(null)
  const trigger = ref<GhostNavigationShellTriggerExposed | null>(null)
  const rootSlot = vi.fn()
  const panelSlot = vi.fn()
  const wrapper = mount(
    defineComponent({
      setup: () => () =>
        h(
          GhostNavigationShell,
          { ref: shell, ...options.shell },
          {
            default: (slotProps: Record<string, unknown>) => {
              rootSlot(slotProps)
              return [
                h(
                  GhostNavigationShellPanel,
                  { ref: panel, ...options.panel },
                  {
                    default: (panelProps: { close: () => void }) => {
                      panelSlot(panelProps)
                      return [
                        h('a', { href: '#repos', id: 'repos' }, 'Repos'),
                        h('a', { href: '#x', target: '_blank', id: 'new' }),
                        h('button', { id: 'app', onClick: panelProps.close }),
                      ]
                    },
                    ...(options.close ? { close: options.close } : {}),
                  },
                ),
                h(GhostNavigationShellContent, null, () => [
                  h(GhostNavigationShellTrigger, { ref: trigger }),
                  h('button', { id: 'page' }, 'Page'),
                  options.extra?.(),
                ]),
              ]
            },
          },
        ),
    }),
    { attachTo: document.body },
  )
  return { wrapper, shell, panel, trigger, rootSlot, panelSlot }
}

const panels = () =>
  document.querySelectorAll<HTMLElement>('.ghost-navigation-shell-panel')
const triggerElement = () =>
  document.querySelector<HTMLButtonElement>('.ghost-navigation-shell-trigger')
const dialog = () => document.querySelector<HTMLElement>('[role="dialog"]')

async function flush(): Promise<void> {
  await nextTick()
  await nextTick()
}

async function openDrawer(): Promise<void> {
  triggerElement()?.click()
  await flush()
  expect(dialog()).not.toBeNull()
}

function click(selector: string, init: MouseEventInit = {}): void {
  document
    .querySelector(selector)
    ?.dispatchEvent(
      new MouseEvent('click', { bubbles: true, cancelable: true, ...init }),
    )
}

describe('GhostNavigationShell layouts', () => {
  it('renders the rail and no trigger in the wide layout', async () => {
    media = installMatchMedia(WIDE)
    const { wrapper } = mountShell()
    await flush()

    expect(panels()).toHaveLength(1)
    const rail = panels()[0]
    expect(rail?.tagName).toBe('NAV')
    expect(rail?.getAttribute('aria-label')).toBe('Main navigation')
    expect(rail?.dataset['shellLayout']).toBe('wide')
    expect(rail?.tabIndex).toBe(-1)
    expect(triggerElement()).toBeNull()
    expect(dialog()).toBeNull()
    const root = wrapper.get('.ghost-navigation-shell')
    expect(root.attributes('data-shell-layout')).toBe('wide')
    expect(root.attributes('data-breakpoint')).toBe('md')
    wrapper.unmount()
  })

  it('renders the trigger alone in the narrow layout and the panel in a named modal drawer', async () => {
    const { wrapper } = mountShell()
    await flush()

    expect(panels()).toHaveLength(0)
    const trigger = triggerElement()
    expect(trigger?.textContent).toBe('Menu')
    expect(trigger?.type).toBe('button')
    expect(trigger?.getAttribute('aria-haspopup')).toBe('dialog')
    expect(trigger?.getAttribute('aria-expanded')).toBe('false')

    await openDrawer()
    expect(trigger?.getAttribute('aria-expanded')).toBe('true')
    expect(trigger?.getAttribute('aria-controls')).toBe(dialog()?.id)
    expect(dialog()?.getAttribute('aria-modal')).toBe('true')
    expect(dialog()?.getAttribute('aria-label')).toBe('Main navigation')
    expect(dialog()?.dataset['side']).toBe('start')
    expect(panels()).toHaveLength(1)
    expect(dialog()?.contains(panels()[0] ?? null)).toBe(true)
    expect(panels()[0]?.dataset['shellLayout']).toBe('narrow')
    expect(document.activeElement?.textContent).toBe('Close')

    click('.ghost-navigation-shell-close')
    await flush()
    expect(dialog()).toBeNull()
    expect(document.activeElement).toBe(trigger)
    wrapper.unmount()
  })

  it('is wide without matchMedia', async () => {
    vi.stubGlobal('matchMedia', undefined)
    const { wrapper } = mountShell()
    await flush()
    expect(panels()).toHaveLength(1)
    expect(triggerElement()).toBeNull()
    wrapper.unmount()
  })

  it.each([
    ['md', 767, 768],
    ['lg', 1023, 1024],
    ['900px', 899, 900],
    ['50em', 799, 800],
  ])('switches at %s', async (breakpoint, below, at) => {
    media = installMatchMedia(below)
    const { wrapper } = mountShell({ shell: { breakpoint } })
    await flush()
    expect(panels()).toHaveLength(0)
    await media.resize(at)
    expect(panels()).toHaveLength(1)
    wrapper.unmount()
  })

  it('follows a changed breakpoint and removes its listener on unmount', async () => {
    media = installMatchMedia(900)
    const breakpoint = ref<'md' | 'lg'>('md')
    const wrapper = mount(
      defineComponent({
        setup: () => () =>
          h(GhostNavigationShell, { breakpoint: breakpoint.value }, () =>
            h(GhostNavigationShellPanel),
          ),
      }),
      { attachTo: document.body },
    )
    await flush()
    expect(panels()).toHaveLength(1)
    breakpoint.value = 'lg'
    await flush()
    expect(panels()).toHaveLength(0)
    expect(media.listenerCount()).toBe(1)
    wrapper.unmount()
    expect(media.listenerCount()).toBe(0)
  })

  it('warns about an unusable breakpoint and switches at md', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    media = installMatchMedia(768)
    const { wrapper } = mountShell({ shell: { breakpoint: '50vw' } })
    await flush()
    expect(
      wrapper.get('[data-part="root"]').attributes('data-breakpoint'),
    ).toBe('md')
    expect(panels()).toHaveLength(1)
    expect(warn.mock.calls.flat().join(' ')).toContain('GHOST140')
    wrapper.unmount()
  })

  it('keeps the layout while print media applies', async () => {
    media = installMatchMedia(WIDE)
    const { wrapper } = mountShell()
    await flush()
    const rail = panels()[0]
    await media.setPrint(true, 700)
    expect(panels()[0]).toBe(rail)
    await media.setPrint(false, WIDE)
    expect(panels()[0]).toBe(rail)
    await media.resize(NARROW)
    expect(panels()).toHaveLength(0)
    wrapper.unmount()
  })
})

describe('GhostNavigationShell open state', () => {
  it('closes at once when the layout becomes wide, and releases the page', async () => {
    const onUpdate = vi.fn()
    const { wrapper } = mountShell({ shell: { 'onUpdate:open': onUpdate } })
    await flush()
    await openDrawer()
    expect(document.body.style.overflow).toBe('hidden')

    await media.resize(WIDE)
    expect(dialog()).toBeNull()
    expect(onUpdate.mock.calls).toEqual([[true], [false]])
    expect(document.body.style.overflow).toBe('')
    expect(document.querySelector('[inert]')).toBeNull()

    await media.resize(NARROW)
    expect(dialog()).toBeNull()
    wrapper.unmount()
  })

  it('resets an open it cannot show in the wide layout', async () => {
    media = installMatchMedia(WIDE)
    const onUpdate = vi.fn()
    const { wrapper, rootSlot } = mountShell({
      shell: { open: true, 'onUpdate:open': onUpdate },
    })
    await flush()
    expect(onUpdate.mock.calls).toEqual([[false]])
    expect(rootSlot).toHaveBeenLastCalledWith(
      expect.objectContaining({ layout: 'wide', open: false }),
    )

    // This parent ignored the event, so its `open` applies once it can.
    await media.resize(NARROW)
    expect(dialog()).not.toBeNull()
    wrapper.unmount()
  })

  it.each([
    ['narrow', NARROW],
    ['wide', WIDE],
  ])(
    'starts like an open drawer with defaultOpen, %s',
    async (_name, width) => {
      const runs = []
      for (const initial of ['open', 'defaultOpen'] as const) {
        media = installMatchMedia(width)
        const events: boolean[] = []
        const shell = reactive<Record<string, unknown>>({
          [initial]: true,
          'onUpdate:open': (next: boolean) => {
            events.push(next)
            if (initial === 'open') shell['open'] = next
          },
        })
        const { wrapper, rootSlot } = mountShell({ shell })
        await flush()
        const state = () => ({
          open: dialog() !== null,
          focus: document.activeElement?.className,
          slot: rootSlot.mock.lastCall?.[0] as unknown,
          events: [...events],
        })
        const steps = [state()]
        await media.resize(WIDE)
        steps.push(state())
        await media.resize(NARROW)
        steps.push(state())
        shell['open'] = true
        await flush()
        steps.push(state())
        runs.push(
          steps.map(({ slot, ...step }) => ({
            ...step,
            slot: { ...(slot as object), close: undefined },
          })),
        )
        wrapper.unmount()
      }
      expect(runs[1]).toEqual(runs[0])
      expect(runs[1]?.map((step) => step.open)).toEqual([
        width === NARROW,
        false,
        false,
        true,
      ])
      expect(runs[1]?.at(-1)?.events).toEqual([false])
    },
  )

  it('reads defaultOpen once', async () => {
    const shell = reactive({ defaultOpen: false })
    const { wrapper } = mountShell({ shell })
    await flush()
    shell.defaultOpen = true
    await flush()
    expect(dialog()).toBeNull()
    wrapper.unmount()
  })

  it('stays under the control of a parent that ignores update:open', async () => {
    const onUpdate = vi.fn()
    const { wrapper } = mountShell({
      shell: { open: false, 'onUpdate:open': onUpdate },
    })
    await flush()
    triggerElement()?.click()
    await flush()
    expect(onUpdate).toHaveBeenCalledWith(true)
    expect(dialog()).toBeNull()
    wrapper.unmount()
  })

  it('reports the layout and close to both slots', async () => {
    const { wrapper, rootSlot, panelSlot } = mountShell()
    expect(rootSlot.mock.calls[0]?.[0]).toMatchObject({
      layout: null,
      open: false,
    })
    expect(panelSlot.mock.calls[0]?.[0]).toMatchObject({ layout: 'wide' })
    await flush()
    await openDrawer()
    expect(panelSlot).toHaveBeenLastCalledWith(
      expect.objectContaining({ layout: 'narrow' }),
    )
    click('#app')
    await flush()
    expect(dialog()).toBeNull()
    wrapper.unmount()
  })
})

describe('GhostNavigationShell closing on navigation', () => {
  it('closes for a followed link, even when a router prevented it', async () => {
    const { wrapper } = mountShell()
    await flush()
    await openDrawer()
    const link = document.querySelector('#repos')
    link?.addEventListener('click', (event) => {
      event.preventDefault()
    })
    click('#repos')
    await flush()
    expect(dialog()).toBeNull()
    expect(document.activeElement).toBe(triggerElement())
    wrapper.unmount()
  })

  it('stays open for a link that opens elsewhere', async () => {
    const { wrapper } = mountShell()
    await flush()
    await openDrawer()
    click('#new')
    click('#repos', { ctrlKey: true })
    await flush()
    expect(dialog()).not.toBeNull()
    wrapper.unmount()
  })

  it('closes on popstate, and listens only while open', async () => {
    const add = vi.spyOn(window, 'addEventListener')
    const remove = vi.spyOn(window, 'removeEventListener')
    const popstateCalls = (spy: typeof add | typeof remove) =>
      spy.mock.calls.filter(([type]) => type === 'popstate').length
    const { wrapper } = mountShell()
    await flush()
    expect(popstateCalls(add)).toBe(0)
    await openDrawer()
    expect(popstateCalls(add)).toBe(1)
    window.dispatchEvent(new PopStateEvent('popstate'))
    await flush()
    expect(dialog()).toBeNull()
    expect(popstateCalls(remove)).toBe(1)
    wrapper.unmount()
  })

  it('does neither with closeOnNavigate off', async () => {
    const { wrapper } = mountShell({ shell: { closeOnNavigate: false } })
    await flush()
    await openDrawer()
    click('#repos')
    window.dispatchEvent(new PopStateEvent('popstate'))
    await flush()
    expect(dialog()).not.toBeNull()
    wrapper.unmount()
  })
})

describe('isNavigationClick', () => {
  function follows(html: string, init: MouseEventInit = {}): boolean {
    document.body.innerHTML = html
    let result = false
    document.body.addEventListener(
      'click',
      (event) => {
        result = isNavigationClick(event)
      },
      { once: true },
    )
    document.body
      .querySelector('[data-hit]')
      ?.dispatchEvent(
        new MouseEvent('click', { bubbles: true, cancelable: true, ...init }),
      )
    return result
  }

  it.each([
    ['a link', '<a href="/a" data-hit>A</a>', {}, true],
    ['a child of a link', '<a href="/a"><b data-hit>A</b></a>', {}, true],
    ['target _self', '<a href="/a" target="_self" data-hit></a>', {}, true],
    ['target _blank', '<a href="/a" target="_blank" data-hit></a>', {}, false],
    ['a named target', '<a href="/a" target="docs" data-hit></a>', {}, false],
    ['a download', '<a href="/a" download data-hit></a>', {}, false],
    ['an anchor without href', '<a data-hit></a>', {}, false],
    ['a button', '<button data-hit></button>', {}, false],
    ['the middle button', '<a href="/a" data-hit></a>', { button: 1 }, false],
    ['Ctrl', '<a href="/a" data-hit></a>', { ctrlKey: true }, false],
    ['Meta', '<a href="/a" data-hit></a>', { metaKey: true }, false],
    ['Shift', '<a href="/a" data-hit></a>', { shiftKey: true }, false],
    ['Alt', '<a href="/a" data-hit></a>', { altKey: true }, false],
  ])('%s', (_name, html, init, expected) => {
    expect(follows(html, init)).toBe(expected)
  })
})

describe('GhostNavigationShell focus across a layout switch', () => {
  it('moves focus from the drawer to the rail', async () => {
    const { wrapper } = mountShell()
    await flush()
    await openDrawer()
    await media.resize(WIDE)
    expect(document.activeElement).toBe(panels()[0])
    wrapper.unmount()
  })

  it('moves focus from the trigger to the rail, and from the rail to the trigger', async () => {
    const { wrapper } = mountShell()
    await flush()
    triggerElement()?.focus()
    await media.resize(WIDE)
    expect(document.activeElement).toBe(panels()[0])
    document.querySelector<HTMLElement>('#repos')?.focus()
    await media.resize(NARROW)
    expect(document.activeElement).toBe(triggerElement())
    wrapper.unmount()
  })

  it('returns focus to the trigger when the app opened the drawer', async () => {
    const shell = reactive({
      open: false,
      'onUpdate:open': (next: boolean) => {
        shell.open = next
      },
    })
    const { wrapper } = mountShell({ shell })
    await flush()
    for (const opener of ['#page', null]) {
      if (opener) {
        document.querySelector<HTMLElement>(opener)?.focus()
      } else {
        triggerElement()?.blur()
      }
      shell.open = true
      await flush()
      expect(dialog()?.contains(document.activeElement)).toBe(true)
      click('#repos')
      await flush()
      expect(document.activeElement).toBe(triggerElement())
    }
    wrapper.unmount()
  })

  it('returns focus to the trigger that was pressed when there are two', async () => {
    const wrapper = mount(
      defineComponent({
        setup: () => () =>
          h(GhostNavigationShell, null, () => [
            h(GhostNavigationShellTrigger, { id: 'top' }, () => 'Menu'),
            h(GhostNavigationShellTrigger, { id: 'bottom' }, () => 'Menu'),
            h(GhostNavigationShellPanel, { 'aria-label': 'Main' }, () => 'x'),
          ]),
      }),
      { attachTo: document.body },
    )
    await flush()
    for (const id of ['top', 'bottom', 'top']) {
      await wrapper.get(`#${id}`).trigger('click')
      await flush()
      expect(document.activeElement?.id).not.toBe(id)
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
      await flush()
      expect(document.activeElement?.id).toBe(id)
    }
    wrapper.unmount()
  })

  it('leaves focus elsewhere in the page alone', async () => {
    const { wrapper } = mountShell()
    await flush()
    const page = document.querySelector<HTMLElement>('#page')
    page?.focus()
    await media.resize(WIDE)
    await media.resize(NARROW)
    expect(document.activeElement).toBe(page)
    wrapper.unmount()
  })
})

describe('GhostNavigationShell composition', () => {
  it('puts class, attributes and listeners on the nav in both forms', async () => {
    const onClick = vi.fn()
    const { wrapper } = mountShell({
      panel: { class: 'mine', 'data-test': 'nav', label: 'Primary', onClick },
    })
    await flush()
    await openDrawer()
    for (const layout of ['narrow', 'wide']) {
      const nav = document.querySelector<HTMLElement>('nav.mine')
      expect(nav?.dataset['shellLayout']).toBe(layout)
      expect(nav?.dataset['test']).toBe('nav')
      expect(nav?.getAttribute('aria-label')).toBe('Primary')
      nav?.dispatchEvent(new MouseEvent('click'))
      await media.resize(WIDE)
    }
    expect(onClick).toHaveBeenCalledTimes(2)
    wrapper.unmount()
  })

  it('lets a scoped style reach the drawer parts the shell renders', async () => {
    const Consumer = {
      __scopeId: 'data-v-consumer',
      render: () =>
        h(GhostNavigationShell, null, {
          default: withCtx(() => [
            h(GhostNavigationShellPanel, null, () => 'Links'),
            h(GhostNavigationShellTrigger),
          ]),
        }),
    }
    const wrapper = mount(Consumer, { attachTo: document.body })
    await flush()
    await openDrawer()
    for (const part of ['overlay', 'drawer', 'close', 'panel']) {
      const element = document.querySelector(`.ghost-navigation-shell-${part}`)
      expect(element?.hasAttribute('data-v-consumer'), part).toBe(true)
    }
    wrapper.unmount()
  })

  it('takes a close label or a close slot', async () => {
    const first = mountShell({ panel: { closeLabel: 'Hide menu' } })
    await flush()
    await openDrawer()
    const closeButton = () =>
      document.querySelector('.ghost-navigation-shell-close')
    expect(closeButton()?.textContent).toBe('Hide menu')
    first.wrapper.unmount()

    const second = mountShell({ close: () => h('i', 'x') })
    await flush()
    await openDrawer()
    expect(closeButton()?.innerHTML).toContain('<i>x</i>')
    second.wrapper.unmount()
  })

  it('exposes elements only while they are rendered', async () => {
    const { wrapper, shell, panel, trigger } = mountShell()
    await flush()
    expect(shell.value?.element?.classList).toContain('ghost-navigation-shell')
    expect(trigger.value?.element).toBe(triggerElement())
    expect(panel.value?.element).toBeNull()
    trigger.value?.focus()
    expect(document.activeElement).toBe(triggerElement())
    await openDrawer()
    expect(panel.value?.element).toBe(panels()[0])
    await media.resize(WIDE)
    expect(trigger.value?.element).toBeNull()
    expect(panel.value?.element).toBe(panels()[0])
    wrapper.unmount()
  })

  it('does not lend its drawer to parts outside the panel', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    expect(() => mountShell({ extra: () => h(GhostDrawerClose) })).toThrow(
      'GhostDrawerClose must be used inside GhostDrawer',
    )
  })

  it.each([
    ['GhostNavigationShellTrigger', GhostNavigationShellTrigger],
    ['GhostNavigationShellPanel', GhostNavigationShellPanel],
    ['GhostNavigationShellContent', GhostNavigationShellContent],
  ])('%s throws outside the shell', (name, component) => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    expect(() => mount(component as never)).toThrow(
      `${name} must be used inside GhostNavigationShell`,
    )
  })
})

describe('GhostNavigationShell on the server', () => {
  const App = defineComponent({
    props: { initial: { type: Object, required: true } },
    setup: (props) => () =>
      h(GhostNavigationShell, props.initial, () => [
        h(GhostNavigationShellPanel, { class: 'mine' }, () => 'Links'),
        h(GhostNavigationShellContent, null, () =>
          h(GhostNavigationShellTrigger),
        ),
      ]),
  })

  it.each([
    [NARROW, { open: true }],
    [NARROW, { defaultOpen: true }],
    [WIDE, { open: true }],
    [WIDE, { defaultOpen: true }],
  ])(
    'renders the rail and the trigger, and hydrates cleanly at %i with %o',
    async (width, initial) => {
      media = installMatchMedia(width)
      const html = await renderToString(createSSRApp(App, { initial }))
      expect(html).toContain('data-breakpoint="md"')
      expect(html).toContain('<nav')
      expect(html).toContain('ghost-navigation-shell-trigger')
      expect(html).not.toContain('role="dialog"')
      expect(html).not.toContain(
        '<div class="ghost-navigation-shell" data-part="root" data-breakpoint="md" data-shell-layout',
      )

      const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
      const error = vi
        .spyOn(console, 'error')
        .mockImplementation(() => undefined)
      document.body.innerHTML = `<div id="app">${html}</div>`
      const app = createSSRApp(App, { initial })
      app.mount('#app')
      await flush()
      expect(warn).not.toHaveBeenCalled()
      expect(error).not.toHaveBeenCalled()
      expect(panels()).toHaveLength(1)
      expect(triggerElement() === null).toBe(width === WIDE)
      app.unmount()
    },
  )
})

describe('resolveNavigationShellBreakpoint', () => {
  it('resolves names and lengths and rejects the rest', () => {
    expect(resolveNavigationShellBreakpoint('lg')).toEqual({
      name: 'lg',
      length: ghostNavigationShellBreakpoints.lg,
    })
    expect(resolveNavigationShellBreakpoint('56.25rem')).toEqual({
      name: 'custom',
      length: '56.25rem',
    })
    for (const invalid of ['', 'xl', '900', '-1px', '1px) or (all', '1e3px']) {
      expect(resolveNavigationShellBreakpoint(invalid)).toBeNull()
    }
  })
})
