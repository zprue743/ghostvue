export type InvoiceStatus = 'Paid' | 'Past due' | 'Draft' | 'Refunded'

/** One billed line. Seat and environment lines carry a quantity and unit price. */
export interface InvoiceLine {
  description: string
  quantity?: { count: number; unit: string; unitCents: number }
  amountCents: number
}

/**
 * How a customer pays. Card customers are charged when the invoice is sent,
 * bank debits settle a few days later, and bank transfers arrive whenever the
 * customer's finance team pays them.
 */
export type PaymentMethod =
  | { kind: 'card'; brand: string; last4: string }
  | { kind: 'debit'; last4: string }
  | { kind: 'transfer' }

export interface InvoiceRefund {
  on: string
  reason: string
}

export interface Invoice {
  id: string
  customer: string
  email: string
  /** The person at the customer who receives and pays invoices. */
  contact: string
  issued: string
  /** Two weeks after `issued`. An unpaid invoice is past due after this day. */
  due: string
  amountCents: number
  status: InvoiceStatus
  lines: readonly InvoiceLine[]
  subtotalCents: number
  /** Sales tax rate in basis points; 0 means the customer is tax exempt. */
  taxBasisPoints: number
  taxCents: number
  payment: PaymentMethod
  /** Unset while the invoice is a Draft. */
  sentOn?: string
  viewedOn?: string
  paidOn?: string
  /** True when someone recorded the payment by hand in this demo. */
  markedPaid?: boolean
  reminders: readonly string[]
  refund?: InvoiceRefund
}

/**
 * Badge tone for each status. Every status gets its own tone so the column
 * stays readable in Mono, where accent is close to neutral grey. A refund is
 * money going back out, so it takes the cautionary tone rather than reading as
 * settled.
 */
export const invoiceStatusTones = {
  Paid: 'success',
  'Past due': 'danger',
  Draft: 'neutral',
  Refunded: 'warning',
} as const satisfies Record<InvoiceStatus, string>

export const invoiceStatuses = ['All', 'Paid', 'Past due', 'Draft'] as const

/**
 * The showcase calendar treats this day as today. Nothing in the data happens
 * after it, and actions taken in the demo are dated on it.
 */
export const showcaseToday = '2026-11-18'

/** Adds whole days to an ISO date, in UTC so no time zone shifts the day. */
export function addDays(iso: string, days: number): string {
  const date = new Date(`${iso}T00:00:00Z`)
  date.setUTCDate(date.getUTCDate() + days)
  return date.toISOString().slice(0, 10)
}

function earliest(a: string, b: string): string {
  return a < b ? a : b
}

interface LineSpec {
  description: string
  count: number
  unit: string
  unitCents: number
}

interface CustomerProfile {
  name: string
  email: string
  contact: string
  payment: PaymentMethod
  /** Days from sending to payment. Cards are charged the same day. */
  paysAfterDays: number
  taxBasisPoints: number
  /** Fixed lines, billed the same every month. */
  fixed: readonly LineSpec[]
  /** The metered line, which takes whatever the subtotal leaves over. */
  usage: string
}

const plan = {
  starter: (count: number): LineSpec => ({
    description: 'Starter plan',
    count,
    unit: 'seats',
    unitCents: 4500,
  }),
  team: (count: number): LineSpec => ({
    description: 'Team plan',
    count,
    unit: 'seats',
    unitCents: 9000,
  }),
  growth: (count: number): LineSpec => ({
    description: 'Growth plan',
    count,
    unit: 'seats',
    unitCents: 11000,
  }),
  enterprise: (): LineSpec => ({
    description: 'Enterprise plan',
    count: 1,
    unit: 'workspace',
    unitCents: 900000,
  }),
}

