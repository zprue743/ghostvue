import type * as FloatingDom from '@floating-ui/dom'
import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { h, ref, type Component, type VNode } from 'vue'

import * as Ghost from './index'
import { useFloating } from './use-floating'

/*
 * What `flip` and `shift` of each content part pass on to Floating UI
 * (docs/standards/public-api.md#convention-popup-edge). Where a popup ends up
 * needs a browser: tests/e2e/popup-edge.spec.ts.
 */
const flip = vi.hoisted(() => vi.fn())
const shift = vi.hoisted(() => vi.fn())

vi.mock('@floating-ui/dom', async () => {
  const actual = await vi.importActual<typeof FloatingDom>('@floating-ui/dom')
  return {
    ...actual,
    flip: (options?: Parameters<typeof actual.flip>[0]) => {
      flip(options)
      return actual.flip(options)
    },
    shift: (options?: Parameters<typeof actual.shift>[0]) => {
      shift(options)
      return actual.shift(options)
    },
  }
})

afterEach(() => {
  flip.mockClear()
  shift.mockClear()
  document.body.innerHTML = ''
})

type Props = Record<string, unknown>

// ESLint does not see the types of .vue files behind the index.
const part = (name: keyof typeof Ghost) => Ghost[name] as Component
type Name = Parameters<typeof part>[0]

const inRoot =
  (root: Name, trigger: Name, content: Name, rootProps = {}) =>
  (props: Props): VNode =>
    h(part(root), { defaultOpen: true, ...rootProps }, () => [
      h(part(trigger)),
      h(part(content), props),
    ])

const popups: Record<string, (props: Props) => VNode> = {
  GhostSelectContent: inRoot(
    'GhostSelect',
    'GhostSelectTrigger',
    'GhostSelectContent',
  ),
  GhostComboboxContent: inRoot(
    'GhostCombobox',
    'GhostComboboxInput',
    'GhostComboboxContent',
  ),
  GhostTreeSelectContent: inRoot(
    'GhostTreeSelect',
    'GhostTreeSelectTrigger',
    'GhostTreeSelectContent',
    { items: [{ value: 'a', label: 'A' }] },
  ),
  GhostDropdownMenuContent: inRoot(
    'GhostDropdownMenu',
    'GhostDropdownMenuTrigger',
    'GhostDropdownMenuContent',
  ),
  GhostContextMenuContent: inRoot(
    'GhostContextMenu',
    'GhostContextMenuTrigger',
    'GhostContextMenuContent',
  ),
  GhostMenubarContent: (props) =>
    h(part('GhostMenubar'), null, () =>
      h(part('GhostMenubarMenu'), { value: 'file' }, () => [
        h(part('GhostMenubarTrigger')),
        h(part('GhostMenubarContent'), props),
      ]),
    ),
  GhostDatePickerContent: inRoot(
    'GhostDatePicker',
    'GhostDatePickerInput',
    'GhostDatePickerContent',
  ),
  GhostTimePickerContent: inRoot(
    'GhostTimePicker',
    'GhostTimePickerInput',
    'GhostTimePickerContent',
  ),
  GhostColorPickerContent: inRoot(
    'GhostColorPicker',
    'GhostColorPickerTrigger',
    'GhostColorPickerContent',
  ),
  GhostPopoverContent: inRoot(
    'GhostPopover',
    'GhostPopoverTrigger',
    'GhostPopoverContent',
  ),
  GhostHoverCardContent: inRoot(
    'GhostHoverCard',
    'GhostHoverCardTrigger',
    'GhostHoverCardContent',
  ),
  GhostTooltipContent: inRoot(
    'GhostTooltip',
    'GhostTooltipTrigger',
    'GhostTooltipContent',
  ),
}

async function open(render: () => VNode): Promise<void> {
  const wrapper = mount({ render }, { attachTo: document.body })
  await flushPromises()
  // A menubar has no open state of its own to start with.
  document
    .querySelector<HTMLElement>('[role="menubar"] [aria-expanded="false"]')
    ?.click()
  await flushPromises()
  expect(document.querySelector('[data-placement]')).not.toBeNull()
  wrapper.unmount()
}

describe.each(Object.entries(popups))('%s', (_name, render) => {
  it('passes false and an options object on unchanged', async () => {
    await open(() => render({ flip: false, shift: false }))
    expect(flip).not.toHaveBeenCalled()
    expect(shift).not.toHaveBeenCalled()

    const own = { flip: { crossAxis: false }, shift: { padding: 3 } }
    await open(() => render(own))
    expect(flip.mock.calls.at(-1)).toEqual([own.flip])
    expect(shift.mock.calls.at(-1)).toEqual([own.shift])
  })

  it('keeps 8px from the edge by default and with true', async () => {
    for (const props of [{}, { flip: true, shift: true }]) {
      flip.mockClear()
      shift.mockClear()
      await open(() => render(props))
      // Only on the side it opens on, so the other two never flip it.
      const options = flip.mock.calls.at(-1)?.[0] as (state: Props) => unknown
      expect(options({ placement: 'bottom-start' })).toEqual({
        padding: { top: 8, bottom: 8 },
      })
      expect(options({ placement: 'left' })).toEqual({
        padding: { left: 8, right: 8 },
      })
      // jsdom has no layout, so the room to share is 0px wide.
      expect(shift.mock.calls.at(-1)?.[0]).toMatchObject({
        crossAxis: false,
        padding: { left: 0, right: 0 },
      })
    }
  })
})

describe('useFloating', () => {
  it('adds no gap of its own', async () => {
    await open(() =>
      h({
        setup() {
          const anchor = ref<HTMLElement | null>(null)
          const floating = ref<HTMLElement | null>(null)
          useFloating(anchor, floating, { flip: true, shift: true })
          return () => [
            h('button', { ref: anchor }),
            h('div', { ref: floating }),
          ]
        },
      }),
    )
    expect(flip.mock.calls.at(-1)).toEqual([undefined])
    expect(shift.mock.calls.at(-1)).toEqual([undefined])
  })
})
