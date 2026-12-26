import { reactive, ref, watch, type Ref } from 'vue'

/*
 * The mock boundary. The recovery section reaches its data only through the
 * functions `createBillingServer` returns, as an app would through its API
 * client. The conditions stand for what goes wrong between the two.
 */

export type ServerInvoiceStatus = 'Unpaid' | 'Disputed'

export interface ServerInvoice {
  id: string
  customer: string
  status: ServerInvoiceStatus
  email: string
  remindersPaused: boolean
  /** Grows with every change. A save names the version it started from. */
  version: number
}

/**
 * What happens to the next change, whichever control sends it. `conflicts`
 * means a colleague changes one of its invoices first, and `refused` that the
 * person's permission is taken away first.
 */
export type NextChange = 'succeeds' | 'fails' | 'conflicts' | 'refused'

export interface ServerConditions {
  /**
   * Requests wait until this is off again, then answer newest first. Saves
   * from the dialog never wait, since this switch is out of reach behind it.
   */
  hold: boolean
  nextChange: NextChange
  /** The person's current permission. The server checks it for every change. */
  viewOnly: boolean
}

/** One invoice list as the bulk action describes it: ids, or a filter. */
export type InvoiceTargets =
  | { ids: readonly string[] }
  | {
      status: ServerInvoiceStatus
      excludedIds: readonly string[]
      /** The number the person saw. The server refuses to act on another. */
      expectedCount: number
    }

/** Someone else changed the record first. */
interface Conflict {
  /** The invoice as it is now, when the change was about one. */
  current?: ServerInvoice | undefined
  /** Invoices asked for by id that no longer exist. */
  missingIds?: readonly string[]
}

export type ChangeResult<T> =
  | { ok: true; value: T; undoToken: string }
  | { ok: false; reason: 'unavailable' | 'refused' }
  | ({ ok: false; reason: 'conflict' } & Conflict)

export interface ServerLogEntry {
  id: number
  request: string
  outcome: 'Waiting' | 'Done' | 'Failed' | 'Out of date' | 'Refused'
}

export interface BillingServer {
  conditions: ServerConditions
  /** Every request received, newest first. */
  log: Readonly<Ref<readonly ServerLogEntry[]>>
  /** Rejects when the server cannot be reached, as `fetch` does. */
  list: (query: {
    status: ServerInvoiceStatus
    pageIndex: number
    pageSize: number
  }) => Promise<{ rows: ServerInvoice[]; total: number }>
  saveEmail: (
    id: string,
    email: string,
    version: number,
  ) => Promise<ChangeResult<ServerInvoice>>
  pauseReminders: (targets: InvoiceTargets) => Promise<ChangeResult<number>>
  undo: (token: string) => Promise<ChangeResult<number>>
}

const customers = [
  ['Northstar Studio', 'northstar.example'],
  ['Fieldwork Labs', 'fieldwork.example'],
  ['Canopy Digital', 'canopy.example'],
  ['Harbor & Co.', 'harbor.example'],
  ['Summit Supply', 'summit.example'],
  ['Lumen Works', 'lumen.example'],
] as const

/** 2,300 unpaid invoices, then 140 disputed ones. */
function createInvoices(): ServerInvoice[] {
  return Array.from({ length: 2440 }, (_, index) => {
    const [customer, domain] =
      customers[index % customers.length] ?? customers[0]
    return {
      id: `INV-${String(index + 2001)}`,
      customer,
      status: index < 2300 ? 'Unpaid' : 'Disputed',
      email: `accounts@${domain}`,
      remindersPaused: false,
      version: 1,
    }
  })
}

function count(value: number): string {
  return value.toLocaleString('en-US')
}

