export type InvoiceStatus = 'Paid' | 'Past due' | 'Draft' | 'Refunded'

export interface Invoice {
  id: string
  customer: string
  email: string
  issued: string
  amountCents: number
  status: InvoiceStatus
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
 * Customers by key, with each billing contact. The first ten come from the
 * demo world (docs/contributing/demo-world.md); the last four widen the range
 * of name lengths so the Customer column shows very short and very long names.
 */
const customers = {
  northstar: { name: 'Northstar Studio', email: 'billing@northstar.example' },
  fieldwork: { name: 'Fieldwork Labs', email: 'billing@fieldwork.example' },
  canopy: { name: 'Canopy Digital', email: 'accounts@canopy.example' },
  harbor: { name: 'Harbor & Co.', email: 'billing@harbor.example' },
  summit: { name: 'Summit Supply', email: 'accounts@summit.example' },
  lumen: { name: 'Lumen Works', email: 'accounts@lumen.example' },
  juniper: { name: 'Juniper Systems', email: 'billing@juniper.example' },
  meridian: { name: 'Meridian Design', email: 'accounts@meridian.example' },
  arcade: { name: 'Arcade Creative', email: 'billing@arcade.example' },
  atlas: { name: 'Atlas Research', email: 'accounts@atlas.example' },
  brightwater: {
    name: 'Brightwater Analytics Cooperative',
    email: 'billing@brightwater.example',
  },
  saltmarsh: {
    name: 'Saltmarsh Field Instruments International',
    email: 'accounts@saltmarsh.example',
  },
  fenlark: { name: 'Fenlark', email: 'billing@fenlark.example' },
  oriel: { name: 'Oriel', email: 'accounts@oriel.example' },
} as const

type CustomerKey = keyof typeof customers

/**
 * Four monthly billing cycles, August to November 2026, newest first. The
 * showcase calendar treats Nov 18 as today, so nothing is issued after it.
 * Each customer is billed on the same day each month, and ids count up with
 * the issue date. Past due invoices are unpaid two weeks after they were
 * issued; Drafts are this month's bills that have not been sent.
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

export const initialInvoices: readonly Invoice[] = invoiceRows.map(
  ([id, customer, issued, amountCents, status]) => ({
    id,
    customer: customers[customer].name,
    email: customers[customer].email,
    issued,
    amountCents,
    status,
  }),
)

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
