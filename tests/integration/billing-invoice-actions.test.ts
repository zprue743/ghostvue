/** @vitest-environment node */

import { describe, expect, it, vi } from 'vitest'
import { ref, shallowRef } from 'vue'

import {
  invoiceActionIds,
  useInvoiceActions,
  type BillingRole,
} from '../../apps/docs/showcases/billing-ops/invoice-actions'
import {
  initialInvoices,
  withPayment,
  type InvoiceStatus,
} from '../../apps/docs/showcases/billing-ops/invoices'

function idWithStatus(status: InvoiceStatus): string {
  const invoice = initialInvoices.find((entry) => entry.status === status)
  if (!invoice) throw new Error(`No ${status} invoice in the showcase data`)
  return invoice.id
}

function setup() {
  const role = ref<BillingRole>('manager')
  const invoices = shallowRef(initialInvoices)
  const handlers = {
    remind: vi.fn(),
    markPaid: vi.fn(),
    download: vi.fn(),
    refund: vi.fn(),
  }
  const onRefused = vi.fn()
  const actions = useInvoiceActions({ role, invoices, handlers, onRefused })
  return { role, invoices, handlers, onRefused, actions }
}

describe('billing invoice actions', () => {
  it.each([
    ['Draft', ['markPaid', 'download']],
    ['Past due', ['remind', 'markPaid', 'download']],
    ['Paid', ['download', 'refund']],
    ['Refunded', ['download']],
  ] as const)('shows what a %s invoice allows', (status, expected) => {
    const { actions, role } = setup()
    const ids = [idWithStatus(status)]
    const pick = (key: 'visible' | 'enabled') =>
      invoiceActionIds.filter((id) => actions.state(id, ids)[key])
    expect(pick('visible')).toEqual(expected)
    expect(pick('enabled')).toEqual(expected)
    // A viewer sees the same actions, but only reading ones stay on.
    role.value = 'viewer'
    expect(pick('visible')).toEqual(expected)
    expect(pick('enabled')).toEqual(['download'])
  })

  it('runs a bulk action on the matching invoices only, and never a bulk refund', () => {
    const { actions, handlers } = setup()
    const draft = idWithStatus('Draft')
    const paid = idWithStatus('Paid')
    expect(actions.run('markPaid', [paid, draft])).toBe(true)
    expect(handlers.markPaid).toHaveBeenCalledExactlyOnceWith([
      expect.objectContaining({ id: draft }),
    ])
    expect(actions.state('refund', [paid, draft]).visible).toBe(false)
    expect(actions.run('refund', [paid, draft])).toBe(false)
    expect(handlers.refund).not.toHaveBeenCalled()
  })

  it('refuses every managing action once the role is revoked, whatever was rendered', () => {
    const { actions, role, handlers, onRefused } = setup()
    const pastDue = [idWithStatus('Past due')]
    const paid = [idWithStatus('Paid')]
    expect(actions.state('markPaid', pastDue).enabled).toBe(true)
    role.value = 'viewer'
    expect(actions.run('remind', pastDue)).toBe(false)
    expect(actions.run('markPaid', pastDue)).toBe(false)
    expect(actions.run('refund', paid)).toBe(false)
    const effect = vi.fn()
    expect(actions.perform('refund', paid, effect)).toBe(false)
    for (const call of [
      handlers.remind,
      handlers.markPaid,
      handlers.refund,
      effect,
    ])
      expect(call).not.toHaveBeenCalled()
    expect(onRefused.mock.calls.map(([reason]) => String(reason))).toEqual(
      Array.from({ length: 4 }, () => 'permission'),
    )
    expect(actions.run('download', paid)).toBe(true)
  })

  it('refuses an action when the invoice changed or left after rendering', () => {
    const { actions, invoices, handlers, onRefused } = setup()
    const draft = idWithStatus('Draft')
    expect(actions.state('markPaid', [draft]).enabled).toBe(true)
    invoices.value = invoices.value.map((invoice) =>
      invoice.id === draft ? withPayment(invoice) : invoice,
    )
    expect(actions.run('markPaid', [draft])).toBe(false)
    expect(actions.run('download', ['INV-0'])).toBe(false)
    expect(handlers.markPaid).not.toHaveBeenCalled()
    expect(handlers.download).not.toHaveBeenCalled()
    expect(onRefused).toHaveBeenLastCalledWith('status', 'download')
  })
})
