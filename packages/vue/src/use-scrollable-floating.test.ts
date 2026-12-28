import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { h, nextTick, ref, type VNode } from 'vue'

import GhostDatePicker from './GhostDatePicker.vue'
import GhostDatePickerContent from './GhostDatePickerContent.vue'
import GhostDatePickerInput from './GhostDatePickerInput.vue'
import GhostHoverCard from './GhostHoverCard.vue'
import GhostHoverCardContent from './GhostHoverCardContent.vue'
import GhostHoverCardTrigger from './GhostHoverCardTrigger.vue'
import GhostPopover from './GhostPopover.vue'
import GhostPopoverContent from './GhostPopoverContent.vue'
import GhostPopoverTrigger from './GhostPopoverTrigger.vue'
import GhostTimePicker from './GhostTimePicker.vue'
import GhostTimePickerContent from './GhostTimePickerContent.vue'
import GhostTimePickerInput from './GhostTimePickerInput.vue'

const attached: ReturnType<typeof mount>[] = []

afterEach(() => {
  vi.restoreAllMocks()
  while (attached.length > 0) attached.pop()?.unmount()
  document.body.innerHTML = ''
})

/*
 * Geometry needs a browser (tests/e2e/popover-overflow.spec.ts). This covers
 * the public hooks, the Tab stop and focus on open.
 */
async function open(render: () => VNode): Promise<void> {
  attached.push(mount(render, { attachTo: document.body }))
  await flushPromises()
  await flushPromises()
}

/** jsdom has no layout: 5000px of content in a box of 200px. */
function makeLong(): void {
  const prototype = HTMLElement.prototype
  vi.spyOn(prototype, 'offsetHeight', 'get').mockReturnValue(5000)
  vi.spyOn(prototype, 'scrollHeight', 'get').mockReturnValue(5000)
  vi.spyOn(prototype, 'clientHeight', 'get').mockReturnValue(200)
}

function surface(): HTMLElement {
  const element = document.querySelector<HTMLElement>('[data-part="content"]')
  if (!element) throw new Error('The surface is not mounted')
  return element
}

const popover = (content: Record<string, unknown> = {}, isOpen = true) =>
  h(GhostPopover, { open: isOpen }, () => [
    h(GhostPopoverTrigger, null, () => 'Open'),
    h(GhostPopoverContent, content),
  ])
const hoverCard = (content: Record<string, unknown> = {}, isOpen = true) =>
  h(GhostHoverCard, { open: isOpen }, () => [
    h(GhostHoverCardTrigger, null, () => 'Open'),
    h(GhostHoverCardContent, content),
  ])

describe.each([
  ['GhostPopoverContent', '--ghost-popover-available-height', popover],
  ['GhostHoverCardContent', '--ghost-hover-card-available-height', hoverCard],
] as const)('%s', (_name, property, render) => {
  it('sets both hooks beside consumer styles and drops them on close', async () => {
    const isOpen = ref(true)
    await open(() => render({ style: { color: 'red' } }, isOpen.value))
    const element = surface()
    expect(element.style.getPropertyValue(property)).toMatch(/^\d+(\.\d+)?px$/)
    expect(element.dataset['overflow']).toBe('none')
    expect(element.getAttribute('tabindex')).toBe('-1')
    expect(element.style.color).toBe('red')

    isOpen.value = false
    await flushPromises()
    expect(element.isConnected).toBe(false)
    expect(element.style.getPropertyValue(property)).toBe('')
    expect(element.dataset['overflow']).toBeUndefined()
  })

  it('drops the hooks when the app unmounts it while open', async () => {
    await open(() => render())
    const element = surface()
    attached.pop()?.unmount()
    expect(element.style.getPropertyValue(property)).toBe('')
    expect(element.dataset['overflow']).toBeUndefined()
  })

  it('is a Tab stop only when its CSS lets it scroll', async () => {
    makeLong()
    await open(() => render())
    expect(surface().dataset['overflow']).toBe('vertical')
    expect(surface().getAttribute('tabindex')).toBe('-1')
    attached.pop()?.unmount()

    await open(() => render({ style: { overflowY: 'auto' } }))
    expect(surface().getAttribute('tabindex')).toBe('0')
  })

  it('keeps a tabindex of the app', async () => {
    makeLong()
    await open(() => render({ style: { overflowY: 'auto' }, tabindex: -1 }))
    expect(surface().getAttribute('tabindex')).toBe('-1')
  })
})

describe('focus on open in a popover that scrolls', () => {
  const scrolls = { style: { overflowY: 'auto' } } as const

  /** A click, because an initially open popover does not take focus. */
  async function openByClick(slot: () => VNode[]): Promise<void> {
    makeLong()
    await open(() =>
      h(GhostPopover, null, () => [
        h(GhostPopoverTrigger, null, () => 'Open'),
        h(GhostPopoverContent, scrolls, slot),
      ]),
    )
    document.querySelector('button')?.click()
    await flushPromises()
    await flushPromises()
    expect(surface().getAttribute('tabindex')).toBe('0')
  }

  it('goes to the first control', async () => {
    await openByClick(() => [h('p', 'Text'), h('button', { id: 'first' })])
    expect(document.activeElement?.id).toBe('first')
  })

  it('goes to [data-autofocus]', async () => {
    await openByClick(() => [
      h('button', { id: 'first' }),
      h('button', { id: 'main', 'data-autofocus': '' }),
    ])
    expect(document.activeElement?.id).toBe('main')
  })

  it('goes to the content when it has no controls', async () => {
    await openByClick(() => [h('p', 'Text')])
    expect(document.activeElement).toBe(surface())
  })
})

describe.each([
  [
    '--ghost-date-picker-available-height',
    () =>
      h(GhostDatePicker, { defaultOpen: true }, () => [
        h(GhostDatePickerInput),
        h(GhostDatePickerContent),
      ]),
  ],
  [
    '--ghost-time-picker-available-height',
    () =>
      h(GhostTimePicker, { defaultOpen: true }, () => [
        h(GhostTimePickerInput),
        h(GhostTimePickerContent),
      ]),
  ],
])('%s', (property, render) => {
  it('is set while the picker is open and gone after close', async () => {
    const isRendered = ref(true)
    await open(() => h('div', isRendered.value ? [render()] : []))
    const element = surface()
    expect(element.style.getPropertyValue(property)).toMatch(/^\d+(\.\d+)?px$/)
    expect(element.getAttribute('style')).not.toContain('--_ghost')

    isRendered.value = false
    await nextTick()
    expect(element.style.getPropertyValue(property)).toBe('')
  })
})
