import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { h, nextTick, ref } from 'vue'

import {
  CalendarDateTime,
  GhostDatePickerContent,
  GhostDatePickerInput,
  GhostDatePickerTrigger,
  GhostDateTimePicker,
  GhostDateTimePickerOccurrence,
  GhostField,
  GhostFieldControl,
  GhostFieldError,
  GhostFieldLabel,
  GhostTimePickerContent,
  GhostTimePickerInput,
  GhostTimePickerTrigger,
  parseDateTime,
  parseZonedDateTime,
  ZonedDateTime,
  type GhostDateTimePickerOccurrenceExposed,
} from '../../packages/themes/src/index'
import {
  CalendarDateTime as HeadlessCalendarDateTime,
  ZonedDateTime as HeadlessZonedDateTime,
} from '../../packages/vue/src/index'
import { expectSsrHydration } from '../support/ssr-hydration'

const secondHalfPastOne = parseZonedDateTime(
  '2027-11-07T01:30:00-06:00[America/Chicago]',
)

afterEach(() => {
  document.body.innerHTML = ''
})

function half(
  id: string,
  label: string,
  parts: (field: Record<string, unknown>) => unknown,
) {
  return h(GhostField, { id }, () => [
    h(GhostFieldLabel, null, () => label),
    h(GhostFieldControl, null, { default: parts }),
    h(GhostFieldError),
  ])
}

function picker(
  props: Record<string, unknown> = {},
  occurrence: Record<string, unknown> = {},
) {
  return h(GhostDateTimePicker, props, () => [
    half('date', 'Date', (field) => [
      h(GhostDatePickerInput, field),
      h(GhostDatePickerTrigger),
      h(GhostDatePickerContent, { portal: false }),
    ]),
    half('time', 'Time', (field) => [
      h(GhostTimePickerInput, field),
      h(GhostTimePickerTrigger),
      h(GhostTimePickerContent, { portal: false }),
    ]),
    h(GhostDateTimePickerOccurrence, occurrence),
  ])
}

describe('themed GhostDateTimePicker', () => {
  it('styles the choice with the radio group recipe and forwards its ref', async () => {
    const choice = ref<GhostDateTimePickerOccurrenceExposed | null>(null)
    const wrapper = mount(
      () =>
        picker(
          { timeZone: 'America/Chicago', defaultValue: secondHalfPastOne },
          { ref: choice, class: 'mine' },
        ),
      { attachTo: document.body },
    )
    await nextTick()
    const element = choice.value?.element
    expect(element?.classList).toContain('ghost-date-time-picker-occurrence')
    expect(element?.classList).toContain('mine')
    expect(element?.closest('.ghost-themed-scope')).not.toBeNull()
    expect(element?.querySelector('legend')?.textContent).toBe('Which 1:30 AM?')
    choice.value?.focus()
    expect(document.activeElement).toBe(
      element?.querySelectorAll('input[type="radio"]')[1],
    )
    wrapper.unmount()
  })

  it('shares the value classes with the headless package', () => {
    expect(CalendarDateTime).toBe(HeadlessCalendarDateTime)
    expect(ZonedDateTime).toBe(HeadlessZonedDateTime)
  })

  it('hydrates a local value without a mismatch', async () => {
    const { html } = await expectSsrHydration({
      render: () =>
        picker({ name: 'at', defaultValue: parseDateTime('2027-03-14T02:30') }),
    })
    expect(html).toContain('value="2027-03-14"')
    expect(html).toContain('value="2:30 AM"')
    expect(html).toContain('value="2027-03-14T02:30"')
  })

  it('hydrates the choice between two occurrences without a mismatch', async () => {
    const { html } = await expectSsrHydration({
      render: () =>
        picker({
          name: 'at',
          timeZone: 'America/Chicago',
          defaultValue: secondHalfPastOne,
        }),
    })
    expect(html).toContain('Second 1:30 AM (UTC-6)')
    expect(html).toContain('value="2027-11-07T01:30:00-06:00[America/Chicago]"')
  })
})
