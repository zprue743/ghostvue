import {
  applyGanttChanges,
  buildGanttHierarchy,
  type GanttChange,
  type GanttChangeAction,
  type GanttChangeRequest,
  type GanttOutcome,
  type GanttProject,
  type GanttTaskError,
  type GanttTaskId,
} from '@ghostvue/core/gantt'
import { computed, nextTick, onScopeDispose, shallowRef, watch } from 'vue'

import { logGhostCode } from './dev-codes'
import {
  changedGanttTask,
  isEmptyGanttChange,
  isEqualGanttValue,
  isGanttOutcome,
  isThenable,
} from './gantt-change-model'
import type { GanttFeatureHooks } from './gantt-features'
import type {
  GanttDateFormatter,
  GanttMessages,
  GanttOutcomeContext,
  GhostGanttProps,
} from './ghost-gantt'

/*
 * The way of every change to the application
 * (docs/components/gantt-spec.md#gantt-0-12-changes): one action is one call of
 * `requestChange`, and one at a time. Until the answer is there, `project` is the
 * data of the application with the requested changes, and after it the data alone.
 * Nothing is kept of a change, so a rejection needs no way back.
 */

export interface GanttRequestsOptions {
  /** The data of the application. */
  project: () => GanttProject
  requestChange: () => GhostGanttProps['requestChange']
  features: () => readonly GanttFeatureHooks[]
  messages: () => GanttMessages
  format: () => GanttDateFormatter
  announce: (message: string) => void
  /** The entry of `taskErrors` for a task. */
  findError: (id: GanttTaskId) => GanttTaskError | undefined
  /** A request begins, so a drag that is not finished ends. */
  onStart: () => void
  /** The application saved tasks under other IDs than the requested ones. */
  onRename: (saved: (id: GanttTaskId) => GanttTaskId) => void
}

/** What a feature or the chart itself knows about its request. */
export interface GanttRequestDetails {
  /** The tasks that the person acted on. Without it, all that change. */
  readonly taskIds?: readonly GanttTaskId[]
  /** The announcement of an accepted request. Without it, `messages.outcome`. */
  readonly outcome?: (context: GanttOutcomeContext) => string
}

interface Rejection {
  readonly message: string
  /** The entry of the application at that moment. A newer one counts more. */
  readonly entry: GanttTaskError | undefined
}

const CANCELED: GanttOutcome = { status: 'canceled' }
const ACCEPTED: GanttOutcome = { status: 'accepted' }

