import { toValue, type MaybeRefOrGetter } from 'vue'

import type { Invoice } from './invoices'

/*
 * One definition for everything a person can do to an invoice. The action row,
 * the row menu, the command palette and the invoice drawer all read their
 * labels and their visible and enabled state from here, and all of them run an
 * action through the same check. This belongs to the billing screen: it is
 * plain data and one composable, not a registry other screens add to.
 */

/** What the signed-in person may do. A real app reads this from its session. */
export type BillingRole = 'manager' | 'viewer'

export type InvoiceActionId = 'remind' | 'markPaid' | 'download' | 'refund'

interface InvoiceActionDefinition {
  label: string
  /** `manage` actions change the invoice, so a viewer cannot run them. */
  permission: 'view' | 'manage'
  /** `one` leaves the action out while several invoices are selected. */
  targets: 'one' | 'many'
  /** Whether the invoice's current status allows the action. */
  appliesTo: (invoice: Invoice) => boolean
}

export const invoiceActions: Readonly<
  Record<InvoiceActionId, InvoiceActionDefinition>
> = {
  remind: {
    label: 'Send reminder',
    permission: 'manage',
    targets: 'many',
    appliesTo: (invoice) => invoice.status === 'Past due',
  },
  markPaid: {
    label: 'Mark paid',
    permission: 'manage',
    targets: 'many',
    appliesTo: (invoice) =>
      invoice.status === 'Draft' || invoice.status === 'Past due',
  },
  download: {
    label: 'Download PDF',
    permission: 'view',
    targets: 'many',
    appliesTo: () => true,
  },
  // The ellipsis says a confirmation follows.
  refund: {
    label: 'Refund…',
    permission: 'manage',
    targets: 'one',
    appliesTo: (invoice) => invoice.status === 'Paid',
  },
}

/** Menu and palette order. */
export const invoiceActionIds: readonly InvoiceActionId[] = [
  'remind',
  'markPaid',
  'download',
  'refund',
]

export interface InvoiceActionState {
  id: InvoiceActionId
  label: string
  /** At least one target's status allows the action. */
  visible: boolean
  /** Visible, and the role allows it. */
  enabled: boolean
}

/** Why an action did not run: the role, or the invoices' current status. */
export type InvoiceActionRefusal = 'permission' | 'status'

export interface UseInvoiceActionsOptions {
  invoices: MaybeRefOrGetter<readonly Invoice[]>
  role: MaybeRefOrGetter<BillingRole>
  /** Runs with the current records the action applies to, never an empty list. */
  handlers: Record<InvoiceActionId, (invoices: readonly Invoice[]) => void>
  onRefused?: (reason: InvoiceActionRefusal, id: InvoiceActionId) => void
}

export interface UseInvoiceActionsReturn {
  /** State for rendering. Reactive when read in a template or a computed. */
  state: (
    id: InvoiceActionId,
    invoiceIds: readonly string[],
  ) => InvoiceActionState
  /** Runs the action's handler if it is still allowed. Returns whether it ran. */
  run: (id: InvoiceActionId, invoiceIds: readonly string[]) => boolean
  /**
   * Same check, different effect: for the last step of an action that confirms
   * first, because the role or the invoice can change while a dialog is open.
   */
  perform: (
    id: InvoiceActionId,
    invoiceIds: readonly string[],
    effect: (invoices: readonly Invoice[]) => void,
  ) => boolean
}

export function useInvoiceActions(
  options: UseInvoiceActionsOptions,
): UseInvoiceActionsReturn {
  function resolve(
    id: InvoiceActionId,
    invoiceIds: readonly string[],
  ): { invoices: readonly Invoice[]; permitted: boolean } {
    const action = invoiceActions[id]
    const wanted = new Set(invoiceIds)
    const invoices =
      action.targets === 'one' && wanted.size !== 1
        ? []
        : toValue(options.invoices).filter(
            (invoice) => wanted.has(invoice.id) && action.appliesTo(invoice),
          )
    const permitted =
      action.permission === 'view' || toValue(options.role) === 'manager'
    return { invoices, permitted }
  }

  function state(
    id: InvoiceActionId,
    invoiceIds: readonly string[],
  ): InvoiceActionState {
    const { invoices, permitted } = resolve(id, invoiceIds)
    const visible = invoices.length > 0
    return {
      id,
      label: invoiceActions[id].label,
      visible,
      enabled: visible && permitted,
    }
  }

  /*
   * Reads the role and the records again instead of trusting what a surface
   * rendered. A menu or palette can stay open while either one changes, and a
   * press can land before Vue has updated the item to disabled.
   */
  function perform(
    id: InvoiceActionId,
    invoiceIds: readonly string[],
    effect: (invoices: readonly Invoice[]) => void,
  ): boolean {
    const { invoices, permitted } = resolve(id, invoiceIds)
    if (!permitted || !invoices.length) {
      options.onRefused?.(permitted ? 'status' : 'permission', id)
      return false
    }
    effect(invoices)
    return true
  }

  return {
    state,
    run: (id, invoiceIds) => perform(id, invoiceIds, options.handlers[id]),
    perform,
  }
}