const addOn = {
  support: {
    description: 'Priority support',
    count: 1,
    unit: 'month',
    unitCents: 25000,
  },
  retention: {
    description: 'Log retention, 90 days',
    count: 1,
    unit: 'month',
    unitCents: 12000,
  },
  previews: (count: number): LineSpec => ({
    description: 'Preview environments',
    count,
    unit: 'environments',
    unitCents: 4000,
  }),
  region: (name: string, unitCents: number): LineSpec => ({
    description: `Dedicated region, ${name}`,
    count: 1,
    unit: 'month',
    unitCents,
  }),
  auditExport: {
    description: 'Audit log export',
    count: 1,
    unit: 'month',
    unitCents: 40000,
  },
  premiumSupport: {
    description: 'Premium support',
    count: 1,
    unit: 'month',
    unitCents: 150000,
  },
} as const

/**
 * Customers by key, with each billing contact. The first ten come from the
 * demo world (docs/contributing/demo-world.md); the last four widen the range
 * of name lengths so the Customer column shows very short and very long names.
 * Each customer has a plan, a payment method and a tax rate that stay the same
 * every month, so the inspector reads like one account's history.
 */
const customers = {
  northstar: {
    name: 'Northstar Studio',
    email: 'billing@northstar.example',
    contact: 'Maya Okafor',
    payment: { kind: 'card', brand: 'Visa', last4: '4242' },
    paysAfterDays: 0,
    taxBasisPoints: 825,
    fixed: [plan.team(18), addOn.support],
    usage: 'Build minutes',
  },
  fieldwork: {
    name: 'Fieldwork Labs',
    email: 'billing@fieldwork.example',
    contact: 'Daniel Reyes',
    payment: { kind: 'transfer' },
    paysAfterDays: 8,
    taxBasisPoints: 0,
    fixed: [plan.growth(25), addOn.previews(10)],
    usage: 'API requests',
  },
  canopy: {
    name: 'Canopy Digital',
    email: 'accounts@canopy.example',
    contact: 'Priya Natarajan',
    payment: { kind: 'card', brand: 'Mastercard', last4: '5100' },
    paysAfterDays: 0,
    taxBasisPoints: 600,
    fixed: [plan.team(12)],
    usage: 'Bandwidth',
  },
  harbor: {
    name: 'Harbor & Co.',
    email: 'billing@harbor.example',
    contact: 'Tom Whitfield',
    payment: { kind: 'transfer' },
    paysAfterDays: 11,
    taxBasisPoints: 0,
    fixed: [plan.team(9)],
    usage: 'Build minutes',
  },
  summit: {
    name: 'Summit Supply',
    email: 'accounts@summit.example',
    contact: 'Elena Petrova',
    payment: { kind: 'debit', last4: '6021' },
    paysAfterDays: 3,
    taxBasisPoints: 725,
    fixed: [plan.growth(14), addOn.support],
    usage: 'API requests',
  },
  lumen: {
    name: 'Lumen Works',
    email: 'accounts@lumen.example',
    contact: 'Sam Lindqvist',
    payment: { kind: 'card', brand: 'Amex', last4: '1005' },
    paysAfterDays: 0,
    taxBasisPoints: 0,
    fixed: [plan.starter(8)],
    usage: 'API requests',
  },
  juniper: {
    name: 'Juniper Systems',
    email: 'billing@juniper.example',
    contact: 'Grace Liu',
    payment: { kind: 'debit', last4: '3318' },
    paysAfterDays: 3,
    taxBasisPoints: 850,
    fixed: [
      plan.growth(22),
      addOn.support,
      addOn.previews(15),
      addOn.retention,
    ],
    usage: 'Build minutes',
  },
  meridian: {
    name: 'Meridian Design',
    email: 'accounts@meridian.example',
    contact: 'Omar Haddad',
    payment: { kind: 'transfer' },
    paysAfterDays: 9,
    taxBasisPoints: 0,
    fixed: [plan.team(16), addOn.previews(5)],
    usage: 'Bandwidth',
  },
  arcade: {
    name: 'Arcade Creative',
    email: 'billing@arcade.example',
    contact: 'Jules Moreau',
    payment: { kind: 'transfer' },
    paysAfterDays: 6,
    taxBasisPoints: 600,
    fixed: [plan.team(6)],
    usage: 'Bandwidth',
  },
  atlas: {
    name: 'Atlas Research',
    email: 'accounts@atlas.example',
    contact: 'Hannah Becker',
    payment: { kind: 'transfer' },
    paysAfterDays: 10,
    taxBasisPoints: 0,
    fixed: [plan.growth(18), addOn.retention],
    usage: 'API requests',
  },
  brightwater: {
    name: 'Brightwater Analytics Cooperative',
    email: 'billing@brightwater.example',
    contact: 'Kwame Mensah',
    payment: { kind: 'transfer' },
    paysAfterDays: 12,
    taxBasisPoints: 0,
    fixed: [
      plan.enterprise(),
      addOn.region('eu-west', 250000),
      addOn.premiumSupport,
      addOn.auditExport,
    ],
    usage: 'Bandwidth',
  },
  saltmarsh: {
    name: 'Saltmarsh Field Instruments International',
    email: 'accounts@saltmarsh.example',
    contact: 'Isabel Ortega',
    payment: { kind: 'debit', last4: '7742' },
    paysAfterDays: 3,
    taxBasisPoints: 0,
    fixed: [plan.enterprise(), addOn.region('ap-southeast', 180000)],
    usage: 'Bandwidth',
  },
  fenlark: {
    name: 'Fenlark',
    email: 'billing@fenlark.example',
    contact: 'Ari Cohen',
    payment: { kind: 'card', brand: 'Visa', last4: '0077' },
    paysAfterDays: 0,
    taxBasisPoints: 825,
    fixed: [plan.starter(6), addOn.retention],
    usage: 'Build minutes',
  },
  oriel: {
    name: 'Oriel',
    email: 'accounts@oriel.example',
    contact: 'Noor Rahman',
    payment: { kind: 'card', brand: 'Mastercard', last4: '8890' },
    paysAfterDays: 0,
    taxBasisPoints: 0,
    fixed: [plan.starter(5)],
    usage: 'API requests',
  },
} as const satisfies Record<string, CustomerProfile>

