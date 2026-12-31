import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { h, type Component, type SetupContext } from 'vue'

import * as Headless from '@ghostvue/vue'

import * as Themed from './components'

/*
 * The defaults in docs/standards/public-api.md#convention-popup-position, and
 * that an app's own values replace them. Each headless part is replaced by a
 * probe that records its props, so the parts mount without their root.
 */
const parts = {
  GhostSelectContent: 'bottom-start',
  GhostComboboxContent: 'bottom-start',
  GhostTreeSelectContent: 'bottom-start',
  GhostDropdownMenuContent: 'bottom-start',
  GhostMenubarContent: 'bottom-start',
  GhostDatePickerContent: 'bottom-start',
  GhostTimePickerContent: 'bottom-start',
  GhostColorPickerContent: 'bottom-start',
  GhostMentionContent: 'bottom-start',
  GhostPopoverContent: 'bottom',
  GhostHoverCardContent: 'bottom',
  GhostTooltipContent: 'top',
} as const

type Name = keyof typeof parts

const themed = Themed as unknown as Record<Name, Component>

let received: Record<string, unknown> = {}
for (const name of Object.keys(parts) as Name[]) {
  const definition = Headless[name] as {
    setup?: unknown
    render?: unknown
  }
  definition.setup = (
    props: Record<string, unknown>,
    { expose }: SetupContext,
  ) => {
    received = props
    expose({})
    return () => null
  }
  delete definition.render
}

function positionOf(name: Name, props: Record<string, unknown> = {}) {
  received = {}
  mount(() => h(themed[name], props)).unmount()
  const { offset, placement } = received
  return { offset, placement }
}

describe.each(Object.entries(parts) as [Name, string][])(
  '%s',
  (name, placement) => {
    const defaults = { offset: 6, placement }

    it('has the distance and the edge of its kind', () => {
      expect(positionOf(name)).toEqual(defaults)
      expect(
        positionOf(name, { offset: undefined, placement: undefined }),
      ).toEqual(defaults)
    })

    it('takes the values of the app instead', () => {
      expect(positionOf(name, { offset: 0 }).offset).toBe(0)
      expect(positionOf(name, { offset: false }).offset).toBe(false)
      expect(positionOf(name, { offset: { crossAxis: 3 } }).offset).toEqual({
        crossAxis: 3,
      })
      expect(positionOf(name, { placement: 'left-end' })).toEqual({
        offset: 6,
        placement: 'left-end',
      })
    })
  },
)
