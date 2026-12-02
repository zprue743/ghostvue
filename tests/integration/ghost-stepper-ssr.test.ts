import { defineComponent, h } from 'vue'
import { describe, expect, it } from 'vitest'

import GhostStepper from '../../packages/vue/src/GhostStepper.vue'
import type { GhostStepperStep } from '../../packages/vue/src/ghost-stepper'
import { expectSsrHydration } from '../support/ssr-hydration'

const steps: GhostStepperStep[] = [
  {
    value: 'dates',
    label: 'Dates',
    description: 'Check-in and check-out',
    completed: true,
  },
  { value: 'guests', label: 'Guests', completed: true, invalid: true },
  { value: 'room', label: 'Room', description: 'Pick a room' },
  { value: 'contact', label: 'Contact' },
  { value: 'review', label: 'Review' },
]

function fixture(props: Record<string, unknown>) {
  return defineComponent({
    setup: () => () => h(GhostStepper, { steps, ...props }),
  })
}

describe('GhostStepper SSR and hydration', () => {
  it('renders position text, aria-current, disabled and description ids on the server', async () => {
    await expectSsrHydration(fixture({ modelValue: 'room' }), {
      assertServerHtml(html) {
        expect(html).toContain('<nav')
        expect(html).toContain('Step 3 of 5, ')
        expect(html).toContain(', Has errors')
        expect(html.match(/aria-current="step"/g)).toHaveLength(1)
        // Room is current; Contact and Review are past the frontier.
        expect(html.match(/ disabled/g)).toHaveLength(2)
        const ids = [...html.matchAll(/ id="([^"]+)"/g)].map((m) => m[1])
        expect(ids).toHaveLength(2)
        for (const id of ids) {
          expect(html).toContain(`aria-describedby="${String(id)}"`)
        }
      },
      assertHydrated(container) {
        const current = container.querySelector('[aria-current="step"]')
        expect(current?.textContent).toBe('3Step 3 of 5, Room')
      },
    })
  })

  it('hydrates an uncontrolled stepper on its defaultValue', async () => {
    await expectSsrHydration(fixture({ defaultValue: 'guests' }), {
      assertServerHtml(html) {
        expect(html).toMatch(/aria-current="step"[^>]*>.*Step 2 of 5/)
      },
      assertHydrated(container) {
        const current = container.querySelector('[aria-current="step"]')
        expect(current?.textContent).toContain('Guests')
      },
    })
  })

  it('hydrates an uncontrolled stepper with no defaultValue on the first step', async () => {
    await expectSsrHydration(fixture({}), {
      assertHydrated(container) {
        const current = container.querySelector('[aria-current="step"]')
        expect(current?.textContent).toContain('Dates')
      },
    })
  })

  it('hydrates a status display with no ids or describedby', async () => {
    await expectSsrHydration(
      fixture({ modelValue: 'room', navigation: 'none' }),
      {
        assertServerHtml(html) {
          expect(html).not.toContain('<nav')
          expect(html).not.toContain('<button')
          expect(html).not.toContain('aria-describedby')
          expect(html).toMatch(/<ol [^>]*aria-label="Steps"/)
        },
      },
    )
  })
})