type CustomerKey = keyof typeof customers

/** Why each seeded refund was given, shown in the inspector's activity. */
const refundReasons: Readonly<Record<string, string>> = {
  'INV-1030': 'Billed twice for the October region fee',
  'INV-1024': 'Seats removed before the billing date',
  'INV-1022': 'Usage spike from a misconfigured client',
  'INV-1004': 'Downgraded to fewer seats mid-cycle',
}

/**
 * Four monthly billing cycles, August to November 2026, newest first. Nothing
 * is issued after {@link showcaseToday}. Each customer is billed on the same
 * day each month, and ids count up with the issue date. Past due invoices are
 * unpaid two weeks after they were issued; Drafts are this month's bills that
 * have not been sent.
 */
const invoiceRows: readonly (readonly [
  id: string,
  customer: CustomerKey,
  issued: string,
  amountCents: number,
  status: InvoiceStatus,
])[] = [
  ['INV-1050', 'northstar', '2026-11-18', 248000, 'Paid'],
  ['INV-1049', 'lumen', '2026-11-17', 126000, 'Draft'],
  ['INV-1048', 'brightwater', '2026-11-16', 1864000, 'Draft'],
  ['INV-1047', 'fieldwork', '2026-11-15', 372500, 'Draft'],
  ['INV-1046', 'canopy', '2026-11-14', 156000, 'Paid'],
  ['INV-1045', 'harbor', '2026-11-12', 98000, 'Draft'],
  ['INV-1044', 'saltmarsh', '2026-11-11', 1207500, 'Paid'],
  ['INV-1043', 'summit', '2026-11-10', 214000, 'Draft'],
  ['INV-1042', 'oriel', '2026-11-09', 31900, 'Paid'],
  ['INV-1041', 'juniper', '2026-11-08', 423000, 'Paid'],
  ['INV-1040', 'fenlark', '2026-11-06', 64000, 'Paid'],
  ['INV-1039', 'meridian', '2026-11-05', 189500, 'Paid'],
  ['INV-1038', 'arcade', '2026-11-03', 74000, 'Past due'],
  ['INV-1037', 'atlas', '2026-11-01', 268000, 'Past due'],
  ['INV-1036', 'northstar', '2026-10-18', 245500, 'Paid'],
  ['INV-1035', 'lumen', '2026-10-17', 119500, 'Paid'],
  ['INV-1034', 'brightwater', '2026-10-16', 1920000, 'Past due'],
  ['INV-1033', 'fieldwork', '2026-10-15', 380000, 'Past due'],
  ['INV-1032', 'canopy', '2026-10-14', 153000, 'Paid'],
  ['INV-1031', 'harbor', '2026-10-12', 103000, 'Past due'],
  ['INV-1030', 'saltmarsh', '2026-10-11', 1195500, 'Refunded'],
  ['INV-1029', 'summit', '2026-10-10', 216000, 'Paid'],
  ['INV-1028', 'juniper', '2026-10-08', 410500, 'Paid'],
  ['INV-1027', 'fenlark', '2026-10-06', 61000, 'Paid'],
  ['INV-1026', 'meridian', '2026-10-05', 197000, 'Past due'],
  ['INV-1025', 'arcade', '2026-10-03', 74000, 'Paid'],
  ['INV-1024', 'atlas', '2026-10-01', 257500, 'Refunded'],
  ['INV-1023', 'northstar', '2026-09-18', 240500, 'Paid'],
  ['INV-1022', 'lumen', '2026-09-17', 131000, 'Refunded'],
  ['INV-1021', 'brightwater', '2026-09-16', 1882500, 'Paid'],
  ['INV-1020', 'fieldwork', '2026-09-15', 372500, 'Paid'],
  ['INV-1019', 'canopy', '2026-09-14', 150000, 'Paid'],
  ['INV-1018', 'harbor', '2026-09-12', 101000, 'Past due'],
  ['INV-1017', 'saltmarsh', '2026-09-11', 1171500, 'Paid'],
  ['INV-1016', 'summit', '2026-09-10', 212000, 'Paid'],
  ['INV-1015', 'juniper', '2026-09-08', 402000, 'Paid'],
  ['INV-1014', 'meridian', '2026-09-05', 193500, 'Paid'],
  ['INV-1013', 'arcade', '2026-09-03', 72500, 'Paid'],
  ['INV-1012', 'atlas', '2026-09-01', 281500, 'Paid'],
  ['INV-1011', 'northstar', '2026-08-18', 235500, 'Paid'],
  ['INV-1010', 'lumen', '2026-08-17', 128500, 'Paid'],
  ['INV-1009', 'brightwater', '2026-08-16', 1845500, 'Paid'],
  ['INV-1008', 'fieldwork', '2026-08-15', 365000, 'Paid'],
  ['INV-1007', 'canopy', '2026-08-14', 164000, 'Paid'],
  ['INV-1006', 'harbor', '2026-08-12', 99000, 'Paid'],
  ['INV-1005', 'summit', '2026-08-10', 207500, 'Paid'],
  ['INV-1004', 'juniper', '2026-08-08', 440000, 'Refunded'],
  ['INV-1003', 'meridian', '2026-08-05', 189500, 'Paid'],
  ['INV-1002', 'arcade', '2026-08-03', 71000, 'Paid'],
  ['INV-1001', 'atlas', '2026-08-01', 276000, 'Paid'],
]

