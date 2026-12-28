import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { h, nextTick } from 'vue'

import GhostQueryBuilder from './GhostQueryBuilder.vue'
import type { GhostQueryItemActionsSlotProps } from './ghost-query-builder'
import { defineQueryFields } from '@ghostvue/core/query'

/*
 * The `item-actions` slot of GhostQueryBuilder
 * (docs/components/query-builder-spec.md §Duplicate and move amendment).
 * Focus with real key presses, and with a menu, is covered in the browser by
 * tests/e2e/query-builder-item-actions.spec.ts.
 */

const fields = defineQueryFields([
  {
    id: 'priority',
    label: 'Priority',
    type: 'choice',
    options: [
      { value: 'high', label: 'High' },
      { value: 'low', label: 'Low' },
    ],
  },
  { id: 'title', label: 'Title', type: 'text' },
] as const)

const rule = (id: string, field: string, operator: string, value: string) => ({
  kind: 'rule',
  id,
  field,
  operator,
  value,
})

const SAVED = {
  version: 1,
  root: {
    kind: 'group',
    id: 'root',
    combinator: 'and',
    not: false,
    children: [
      rule('p', 'priority', 'is', 'high'),
      {
        kind: 'group',
        id: 'g',
        combinator: 'or',
        not: false,
        children: [
          rule('t', 'title', 'contains', 'crash'),
          rule('u', 'title', 'contains', 'sync'),
        ],
      },
    ],
  },
}

let unmount: (() => void) | undefined
afterEach(() => {
  unmount?.()
  vi.restoreAllMocks()
})

function mountBuilder(props: Record<string, unknown> = {}, withSlot = true) {
  const slots = new Map<string, GhostQueryItemActionsSlotProps>()
  const wrapper = mount(GhostQueryBuilder, {
    attachTo: document.body,
    attrs: { 'aria-label': 'Filter' },
    props: { fields, defaultExpression: SAVED, applyDefault: true, ...props },
    slots: withSlot
      ? {
          'item-actions': (slot: GhostQueryItemActionsSlotProps) => {
            slots.set(slot.id, slot)
            const button = (
              label: string,
              onClick: () => void,
              disabled = false,
            ) =>
              h(
                'button',
                {
                  type: 'button',
                  'aria-label': `${label} ${slot.name}`,
                  disabled: slot.disabled || disabled,
                  onClick,
                },
                label,
              )
            return [
              button('Duplicate', () => {
                slot.duplicate()
              }),
              button(
                'Up',
                () => {
                  slot.move(-1)
                },
                !slot.canMoveUp,
              ),
              button(
                'Down',
                () => {
                  slot.move(1)
                },
                !slot.canMoveDown,
              ),
            ]
          },
        }
      : {},
  })
  unmount = () => {
    wrapper.unmount()
  }
  const slot = (id: string): GhostQueryItemActionsSlotProps => {
    const found = slots.get(id)
    if (!found) throw new Error(`no item actions for ${id}`)
    return found
  }
  const press = async (label: string) => {
    const element = wrapper.get(`button[aria-label="${label}"]`)
      .element as HTMLButtonElement
    element.focus()
    element.click()
    await nextTick()
    await nextTick()
  }
  const status = () => wrapper.get('[data-part="status"]').text()
  return { wrapper, slot, press, status }
}

