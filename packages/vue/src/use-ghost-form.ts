import {
  computed,
  ErrorCodes,
  getCurrentInstance,
  handleError,
  nextTick,
  onBeforeUnmount,
  provide,
  shallowRef,
  toValue,
  watch,
  type ComponentPublicInstance,
  type ComputedRef,
  type MaybeRefOrGetter,
} from 'vue'

import {
  attachFormErrorBridge,
  collectControlErrors,
  resolveFieldMessages,
  sameControlErrors,
  type GhostControlError,
  type GhostControlErrorSource,
  type GhostFormErrorBridge,
  type GhostFormSummaryHandle,
} from './control-error-bridge'
import {
  compareDocumentOrder,
  findInvalidControl,
  type GhostFormFieldEntry,
} from './form-field-target'
import { afterNativeFormReset, afterNativeFormResetSettled } from './form-reset'
import { isFocusable } from './get-tabbable-elements'
import {
  ghostFormContextKey,
  type GhostFormContext,
  type GhostFormDataState,
  type GhostFormFieldBindings,
  type GhostFormFieldPath,
  type GhostFormInvalidPayload,
  type GhostFormRootAttributes,
  type GhostFormSubmitPayload,
  type GhostFormSubmitResult,
  type GhostFormValidateFieldsOptions,
  type GhostFormValidateFieldsResult,
  type GhostFormValidateResult,
  type StandardSchemaV1,
  type UseGhostFormOptions,
  type UseGhostFormReturn,
} from './ghost-form'
import { isFocusInExternalTrappedScope } from './use-focus-scope'

function isThenable<T>(value: unknown): value is PromiseLike<T> {
  return (
    value !== null &&
    (typeof value === 'object' || typeof value === 'function') &&
    typeof (value as { then?: unknown }).then === 'function'
  )
}

function readPathValue(root: unknown, segments: readonly string[]): unknown {
  let current: unknown = root
  for (const segment of segments) {
    if (current === null || current === undefined) {
      return undefined
    }
    if (typeof current !== 'object' && typeof current !== 'function') {
      return undefined
    }
    current = (current as Record<string, unknown>)[segment]
  }
  return current
}

class TrackedArraySnapshot {
  readonly ref: readonly unknown[]
  readonly items: readonly unknown[]

  constructor(ref: readonly unknown[], items: readonly unknown[]) {
    this.ref = ref
    this.items = items
  }
}

function isList(value: unknown): value is TrackedArraySnapshot {
  return value instanceof TrackedArraySnapshot
}

function readTrackedPathValue(
  root: unknown,
  segments: readonly string[],
): unknown {
  const value = readPathValue(root, segments)
  if (Array.isArray(value)) {
    // Shallow slice subscribes to length and index slots without deep-watching nested items.
    return new TrackedArraySnapshot(value, value.slice())
  }
  return value
}

function hasSameItems(
  next: TrackedArraySnapshot,
  prev: TrackedArraySnapshot,
): boolean {
  return (
    next.items.length === prev.items.length &&
    next.items.every((item, index) => Object.is(item, prev.items[index]))
  )
}

function hasTrackedPathChanged(next: unknown, prev: unknown): boolean {
  if (isList(next) && isList(prev)) {
    return !Object.is(next.ref, prev.ref) || !hasSameItems(next, prev)
  }
  const nextRaw = isList(next) ? next.ref : next
  const prevRaw = isList(prev) ? prev.ref : prev
  return !Object.is(nextRaw, prevRaw)
}

/** The values at the tracked paths, and at every path above them. */
type ValueSnapshot = Map<string, unknown>

/** `path` and every path above it, from the longest: `a.0.b`, `a.0`, `a`. */
function withParents(path: string): string[] {
  const result = [path]
  for (
    let end = path.lastIndexOf('.');
    end > 0;
    end = path.lastIndexOf('.', end - 1)
  ) {
    result.push(path.slice(0, end))
  }
  return result
}

/**
 * Where the row at an index of `before` is in `now`, or null once it is gone.
 * Rows are recognized by identity. Without one (plain strings, an object that is
 * in the list twice, or a list the app rebuilt from copies) a row stays where it
 * was.
 */
function followRows(
  before: readonly unknown[],
  now: readonly unknown[],
): (index: number) => number | null {
  function indexRows(rows: readonly unknown[]): Map<unknown, number> {
    const result = new Map<unknown, number>()
    rows.forEach((row, index) => {
      if (row !== null && typeof row === 'object') {
        // -1: in the list twice, so it does not name one row.
        result.set(row, result.has(row) ? -1 : index)
      }
    })
    return result
  }
  const oldRows = indexRows(before)
  const newRows = indexRows(now)

  return (index) => {
    const row = before[index]
    const target = newRows.get(row)
    if (oldRows.get(row) === index && target !== undefined && target >= 0) {
      return target
    }
    const isTaken = target === undefined && (oldRows.get(now[index]) ?? -1) >= 0
    return index < Math.min(before.length, now.length) && !isTaken
      ? index
      : null
  }
}

/**
 * Returns where the value at a path of `before` is now: the same path, a new
 * index for a row that moved, or null for a row that is gone.
 */
function followPaths(
  before: ValueSnapshot,
  read: (path: string) => unknown,
): (path: string) => string | null {
  const lists = new Map<string, ((index: number) => number | null) | null>()

  return (path) => {
    const next: string[] = []
    let prefix = ''
    for (const segment of path.split('.')) {
      const list = before.get(prefix)
      let target: number | string | null = segment
      if (isList(list) && /^\d+$/.test(segment)) {
        let follow = lists.get(prefix)
        if (follow === undefined) {
          const now = read(next.join('.'))
          follow =
            isList(now) && !hasSameItems(now, list)
              ? followRows(list.items, now.items)
              : null
          lists.set(prefix, follow)
        }
        if (follow) target = follow(Number(segment))
      }
      if (target === null) return null
      next.push(String(target))
      prefix = prefix ? `${prefix}.${segment}` : segment
    }
    return next.join('.')
  }
}

function isDiscoverableContainer(value: unknown): value is object {
  if (typeof value !== 'object' || value === null) {
    return false
  }
  if (
    value instanceof Date ||
    value instanceof URL ||
    value instanceof RegExp ||
    value instanceof Map ||
    value instanceof Set
  ) {
    return false
  }
  if (typeof File !== 'undefined' && value instanceof File) {
    return false
  }
  if (typeof Blob !== 'undefined' && value instanceof Blob) {
    return false
  }
  return true
}

const AUTO_DISCOVER_MAX_PATHS = 64
const AUTO_DISCOVER_MAX_KEYS_PER_OBJECT = 32
const AUTO_DISCOVER_MAX_DEPTH = 4