function taxOn(subtotalCents: number, basisPoints: number): number {
  return Math.round((subtotalCents * basisPoints) / 10000)
}

/**
 * The pre-tax subtotal whose tax, rounded to the cent, brings it to `total`.
 * Rounding skips a few totals at each rate, so the data test checks that
 * every row has one.
 */
function subtotalFor(totalCents: number, basisPoints: number): number {
  const estimate = Math.round((totalCents * 10000) / (10000 + basisPoints))
  for (const offset of [0, -1, 1, -2, 2]) {
    const subtotal = estimate + offset
    if (subtotal + taxOn(subtotal, basisPoints) === totalCents) return subtotal
  }
  return estimate
}

/**
 * Builds one invoice from its row and the customer's profile. The total is
 * fixed by the row, so tax is worked back out of it, the fixed lines come
 * from the plan, and metered usage takes the rest of the subtotal.
 */
function buildInvoice([
  id,
  key,
  issued,
  amountCents,
  status,
]: (typeof invoiceRows)[number]): Invoice {
  const profile: CustomerProfile = customers[key]
  const subtotalCents = subtotalFor(amountCents, profile.taxBasisPoints)
  const fixed: InvoiceLine[] = profile.fixed.map(
    ({ description, count, unit, unitCents }) => ({
      description,
      quantity: { count, unit, unitCents },
      amountCents: count * unitCents,
    }),
  )
  const fixedCents = fixed.reduce((sum, line) => sum + line.amountCents, 0)
  const due = addDays(issued, 14)
  const invoice: Invoice = {
    id,
    customer: profile.name,
    email: profile.email,
    contact: profile.contact,
    issued,
    due,
    amountCents,
    status,
    lines: [
      ...fixed,
      { description: profile.usage, amountCents: subtotalCents - fixedCents },
    ],
    subtotalCents,
    taxBasisPoints: profile.taxBasisPoints,
    taxCents: amountCents - subtotalCents,
    payment: profile.payment,
    reminders:
      status === 'Past due'
        ? [3, 17]
            .map((days) => addDays(due, days))
            .filter((day) => day <= showcaseToday)
        : [],
  }
  if (status === 'Draft') return invoice

  invoice.sentOn = issued
  const settled = status === 'Paid' || status === 'Refunded'
  if (settled)
    invoice.paidOn = earliest(
      addDays(issued, profile.paysAfterDays),
      showcaseToday,
    )
  // Card payments are taken when the invoice is sent, so nobody needs to
  // open those invoices to pay them.
  if (profile.payment.kind !== 'card')
    invoice.viewedOn = earliest(
      addDays(issued, 1),
      invoice.paidOn ?? showcaseToday,
    )
  if (status === 'Refunded' && invoice.paidOn)
    invoice.refund = {
      on: earliest(addDays(invoice.paidOn, 6), showcaseToday),
      reason: refundReasons[id] ?? 'Requested by the customer',
    }
  return invoice
}