/** `latency` is the usual wait in milliseconds. Tests pass `0`. */
export function createBillingServer(latency = 400): BillingServer {
  const invoices = new Map(createInvoices().map((row) => [row.id, row]))
  const conditions = reactive<ServerConditions>({
    hold: false,
    nextChange: 'succeeds',
    viewOnly: false,
  })
  const log = ref<ServerLogEntry[]>([])
  /** What each change replaced. An entry is used once. */
  const undoable = new Map<string, ServerInvoice[]>()
  let requests = 0
  let changes = 0
  let held: (() => void)[] = []

  watch(
    () => conditions.hold,
    (hold) => {
      if (hold) return
      // Newest first, so an answer to an older question arrives last.
      const release = held.reverse()
      held = []
      for (const answer of release) answer()
    },
  )

  /** Logs the request, waits, then lets `handle` decide and logs the outcome. */
  async function receive<T>(
    request: string,
    handle: () => { answer: T; outcome: ServerLogEntry['outcome'] },
    holdable = true,
  ): Promise<T> {
    requests += 1
    const id = requests
    log.value = [{ id, request, outcome: 'Waiting' }, ...log.value]
    await new Promise<void>((resolve) => {
      if (conditions.hold && holdable) held.push(resolve)
      else setTimeout(resolve, latency)
    })
    const { answer, outcome } = handle()
    log.value = log.value.map((entry) =>
      entry.id === id ? { ...entry, outcome } : entry,
    )
    return answer
  }

  /**
   * Every change passes here. Permission is checked when the server gets to
   * the request, not when the page sent it. `colleague` is what someone else
   * does first when the next change is set to conflict.
   *
   * Callers name `T`. Inferred from the two results of `apply`, it would also
   * be `undefined` in a project without `exactOptionalPropertyTypes`.
   */
  function change<T>(
    request: string,
    steps: {
      colleague: () => void
      apply: () =>
        { value: T; before: ServerInvoice[] } | { conflict: Conflict }
      holdable?: boolean
    },
  ): Promise<ChangeResult<T>> {
    return receive<ChangeResult<T>>(
      request,
      () => {
        const next = conditions.nextChange
        conditions.nextChange = 'succeeds'
        if (next === 'refused') conditions.viewOnly = true
        if (conditions.viewOnly) return refusal('refused', 'Refused')
        if (next === 'fails') return refusal('unavailable', 'Failed')
        if (next === 'conflicts') steps.colleague()
        const result = steps.apply()
        if ('conflict' in result) {
          return {
            answer: { ok: false, reason: 'conflict', ...result.conflict },
            outcome: 'Out of date',
          }
        }
        changes += 1
        const undoToken = `change-${String(changes)}`
        undoable.set(undoToken, result.before)
        return {
          answer: { ok: true, value: result.value, undoToken },
          outcome: 'Done',
        }
      },
      steps.holdable,
    )
  }

  function refusal(
    reason: 'unavailable' | 'refused',
    outcome: 'Failed' | 'Refused',
  ) {
    return { answer: { ok: false as const, reason }, outcome }
  }

  /** A colleague gives this invoice another billing email. */
  function colleagueEdits(id: string | undefined): void {
    const row = invoices.get(id ?? '')
    if (row) write(row, { email: `finance@${row.email.split('@')[1] ?? ''}` })
  }

  function write(
    row: ServerInvoice,
    patch: Partial<Pick<ServerInvoice, 'email' | 'remindersPaused'>>,
  ): ServerInvoice {
    const next = { ...row, ...patch, version: row.version + 1 }
    invoices.set(row.id, next)
    return next
  }

  function resolveTargets(targets: InvoiceTargets): ServerInvoice[] {
    if ('ids' in targets)
      return targets.ids.flatMap((id) => invoices.get(id) ?? [])
    const excluded = new Set(targets.excludedIds)
    return [...invoices.values()].filter(
      (row) => row.status === targets.status && !excluded.has(row.id),
    )
  }

  return {
    conditions,
    log,
    list({ status, pageIndex, pageSize }) {
      return receive(
        `Load ${status.toLowerCase()} invoices, page ${String(pageIndex)}`,
        () => {
          const rows = [...invoices.values()].filter(
            (row) => row.status === status,
          )
          const start = (pageIndex - 1) * pageSize
          return {
            answer: {
              rows: rows.slice(start, start + pageSize),
              total: rows.length,
            },
            outcome: 'Done',
          }
        },
      )
    },
    saveEmail(id, email, version) {
      return change<ServerInvoice>(`Change the billing email of ${id}`, {
        holdable: false,
        colleague: () => {
          colleagueEdits(id)
        },
        apply: () => {
          const row = invoices.get(id)
          if (row?.version !== version) return { conflict: { current: row } }
          return { value: write(row, { email }), before: [row] }
        },
      })
    },
    pauseReminders(targets) {
      const scope =
        'ids' in targets
          ? `${count(targets.ids.length)} selected`
          : `all ${count(targets.expectedCount)} ${targets.status.toLowerCase()}`
      return change<number>(`Pause reminders for ${scope} invoices`, {
        colleague: () => {
          // A colleague settles one, so the filter matches one fewer.
          const settled = resolveTargets(targets).at(-1)
          if (settled) invoices.delete(settled.id)
        },
        apply: () => {
          const before = resolveTargets(targets)
          if ('ids' in targets) {
            const missingIds = targets.ids.filter((id) => !invoices.has(id))
            if (missingIds.length > 0) return { conflict: { missingIds } }
          } else if (before.length !== targets.expectedCount) {
            return { conflict: {} }
          }
          for (const row of before) write(row, { remindersPaused: true })
          return { value: before.length, before }
        },
      })
    },
    undo(token) {
      return change<number>('Undo the last change', {
        colleague: () => {
          colleagueEdits(undoable.get(token)?.[0]?.id)
        },
        apply: () => {
          const before = undoable.get(token) ?? []
          // Only while every invoice is still as that change left it.
          const changed = before.find(
            (row) => invoices.get(row.id)?.version !== row.version + 1,
          )
          if (before.length === 0 || changed)
            return {
              conflict: { current: changed && invoices.get(changed.id) },
            }
          undoable.delete(token)
          for (const { id, email, remindersPaused } of before) {
            const row = invoices.get(id)
            if (row) write(row, { email, remindersPaused })
          }
          return { value: before.length, before: [] }
        },
      })
    },
  }
}
