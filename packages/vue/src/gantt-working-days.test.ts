import { CalendarDate } from '@internationalized/date'
import { describe, expect, it } from 'vitest'

import { countWorkdays, finishAfter } from './gantt-working-days'

const june = (day: number) => new CalendarDate(2027, 6, day)
/** June 5 and 6, 2027 are a weekend. */
const isWeekend = (date: CalendarDate) =>
  [0, 6].includes(date.toDate('UTC').getUTCDay())

describe('finishAfter', () => {
  it.each([
    ['one day', june(3), 1, june(3)],
    ['over a weekend', june(3), 4, june(8)],
    ['from a day off', june(5), 2, june(8)],
  ])('counts working days: %s', (_, start, days, finish) => {
    expect(finishAfter(start, days, isWeekend).compare(finish)).toBe(0)
  })

  it('counts every day without days off', () => {
    expect(finishAfter(june(3), 4, undefined).compare(june(6))).toBe(0)
  })

  it('counts every day when there is no working day', () => {
    expect(finishAfter(june(3), 4, () => true).compare(june(6))).toBe(0)
  })
})

describe('countWorkdays', () => {
  it('counts from the first to the last day', () => {
    expect(countWorkdays(june(3), june(8), isWeekend)).toBe(4)
    expect(countWorkdays(june(5), june(6), isWeekend)).toBe(0)
    expect(countWorkdays(june(3), june(8), undefined)).toBe(6)
    expect(countWorkdays(june(8), june(3), undefined)).toBe(0)
  })
})
