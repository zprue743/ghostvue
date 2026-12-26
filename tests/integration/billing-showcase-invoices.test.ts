/** @vitest-environment node */

import { describe, expect, it } from 'vitest'

import {
  initialInvoices,
  invoiceActivity,
  showcaseToday,
  withPayment,
  withRefund,
  withReminder,
  type Invoice,
} from '../../apps/docs/showcases/billing-ops/invoices'

const sum = (values: readonly number[]) =>
  values.reduce((total, value) => total + value, 0)

function firstWithStatus(status: Invoice['status']): Invoice {
  const invoice = initialInvoices.find((entry) => entry.status === status)
  if (!invoice) throw new Error(`No ${status} invoice in the showcase data`)
  return invoice
}

describe('billing showcase invoices', () => {
  it.each(initialInvoices.map((invoice) => [invoice.id, invoice] as const))(
    '%s adds up from its lines to the table amount',
    (_, invoice) => {
      expect(invoice.lines.length).toBeGreaterThanOrEqual(2)
      expect(invoice.lines.length).toBeLessThanOrEqual(5)
      for (const line of invoice.lines) {
        expect(line.amountCents).toBeGreaterThan(0)
        if (line.quantity)
          expect(line.amountCents).toBe(
            line.quantity.count * line.quantity.unitCents,
          )
      }
      expect(sum(invoice.lines.map((line) => line.amountCents))).toBe(
        invoice.subtotalCents,
      )
      // The tax shown must be the rounded rate on the subtotal, not a plug.
      expect(invoice.taxCents).toBe(
        Math.round((invoice.subtotalCents * invoice.taxBasisPoints) / 10000),
      )
      expect(invoice.subtotalCents + invoice.taxCents).toBe(invoice.amountCents)
    },
  )

  it('dates every event on or before the showcase day, oldest first', () => {
    for (const invoice of initialInvoices) {
      const days = invoiceActivity(invoice).map((event) => event.on)
      expect(days).toEqual([...days].sort())
      expect(days.every((day) => day <= showcaseToday)).toBe(true)
    }
  })

  it('records what each status implies', () => {
    for (const invoice of initialInvoices) {
      const labels = invoiceActivity(invoice).map((event) => event.label)
      switch (invoice.status) {
        case 'Draft':
          expect(labels).toEqual(['Draft created'])
          break
        case 'Past due':
          expect(invoice.due <= showcaseToday).toBe(true)
          expect(labels).toContain('Payment past due')
          expect(invoice.paidOn).toBeUndefined()
          break
        case 'Paid':
          // Seeded payments land before the due date.
          expect(invoice.paidOn).toBeDefined()
          expect((invoice.paidOn ?? '') <= invoice.due).toBe(true)
          expect(labels).not.toContain('Payment past due')
          break
        case 'Refunded':
          expect(invoice.paidOn).toBeDefined()
          expect(invoice.refund).toBeDefined()
          expect((invoice.refund?.on ?? '') >= (invoice.paidOn ?? '')).toBe(
            true,
          )
          expect(labels.at(-1)).toBe(
            `Refunded: ${invoice.refund?.reason ?? ''}`,
          )
          break
      }
    }
  })

  it('adds demo actions to the timeline on the showcase day', () => {
    const pastDue = firstWithStatus('Past due')
    const settled = withPayment(withReminder(pastDue))
    expect(settled.status).toBe('Paid')
    expect(
      invoiceActivity(settled)
        .slice(-2)
        .map((event) => [event.on, event.label]),
    ).toEqual([
      [showcaseToday, 'Payment reminder sent'],
      [showcaseToday, 'Marked paid'],
    ])
    // A Past due invoice paid late keeps the day it became past due.
    expect(invoiceActivity(settled).map((event) => event.label)).toContain(
      'Payment past due',
    )

    const refunded = withRefund(settled, 'Duplicate payment')
    expect(refunded.status).toBe('Refunded')
    expect(invoiceActivity(refunded).at(-1)).toEqual({
      on: showcaseToday,
      label: 'Refunded: Duplicate payment',
    })

    const draft = firstWithStatus('Draft')
    expect(
      invoiceActivity(withPayment(draft)).map((event) => event.label),
    ).toEqual(['Draft created', 'Marked paid'])
  })
})
