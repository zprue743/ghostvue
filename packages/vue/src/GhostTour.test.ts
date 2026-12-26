import { enableAutoUnmount, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createSSRApp, defineComponent, h, nextTick, shallowRef } from 'vue'
import { renderToString } from 'vue/server-renderer'

import type { GhostTourProps, GhostTourStep } from './ghost-tour'
import GhostTour from './GhostTour.vue'

const STEPS: GhostTourStep[] = [
  { value: 'welcome', title: 'Welcome', description: 'A one minute look.' },
  { value: 'search', title: 'Search', description: 'Finds projects.' },
  { value: 'end', title: 'Ready?', description: 'Have a look around.' },
]

const warn = vi.spyOn(console, 'warn')
const scrollIntoView = vi.fn()

beforeEach(() => {
  warn.mockReset()
  scrollIntoView.mockReset()
  // Not implemented by jsdom.
  Element.prototype.scrollIntoView = scrollIntoView
  Element.prototype.scrollTo = vi.fn()
  window.scrollTo = vi.fn()
})

afterEach(() => {
  document.body.innerHTML = ''
  document.body.removeAttribute('style')
})
// Hooks run last to first, so this one is before the one above.
enableAutoUnmount(afterEach)

/** Observers and positioning need a few turns. */
async function settle(): Promise<void> {
  for (let turn = 0; turn < 3; turn += 1) {
    await new Promise((resolve) => setTimeout(resolve))
  }
}

function mountTour(
  props: Partial<GhostTourProps> = {},
  options: {
    attrs?: Record<string, unknown>
    slots?: Record<string, unknown>
  } = {},
) {
  const log: string[] = []
  const wrapper = mount(GhostTour, {
    attachTo: document.body,
    props: { steps: STEPS, ...props },
    attrs: {
      ...options.attrs,
      onFinish: () => log.push('finish'),
      onDismiss: ({ value }: { value: string }) => log.push(`dismiss ${value}`),
      'onUpdate:open': (open: boolean) => log.push(`open ${String(open)}`),
      'onUpdate:modelValue': (value: string) => log.push(value),
    },
    slots: options.slots as Record<string, () => unknown>,
  })
  return { wrapper, log }
}

const dialog = () => document.querySelector<HTMLElement>('[role="dialog"]')
const part = (name: string) =>
  document.querySelector<HTMLElement>(`[data-part="${name}"]`)
const title = () => part('title')?.textContent
const status = () => document.querySelector('[role="status"]')?.textContent

async function press(name: 'skip' | 'back' | 'next'): Promise<void> {
  part(name)?.click()
  await settle()
}

/** Adds an element with a size, which nothing in jsdom has. */
function add(html: string, size = 40): HTMLElement {
  const template = document.createElement('template')
  template.innerHTML = html
  const element = template.content.firstElementChild as HTMLElement
  resize(element, size)
  document.body.append(element)
  return element
}

function resize(element: Element, size: number): void {
  element.getBoundingClientRect = () => new DOMRect(100, 100, size, size)
}

const at = (target: GhostTourStep['target']): GhostTourStep[] => [
  { value: 'one', title: 'One', description: 'First.', target },
  { value: 'two', title: 'Two', description: 'Second.' },
]
const isAnchored = () => dialog()?.hasAttribute('data-anchored')

