import type {
  GanttAssignment,
  GanttDependency,
  GanttProject,
  GanttTask,
  GanttTaskId,
} from './gantt-model.js'
import type { GanttPlan } from './gantt-plan.js'

/*
 * Every edit of a plan as data (docs/components/gantt-spec.md, "Changes"): what
 * the chart asks for, what a server applies, and what undo takes back. All
 * functions are pure. The changes can come from a browser, so one that no
 * longer fits the project is skipped and never throws.
 */

// ---- Types ------------------------------------------------------------------

/** What a person did. One action is one request, also when many tasks move. */
export type GanttChangeAction =
  | 'edit'
  | 'link'
  | 'assign'
  | 'add'
  | 'delete'
  | 'move'
  | 'paste'
  | 'replan'
  | 'undo'
  | 'redo'

/** Everything that one action changes, for the application to save or refuse. */
export interface GanttChangeRequest {
  readonly action: GanttChangeAction
  /** The tasks that the person acted on, without those that followed. */
  readonly taskIds: readonly GanttTaskId[]
  /** All changes, those of linked tasks included. Apply them in this order. */
  readonly changes: readonly GanttChange[]
  /** The plan after the changes. Only with planning. */
  readonly plan?: GanttPlan
}

/**
 * The fields of a task that change. `null` removes a field, and in `previous`
 * it says that there was none. So it survives JSON, which drops `undefined`.
 */
export type GanttTaskValues = Partial<Pick<GanttTask, 'title' | 'schedule'>> & {
  readonly [
    Key in Exclude<keyof GanttTask, 'id' | 'parentId' | 'title' | 'schedule'>
  ]?: NonNullable<GanttTask[Key]> | null
}

/** Where a task is. `beforeId: null` is the end of the parent's tasks. */
export interface GanttPosition {
  readonly parentId: GanttTaskId | null
  readonly beforeId: GanttTaskId | null
}

/** One change of a plan. It holds what it replaces, so it can be taken back. */
export type GanttChange =
  | {
      readonly kind: 'set-task'
      readonly taskId: GanttTaskId
      readonly values: GanttTaskValues
      /** The same fields before the change. */
      readonly previous: GanttTaskValues
    }
  | {
      readonly kind: 'add-task'
      readonly task: GanttTask
      readonly at: GanttPosition
    }
  | {
      readonly kind: 'remove-task'
      readonly task: GanttTask
      readonly at: GanttPosition
    }
  | {
      readonly kind: 'move-task'
      readonly taskId: GanttTaskId
      readonly to: GanttPosition
      readonly from: GanttPosition
    }
  | {
      readonly kind: 'add-dependency' | 'remove-dependency'
      readonly dependency: GanttDependency
      /** The one it is before in `dependencies`. `null` is the end. */
      readonly beforeId: string | null
    }
  | {
      readonly kind: 'set-assignments'
      readonly taskId: GanttTaskId
      readonly assignments: readonly GanttAssignment[]
      readonly previous: readonly GanttAssignment[]
    }

/** The application's answer to a {@link GanttChangeRequest}. */
export type GanttOutcome =
  | {
      readonly status: 'accepted'
      /** From an ID in the request to the one that was saved, for tasks and links. */
      readonly ids?: Readonly<Record<string, string>>
      /** What was really saved, with the saved IDs, when more than IDs differs. For undo. */
      readonly changes?: readonly GanttChange[]
    }
  /** A complete sentence. Shown and announced. */
  | { readonly status: 'rejected'; readonly message: string }
  /** The person gave up in a dialog of the application. */
  | { readonly status: 'canceled' }

// ---- Make and invert --------------------------------------------------------

/**
 * A `set-task` change with `previous` filled in from the task. For own columns
 * and buttons. A value of `null` removes the field.
 */