describe('GhostQueryBuilder item-actions slot', () => {
  it('describes each condition and nested group', () => {
    const { wrapper, slot } = mountBuilder()
    expect(slot('p')).toMatchObject({
      kind: 'rule',
      name: 'Condition 1',
      summary: 'Priority is High',
      disabled: false,
      canMoveUp: false,
      canMoveDown: true,
      groups: [{ id: 'g', name: 'Group 2: Any condition (OR)' }],
    })
    expect(slot('g')).toMatchObject({
      kind: 'group',
      name: 'Group 2',
      summary: 'Any condition (OR)',
      canMoveUp: true,
      canMoveDown: false,
      groups: [],
    })
    expect(slot('u')).toMatchObject({
      canMoveUp: true,
      canMoveDown: false,
      groups: [{ id: 'root', name: 'Top level' }],
    })
    // Every item but the root, each directly before its Remove button.
    const parts = wrapper.findAll('[data-part="item-actions"]')
    expect(parts).toHaveLength(4)
    for (const part of parts) {
      expect(part.element.nextElementSibling?.getAttribute('data-part')).toBe(
        'remove',
      )
    }
  })

  it('renders nothing without the slot or while read-only', () => {
    expect(
      mountBuilder({}, false)
        .wrapper.find('[data-part="item-actions"]')
        .exists(),
    ).toBe(false)
    unmount?.()
    const { wrapper } = mountBuilder({ readonly: true })
    expect(wrapper.find('[data-part="item-actions"]').exists()).toBe(false)
  })

  it('is disabled, and does nothing, while the builder is', async () => {
    const { wrapper, slot, status } = mountBuilder({ disabled: true })
    const before = wrapper.findAll('[data-part="rule"]').length
    expect(slot('p').disabled).toBe(true)
    slot('p').duplicate()
    slot('p').move(1)
    slot('p').moveTo('g')
    await nextTick()
    expect(wrapper.findAll('[data-part="rule"]')).toHaveLength(before)
    expect(status()).toBe('')
  })

  it('duplicates into the draft only, focuses the copy and announces it', async () => {
    const { wrapper, press, status } = mountBuilder()
    await press('Duplicate Group 2')
    expect(wrapper.findAll('[data-part="rule"]')).toHaveLength(5)
    expect(status()).toBe('Group duplicated.')
    const copy = wrapper
      .findAll('[data-part="group"][data-depth="2"]')
      .at(-1)?.element
    expect(copy?.contains(document.activeElement)).toBe(true)
    expect(document.activeElement?.id).toMatch(/-field$/)
    expect(wrapper.vm).toMatchObject({ dirty: true, revision: 1 })
    expect(wrapper.emitted('apply')).toBeUndefined()
  })

  it('keeps focus on the used button while it can, then on the next control', async () => {
    const { press, status } = mountBuilder()
    await press('Down Condition 1')
    expect(status()).toBe('Condition moved to position 2 in Top level.')
    // Down is disabled in the last place, so focus goes to the first control.
    expect(document.activeElement?.getAttribute('aria-label')).toBe(
      'Duplicate Condition 2',
    )
    await press('Up Group 1')
    // Disabled buttons ignore the click, so nothing is announced.
    expect(status()).toBe('Condition moved to position 2 in Top level.')
  })

  it('moves to another group and names it with the numbers after the move', async () => {
    const { wrapper, slot, status } = mountBuilder()
    slot('p').moveTo('g')
    await nextTick()
    await nextTick()
    // The group moved up to place 1 when the condition left.
    expect(status()).toBe(
      'Condition moved to position 3 in Group 1: Any condition (OR).',
    )
    const moved = wrapper.findAll('[data-part="rule"]').at(-1)?.element
    expect(moved?.contains(document.activeElement)).toBe(true)
    expect(slot('p')).toMatchObject({ name: 'Condition 3', canMoveUp: true })
  })

  it('focuses Remove when the slot has nothing to focus', async () => {
    let actions: GhostQueryItemActionsSlotProps | undefined
    const wrapper = mount(GhostQueryBuilder, {
      attachTo: document.body,
      attrs: { 'aria-label': 'Filter' },
      props: { fields, defaultExpression: SAVED },
      slots: {
        'item-actions': (slot: GhostQueryItemActionsSlotProps) => {
          if (slot.id === 'p') actions = slot
          return 'Drag'
        },
      },
    })
    unmount = () => {
      wrapper.unmount()
    }
    actions?.move(1)
    await nextTick()
    await nextTick()
    expect(document.activeElement?.getAttribute('aria-label')).toBe(
      'Remove condition 2: Priority is High',
    )
  })

  it('takes the three new messages from the app', async () => {
    const { slot, status } = mountBuilder({
      messages: {
        rootName: 'Whole filter',
        announceDuplicated: (kind: string) => `Copied ${kind}`,
        announceMoved: (kind: string, position: number, group: string) =>
          `${kind} at ${String(position)}, ${group}`,
      },
    })
    expect(slot('t').groups).toEqual([{ id: 'root', name: 'Whole filter' }])
    slot('t').duplicate()
    await nextTick()
    expect(status()).toBe('Copied rule')
    slot('t').moveTo('root')
    await nextTick()
    expect(status()).toBe('rule at 3, Whole filter')
  })
})