export const initialInvoices: readonly Invoice[] = invoiceRows.map(buildInvoice)

/** Records a payment taken outside the app, dated today in the demo. */
export function withPayment(invoice: Invoice): Invoice {
  return {
    ...invoice,
    status: 'Paid',
    paidOn: showcaseToday,
    markedPaid: true,
  }
}

export function withRefund(invoice: Invoice, reason: string): Invoice {
  return {
    ...invoice,
    status: 'Refunded',
    refund: { on: showcaseToday, reason },
  }
}

export function withReminder(invoice: Invoice): Invoice {
  return { ...invoice, reminders: [...invoice.reminders, showcaseToday] }
}

export function paymentMethodLabel(payment: PaymentMethod): string {
  switch (payment.kind) {
    case 'card':
      return `${payment.brand} ending in ${payment.last4}`
    case 'debit':
      return `Bank debit, account ending in ${payment.last4}`
    case 'transfer':
      return 'Bank transfer'
  }
}

export function paymentMethodNote(payment: PaymentMethod): string {
  switch (payment.kind) {
    case 'card':
      return 'Charged automatically when the invoice is sent.'
    case 'debit':
      return 'Debited a few days after the invoice is sent.'
    case 'transfer':
      return 'The customer pays by transfer within 14 days.'
  }
}