export function setGanttTask(
  task: GanttTask,
  values: GanttTaskValues,
): GanttChange {
  // `undefined` would be lost in JSON, and the field would stay.
  const orNull = (record: object) => (key: string) => [
    key,
    (Reflect.get(record, key) as unknown) ?? null,
  ]
  const keys = Object.keys(values)
  return {
    kind: 'set-task',
    taskId: task.id,
    values: Object.fromEntries(keys.map(orNull(values))) as GanttTaskValues,
    previous: Object.fromEntries(keys.map(orNull(task))) as GanttTaskValues,
  }
}

function invertGanttChange(change: GanttChange): GanttChange {
  switch (change.kind) {
    case 'set-task':
      return { ...change, values: change.previous, previous: change.values }
    case 'add-task':
      return { ...change, kind: 'remove-task' }
    case 'remove-task':
      return { ...change, kind: 'add-task' }
    case 'move-task':
      return { ...change, to: change.from, from: change.to }
    case 'add-dependency':
      return { ...change, kind: 'remove-dependency' }
    case 'remove-dependency':
      return { ...change, kind: 'add-dependency' }
    case 'set-assignments':
      return {
        ...change,
        assignments: change.previous,
        previous: change.assignments,
      }
  }
}

/** The changes that take these back, in the right order. */
export function invertGanttChanges(
  changes: readonly GanttChange[],
): readonly GanttChange[] {
  return changes.map(invertGanttChange).reverse()
}

// ---- Saved IDs --------------------------------------------------------------

/** The same change with the IDs under which the application saved it. */
function renameGanttChange(
  change: GanttChange,
  ids: Readonly<Record<string, string>>,
): GanttChange {
  const saved = (id: string): string =>
    Object.hasOwn(ids, id) ? (ids[id] ?? id) : id
  const savedOrNull = (id: string | null) => (id === null ? null : saved(id))
  const position = ({ parentId, beforeId }: GanttPosition): GanttPosition => ({
    parentId: savedOrNull(parentId),
    beforeId: savedOrNull(beforeId),
  })
  const assignment = (entry: GanttAssignment): GanttAssignment => ({
    ...entry,
    taskId: saved(entry.taskId),
  })
  switch (change.kind) {
    case 'set-task':
      return { ...change, taskId: saved(change.taskId) }
    case 'add-task':
    case 'remove-task': {
      const { task } = change
      return {
        ...change,
        task: {
          ...task,
          id: saved(task.id),
          ...(task.parentId ? { parentId: saved(task.parentId) } : {}),
        },
        at: position(change.at),
      }
    }
    case 'move-task':
      return {
        ...change,
        taskId: saved(change.taskId),
        to: position(change.to),
        from: position(change.from),
      }
    case 'add-dependency':
    case 'remove-dependency': {
      const { dependency } = change
      return {
        ...change,
        dependency: {
          ...dependency,
          id: saved(dependency.id),
          predecessorId: saved(dependency.predecessorId),
          successorId: saved(dependency.successorId),
        },
        beforeId: savedOrNull(change.beforeId),
      }
    }
    case 'set-assignments':
      return {
        ...change,
        taskId: saved(change.taskId),
        assignments: change.assignments.map(assignment),
        previous: change.previous.map(assignment),
      }
  }
}

// ---- Apply ------------------------------------------------------------------

/** A place in the order of the tasks. Its record is replaced, never changed. */
interface Slot {
  task: GanttTask
}

/**
 * The tasks while changes are applied. Siblings are in array order, and a task
 * moves together with everything below it. So tasks that are listed as the
 * chart shows them, each parent before its children, stay listed like that, and
 * a change that is taken back restores the same array.
 */