function discoverInitialPaths(root: unknown): string[] {
  const discovered: string[] = []
  function visit(value: unknown, prefix: string, depth: number): void {
    if (
      discovered.length >= AUTO_DISCOVER_MAX_PATHS ||
      depth >= AUTO_DISCOVER_MAX_DEPTH
    ) {
      if (prefix) discovered.push(prefix)
      return
    }
    if (!isDiscoverableContainer(value)) {
      if (prefix) discovered.push(prefix)
      return
    }
    if (Array.isArray(value)) {
      if (prefix) discovered.push(prefix)
      if (value.length > AUTO_DISCOVER_MAX_KEYS_PER_OBJECT) {
        return
      }
      for (let index = 0; index < value.length; index += 1) {
        if (discovered.length >= AUTO_DISCOVER_MAX_PATHS) break
        const nextPath = prefix ? `${prefix}.${String(index)}` : String(index)
        visit(value[index], nextPath, depth + 1)
      }
      return
    }
    const keys = Object.keys(value)
    if (keys.length === 0 || keys.length > AUTO_DISCOVER_MAX_KEYS_PER_OBJECT) {
      if (prefix) discovered.push(prefix)
      return
    }
    if (prefix) discovered.push(prefix)
    for (const key of keys) {
      if (discovered.length >= AUTO_DISCOVER_MAX_PATHS) break
      const nextPath = prefix ? `${prefix}.${key}` : key
      visit((value as Record<string, unknown>)[key], nextPath, depth + 1)
    }
  }
  if (isDiscoverableContainer(root) && !Array.isArray(root)) {
    visit(root, '', 0)
  }
  return discovered
}

interface PartitionedIssues {
  readonly byPath: Record<string, readonly string[]>
  readonly issuesByPath: Record<string, readonly StandardSchemaV1.Issue[]>
  readonly formErrors: readonly string[]
  readonly formIssues: readonly StandardSchemaV1.Issue[]
  readonly allIssues: readonly StandardSchemaV1.Issue[]
}

interface AppError {
  issues: readonly StandardSchemaV1.Issue[]
  /** The value it describes changed, so the next check clears it. */
  isAnswered: boolean
}

function resolveIssuePath(issue: StandardSchemaV1.Issue): string | null {
  if (!issue.path || issue.path.length === 0) {
    return null
  }
  const keys: string[] = []
  for (const segment of issue.path) {
    const key =
      typeof segment === 'object' && 'key' in segment ? segment.key : segment
    // Symbol segments cannot match template string `name` props; route to formErrors.
    if (typeof key === 'symbol') {
      return null
    }
    keys.push(String(key))
  }
  const joined = keys.join('.')
  return joined.length > 0 ? joined : null
}

function createPathRecord<T>(): Record<string, T> {
  return Object.create(null) as Record<string, T>
}

function getOwnPathValue<T>(
  record: Readonly<Record<string, T>>,
  key: string,
): T | undefined {
  return Object.hasOwn(record, key) ? record[key] : undefined
}

function partitionIssues(
  issues: readonly StandardSchemaV1.Issue[],
): PartitionedIssues {
  const byPathMutable = createPathRecord<string[]>()
  const issuesByPathMutable = createPathRecord<StandardSchemaV1.Issue[]>()
  const formErrors: string[] = []
  const formIssues: StandardSchemaV1.Issue[] = []
  const allIssues: StandardSchemaV1.Issue[] = []

  for (const issue of issues) {
    allIssues.push(issue)
    const path = resolveIssuePath(issue)
    if (path === null) {
      formErrors.push(issue.message)
      formIssues.push(issue)
    } else {
      const bucket = getOwnPathValue(byPathMutable, path)
      if (bucket) {
        bucket.push(issue.message)
      } else {
        byPathMutable[path] = [issue.message]
      }
      const issueBucket = getOwnPathValue(issuesByPathMutable, path)
      if (issueBucket) {
        issueBucket.push(issue)
      } else {
        issuesByPathMutable[path] = [issue]
      }
    }
  }

  return {
    byPath: byPathMutable,
    issuesByPath: issuesByPathMutable,
    formErrors,
    formIssues,
    allIssues,
  }
}

/** Points issues at the current index of their row, without those of gone rows. */
function moveIssues(
  issues: readonly StandardSchemaV1.Issue[],
  follow: (path: string) => string | null,
): readonly StandardSchemaV1.Issue[] {
  return issues.flatMap((issue) => {
    const path = resolveIssuePath(issue)
    const target = path === null ? null : follow(path)
    if (path === target) return [issue]
    if (target === null) return []
    const keys = target.split('.')
    return [
      {
        ...issue,
        message: issue.message,
        path: issue.path?.map((segment, index) => {
          const key = keys[index] ?? ''
          const old = typeof segment === 'object' ? segment.key : segment
          const next = typeof old === 'number' ? Number(key) : key
          return typeof segment === 'object' ? { ...segment, key: next } : next
        }),
      },
    ]
  })
}

function resolveHtmlFormElement(
  target: Element | ComponentPublicInstance | null,
): HTMLFormElement | null {
  if (typeof HTMLFormElement === 'undefined' || target === null) {
    return null
  }
  if (target instanceof HTMLFormElement) {
    return target
  }
  if (typeof target === 'object' && '$el' in target) {
    const el = (target as { $el?: unknown }).$el
    return el instanceof HTMLFormElement ? el : null
  }
  return null
}

/** `path` is one of `paths`, or below one of them. */
function isCoveredPath(path: string, paths: readonly string[]): boolean {
  return paths.some((root) => path === root || path.startsWith(`${root}.`))
}

/**
 * Schema-backed form orchestration built on Standard Schema v1 (`~standard`),
 * progressive error visibility, monotonic async epochs, and native reset
 * suppression.
 */
export function useGhostForm<TValues>(
  options: Omit<
    UseGhostFormOptions<StandardSchemaV1<TValues>, TValues>,
    'schema' | 'values'
  > & { schema?: undefined; values: MaybeRefOrGetter<TValues> },
): UseGhostFormReturn<StandardSchemaV1<TValues>, TValues>
export function useGhostForm<
  TSchema extends StandardSchemaV1 = StandardSchemaV1,
  TValues = StandardSchemaV1.InferInput<TSchema>,
>(
  options: UseGhostFormOptions<TSchema, TValues>,
): UseGhostFormReturn<TSchema, TValues>
export function useGhostForm<
  TSchema extends StandardSchemaV1 = StandardSchemaV1,
  TValues = StandardSchemaV1.InferInput<TSchema>,
