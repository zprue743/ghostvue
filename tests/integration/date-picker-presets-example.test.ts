import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { nextTick } from 'vue'

import { CalendarDate } from '../../packages/themes/src/index'
import Presets from '../../examples/date-picker/presets.vue'

/*
 * date-picker/presets: the ranges are the application's own code, so their
 * ends are checked here, across a leap day, a year end and a quarter end.
 */

let wrapper: ReturnType<typeof mount> | undefined

afterEach(() => {
  wrapper?.unmount()
  document.body.innerHTML = ''
})

async function choose(today: CalendarDate, label: string): Promise<string> {
  wrapper = mount(Presets, { props: { today }, attachTo: document.body })
  await wrapper.get('[data-part="trigger"]').trigger('click')
  await nextTick()
  const button = [
    ...document.body.querySelectorAll<HTMLButtonElement>(
      '[role="dialog"] [aria-label="Quick ranges"] button',
    ),
  ].find((element) => element.textContent.trim() === label)
  button?.click()
  await nextTick()
  return wrapper.get('[role="status"]').text()
}

describe('date-picker/presets', () => {
  it.each([
    ['leap day', [2028, 3, 1], 'Today', '2028-03-01'],
    ['leap day', [2028, 3, 1], 'Last 7 days', '2028-02-24'],
    ['leap day', [2028, 3, 1], 'Last 30 days', '2028-02-01'],
    ['leap day', [2028, 3, 1], 'This quarter', '2028-01-01'],
    ['year end', [2027, 1, 3], 'Last 7 days', '2026-12-28'],
    ['year end', [2027, 1, 3], 'Last 30 days', '2026-12-05'],
    ['year end', [2027, 1, 3], 'This quarter', '2027-01-01'],
    ['quarter end', [2026, 9, 30], 'This quarter', '2026-07-01'],
    ['quarter start', [2026, 10, 1], 'This quarter', '2026-10-01'],
  ] as const)(
    '%s %j: %s starts on %s',
    async (_, [year, month, day], label, start) => {
      const today = new CalendarDate(year, month, day)
      expect(await choose(today, label)).toBe(
        `Showing ${start} to ${today.toString()}`,
      )
    },
  )

  it('clears both dates and moves focus to the first input', async () => {
    wrapper = mount(Presets, { attachTo: document.body })
    await wrapper.get('[aria-label="Clear dates"]').trigger('click')
    expect(wrapper.find('[aria-label="Clear dates"]').exists()).toBe(false)
    expect(document.activeElement).toBe(
      wrapper.get('[aria-label="First day"]').element,
    )
    expect(wrapper.get('[role="status"]').text()).toBe('Showing all dates')
  })
})
