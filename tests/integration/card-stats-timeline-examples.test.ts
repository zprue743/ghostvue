import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'

import CardStats from '../../examples/card/stats.vue'
import CardTimeline from '../../examples/card/timeline.vue'

const text = (value: string): string => value.replace(/\s+/g, ' ').trim()

describe('card/stats example', () => {
  it('says each trend in words and hides the arrow', () => {
    const wrapper = mount(CardStats)
    const name = wrapper.get('ul').attributes('aria-labelledby')
    expect(wrapper.get(`#${String(name)}`).text()).toBe(
      'checkout-api in November',
    )
    const items = wrapper.findAll('li')
    expect(items).toHaveLength(4)
    for (const item of items) {
      expect(text(item.get('.stats__trend').text())).toMatch(
        /^(Up .+ from|Down .+ from|Same as) October$/,
      )
      const icon = item.get('.stats__trend svg')
      expect(icon.attributes('aria-hidden')).toBe('true')
    }
  })
})

describe('card/timeline example', () => {
  it('is an ordered list from the oldest event to the newest', () => {
    const wrapper = mount(CardTimeline)
    const list = wrapper.get('ol')
    const name = list.attributes('aria-labelledby')
    expect(wrapper.get(`#${String(name)}`).text()).toBe('Deployment 214')
    const times = list
      .findAll('time')
      .map((time) => Date.parse(time.attributes('datetime') ?? ''))
    expect(times).toHaveLength(4)
    expect(times).toEqual([...times].sort((a, b) => a - b))
  })

  it('says what kind of event each one is, and the date that it stands for', () => {
    for (const event of mount(CardTimeline).findAll('li')) {
      const kind = event.attributes('data-kind') ?? ''
      expect(['Passed', 'Failed', 'Note']).toContain(kind)
      expect(text(event.get('.history__meta').text())).toMatch(
        new RegExp(`^${kind} · Nov \\d, \\d\\d:\\d\\d UTC$`),
      )
      const time = event.get('time')
      const written = Date.parse(
        `2026 ${time.text().replace(',', '')}`.replace(
          /^(\d+) (\w+ \d+) /,
          '$2 $1 ',
        ),
      )
      expect(written).toBe(Date.parse(time.attributes('datetime') ?? ''))
      expect(event.get('svg').attributes('aria-hidden')).toBe('true')
    }
  })
})