describe('GhostTour', () => {
  describe('rendering', () => {
    it('renders nothing on the server, and opens after mount', async () => {
      const html = await renderToString(
        createSSRApp({
          render: () => h(GhostTour, { steps: STEPS, defaultOpen: true }),
        }),
      )
      expect(html).not.toContain('Welcome')

      const { log } = mountTour({ defaultOpen: true })
      await settle()
      expect(title()).toBe('Welcome')
      expect(document.activeElement).toBe(part('next'))
      expect(log).toEqual([])
    })

    it('is one modal dialog with the name and description of the step', async () => {
      const { wrapper } = mountTour(
        { defaultOpen: true },
        {
          attrs: { id: 'mine' },
          slots: {
            default: ({
              step,
              index,
            }: {
              step: GhostTourStep
              index: number
            }) => h('i', `${step.value} ${String(index)}`),
          },
        },
      )
      await settle()
      const surface = dialog()
      expect(surface?.id).toBe('mine')
      expect(surface?.getAttribute('aria-modal')).toBe('true')
      expect(surface?.getAttribute('aria-labelledby')).toBe(part('title')?.id)
      expect(surface?.getAttribute('aria-describedby')).toBe(
        part('description')?.id,
      )
      expect(part('position')?.textContent).toBe('Step 1 of 3')
      expect(part('body')?.textContent).toBe('welcome 0')
      expect(part('back')).toBeNull()
      expect(part('highlight')).toBeNull()
      expect(part('overlay')?.getAttribute('aria-hidden')).toBe('true')
      expect((wrapper.vm as unknown as { element: unknown }).element).toBe(
        surface,
      )

      await press('next')
      expect(dialog()).toBe(surface)
      expect(title()).toBe('Search')
      expect(part('body')?.textContent).toBe('search 1')
      expect(part('back')?.textContent).toBe('Back')
    })

    it('renders markup in the texts as text', async () => {
      mountTour({
        defaultOpen: true,
        steps: [{ value: 'a', title: '<b>A</b>', description: '<i>B</i>' }],
      })
      await settle()
      expect(title()).toBe('<b>A</b>')
      expect(part('description')?.textContent).toBe('<i>B</i>')
    })

    it('merges messages over the defaults', async () => {
      mountTour({
        defaultOpen: true,
        defaultValue: 'end',
        messages: {
          finish: 'Start working',
          position: (index, count) => `${String(index)}/${String(count)}`,
        },
      })
      await settle()
      expect(part('next')?.textContent).toBe('Start working')
      expect(part('skip')?.textContent).toBe('Skip tour')
      expect(part('position')?.textContent).toBe('3/3')
    })
  })

  describe('state', () => {
    it('emits once per step, and finish before it closes', async () => {
      const { log } = mountTour({ defaultOpen: true })
      await settle()
      await press('next')
      await press('back')
      await press('next')
      await press('next')
      expect(part('next')?.textContent).toBe('Done')
      await press('next')
      expect(log).toEqual([
        'search',
        'welcome',
        'search',
        'end',
        'finish',
        'open false',
      ])
      expect(dialog()).toBeNull()
    })

    it('is dismissed by Skip and Escape, and not by a press outside', async () => {
      const { wrapper, log } = mountTour({ open: true, modelValue: 'search' })
      await settle()
      part('overlay')?.dispatchEvent(
        new Event('pointerdown', { bubbles: true, cancelable: true }),
      )
      const mousedown = new Event('mousedown', {
        bubbles: true,
        cancelable: true,
      })
      part('overlay')?.dispatchEvent(mousedown)
      expect(mousedown.defaultPrevented).toBe(true)
      await settle()
      expect(log).toEqual([])

      await press('skip')
      dialog()?.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }),
      )
      await settle()
      expect(log).toEqual([
        'dismiss search',
        'open false',
        'dismiss search',
        'open false',
      ])
      // The parent decides.
      expect(dialog()).not.toBeNull()

      log.length = 0
      await wrapper.setProps({ open: false })
      expect(dialog()).toBeNull()
      expect(log).toEqual([])
    })

    it('starts over at defaultValue when uncontrolled, and where it is when controlled', async () => {
      const { wrapper, log } = mountTour({ open: true, defaultValue: 'search' })
      await settle()
      expect(title()).toBe('Search')
      await press('next')
      await wrapper.setProps({ open: false })
      await wrapper.setProps({ open: true })
      expect(title()).toBe('Search')
      expect(log).toEqual(['end'])

      await wrapper.setProps({ open: false, modelValue: 'end' })
      await wrapper.setProps({ open: true })
      expect(title()).toBe('Ready?')
      await press('back')
      expect(title()).toBe('Ready?')
      expect(log).toEqual(['end', 'search'])
    })

    it('adopts v-models that start undefined without a warning', async () => {
      const step = shallowRef<string>()
      const open = shallowRef<boolean>()
      mount(
        defineComponent({
          setup: () => () =>
            h(GhostTour, {
              steps: STEPS,
              defaultOpen: true,
              open: open.value,
              modelValue: step.value,
              'onUpdate:open': (value: boolean) => (open.value = value),
              'onUpdate:modelValue': (value: string) => (step.value = value),
            }),
        }),
        { attachTo: document.body },
      )
      await settle()
      await press('next')
      expect(step.value).toBe('search')
      expect(title()).toBe('Search')
      await press('skip')
      expect(open.value).toBe(false)
      expect(dialog()).toBeNull()

      open.value = true
      await settle()
      expect(title()).toBe('Search')
      expect(warn).not.toHaveBeenCalled()
    })

    it('shows the first step for a value that matches none', async () => {
      mountTour({ open: true, modelValue: 'unknown' })
      await settle()
      expect(title()).toBe('Welcome')
    })

    it('follows the step when the list changes', async () => {
      const { wrapper, log } = mountTour({ open: true, modelValue: 'search' })
      await settle()
      const extra = { value: 'new', title: 'New', description: 'New.' }
      await wrapper.setProps({ steps: [extra, ...STEPS] })
      expect(title()).toBe('Search')
      expect(part('position')?.textContent).toBe('Step 3 of 4')

      // Removed: the one that took its place, or the last one.
      const rest = STEPS.filter(({ value }) => value !== 'search')
      await wrapper.setProps({ steps: [extra, ...rest] })
      expect(title()).toBe('Ready?')
      await wrapper.setProps({ steps: rest.slice(0, 1) })
      expect(title()).toBe('Welcome')
      await wrapper.setProps({ steps: STEPS })
      expect(title()).toBe('Search')
      expect(log).toEqual([])
    })

    it('follows the first step, and one that took a place, when the list changes', async () => {
      const { wrapper } = mountTour({ open: true })
      await settle()
      const extra = { value: 'new', title: 'New', description: 'New.' }
      const more = { value: 'more', title: 'More', description: 'More.' }
      await wrapper.setProps({ steps: [extra, ...STEPS] })
      expect(title()).toBe('Welcome')
      expect(part('position')?.textContent).toBe('Step 2 of 4')

      const rest = STEPS.filter(({ value }) => value !== 'welcome')
      await wrapper.setProps({ steps: [extra, ...rest] })
      expect(title()).toBe('Search')
      await wrapper.setProps({ steps: [extra, more, ...rest] })
      expect(title()).toBe('Search')

      // The next tour starts at the first step of its time.
      await wrapper.setProps({ open: false })
      await wrapper.setProps({ steps: [more, ...rest] })
      await wrapper.setProps({ open: true })
      expect(title()).toBe('More')
    })

    it('renders nothing for an empty list, and reports it when it should be open', async () => {
      const { wrapper, log } = mountTour({ steps: [], open: false })
      await settle()
      expect(warn).not.toHaveBeenCalled()
      await wrapper.setProps({ open: true })
      await settle()
      expect(dialog()).toBeNull()
      expect(warn).toHaveBeenCalledTimes(1)
      expect(warn.mock.calls[0]?.[0]).toContain('GHOST225')

      await wrapper.setProps({ steps: STEPS })
      await settle()
      expect(title()).toBe('Welcome')
      expect(log).toEqual([])
    })

    it('keeps the first of two steps with one value, and reports the other', async () => {
      const [first, second] = STEPS as [GhostTourStep, GhostTourStep]
      mountTour({
        defaultOpen: true,
        steps: [first, { ...second, value: first.value }, second],
      })
      await settle()
      expect(part('position')?.textContent).toBe('Step 1 of 2')
      await press('next')
      expect(title()).toBe('Search')
      expect(warn).toHaveBeenCalledTimes(1)
      expect(warn.mock.calls[0]?.[0]).toContain('GHOST226')
    })
  })

  describe('announcements and focus', () => {
    it('announces a new step, and is silent on opening', async () => {
      const { wrapper } = mountTour({ open: true })
      await settle()
      expect(status()).toBe('')
      await press('next')
      expect(status()).toBe('Step 2 of 3. Search. Finds projects.')
      await press('next')
      expect(status()).toBe('Step 3 of 3. Ready? Have a look around.')

      await wrapper.setProps({ open: false })
      await wrapper.setProps({ open: true })
      expect(status()).toBe('')
    })

    it('keeps focus on the button, and moves it to Next when the button goes away', async () => {
      mountTour({ defaultOpen: true })
      await settle()
      const next = part('next')
      await press('next')
      expect(document.activeElement).toBe(next)
      await press('next')
      expect(part('next')).toBe(next)
      expect(document.activeElement).toBe(next)
      await press('back')
      expect(document.activeElement).toBe(part('back'))
      await press('back')
      expect(part('back')).toBeNull()
      expect(document.activeElement).toBe(next)
    })

    it('moves focus to Next when a focused element in the slot is removed', async () => {
      const playing = shallowRef(true)
      mountTour(
        { defaultOpen: true },
        {
          slots: {
            default: () =>
              h('div', playing.value ? [h('button', { id: 'video' })] : []),
          },
        },
      )
      await settle()
      document.getElementById('video')?.focus()
      expect(document.activeElement?.id).toBe('video')
      playing.value = false
      await settle()
      expect(document.activeElement).toBe(part('next'))
    })

    it('ends on returnFocus, or else on what had focus before', async () => {
      const opener = add('<button>Open</button>')
      const other = add('<button>Other</button>')
      const answer = shallowRef<HTMLElement | null>(null)
      const { wrapper } = mountTour({
        open: false,
        returnFocus: () => answer.value,
      })
      for (const [result, expected] of [
        [null, opener],
        [other, other],
      ] as const) {
        opener.focus()
        answer.value = result
        await wrapper.setProps({ open: true })
        await settle()
        expect(document.activeElement).toBe(part('next'))
        await wrapper.setProps({ open: false })
        await settle()
        expect(document.activeElement).toBe(expected)
      }
    })

    it('ends on the target when nothing had focus, or what had it is gone', async () => {
      const target = add('<section id="target">Projects</section>')
      const { wrapper } = mountTour({ steps: at('#target'), open: true })
      await settle()
      await wrapper.setProps({ open: false })
      await settle()
      expect(document.activeElement).toBe(target)
      target.blur()
      expect(target.hasAttribute('tabindex')).toBe(false)

      const opener = add('<button>Open</button>')
      opener.focus()
      await wrapper.setProps({ open: true })
      await settle()
      opener.remove()
      await wrapper.setProps({ open: false })
      await settle()
      expect(document.activeElement).toBe(target)
    })

    it('ends on what a target is in, when the target cannot take focus', async () => {
      const group = add('<div><button id="target" disabled>New</button></div>')
      const target = group.querySelector('button')
      if (target) resize(target, 20)
      const { wrapper } = mountTour({ steps: at('#target'), open: true })
      await settle()
      expect(isAnchored()).toBe(true)
      await wrapper.setProps({ open: false })
      await settle()
      expect(document.activeElement).toBe(group)
      expect(target?.hasAttribute('tabindex')).toBe(false)
    })

    it('leaves the page usable after every way to end', async () => {
      const page = add('<main><button>Open</button></main>')
      for (const end of ['finish', 'skip', 'app', 'unmount']) {
        const { wrapper } = mountTour({
          defaultOpen: true,
          defaultValue: 'end',
          ...(end === 'app' ? { open: true } : {}),
        })
        await settle()
        expect(page.hasAttribute('inert')).toBe(true)
        expect(document.body.style.overflow).toBe('hidden')
        if (end === 'finish') await press('next')
        if (end === 'skip') await press('skip')
        if (end === 'app') await wrapper.setProps({ open: false })
        if (end === 'unmount') wrapper.unmount()
        await settle()
        expect(dialog(), end).toBeNull()
        expect(page.hasAttribute('inert'), end).toBe(false)
        expect(document.body.style.overflow, end).toBe('')
        if (end !== 'unmount') wrapper.unmount()
      }
    })
  })

  describe('targets', () => {
    it('highlights the first match with a size', async () => {
      add('<div class="card"></div>', 0)
      const second = add('<div class="card"></div>', 60)
      mountTour({ steps: at('.card'), defaultOpen: true })
      await settle()
      expect(isAnchored()).toBe(true)
      expect(part('overlay')?.hasAttribute('data-anchored')).toBe(true)
      expect(part('highlight')?.style).toMatchObject({
        left: '100px',
        top: '100px',
        width: '60px',
        height: '60px',
      })
      expect(scrollIntoView.mock.contexts).toEqual([second])

      // A step without a target is in the middle, without a highlight.
      await press('next')
      expect(isAnchored()).toBe(false)
      expect(part('highlight')).toBeNull()
      expect(dialog()?.style.left).toBe('50%')
    })

    it('takes a function', async () => {
      const target = add('<div></div>')
      mountTour({ steps: at(() => target), defaultOpen: true })
      await settle()
      expect(isAnchored()).toBe(true)
    })

    it('waits for a target to be added, matched or sized', async () => {
      const { wrapper } = mountTour({
        steps: at('#late.ready'),
        defaultOpen: true,
      })
      await settle()
      expect(isAnchored()).toBe(false)
      const target = add('<div id="late"></div>', 0)
      await settle()
      expect(isAnchored()).toBe(false)
      target.className = 'ready'
      await settle()
      expect(isAnchored()).toBe(false)
      resize(target, 30)
      target.style.display = 'block'
      await settle()
      expect(isAnchored()).toBe(true)
      wrapper.unmount()
    })

    it('does not go to the late target of an earlier step', async () => {
      mountTour({ steps: at('#late'), defaultOpen: true })
      await settle()
      await press('next')
      add('<div id="late"></div>')
      await settle()
      expect(title()).toBe('Two')
      expect(isAnchored()).toBe(false)
    })

    it('goes back to the middle when the target is gone, and keeps the dialog', async () => {
      const target = add('<div id="target"></div>')
      mountTour({ steps: at('#target'), defaultOpen: true })
      await settle()
      const surface = dialog()
      expect(isAnchored()).toBe(true)
      target.remove()
      resize(target, 0)
      // A browser reports the removal through its observers.
      window.dispatchEvent(new Event('resize'))
      await settle()
      expect(isAnchored()).toBe(false)
      expect(dialog()).toBe(surface)
      expect(document.activeElement).toBe(part('next'))

      add('<div id="target"></div>')
      await settle()
      expect(isAnchored()).toBe(true)
    })

    it('reports an invalid selector once, and shows the step in the middle', async () => {
      mountTour({ steps: at('#1'), defaultOpen: true })
      await settle()
      add('<div></div>')
      await settle()
      expect(isAnchored()).toBe(false)
      expect(warn).toHaveBeenCalledTimes(1)
      expect(warn.mock.calls[0]?.[0]).toContain('GHOST227')
    })

    it('watches the document only while a target is missing', async () => {
      const observe = vi.spyOn(MutationObserver.prototype, 'observe')
      const disconnect = vi.spyOn(MutationObserver.prototype, 'disconnect')
      const watching = () => {
        const watchers = observe.mock.contexts.filter(
          (_, call) => observe.mock.calls[call]?.[0] === document,
        )
        return watchers.filter(
          (watcher) => !disconnect.mock.contexts.includes(watcher),
        ).length
      }
      const { wrapper } = mountTour({ steps: at('#target'), open: false })
      await settle()
      expect(watching()).toBe(0)
      await wrapper.setProps({ open: true })
      await settle()
      expect(watching()).toBe(1)
      add('<div id="target"></div>')
      await settle()
      expect(watching()).toBe(0)
      await wrapper.setProps({ steps: at('#other') })
      expect(watching()).toBe(1)
      await wrapper.setProps({ open: false })
      expect(watching()).toBe(0)
      await nextTick()
      observe.mockRestore()
      disconnect.mockRestore()
    })
  })
})