>(
  options: UseGhostFormOptions<TSchema, TValues>,
): UseGhostFormReturn<TSchema, TValues> {
  type TOutput = StandardSchemaV1.InferOutput<TSchema>

  const instance = getCurrentInstance()
  const element = shallowRef<HTMLFormElement | null>(null)

  // The latest schema result (or `initialIssues`), limited to revealed paths.
  const schemaErrors = shallowRef(partitionIssues(options.initialIssues ?? []))
  // Errors the app set itself, by path ('' for the form). A schema result says
  // nothing about them, so they are a layer of their own that a check only
  // clears once the user has answered them.
  const appErrors = shallowRef<ReadonlyMap<string, AppError>>(new Map())
  const committed = computed(() =>
    appErrors.value.size === 0
      ? schemaErrors.value
      : partitionIssues([
          ...schemaErrors.value.allIssues,
          ...[...appErrors.value.values()].flatMap((error) => error.issues),
        ]),
  )

  // Control errors (date picker spec FE4) are a separate layer from schema and
  // app errors: the control owns them, so `clearErrors`,
  // `setFieldErrors`, and `setFormErrors` never touch them, and reads merge
  // them per FE2 instead of storing them.
  interface ControlSourceEntry {
    readonly path: string
    readonly source: GhostControlErrorSource
  }
  const controlSources = shallowRef<readonly ControlSourceEntry[]>([])

  const controlErrorsByPath = computed<
    ReadonlyMap<string, readonly GhostControlError[]>
  >((previous) => {
    const grouped = new Map<string, GhostControlErrorSource[]>()
    for (const entry of controlSources.value) {
      const list = grouped.get(entry.path)
      if (list) {
        list.push(entry.source)
      } else {
        grouped.set(entry.path, [entry.source])
      }
    }
    const result = new Map<string, readonly GhostControlError[]>()
    for (const [path, sources] of grouped) {
      const errors = collectControlErrors(sources)
      if (errors.length > 0) {
        result.set(path, errors)
      }
    }
    // Keep the previous map when nothing changed (see sameControlErrors).
    if (
      previous?.size === result.size &&
      [...result].every(([path, errors]) =>
        sameControlErrors(previous.get(path), errors),
      )
    ) {
      return previous
    }
    return result
  })

  function controlIssuesFor(path: string): StandardSchemaV1.Issue[] {
    const errors = controlErrorsByPath.value.get(path)
    if (!errors) {
      return []
    }
    const segments = path.split('.')
    return errors.map((error) => ({ message: error.message, path: segments }))
  }

  /** Control issues for every path, appended after schema issues. */
  function collectControlIssues(): StandardSchemaV1.Issue[] {
    const result: StandardSchemaV1.Issue[] = []
    for (const path of controlErrorsByPath.value.keys()) {
      result.push(...controlIssuesFor(path))
    }
    return result
  }

  function markControlsAttempted(paths?: readonly string[]): void {
    for (const entry of controlSources.value) {
      if (paths === undefined || paths.includes(entry.path)) {
        entry.source.markAttempted()
      }
    }
  }

  function clearControlsAttempted(): void {
    for (const entry of controlSources.value) {
      entry.source.clearAttempted()
    }
  }

  function mergedFieldErrors(path: string): readonly string[] {
    const formMessages = getOwnPathValue(committed.value.byPath, path) ?? []
    const errors = controlErrorsByPath.value.get(path)
    return errors ? resolveFieldMessages(formMessages, errors) : formMessages
  }

  const mountedFields = shallowRef<readonly GhostFormFieldEntry[]>([])
  const summaries = shallowRef<readonly GhostFormSummaryHandle[]>([])

  const errorBridge: GhostFormErrorBridge = {
    register(path, source) {
      const entry: ControlSourceEntry = { path, source }
      controlSources.value = [...controlSources.value, entry]
      return () => {
        controlSources.value = controlSources.value.filter(
          (candidate) => candidate !== entry,
        )
      }
    },
    registerField(path, handle) {
      const entry: GhostFormFieldEntry = { path, handle }
      mountedFields.value = [...mountedFields.value, entry]
      return () => {
        mountedFields.value = mountedFields.value.filter(
          (candidate) => candidate !== entry,
        )
      }
    },
    registerSummary(handle) {
      summaries.value = [...summaries.value, handle]
      return () => {
        summaries.value = summaries.value.filter(
          (candidate) => candidate !== handle,
        )
      }
    },
    fields: () => mountedFields.value,
    summaries: () => summaries.value,
    fieldErrors: () => fieldErrors.value,
    formErrors: () => formErrors.value,
    hasSubmitted: () => hasSubmittedState.value,
    isAttempting: () => isSubmittingState.value || isFocusPending.value,
  }

  const isValidatingState = shallowRef(false)
  const isSubmittingState = shallowRef(false)
  // A submit ended with errors and moves focus after the next DOM update.
  const isFocusPending = shallowRef(false)
  const hasSubmittedState = shallowRef(false)
  const submitCountState = shallowRef(0)
  const isValidating = computed(() => isValidatingState.value)
  const isSubmitting = computed(() => isSubmittingState.value)
  const hasSubmitted = computed(() => hasSubmittedState.value)
  const submitCount = computed(() => submitCountState.value)

  let revealedPaths = new Set<string>()
  // Paths that an answered validateFields() revealed together with everything
  // below them, so `guests` keeps revealing (and re-checking on edit)
  // `guests.0.name`, also when that field had no issue at the time of the call.
  let revealedRoots = new Set<string>()

  function isRevealed(path: string): boolean {
    if (revealedPaths.has(path)) return true
    if (revealedRoots.size > 0 && isCoveredPath(path, [...revealedRoots])) {
      return true
    }
    // A step that still waits for its answer reveals its paths too; one that
    // was superseded is no longer in the set.
    for (const step of pendingSteps) {
      if (isCoveredPath(path, step.paths)) return true
    }
    return false
  }
  const touchedPaths = shallowRef(new Set<string>())
  const dirtyPaths = shallowRef(new Set<string>())

  // Additive suppression holds keep `isResetting` true across overlapping
  // imperative and native reset batches until every macrotask and flush settles.
  const activeResetHolds = new Set<symbol>()
  const pendingResetCancels = new Set<() => void>()

  let validationEpoch = 0
  let submitEpoch = 0
  // Counts the explicit requests (submit, validate, validateFields, reset and
  // unmount) that make a running validateFields() answer unnecessary. Checks
  // for an edit or a blur do not count: the step still needs its answer.
  let explicitEpoch = 0
  let isUnmounted = false

  // Resolves, and is replaced, whenever a pass starts or a check is
  // cancelled, so a waiting validateFields() follows the replacement or
  // returns `superseded` without waiting for the stale schema call to end.
  let changeSignal = createChangeSignal()

  function createChangeSignal(): {
    promise: Promise<void>
    notify: () => void
  } {
    let notify!: () => void
    const promise = new Promise<void>((resolve) => {
      notify = resolve
    })
    return { promise, notify }
  }

  function notifyChange(): void {
    const current = changeSignal
    changeSignal = createChangeSignal()
    current.notify()
  }

  function supersedeSteps(): void {
    explicitEpoch += 1
    pendingSteps.clear()
    notifyChange()
  }

  /** The latest pass of runValidationPass, so an overtaken step check can wait for it. */
  let latestPass: {
    readonly runId: number
    readonly done: Promise<ValidationPassOutcome>
  } | null = null

  interface PendingStep {
    /** The step's paths, kept at the current index of their rows. */
    paths: readonly string[]
  }
  // Steps waiting for an answer. They reveal their paths while they wait, and
  // their paths follow rows that move.
  const pendingSteps = new Set<PendingStep>()

  function isDisposed(): boolean {
    return isUnmounted
  }

  function isCurrentValidation(runId: number): boolean {
    return !isUnmounted && runId === validationEpoch
  }

  function isCurrentSubmit(submitId: number): boolean {
    return !isUnmounted && submitId === submitEpoch
  }

  function isResetting(): boolean {
    return activeResetHolds.size > 0
  }

  function acquireResetSuppression(): symbol {
    const hold = Symbol('ghost-form-reset-hold')
    activeResetHolds.add(hold)
    return hold
  }

  function releaseResetSuppression(hold: symbol): void {
    activeResetHolds.delete(hold)
  }

  // `initialIssues` count as a submit, without invoking validate().
  if (schemaErrors.value.allIssues.length > 0) {
    for (const path of Object.keys(schemaErrors.value.byPath)) {
      revealedPaths.add(path)
    }
    hasSubmittedState.value = true
  }

  interface PathTracker {
    /** Mounted fields with this path. */
    mountedCount: number
    /** The path and those above it, which hold the lists its rows are in. */
    readonly keys: readonly string[]
  }

  const pathTrackers = new Map<string, PathTracker>()
  // One cached reader for each path, so an edit re-reads that path only.
  const pathValues = new Map<string, ComputedRef<unknown>>()
  // Only the snapshot reads this, so tracking a path never re-renders a field.
  const trackedVersion = shallowRef(0)
  let trackedCount = 0
  const currentSnapshot = computed<ValueSnapshot>(() => {
    // Reading the version is what re-runs this when a path is added.
    if (trackedVersion.value === 0) return new Map<string, unknown>()
    return takeSnapshot((key) => pathValues.get(key)?.value)
  })
  /** The values that the state below was last brought up to date with. */
  let latest: ValueSnapshot = new Map()
  const editedPaths = new Set<string>()
  /** The rows are being moved, so a blur is not the user leaving a field. */
  let isMovingRows = false

  function readPath(path: string): unknown {
    return readTrackedPathValue(toValue(options.values), path.split('.'))
  }

  function takeSnapshot(read: (path: string) => unknown): ValueSnapshot {
    const snapshot: ValueSnapshot = new Map()
    for (const { keys } of pathTrackers.values()) {
      for (const key of keys) {
        if (snapshot.has(key)) break
        snapshot.set(key, read(key))
      }
    }
    return snapshot
  }

  function trackPath(path: string): PathTracker {
    const existing = pathTrackers.get(path)
    if (existing) return existing
    const tracker: PathTracker = { mountedCount: 0, keys: withParents(path) }
    pathTrackers.set(path, tracker)
    for (const key of tracker.keys) {
      let value = pathValues.get(key)
      if (!value) {
        value = computed(() => readPath(key))
        pathValues.set(key, value)
      }
      if (!latest.has(key)) latest.set(key, value.value)
    }
    trackedCount += 1
    trackedVersion.value = trackedCount
    return tracker
  }

  /** Moves everything the form knows about a path along with its row. */
  function moveState(follow: (path: string) => string | null): void {
    function movePaths(paths: Set<string>): Set<string> {
      const next = new Set<string>()
      let isMoved = false
      for (const path of paths) {
        const target = follow(path)
        if (target !== null) next.add(target)
        if (target !== path) isMoved = true
      }
      return isMoved ? next : paths
    }
    for (const step of pendingSteps) {
      step.paths = step.paths.flatMap((path) => follow(path) ?? [])
    }
    revealedPaths = movePaths(revealedPaths)
    revealedRoots = movePaths(revealedRoots)
    touchedPaths.value = movePaths(touchedPaths.value)
    dirtyPaths.value = movePaths(dirtyPaths.value)

    if (committed.value.allIssues.length === 0) return
    schemaErrors.value = partitionIssues(
      moveIssues(schemaErrors.value.allIssues, follow),
    )
    const nextAppErrors = new Map<string, AppError>()
    for (const [path, error] of appErrors.value) {
      const target = follow(path)
      if (target === null) continue
      // Keep the object: a running check may hold it as answered.
      error.issues = moveIssues(error.issues, follow)
      nextAppErrors.set(target, error)
    }
    appErrors.value = nextAppErrors
  }

  /**
   * Browsers drop the focus of an element that is moved, and Vue moves the
   * elements of a list after this. Gives the focus back unless the element is
   * gone or something else took it.
   */
  function keepFocus(): void {
    const focused = element.value?.ownerDocument.activeElement
    if (
      !(focused instanceof HTMLElement) ||
      !element.value?.contains(focused)
    ) {
      return
    }
    isMovingRows = true
    void nextTick(() => {
      isMovingRows = false
      const { activeElement, body } = focused.ownerDocument
      if (focused.isConnected && activeElement === body) {
        focused.focus({ preventScroll: true })
      }
    })
  }

  /**
   * Brings the state up to date with the values: state follows its row first,
   * then what differs in place counts as an edit. Runs before anything that
   * names a path, so a path always means the row that is there now.
   */
  function syncPaths(): void {
    const before = latest
    latest = currentSnapshot.value
    if (latest === before || isResetting() || isUnmounted) return

    // Most changes are one value. Rows only have to be matched when a list
    // changed, and then every path below it may be another row's.
    let paths = [...before.keys()].filter(
      (path) => latest.has(path) && latest.get(path) !== before.get(path),
    )
    let follow = (path: string): string | null => path
    if (paths.some((path) => isList(before.get(path)))) {
      paths = [...before.keys()]
      follow = followPaths(before, readPath)
      moveState(follow)
      // An edit of a moved row still counts, also without a field at its path.
      for (const path of [...pathTrackers.keys()]) {
        const target = follow(path)
        if (target !== null) trackPath(target)
      }
      keepFocus()
    }
    for (const path of paths) {
      const value = before.get(path)
      if (!isList(value) && !pathTrackers.has(path)) continue
      const target = follow(path)
      if (
        target === null ||
        !hasTrackedPathChanged(
          latest.has(target) ? latest.get(target) : readPath(target),
          value,
        )
      ) {
        continue
      }
      editedPaths.add(target)
      for (const [key, error] of appErrors.value) {
        if (target === key || target.startsWith(`${key}.`)) {
          error.isAnswered = true
        }
      }
      if (!dirtyPaths.value.has(target)) {
        dirtyPaths.value = new Set(dirtyPaths.value).add(target)
      }
    }
  }

  function validateEdits(): void {
    const paths = [...editedPaths]
    editedPaths.clear()
    if (paths.length === 0 || isResetting() || isUnmounted) return

    const validateOn = toValue(options.validateOn) ?? 'submit'
    const revalidateOn = toValue(options.revalidateOn) ?? 'change'
    const isFirstCheck = !hasSubmitted.value && validateOn === 'change'
    if (isFirstCheck) {
      for (const path of paths) revealedPaths.add(path)
    }
    if (
      isFirstCheck ||
      (revalidateOn === 'change' &&
        (hasSubmitted.value || paths.some((path) => isRevealed(path))))
    ) {
      void runBackgroundValidation().catch(forwardVueError)
    }
  }

  for (const initialPath of discoverInitialPaths(toValue(options.values))) {
    trackPath(initialPath)
  }
  for (const issuePath of Object.keys(schemaErrors.value.byPath)) {
    trackPath(issuePath)
  }
  watch(currentSnapshot, () => {
    syncPaths()
    validateEdits()
  })

  function forwardVueError(error: unknown): void {
    if (isUnmounted) {
      return
    }
    if (instance) {
      // Validation runs from change, blur, and submit handlers, so report it as
      // an event-handler error to the app errorHandler.
      handleError(error, instance, ErrorCodes.COMPONENT_EVENT_HANDLER)
    } else {
      throw error
    }
  }

  function applyPartitionedResult(
    partitioned: PartitionedIssues,
    revealAll: boolean,
  ): void {
    if (revealAll) {
      for (const path of Object.keys(partitioned.byPath)) {
        revealedPaths.add(path)
      }
      schemaErrors.value = partitioned
      return
    }
    // Schema form errors stay hidden until a submit.
    schemaErrors.value = partitionIssues(
      partitioned.allIssues.filter((issue) =>
        isRevealed(resolveIssuePath(issue) ?? ''),
      ),
    )
  }

  function dropAppErrors(errors: Iterable<AppError>): void {
    const dropped = new Set(errors)
    if (dropped.size === 0) return
    appErrors.value = new Map(
      [...appErrors.value].filter(([, error]) => !dropped.has(error)),
    )
  }

  /** Replaces every error at `key` ('' for the form) with the app's own. */
  function setAppError(key: string, messages: readonly string[]): void {
    syncPaths()
    schemaErrors.value = partitionIssues(
      schemaErrors.value.allIssues.filter(
        (issue) => (resolveIssuePath(issue) ?? '') !== key,
      ),
    )
    const next = new Map(appErrors.value)
    next.delete(key)
    if (messages.length > 0) {
      const path = key ? { path: key.split('.') } : {}
      next.set(key, {
        issues: messages.map((message) => ({ message, ...path })),
        isAnswered: false,
      })
    }
    appErrors.value = next
  }

  /**
   * The issues of a result at the rows they are about now. When all of those
   * rows are gone they stay as reported: the result still has no output.
   */
  function rowIssues(
    result: StandardSchemaV1.Result<TOutput>,
    moved: PartitionedIssues | undefined,
  ): readonly StandardSchemaV1.Issue[] {
    return moved?.allIssues.length ? moved.allIssues : (result.issues ?? [])
  }

  function executeValidation():
    | StandardSchemaV1.Result<TOutput>
    | Promise<StandardSchemaV1.Result<TOutput>> {
    const schema = toValue(options.schema)
    const currentValues = toValue(options.values)
    if (!schema) return { value: currentValues as TOutput }
    const schemaOptions = toValue(options.schemaOptions)
    return schema['~standard'].validate(currentValues, schemaOptions)
  }

  interface ValidationPassOutcome {
    aborted: boolean
    result?: StandardSchemaV1.Result<TOutput>
    partitioned?: PartitionedIssues
    follow?: (path: string) => string | null
  }

  function runValidationPass(
    revealAll: boolean,
  ): Promise<ValidationPassOutcome> {
    syncPaths()
    const runId = validationEpoch + 1
    const done = runValidationPassAt(revealAll)
    latestPass = { runId, done }
    notifyChange()
    return done
  }

  async function runValidationPassAt(
    revealAll: boolean,
  ): Promise<ValidationPassOutcome> {
    const started = latest
    const runId = ++validationEpoch
    // Errors set, or answered, while this check runs wait for the next one.
    const answered = [...appErrors.value.values()].filter(
      (error) => error.isAnswered,
    )
    let rawResult:
      | StandardSchemaV1.Result<TOutput>
      | Promise<StandardSchemaV1.Result<TOutput>>
    try {
      rawResult = executeValidation()
    } catch (error) {
      if (isCurrentValidation(runId)) {
        isValidatingState.value = false
      }
      throw error
    }

    let resolved: StandardSchemaV1.Result<TOutput>
    if (isThenable<StandardSchemaV1.Result<TOutput>>(rawResult)) {
      isValidatingState.value = true
      try {
        resolved = await Promise.resolve(rawResult)
      } catch (error) {
        if (!isCurrentValidation(runId)) {
          // Swallow stale validation rejections so cancelled checks never
          // surface unhandled rejections.
          return { aborted: true }
        }
        isValidatingState.value = false
        throw error
      }
    } else {
      resolved = rawResult
    }

    if (!isCurrentValidation(runId)) {
      return { aborted: true }
    }

    isValidatingState.value = false

    // Rows may have moved while an async check ran.
    syncPaths()
    const follow = followPaths(started, readPath)
    const partitioned = partitionIssues(
      moveIssues(resolved.issues ?? [], follow),
    )
    for (const path of Object.keys(partitioned.byPath)) {
      trackPath(path)
    }
    applyPartitionedResult(partitioned, revealAll || hasSubmitted.value)
    dropAppErrors(answered)

    return {
      aborted: false,
      result: resolved,
      partitioned,
      follow,
    }
  }

  async function runBackgroundValidation(): Promise<void> {
    await runValidationPass(hasSubmitted.value)
  }

  async function validate(): Promise<GhostFormValidateResult<TOutput>> {
    supersedeSteps()
    hasSubmittedState.value = true
    dropAppErrors(appErrors.value.values())
    markControlsAttempted()
    const outcome = await runValidationPass(true)
    if (outcome.aborted || !outcome.result) {
      return { valid: false, issues: [] }
    }
    // Read control errors once validation settles, so a change during an
    // async schema check is reflected.
    const issues = [
      ...rowIssues(outcome.result, outcome.partitioned),
      ...collectControlIssues(),
    ]
    if (issues.length > 0) {
      return { valid: false, issues }
    }
    return {
      valid: true,
      output: (outcome.result as StandardSchemaV1.SuccessResult<TOutput>).value,
      issues: [],
    }
  }

  async function validateField(
    path: GhostFormFieldPath<TValues>,
  ): Promise<readonly StandardSchemaV1.Issue[]> {
    const key = path
    syncPaths()
    trackPath(key)
    revealedPaths.add(key)
    const appError = appErrors.value.get(key)
    if (appError) dropAppErrors([appError])
    markControlsAttempted([key])
    const outcome = await runValidationPass(hasSubmitted.value)
    if (outcome.aborted || !outcome.partitioned) {
      return []
    }
    const current = outcome.follow?.(key) ?? key
    return [
      ...(getOwnPathValue(outcome.partitioned.issuesByPath, current) ?? []),
      ...controlIssuesFor(current),
    ]
  }

  /** The path of the field an invalid control in the page belongs to. */
  function controlPath(
    candidate: HTMLElement,
    formEl: HTMLFormElement,
  ): string | null {
    const roots = new Map<Element, string>()
    for (const { path, handle } of mountedFields.value) {
      const root = handle.element()
      if (root) roots.set(root, path)
    }
    for (
      let node: Element | null = candidate;
      node && node !== formEl;
      node = node.parentElement
    ) {
      const path = roots.get(node)
      if (path !== undefined) return path
    }
    // A control bound with `fieldProps(path)` carries the path as its name.
    return candidate.getAttribute('name')
  }

  async function validateFields(
    paths: readonly GhostFormFieldPath<TValues>[],
    fieldsOptions: GhostFormValidateFieldsOptions = {},
  ): Promise<GhostFormValidateFieldsResult> {
    if (isDisposed()) return { status: 'superseded' }
    supersedeSteps()
    const callId = explicitEpoch
    const isSuperseded = () => isDisposed() || callId !== explicitEpoch
    const keys = [...new Set<string>(paths)].filter(Boolean)
    if (keys.length === 0) return { status: 'valid' }

    syncPaths()
    for (const key of keys) trackPath(key)
    dropAppErrors(
      [...appErrors.value].flatMap(([key, error]) =>
        key && isCoveredPath(key, keys) ? [error] : [],
      ),
    )
    markControlsAttempted(
      controlSources.value
        .map((entry) => entry.path)
        .filter((path) => isCoveredPath(path, keys)),
    )

    const step: PendingStep = { paths: keys }
    pendingSteps.add(step)
    let outcome: ValidationPassOutcome
    try {
      let runId = validationEpoch + 1
      let pass = runValidationPass(hasSubmitted.value)
      for (;;) {
        const changed = changeSignal.promise
        const settled = await Promise.race([
          pass.then(
            (value) => ({ value }),
            (error: unknown) => ({ error }),
          ),
          changed.then(() => null),
        ])
        if (isSuperseded()) return { status: 'superseded' }
        if (settled !== null && 'error' in settled) throw settled.error
        if (
          settled !== null &&
          !settled.value.aborted &&
          runId === validationEpoch
        ) {
          outcome = settled.value
          break
        }
        // A check for an edit, a blur or validateField() overtook this one:
        // its answer covers these paths too. Without a newer pass (all errors
        // were cleared) ask again.
        if (latestPass && latestPass.runId > runId) {
          runId = latestPass.runId
          pass = latestPass.done
        } else if (runId !== validationEpoch || settled !== null) {
          runId = validationEpoch + 1
          pass = runValidationPass(hasSubmitted.value)
        }
      }
    } finally {
      pendingSteps.delete(step)
    }

    // Answered: the step's paths stay revealed, as after validateField().
    const current = step.paths
    for (const path of current) revealedRoots.add(path)
    const issues = [
      ...(outcome.partitioned?.allIssues ?? []).filter((issue) => {
        const path = resolveIssuePath(issue)
        return path !== null && isCoveredPath(path, current)
      }),
      ...[...controlErrorsByPath.value.keys()]
        .filter((path) => isCoveredPath(path, current))
        .flatMap((path) => controlIssuesFor(path)),
    ]
    if (issues.length === 0) return { status: 'valid' }

    if (fieldsOptions.focusInvalid) {
      await nextTick()
      const formEl = element.value
      if (
        formEl?.isConnected &&
        !isSuperseded() &&
        !isFocusInExternalTrappedScope(formEl)
      ) {
        findInvalidControl(formEl, (candidate) => {
          const path = controlPath(candidate, formEl)
          return path !== null && isCoveredPath(path, step.paths)
        })?.focus()
      }
    }
    return { status: 'invalid', issues }
  }

  async function submit(
    event: SubmitEvent | null = null,
  ): Promise<GhostFormSubmitResult<TOutput>> {
    if (isSubmittingState.value || isDisposed()) {
      return { status: 'ignored' }
    }
    supersedeSteps()

    // Taken before validation: `output` comes from these values, and an edit
    // during an async check does not always restart it.
    const started = takeSnapshot(readPath)

    const currentSubmitId = ++submitEpoch
    isSubmittingState.value = true
    hasSubmittedState.value = true
    submitCountState.value += 1
    dropAppErrors(appErrors.value.values())
    // Reveal control errors that wait for a validation attempt (uncommitted
    // drafts, required) without committing drafts. `novalidate` suppresses the
    // native `invalid` event that would otherwise do this.
    markControlsAttempted()

    const runId = ++validationEpoch
    let rawResult:
      | StandardSchemaV1.Result<TOutput>
      | Promise<StandardSchemaV1.Result<TOutput>>
    try {
      rawResult = executeValidation()
    } catch (error) {
      if (isCurrentValidation(runId)) {
        isValidatingState.value = false
      }
      if (isCurrentSubmit(currentSubmitId)) {
        isSubmittingState.value = false
      }
      throw error
    }

    let resolved: StandardSchemaV1.Result<TOutput>
    if (isThenable<StandardSchemaV1.Result<TOutput>>(rawResult)) {
      isValidatingState.value = true
      try {
        resolved = await Promise.resolve(rawResult)
      } catch (error) {
        if (!isCurrentValidation(runId)) {
          if (isCurrentSubmit(currentSubmitId)) {
            isSubmittingState.value = false
          }
          return { status: 'aborted' }
        }
        isValidatingState.value = false
        if (isCurrentSubmit(currentSubmitId)) {
          isSubmittingState.value = false
        }
        throw error
      }
    } else {
      resolved = rawResult
    }

    if (!isCurrentValidation(runId) || !isCurrentSubmit(currentSubmitId)) {
      if (isCurrentSubmit(currentSubmitId)) {
        isSubmittingState.value = false
      }
      return { status: 'aborted' }
    }

    isValidatingState.value = false

    let issues: readonly StandardSchemaV1.Issue[]
    let partitioned: PartitionedIssues
    try {
      syncPaths()
      partitioned = partitionIssues(
        moveIssues(resolved.issues ?? [], followPaths(started, readPath)),
      )
      issues = rowIssues(resolved, partitioned)
      for (const path of Object.keys(partitioned.byPath)) {
        trackPath(path)
      }
      applyPartitionedResult(partitioned, true)
    } catch (error) {
      if (isCurrentSubmit(currentSubmitId)) {
        isSubmittingState.value = false
      }
      throw error
    }

    const currentValues = toValue(options.values)
    // Control errors block submit like schema issues: a rejected draft typed
    // over a valid committed value must not submit the stale value.
    const submitIssues = [...issues, ...collectControlIssues()]

    if (submitIssues.length > 0) {
      if (isCurrentSubmit(currentSubmitId)) {
        isFocusPending.value = true
        isSubmittingState.value = false
      }
      const invalidPayload: GhostFormInvalidPayload<TValues> = {
        issues: submitIssues,
        fieldErrors: fieldErrors.value,
        formErrors: formErrors.value,
        values: currentValues,
        event,
      }
      try {
        options.onInvalid?.(invalidPayload)

        if (toValue(options.focusInvalidOnSubmit) ?? true) {
          await nextTick()
          const formEl = element.value
          if (
            formEl &&
            formEl.isConnected &&
            isCurrentValidation(runId) &&
            isCurrentSubmit(currentSubmitId) &&
            !isFocusInExternalTrappedScope(formEl) &&
            !focusSummary()
          ) {
            findInvalidControl(formEl)?.focus()
          }
        }
      } finally {
        if (isCurrentSubmit(currentSubmitId)) {
          isFocusPending.value = false
        }
      }

      return {
        status: 'invalid',
        issues: submitIssues,
      }
    }

    const output = (resolved as StandardSchemaV1.SuccessResult<TOutput>).value
    const pendingWaits: Promise<void>[] = []
    const failures: unknown[] = []
    let isTracking = true
    // The payload's helpers set this, which the type checker cannot see.
    let hasReportedErrors = false as boolean

    // Each promise gets its rejection handler on registration, not when the
    // loop below reaches it: work added while an earlier batch is pending could
    // otherwise reject first and surface as an unhandled rejection.
    function trackWork(work: PromiseLike<unknown>): void {
      pendingWaits.push(
        Promise.resolve(work).then(
          () => undefined,
          (error: unknown) => {
            failures.push(error)
          },
        ),
      )
    }

    const submitPayload: GhostFormSubmitPayload<TOutput, TValues> = {
      output,
      values: currentValues,
      event,
      waitUntil(promise: PromiseLike<unknown>): void {
        // Once this submit has reported its result nothing would read a late
        // failure, so leave that promise to the caller.
        if (!isTracking || !isCurrentSubmit(currentSubmitId)) {
          return
        }
        trackWork(promise)
      },
      setFieldErrors(path, messages): void {
        if (!isCurrentSubmit(currentSubmitId)) return
        // The response judged the submitted value: not what replaced it, but
        // also after its row moved.
        const target = followPaths(started, readPath)(path)
        if (
          target === null ||
          (started.has(path) &&
            hasTrackedPathChanged(readPath(target), started.get(path)))
        ) {
          return
        }
        hasReportedErrors ||= messages.length > 0
        setFieldErrors(target, messages)
      },
      setFormErrors(messages): void {
        if (!isCurrentSubmit(currentSubmitId)) {
          return
        }
        hasReportedErrors ||= messages.length > 0
        setFormErrors(messages)
      },
      reset(): void {
        if (!isCurrentSubmit(currentSubmitId)) {
          return
        }
        reset()
      },
    }

    try {
      const returned = options.onSubmit?.(submitPayload)
      if (isThenable(returned)) {
        trackWork(returned)
      }
    } catch (error) {
      failures.push(error)
    }

    // A failure does not end the wait: the other work (or work registered
    // before the handler threw) may still be saving, and releasing the guard
    // now would let a retry start a duplicate save.
    while (pendingWaits.length > 0) {
      await Promise.all(pendingWaits.splice(0, pendingWaits.length))
    }
    isTracking = false

    if (!isCurrentSubmit(currentSubmitId)) {
      return { status: 'aborted' }
    }

    // Errors from the handler end the attempt too. Only a summary moves focus
    // for them, and only for someone who still waits at the form.
    const showsSummary =
      hasReportedErrors &&
      isInvalid.value &&
      summaries.value.length > 0 &&
      (toValue(options.focusInvalidOnSubmit) ?? true)
    isFocusPending.value = showsSummary
    isSubmittingState.value = false
    if (showsSummary) {
      await nextTick()
      if (isCurrentSubmit(currentSubmitId)) {
        if (isFocusInFormOrNowhere()) focusSummary()
        isFocusPending.value = false
      }
    }
    if (failures.length > 0) {
      // Failures are recorded as they happen, so the first is the original.
      throw failures[0]
    }
    return { status: 'submitted', output }
  }

  function isFocusInFormOrNowhere(): boolean {
    const formEl = element.value
    if (!formEl?.isConnected) return false
    const active = formEl.ownerDocument.activeElement
    return (
      !active || active === formEl.ownerDocument.body || formEl.contains(active)
    )
  }

  /** Focuses the first summary that asks for it. */
  function focusSummary(): boolean {
    const [first] = summaries.value
      .filter((summary) => summary.focusOnSubmit())
      .flatMap((summary) => summary.element() ?? [])
      .filter((summary) => isFocusable(summary))
      .sort(compareDocumentOrder)
    if (!first) return false
    for (const summary of summaries.value) summary.silence()
    first.focus()
    return true
  }

  function clearAllErrorsState(): void {
    schemaErrors.value = partitionIssues([])
    appErrors.value = new Map()
  }

  function resetCoreState(): void {
    validationEpoch += 1
    supersedeSteps()
    submitEpoch += 1
    isValidatingState.value = false
    isSubmittingState.value = false
    isFocusPending.value = false
    hasSubmittedState.value = false
    submitCountState.value = 0
    revealedPaths.clear()
    revealedRoots = new Set()
    editedPaths.clear()
    touchedPaths.value = new Set()
    dirtyPaths.value = new Set()
    clearAllErrorsState()
  }

  function reset(): void {
    if (isUnmounted) {
      return
    }
    const imperativeHold = acquireResetSuppression()
    resetCoreState()
    // Drafts stay (an error that still describes visible text stays shown);
    // only the revealed `uncommitted` / `required` state is cleared.
    clearControlsAttempted()
    options.onReset?.(null)
    void nextTick(() => {
      releaseResetSuppression(imperativeHold)
    })
  }

  function clearErrors(path?: GhostFormFieldPath<TValues>): void {
    if (path === undefined) {
      validationEpoch += 1
      notifyChange()
      isValidatingState.value = false
      clearAllErrorsState()
      return
    }
    if (path) setAppError(path, [])
  }

  function setFieldErrors(
    path: GhostFormFieldPath<TValues> | (string & {}),
    messages: readonly string[],
  ): void {
    const key = String(path)
    if (!key) {
      return
    }
    setAppError(key, messages)
    trackPath(key)
    if (messages.length > 0) revealedPaths.add(key)
  }

  function setFormErrors(messages: readonly string[]): void {
    setAppError('', messages)
  }

  function touchField(path: GhostFormFieldPath<TValues>): void {
    const key = path
    if (!key) return
    syncPaths()
    trackPath(key)
    if (!touchedPaths.value.has(key)) {
      const next = new Set(touchedPaths.value)
      next.add(key)
      touchedPaths.value = next
    }
  }

  function blurField(path: GhostFormFieldPath<TValues>): void {
    if (isMovingRows) return
    const key = path
    if (!key || isResetting() || isDisposed()) {
      return
    }
    touchField(path)

    const validateOn = toValue(options.validateOn) ?? 'submit'
    const revalidateOn = toValue(options.revalidateOn) ?? 'change'

    if (hasSubmitted.value) {
      if (revalidateOn === 'blur') {
        void runBackgroundValidation().catch(forwardVueError)
      }
      return
    }

    if (validateOn === 'blur') {
      revealedPaths.add(key)
      void runBackgroundValidation().catch(forwardVueError)
    } else if (isRevealed(key) && revalidateOn === 'blur') {
      void runBackgroundValidation().catch(forwardVueError)
    }
  }

  function getFieldErrors(
    path: GhostFormFieldPath<TValues>,
  ): readonly string[] {
    return mergedFieldErrors(path)
  }

  function getFieldError(
    path: GhostFormFieldPath<TValues>,
  ): string | undefined {
    return getFieldErrors(path)[0]
  }

  function getFieldIssues(
    path: GhostFormFieldPath<TValues>,
  ): readonly StandardSchemaV1.Issue[] {
    const schemaIssues =
      getOwnPathValue(committed.value.issuesByPath, path) ?? []
    const controlIssues = controlIssuesFor(path)
    return controlIssues.length > 0
      ? [...schemaIssues, ...controlIssues]
      : schemaIssues
  }

  function isFieldInvalid(path: GhostFormFieldPath<TValues>): boolean {
    return getFieldErrors(path).length > 0
  }

  function isFieldTouched(path: GhostFormFieldPath<TValues>): boolean {
    return touchedPaths.value.has(path)
  }

  function isFieldDirty(path: GhostFormFieldPath<TValues>): boolean {
    trackPath(path)
    return dirtyPaths.value.has(path)
  }

  function fieldProps(
    path: GhostFormFieldPath<TValues>,
  ): GhostFormFieldBindings {
    const key = path
    trackPath(key)
    return {
      name: key,
      invalid: isFieldInvalid(path),
    }
  }

  function handleFormSubmit(event: SubmitEvent): void {
    event.preventDefault()
    void submit(event).catch(forwardVueError)
  }

  function handleFormReset(event: Event): void {
    // Do not call event.preventDefault(); preserve native reset delivery to
    // child controls listening via useNativeFormReset.
    const cancelReconcile = afterNativeFormReset(event, () => {
      pendingResetCancels.delete(cancelReconcile)
      if (isDisposed()) {
        return
      }
      const nativeHold = acquireResetSuppression()
      const settledRef: { cancel?: () => void; done?: boolean } = {}
      settledRef.cancel = afterNativeFormResetSettled(event, () => {
        settledRef.done = true
        if (settledRef.cancel) {
          pendingResetCancels.delete(settledRef.cancel)
        }
        // Only now, when every control is back at its own default. A control
        // that settles later would replace the values that the handler writes.
        try {
          options.onReset?.(event)
        } finally {
          void nextTick(() => {
            releaseResetSuppression(nativeHold)
          })
        }
      })
      if (!settledRef.done) {
        pendingResetCancels.add(settledRef.cancel)
      }

      resetCoreState()
      clearControlsAttempted()
    })
    pendingResetCancels.add(cancelReconcile)
  }

  function formRef(el: Element | ComponentPublicInstance | null): void {
    element.value = resolveHtmlFormElement(el)
  }

  const fieldErrors = computed<Readonly<Record<string, readonly string[]>>>(
    () => {
      const controlPaths = controlErrorsByPath.value
      if (controlPaths.size === 0) {
        return committed.value.byPath
      }
      const merged = createPathRecord<readonly string[]>()
      Object.assign(merged, committed.value.byPath)
      for (const path of controlPaths.keys()) {
        merged[path] = mergedFieldErrors(path)
      }
      return merged
    },
  )
  const formErrors = computed(() => committed.value.formErrors)
  const issues = computed<readonly StandardSchemaV1.Issue[]>(() =>
    controlErrorsByPath.value.size === 0
      ? committed.value.allIssues
      : [...committed.value.allIssues, ...collectControlIssues()],
  )
  const isInvalid = computed(
    () =>
      committed.value.allIssues.length > 0 ||
      controlErrorsByPath.value.size > 0,
  )
  const isValid = computed(() => !isInvalid.value)
  const isPending = computed(() => isValidating.value || isSubmitting.value)
  const isDirty = computed(() => dirtyPaths.value.size > 0)

  const dataState = computed<GhostFormDataState | undefined>(() => {
    if (isSubmitting.value) return 'submitting'
    if (isValidating.value) return 'validating'
    if (isInvalid.value) return 'invalid'
    return undefined
  })

  const formProps = computed<GhostFormRootAttributes>(() => ({
    ref: formRef,
    class: 'ghost-form',
    novalidate:
      (toValue(options.novalidate) ?? Boolean(toValue(options.schema))) ||
      undefined,
    'aria-busy': isSubmitting.value ? 'true' : undefined,
    'data-part': 'root',
    'data-ghost-form': '',
    'data-state': dataState.value,
    onSubmit: handleFormSubmit,
    onReset: handleFormReset,
  }))

  const contextValue: GhostFormContext = {
    isFieldInvalid(path: string): boolean {
      return mergedFieldErrors(path).length > 0
    },
    getFieldError(path: string): string | undefined {
      return mergedFieldErrors(path)[0]
    },
    getFieldErrors(path: string): readonly string[] {
      return mergedFieldErrors(path)
    },
    isFieldTouched(path: string): boolean {
      return touchedPaths.value.has(path)
    },
    isFieldDirty(path: string): boolean {
      return dirtyPaths.value.has(path)
    },
    registerField(path: string): () => void {
      const tracker = trackPath(path)
      tracker.mountedCount += 1
      return () => {
        tracker.mountedCount -= 1
        if (tracker.mountedCount === 0) pathTrackers.delete(path)
      }
    },
    blurField(path: string): void {
      blurField(path as GhostFormFieldPath<TValues>)
    },
  }

  if (instance && (options.provideContext ?? true)) {
    attachFormErrorBridge(contextValue, errorBridge)
    provide(ghostFormContextKey, contextValue)
  }

  onBeforeUnmount(() => {
    isUnmounted = true
    validationEpoch += 1
    supersedeSteps()
    submitEpoch += 1
    isValidatingState.value = false
    isSubmittingState.value = false
    for (const cancel of pendingResetCancels) {
      cancel()
    }
    pendingResetCancels.clear()
    activeResetHolds.clear()
  })

  return {
    element,
    formRef,
    formProps,
    fieldErrors,
    formErrors,
    issues,
    isValid,
    isInvalid,
    isValidating,
    isSubmitting,
    isPending,
    isDirty,
    hasSubmitted,
    submitCount,
    getFieldError,
    getFieldErrors,
    getFieldIssues,
    isFieldInvalid,
    isFieldTouched,
    isFieldDirty,
    fieldProps,
    validate,
    validateField,
    validateFields,
    submit,
    reset,
    clearErrors,
    setFieldErrors,
    setFormErrors,
    touchField,
    blurField,
  }
}