function createTaskList(tasks: readonly GanttTask[]) {
  let slots = tasks.map((task): Slot => ({ task }))
  // As in the chart, the first task with an ID is the one that counts.
  const byId = new Map<GanttTaskId, Slot>()
  for (const slot of slots) {
    if (!byId.has(slot.task.id)) byId.set(slot.task.id, slot)
  }
  // By the parent that the record names, also when there is no such task (yet).
  // Only changes of the structure need it.
  let children: Map<GanttTaskId, Set<Slot>> | undefined
  const childrenOf = (id: GanttTaskId): Set<Slot> => {
    if (!children) {
      children = new Map()
      for (const slot of byId.values()) attach(slot)
    }
    let found = children.get(id)
    if (!found) children.set(id, (found = new Set()))
    return found
  }
  const attach = (slot: Slot): void => {
    const { parentId } = slot.task
    if (parentId) childrenOf(parentId).add(slot)
  }
  const detach = (slot: Slot): void => {
    const { parentId } = slot.task
    if (parentId) childrenOf(parentId).delete(slot)
  }

  /** The task itself and all tasks below it. A parent that loops ends the walk. */
  const branch = (id: GanttTaskId): Set<Slot> => {
    const own = byId.get(id)
    const found = new Set<Slot>(own ? [own] : [])
    const add = (parentId: GanttTaskId): void => {
      for (const slot of childrenOf(parentId)) found.add(slot)
    }
    add(id)
    // The loop adds to the set that it walks.
    for (const slot of found) if (slot !== own) add(slot.task.id)
    return found
  }

  /** The parent that the chart shows: none when there is no such task. */
  const shownParent = (id: GanttTaskId | null | undefined) =>
    id && byId.has(id) ? id : null

  const indexAt = ({ parentId, beforeId }: GanttPosition): number => {
    const before = beforeId === null ? undefined : byId.get(beforeId)
    if (before && shownParent(before.task.parentId) === shownParent(parentId)) {
      const index = slots.indexOf(before)
      if (index >= 0) return index
    }
    if (parentId === null) return slots.length
    const below = branch(parentId)
    const end = slots.reduce((at, slot, i) => (below.has(slot) ? i + 1 : at), 0)
    return end || slots.length
  }

  /** Puts a task, and the tasks below it, at its place. */
  const place = (slot: Slot, at: GanttPosition): void => {
    const parentId = slot.task.parentId ?? null
    // A task whose parent is missing is shown at the root. It keeps its field.
    const isThere =
      parentId === at.parentId ||
      (at.parentId === null && shownParent(parentId) === null)
    if (!isThere) {
      const task: GanttTask = { ...slot.task, parentId: at.parentId }
      if (at.parentId === null) Reflect.deleteProperty(task, 'parentId')
      slot.task = task
    }
    byId.set(slot.task.id, slot)
    attach(slot)
    const moved = branch(slot.task.id)
    const below = slots.filter((item) => moved.has(item) && item !== slot)
    slots = slots.filter((item) => !moved.has(item))
    const index = indexAt(at)
    slots = [...slots.slice(0, index), slot, ...below, ...slots.slice(index)]
  }

  return {
    set(taskId: GanttTaskId, values: GanttTaskValues): void {
      const slot = byId.get(taskId)
      if (!slot) return
      const next: Record<string, unknown> = { ...slot.task }
      let isChanged = false
      for (const [key, value] of Object.entries(values)) {
        // The type rules these out. Text from a browser can still have them.
        if (key === 'id' || key === 'parentId') continue
        if (value === null) {
          if (!Object.hasOwn(next, key)) continue
          Reflect.deleteProperty(next, key)
        } else {
          if (Object.is(next[key], value)) continue
          next[key] = value
        }
        isChanged = true
      }
      if (isChanged) slot.task = next as unknown as GanttTask
    },
    add(task: GanttTask, at: GanttPosition): void {
      if (!byId.has(task.id)) place({ task }, at)
    },
    remove(id: GanttTaskId): void {
      const slot = byId.get(id)
      if (!slot) return
      detach(slot)
      byId.delete(id)
      slots.splice(slots.indexOf(slot), 1)
    },
    move(id: GanttTaskId, to: GanttPosition): void {
      const slot = byId.get(id)
      if (!slot) return
      if (to.parentId !== null) {
        const parent = byId.get(to.parentId)
        if (!parent || branch(id).has(parent)) return
      }
      detach(slot)
      place(slot, to)
    },
    toArray: (): readonly GanttTask[] => slots.map(({ task }) => task),
  }
}

