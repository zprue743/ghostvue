import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { defineComponent, h, ref, shallowRef } from 'vue'

import { CalendarDate } from '../../packages/vue/src/calendar-public-date'
import type {
  GhostCalendarExposed,
  GhostCalendarPartExposed,
} from '../../packages/vue/src/ghost-calendar'
import {
  GhostCalendar,
  GhostCalendarCell,
  GhostCalendarGrid,
  GhostCalendarHeader,
  GhostCalendarHeading,
  GhostCalendarNextButton,
  GhostCalendarPrevButton,
} from '../../packages/themes/src/index'

describe('themed GhostCalendar', () => {
  it('exposes the grid element through the themed grid export', () => {
    const grid = shallowRef<GhostCalendarPartExposed | null>(null)
    const host = defineComponent({
      setup: () => () =>
        h(
          GhostCalendar,
          {
            defaultVisibleMonth: new CalendarDate(2024, 6, 1),
            today: new CalendarDate(2024, 6, 10),
          },
          {
            default: () => [
              h(GhostCalendarHeader, null, () => [
                h(GhostCalendarPrevButton),
                h(GhostCalendarHeading),
                h(GhostCalendarNextButton),
              ]),
              h(GhostCalendarGrid, { ref: grid }),
            ],
          },
        ),
    })
    const wrapper = mount(host)
    expect(grid.value?.element).toBe(wrapper.get('[data-part="grid"]').element)
    wrapper.unmount()
  })

  it('forwards exposed members through the other themed parts', () => {
    const refs: Record<string, GhostCalendarPartExposed | null> = {}
    const keep = (name: string) => (instance: unknown) => {
      refs[name] = instance as GhostCalendarPartExposed | null
    }
    const root = ref<GhostCalendarExposed | null>(null)
    const host = defineComponent({
      setup: () => () =>
        h(
          GhostCalendar,
          {
            ref: root,
            defaultVisibleMonth: new CalendarDate(2024, 6, 1),
            today: new CalendarDate(2024, 6, 10),
          },
          {
            default: () => [
              h(GhostCalendarHeader, { ref: keep('header') }, () => [
                h(GhostCalendarPrevButton, { ref: keep('prev') }),
                h(GhostCalendarHeading, { ref: keep('heading') }),
                h(GhostCalendarNextButton, { ref: keep('next') }),
              ]),
              h(GhostCalendarGrid),
            ],
          },
        ),
    })
    const wrapper = mount(host, { attachTo: document.body })

    expect(root.value?.element).toBe(wrapper.get('.ghost-themed-scope').element)
    expect(refs['header']?.element).toBe(
      wrapper.get('[data-part="header"]').element,
    )
    expect(refs['heading']?.element).toBe(
      wrapper.get('[data-part="heading"]').element,
    )
    const prev = wrapper.get('[data-part="prev"]').element
    const next = wrapper.get('[data-part="next"]').element
    expect(refs['prev']?.element).toBe(prev)
    expect(refs['next']?.element).toBe(next)

    refs['prev']?.focus()
    expect(document.activeElement).toBe(prev)
    refs['prev']?.blur()
    expect(document.activeElement).not.toBe(prev)
    refs['next']?.focus()
    expect(document.activeElement).toBe(next)
    refs['next']?.blur()
    expect(document.activeElement).not.toBe(next)
    wrapper.unmount()
  })

  it('forwards exposed members through the themed cell', () => {
    let cell: GhostCalendarPartExposed | null = null
    const date = new CalendarDate(2024, 6, 10)
    const host = defineComponent({
      setup: () => () =>
        h(
          GhostCalendar,
          { defaultVisibleMonth: date, today: date },
          {
            default: () =>
              h('div', { role: 'grid' }, [
                h('div', { role: 'row' }, [
                  h(GhostCalendarCell, {
                    date,
                    ref: (instance: unknown) => {
                      cell = instance as GhostCalendarPartExposed | null
                    },
                  }),
                ]),
              ]),
          },
        ),
    })
    const wrapper = mount(host, { attachTo: document.body })
    const element = wrapper.get('[data-ghost-calendar-date]').element
    expect(cell).not.toBeNull()
    expect((cell as GhostCalendarPartExposed | null)?.element).toBe(element)
    wrapper.unmount()
  })

  it('passes the text of a day to its name from the themed grid and cell', () => {
    const date = new CalendarDate(2024, 6, 10)
    const cellText = () => '10 Yoga'
    const host = defineComponent({
      setup: () => () =>
        h(
          GhostCalendar,
          { defaultVisibleMonth: date, today: date },
          {
            default: () => [
              h(GhostCalendarGrid, { cellText }),
              h('div', { role: 'grid' }, [
                h(GhostCalendarCell, { date, cellText }),
              ]),
            ],
          },
        ),
    })
    const wrapper = mount(host)
    const cells = wrapper.findAll('[data-ghost-calendar-date="2024-06-10"]')
    expect(cells.map((cell) => cell.attributes('aria-label'))).toEqual([
      'Monday, June 10, 2024, 10 Yoga',
      'Monday, June 10, 2024, 10 Yoga',
    ])
    wrapper.unmount()
  })

  it('forwards controlled-empty null and the select event', async () => {
    const onUpdate = vi.fn()
    const onSelect = vi.fn()
    const host = defineComponent({
      setup: () => () =>
        h(
          GhostCalendar,
          {
            modelValue: null,
            defaultValue: new CalendarDate(2024, 6, 5),
            defaultVisibleMonth: new CalendarDate(2024, 6, 1),
            'onUpdate:modelValue': onUpdate,
            onSelect,
          },
          { default: () => [h(GhostCalendarGrid)] },
        ),
    })
    const wrapper = mount(host)
    expect(wrapper.findAll('[aria-selected="true"]')).toHaveLength(0)

    await wrapper
      .get('[data-ghost-calendar-date="2024-06-18"]')
      .trigger('click')

    expect(onUpdate).toHaveBeenCalledOnce()
    expect(onSelect).toHaveBeenCalledOnce()
    expect(String(onSelect.mock.calls[0]?.[0])).toBe('2024-06-18')
    // Controlled empty: the ignored proposal leaves nothing selected.
    expect(wrapper.findAll('[aria-selected="true"]')).toHaveLength(0)
    wrapper.unmount()
  })

  it('scopes the recipe to a themed container that takes class and style', () => {
    const wrapper = mount(GhostCalendar, {
      props: { defaultVisibleMonth: new CalendarDate(2024, 6, 1) },
      attrs: { class: 'release', style: 'max-inline-size: 20rem' },
      slots: { default: () => [h(GhostCalendarGrid)] },
    })
    const scope = wrapper.get('.ghost-themed-scope')
    expect(scope.element.tagName).toBe('DIV')
    expect(scope.classes()).toContain('release')
    expect(scope.attributes('style')).toContain('max-inline-size: 20rem')
    // Grid-rendered parts sit inside the scope the recipe selectors require.
    expect(scope.find('.ghost-calendar-weekdays').exists()).toBe(true)
    expect(
      scope.findAll('.ghost-calendar-week > .ghost-calendar-cell'),
    ).not.toHaveLength(0)
    wrapper.unmount()
  })

  it('renders decorative chevrons with accessible names by default', () => {
    const wrapper = mount(GhostCalendar, {
      props: { defaultVisibleMonth: new CalendarDate(2024, 6, 1) },
      slots: {
        default: () => [
          h(GhostCalendarHeader, null, () => [
            h(GhostCalendarPrevButton),
            h(GhostCalendarHeading),
            h(GhostCalendarNextButton, null, () => 'Later'),
          ]),
        ],
      },
    })
    const prev = wrapper.get('[data-part="prev"]')
    expect(prev.attributes('aria-label')).toBe('Previous month')
    expect(prev.text()).toBe('')
    const icon = prev.get('[data-part="icon"]')
    expect(icon.attributes('aria-hidden')).toBe('true')
    // Consumer slot content replaces the default chevron.
    const next = wrapper.get('[data-part="next"]')
    expect(next.find('[data-part="icon"]').exists()).toBe(false)
    expect(next.text()).toBe('Later')
    expect(next.attributes('aria-label')).toBe('Next month')
    wrapper.unmount()
  })
})