export interface InvoiceActivity {
  on: string
  label: string
}

/**
 * The invoice's history, oldest first, worked out from its dates. Events on
 * the same day keep the order they happen in.
 */
export function invoiceActivity(invoice: Invoice): InvoiceActivity[] {
  const events: InvoiceActivity[] = [
    {
      on: invoice.issued,
      label: invoice.sentOn ? 'Invoice created' : 'Draft created',
    },
  ]
  if (invoice.sentOn)
    events.push({ on: invoice.sentOn, label: `Sent to ${invoice.email}` })
  if (invoice.viewedOn)
    events.push({ on: invoice.viewedOn, label: `Viewed by ${invoice.contact}` })
  // An invoice that was sent became past due on its due date unless it was
  // paid first, even if it has been paid since.
  if (
    invoice.sentOn &&
    invoice.due <= showcaseToday &&
    (invoice.paidOn === undefined || invoice.paidOn > invoice.due)
  )
    events.push({ on: invoice.due, label: 'Payment past due' })
  for (const day of invoice.reminders)
    events.push({ on: day, label: 'Payment reminder sent' })
  if (invoice.paidOn)
    events.push({ on: invoice.paidOn, label: paidLabel(invoice) })
  if (invoice.refund)
    events.push({
      on: invoice.refund.on,
      label: `Refunded: ${invoice.refund.reason}`,
    })
  // Array sort is stable, so same-day events keep the order pushed above.
  return events.sort((a, b) => (a.on < b.on ? -1 : a.on > b.on ? 1 : 0))
}

function paidLabel(invoice: Invoice): string {
  if (invoice.markedPaid) return 'Marked paid'
  switch (invoice.payment.kind) {
    case 'card':
      return `Charged to ${paymentMethodLabel(invoice.payment)}`
    case 'debit':
      return `Debited from account ending in ${invoice.payment.last4}`
    case 'transfer':
      return 'Bank transfer received'
  }
}

export function formatLineQuantity(line: InvoiceLine): string | undefined {
  if (!line.quantity) return undefined
  const { count, unit, unitCents } = line.quantity
  return count === 1
    ? `${formatAmount(unitCents)} per ${unit}`
    : `${String(count)} ${unit} × ${formatAmount(unitCents)}`
}

export function formatTaxRate(basisPoints: number): string {
  return basisPoints === 0
    ? 'Tax exempt'
    : `Tax (${String(basisPoints / 100)}%)`
}

const currency = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
})
const date = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
  timeZone: 'UTC',
})

export function formatAmount(cents: number): string {
  return currency.format(cents / 100)
}

export function formatIssued(issued: string): string {
  return date.format(new Date(`${issued}T00:00:00Z`))
}

const day = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  timeZone: 'UTC',
})

/**
 * Short text for an inclusive range of ISO dates, such as "Nov 1 to Nov 30".
 * Years are shown only when the two ends fall in different years, and a
 * one-day range shows that day once.
 */
export function formatIssuedRange(start: string, end: string): string {
  const format = start.slice(0, 4) === end.slice(0, 4) ? day : date
  const at = (iso: string) => format.format(new Date(`${iso}T00:00:00Z`))
  return start === end ? at(start) : `${at(start)} to ${at(end)}`
}

export function invoiceCsv(invoices: readonly Invoice[]): string {
  const header = 'Invoice,Customer,Issued,Status,Amount (USD)'
  const rows = invoices.map((invoice) =>
    [
      invoice.id,
      invoice.customer,
      invoice.issued,
      invoice.status,
      (invoice.amountCents / 100).toFixed(2),
    ]
      .map((value) => `"${value.replaceAll('"', '""')}"`)
      .join(','),
  )
  return [header, ...rows].join('\r\n')
}
