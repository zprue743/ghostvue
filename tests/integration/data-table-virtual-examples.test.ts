import { afterEach, describe, expect, it } from 'vitest'

import VirtualAuditLog from '../../examples/data-table/virtual-audit-log.vue'
import VirtualLedger from '../../examples/data-table/virtual-ledger.vue'
import { expectSsrHydration } from '../support/ssr-hydration'

/*
 * Server rendering and hydration of the virtualized DataTable examples
 * (virtualization spec "SSR and hydration"): the server renders rows
 * [0, initialRowCount) plus one 'after' spacer holding the rest of the
 * height, with the final aria-rowcount and aria-rowindex values, and the
 * first client render matches it exactly.
 */

afterEach(() => {
  document.body.innerHTML = ''
})

function parse(html: string): HTMLElement {
  const container = document.createElement('div')
  container.innerHTML = html
  return container
}

function bodyRowIndices(root: ParentNode): string[] {
  return [...root.querySelectorAll('tbody tr[data-virtual-index]')].map(
    (row) => row.getAttribute('data-virtual-index') ?? '',
  )
}

describe('virtualized DataTable examples (SSR)', () => {
  it('server-renders the GhostDataTableTable audit log as a window and hydrates cleanly', async () => {
    await expectSsrHydration(VirtualAuditLog, {
      assertServerHtml: (html) => {
        const root = parse(html)
        const viewport = root.querySelector('[data-part="viewport"]')
        expect(viewport?.getAttribute('role')).toBe('region')
        expect(viewport?.getAttribute('tabindex')).toBe('0')
        expect(viewport?.getAttribute('aria-label')).toBe('Audit log')
        expect(root.querySelector('table')?.getAttribute('aria-rowcount')).toBe(
          '5001',
        )
        expect(
          root.querySelector('thead tr')?.getAttribute('aria-rowindex'),
        ).toBe('1')
        // initialRowCount (20) rows, positions after the header row.
        expect(bodyRowIndices(root)).toEqual(
          Array.from({ length: 20 }, (_, index) => String(index)),
        )
        expect(
          root
            .querySelector('tr[data-virtual-index="19"]')
            ?.getAttribute('aria-rowindex'),
        ).toBe('21')
        const spacers = root.querySelectorAll('tr[data-virtual-spacer]')
        expect(spacers).toHaveLength(1)
        expect(spacers[0]?.getAttribute('aria-hidden')).toBe('true')
        expect(spacers[0]?.getAttribute('style')).toContain(
          `block-size:${String((5000 - 20) * 36)}px`,
        )
        // The catcher is no stop before the client takes over.
        const catcher = root.querySelector('[data-part="focus-catcher"]')
        expect(catcher?.getAttribute('tabindex')).toBe('-1')
        expect(viewport?.lastElementChild).toBe(catcher)
      },
      assertHydrated: (container) => {
        expect(
          container.querySelector('table')?.getAttribute('aria-rowcount'),
        ).toBe('5001')
      },
    })
  })

  it('server-renders a manual composition from the viewport slot props', async () => {
    await expectSsrHydration(VirtualLedger, {
      assertServerHtml: (html) => {
        const root = parse(html)
        expect(root.querySelector('table')?.getAttribute('aria-rowcount')).toBe(
          '10001',
        )
        expect(bodyRowIndices(root)).toHaveLength(20)
        expect(
          root
            .querySelector('tr[data-virtual-index="0"]')
            ?.getAttribute('aria-rowindex'),
        ).toBe('2')
        // Content outside the viewport keeps the root's no-viewport values
        // on the server and updates after mount.
        expect(root.textContent).toContain('of 10,000')
      },
    })
  })
})