export function useGanttRequests(options: GanttRequestsOptions) {
  const pending = shallowRef<GanttChangeRequest | null>(null)
  let disposed = false
  onScopeDispose(() => {
    disposed = true
  })
  const isDisposed = () => disposed

  /** What the chart shows, without a drag. */
  const project = computed(() => {
    const current = options.project()
    return pending.value
      ? applyGanttChanges(current, pending.value.changes)
      : current
  })
  /** Tasks with a change that is not answered yet. */
  const pendingIds = computed(
    () => new Set(pending.value?.changes.map(changedGanttTask)),
  )

  /** Whether changes go to `requestChange`. */
  const isOn = () => options.requestChange() !== undefined

  /**
   * For what a person does: whether a change can start now. Says why not, because
   * otherwise a key does nothing for no reason.
   */
  function canStart(): boolean {
    if (!pending.value) return true
    options.announce(options.messages().pending)
    return false
  }

  // ---- Rejections ------------------------------------------------------------------

  /** By the task that shows it. `null` is a chart without tasks. */
  const rejections = shallowRef<ReadonlyMap<GanttTaskId | null, Rejection>>(
    new Map(),
  )

  function setRejections(
    write: (next: Map<GanttTaskId | null, Rejection>) => void,
  ): void {
    const next = new Map(rejections.value)
    write(next)
    rejections.value = next
  }

  const findEntry = (id: GanttTaskId | null) =>
    id === null ? undefined : options.findError(id)

  /** The message at a task, or in a chart without tasks for `null`. */
  function getError(id: GanttTaskId | null): string | undefined {
    const entry = findEntry(id)
    const own = rejections.value.get(id)
    return own && (!entry || entry === own.entry) ? own.message : entry?.message
  }

  // Ended for good, or it would come back once the newer entry is gone.
  watch(
    () =>
      [...rejections.value].flatMap(([id, own]) => {
        const entry = findEntry(id)
        return entry && entry !== own.entry ? [id] : []
      }),
    (ended) => {
      if (ended.length === 0) return
      setRejections((next) => {
        for (const id of ended) next.delete(id)
      })
    },
  )

  /* The first task that is still there, or else the one above its place. */
  function placeOf(request: GanttChangeRequest): GanttTaskId | null {
    const { tasks } = options.project()
    const known = new Set(tasks.map(({ id }) => id))
    const found = request.taskIds.find((id) => known.has(id))
    if (found !== undefined) return found
    const { rows } = buildGanttHierarchy(
      applyGanttChanges(options.project(), request.changes).tasks,
    )
    const index = rows.findIndex(({ id }) => id === request.taskIds[0])
    const above = rows.slice(0, Math.max(0, index)).reverse()
    return (
      above.find(({ id }) => known.has(id))?.id ??
      rows.find(({ id }) => known.has(id))?.id ??
      null
    )
  }

  // ---- Requests --------------------------------------------------------------------

  /** A request with everything that follows from it, as it would be sent. */
  function complete(
    action: GanttChangeAction,
    changes: readonly GanttChange[],
    taskIds: readonly GanttTaskId[] = [
      ...new Set(changes.map(changedGanttTask)),
    ],
  ): GanttChangeRequest {
    const start: GanttChangeRequest = { action, taskIds, changes }
    return !isOn() || action === 'undo' || action === 'redo'
      ? start
      : options
          .features()
          .reduce((draft, hooks) => hooks.complete?.(draft) ?? draft, start)
  }

  function contextOf(
    request: GanttChangeRequest,
    ids: Readonly<Record<string, string>> = {},
  ): GanttOutcomeContext {
    const saved = new Set(
      request.taskIds.map((id) => (Object.hasOwn(ids, id) ? ids[id] : id)),
    )
    return {
      request,
      tasks: options.project().tasks.filter(({ id }) => saved.has(id)),
      format: options.format(),
    }
  }

  function announceOutcome(
    context: GanttOutcomeContext,
    describe?: (context: GanttOutcomeContext) => string,
  ): void {
    options.announce(
      [
        describe?.(context),
        ...options.features().map((hooks) => hooks.outcome?.(context)),
      ]
        .filter(Boolean)
        .join(' '),
    )
  }

  /** IDs that come or go by the request itself, so nobody is told about them. */
  let ownIds: ReadonlySet<GanttTaskId> = new Set()

  /**
   * Asks the application for the changes. Resolves once its answer is on the screen.
   * Without a change it asks nothing.
   */
  async function request(
    action: GanttChangeAction,
    changes: readonly GanttChange[],
    details: GanttRequestDetails = {},
  ): Promise<GanttOutcome> {
    const requestChange = options.requestChange()
    if (!requestChange) {
      if (process.env.NODE_ENV !== 'production') logGhostCode('GHOST313')
      return CANCELED
    }
    if (isDisposed() || !canStart()) return CANCELED
    const asked = changes.filter((change) => !isEmptyGanttChange(change))
    if (asked.length === 0) return ACCEPTED
    const draft = complete(action, asked, details.taskIds)
    const sent: GanttChangeRequest = {
      ...draft,
      changes: draft.changes.filter((change) => !isEmptyGanttChange(change)),
    }
    if (sent.changes.length === 0) {
      // What was asked for is not possible. A feature says why.
      announceOutcome(contextOf(sent))
      return ACCEPTED
    }

    options.onStart()
    // A message stays until the next change of its task.
    const stale = [null, ...sent.taskIds, ...sent.changes.map(changedGanttTask)]
    if (stale.some((id) => rejections.value.has(id))) {
      setRejections((next) => {
        for (const id of stale) next.delete(id)
      })
    }
    ownIds = new Set(
      sent.changes.flatMap((change) =>
        change.kind === 'add-task' || change.kind === 'remove-task'
          ? [change.task.id]
          : [],
      ),
    )

    let answer: unknown
    let problem = 'resolved with a value that is not a GanttOutcome'
    try {
      answer = requestChange(sent)
      // An answer at once is never shown as pending.
      if (isThenable(answer)) {
        pending.value = sent
        answer = await answer
      }
    } catch (error) {
      answer = undefined
      problem = `threw or rejected (${error instanceof Error ? error.message : 'not an Error'})`
    }
    const outcome: GanttOutcome = isGanttOutcome(answer)
      ? answer
      : {
          status: 'rejected',
          message: options.messages().requestFailed(contextOf(sent)),
        }
    if (process.env.NODE_ENV !== 'production' && outcome !== answer) {
      logGhostCode('GHOST314', { action, problem })
    }
    if (isDisposed()) return outcome
    await settle(sent, outcome, details)
    return outcome
  }

  async function settle(
    sent: GanttChangeRequest,
    outcome: GanttOutcome,
    details: GanttRequestDetails,
  ): Promise<void> {
    // Read while the chart still has the order of the request.
    const place = outcome.status === 'rejected' ? placeOf(sent) : null
    pending.value = null
    if (outcome.status === 'accepted') {
      const { ids } = outcome
      if (ids) {
        options.onRename((id) =>
          Object.hasOwn(ids, id) ? (ids[id] ?? id) : id,
        )
      }
      for (const hooks of options.features()) hooks.accepted?.(sent, outcome)
      // The data of the application arrives with the next render.
      await nextTick()
      if (isDisposed()) return
      if (process.env.NODE_ENV !== 'production') warnWithoutUpdate(sent)
      announceOutcome(
        contextOf(sent, ids),
        details.outcome ?? options.messages().outcome,
      )
    } else if (outcome.status === 'rejected') {
      const { message } = outcome
      setRejections((next) => {
        const entry = place === null ? undefined : options.findError(place)
        next.set(place, { message, entry })
      })
      options.announce(message)
      await nextTick()
    } else {
      await nextTick()
    }
    ownIds = new Set()
  }

  /** Development only: the bar would go back and nobody would know why. */
  function warnWithoutUpdate({ action, changes }: GanttChangeRequest): void {
    const tasks = new Map(
      options.project().tasks.map((task) => [task.id, task]),
    )
    const isSameAsBefore = changes.every((change) => {
      const task = change.kind === 'set-task' && tasks.get(change.taskId)
      return (
        task &&
        Object.entries(change.previous).every(([key, value]) =>
          isEqualGanttValue(Reflect.get(task, key), value),
        )
      )
    })
    if (isSameAsBefore) logGhostCode('GHOST315', { action })
  }

  return {
    project,
    pending,
    pendingIds,
    isOn,
    canStart,
    complete,
    request,
    getError,
    isOwnId: (id: GanttTaskId) => ownIds.has(id),
  }
}

export type GanttRequests = ReturnType<typeof useGanttRequests>