function setAssignments(
  current: readonly GanttAssignment[],
  taskId: GanttTaskId,
  assignments: readonly GanttAssignment[],
): readonly GanttAssignment[] {
  const left = [...assignments]
  const next: GanttAssignment[] = []
  for (const entry of current) {
    if (entry.taskId !== taskId) {
      next.push(entry)
      continue
    }
    const index = left.findIndex((item) => item.resourceId === entry.resourceId)
    const [wanted] = index < 0 ? [] : left.splice(index, 1)
    if (!wanted) continue
    next.push((wanted.share ?? 1) === (entry.share ?? 1) ? entry : wanted)
  }
  return [...next, ...left]
}

/**
 * Applies changes in their order and returns a new project. The input is never
 * changed, and records that did not change keep their identity.
 *
 * Pass the `ids` of an accepted outcome to save new tasks and links under other
 * IDs: everything in `changes` that names them gets the saved ID too.
 *
 * A change is skipped when the task, the link or the new parent that it is about
 * is gone, when it adds an ID that is there already, or when it would put a task
 * below itself. When only the task that a position names as `beforeId` is gone,
 * the position is the end of the parent's tasks. A new link can name a task that
 * is not there, as in `GanttDependency`.
 */
export function applyGanttChanges(
  project: GanttProject,
  changes: readonly GanttChange[],
  options: {
    /** From an ID in `changes` to the one that was saved, for tasks and links. */
    readonly ids?: Readonly<Record<string, string>>
  } = {},
): GanttProject {
  const { ids } = options
  let tasks: ReturnType<typeof createTaskList> | undefined
  let { dependencies, assignments } = project
  const added = new Set<GanttTaskId>()
  const assigned = new Set<GanttTaskId>()
  for (const original of changes) {
    const change = ids ? renameGanttChange(original, ids) : original
    switch (change.kind) {
      case 'set-task':
        tasks ??= createTaskList(project.tasks)
        tasks.set(change.taskId, change.values)
        break
      case 'add-task':
        tasks ??= createTaskList(project.tasks)
        tasks.add(change.task, change.at)
        added.add(change.task.id)
        break
      case 'remove-task':
        tasks ??= createTaskList(project.tasks)
        tasks.remove(change.task.id)
        break
      case 'move-task':
        tasks ??= createTaskList(project.tasks)
        tasks.move(change.taskId, change.to)
        break
      case 'add-dependency': {
        const { dependency, beforeId } = change
        const list: readonly GanttDependency[] = dependencies ?? []
        if (list.some(({ id }) => id === dependency.id)) break
        const index = list.findIndex(({ id }) => id === beforeId)
        const at = index < 0 ? list.length : index
        dependencies = [...list.slice(0, at), dependency, ...list.slice(at)]
        break
      }
      case 'remove-dependency': {
        const { id } = change.dependency
        const index = dependencies?.findIndex((link) => link.id === id) ?? -1
        if (index >= 0)
          dependencies = dependencies?.filter((_, i) => i !== index)
        break
      }
      case 'set-assignments':
        assigned.add(change.taskId)
        assignments = setAssignments(
          assignments ?? [],
          change.taskId,
          change.assignments,
        )
        break
    }
  }
  // Only now, because undo can bring back the people of a task before the task.
  for (const id of assigned) {
    if (added.has(id) || project.tasks.some((task) => task.id === id)) continue
    assignments = assignments?.filter(
      (entry) =>
        entry.taskId !== id || project.assignments?.includes(entry) === true,
    )
  }
  return {
    ...project,
    ...(tasks && { tasks: tasks.toArray() }),
    ...(dependencies && { dependencies }),
    ...(assignments && { assignments }),
  }
}
