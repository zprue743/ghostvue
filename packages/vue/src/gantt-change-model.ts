import type {
  GanttAssignment,
  GanttChange,
  GanttOutcome,
  GanttTaskId,
} from '@ghostvue/core/gantt'

/* Pure helpers for changes of a plan (docs/components/gantt-spec.md#gantt-0-12-changes). */

function isPlain(value: object): boolean {
  const prototype: unknown = Object.getPrototypeOf(value)
  return (
    prototype === null || prototype === Object.prototype || Array.isArray(value)
  )
}

/**
 * By value: dates by date, objects by their fields, and a field that is missing like
 * one that is `null`. Not by identity, because data that is loaded again is new. Only what
 * hides its content, like a `Map`, equals nothing else: one request too many does no harm.
 */
export function isEqualGanttValue(a: unknown, b: unknown): boolean {
  if (Object.is(a, b) || (a == null && b == null)) return true
  if (typeof a !== 'object' || typeof b !== 'object' || !a || !b) return false
  // A date. Its fields alone would say nothing about another calendar system.
  if ('compare' in a) {
    return (
      'compare' in b &&
      (a as { compare: (other: unknown) => number }).compare(b) === 0
    )
  }
  if (!isPlain(a) || !isPlain(b)) return false
  if (Array.isArray(a) || Array.isArray(b)) {
    return (
      Array.isArray(a) &&
      Array.isArray(b) &&
      a.length === b.length &&
      a.every((value, index) => isEqualGanttValue(value, b[index]))
    )
  }
  return [...new Set([...Object.keys(a), ...Object.keys(b)])].every((key) =>
    isEqualGanttValue(Reflect.get(a, key), Reflect.get(b, key)),
  )
}

/** The order of the people of a task says nothing. */
function isEqualAssignments(
  a: readonly GanttAssignment[],
  b: readonly GanttAssignment[],
): boolean {
  return (
    a.length === b.length &&
    a.every((entry) =>
      b.some(
        ({ resourceId, share = 1 }) =>
          resourceId === entry.resourceId && share === (entry.share ?? 1),
      ),
    )
  )
}

/** Whether a change leaves everything as it is. */
export function isEmptyGanttChange(change: GanttChange): boolean {
  switch (change.kind) {
    case 'set-task':
      return Object.entries(change.values).every(([key, value]) =>
        isEqualGanttValue(value, Reflect.get(change.previous, key)),
      )
    case 'move-task':
      return isEqualGanttValue(change.to, change.from)
    case 'set-assignments':
      return isEqualAssignments(change.assignments, change.previous)
    default:
      return false
  }
}

/** The task that a change is about. For a link, the one that waits. */
export function changedGanttTask(change: GanttChange): GanttTaskId {
  switch (change.kind) {
    case 'add-task':
    case 'remove-task':
      return change.task.id
    case 'add-dependency':
    case 'remove-dependency':
      return change.dependency.successorId
    default:
      return change.taskId
  }
}

export const isThenable = (value: unknown): value is PromiseLike<unknown> =>
  typeof value === 'object' && value !== null && 'then' in value

export function isGanttOutcome(value: unknown): value is GanttOutcome {
  if (typeof value !== 'object' || value === null) return false
  const status: unknown = Reflect.get(value, 'status')
  return (
    status === 'accepted' ||
    status === 'canceled' ||
    (status === 'rejected' && typeof Reflect.get(value, 'message') === 'string')
  )
}

/** Unique across tasks and links, also on a page without HTTPS. */
export function createGanttId(): string {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID()
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) =>
    byte.toString(16).padStart(2, '0'),
  ).join('')
}
