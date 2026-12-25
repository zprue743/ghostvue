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
  type WatchStopHandle,
} from 'vue'

import {
  attachFormErrorBridge,
  collectControlErrors,
  resolveFieldMessages,
  sameControlErrors,
  type GhostControlError,
  type GhostControlErrorSource,
  type GhostFormErrorBridge,
} from './control-error-bridge'
import { afterNativeFormReset, afterNativeFormResetSettled } from './form-reset'
import {
  isDisabledElement,
  isFocusable,
  getTabbableElements,
} from './get-tabbable-elements'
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

function hasTrackedPathChanged(next: unknown, prev: unknown): boolean {
  if (
    next instanceof TrackedArraySnapshot &&
    prev instanceof TrackedArraySnapshot
  ) {
    if (!Object.is(next.ref, prev.ref)) {
      return true
    }
    if (next.items.length !== prev.items.length) {
      return true
    }
    for (let index = 0; index < next.items.length; index += 1) {
      if (!Object.is(next.items[index], prev.items[index])) {
        return true
      }
    }
    return false
  }
  const nextRaw = next instanceof TrackedArraySnapshot ? next.ref : next
  const prevRaw = prev instanceof TrackedArraySnapshot ? prev.ref : prev
  return !Object.is(nextRaw, prevRaw)
}

/**
 * Snapshots the values at `paths` and returns whether a path still holds what
 * it held then. An array item that moved, or whose slot went to another item,
 * counts as changed even when the two items hold equal values. Items the
 * consumer replaced with copies have no identity to follow, so those compare by
 * the value at the path.
 */
function snapshotPaths(
  read: () => unknown,
  paths: Iterable<readonly string[]>,
): (path: string) => boolean {
  const root = read()
  const before = new Map<string, unknown>()
  for (const segments of paths) {
    for (let end = segments.length; end > 0; end -= 1) {
      const prefix = segments.slice(0, end)
      const key = prefix.join('.')
      if (before.has(key)) break
      before.set(key, readTrackedPathValue(root, prefix))
    }
  }

  return (path) => {
    const segments = path.split('.')
    const current = read()
    for (let end = 1; end < segments.length; end += 1) {
      const prefix = segments.slice(0, end)
      const list = before.get(prefix.join('.'))
      if (!(list instanceof TrackedArraySnapshot)) continue
      const now = readPathValue(current, prefix)
      if (!Array.isArray(now)) return false
      const index = Number(segments[end])
      const item: unknown = now[index]
      if (
        !Object.is(item, list.items[index]) &&
        (index >= now.length ||
          now.includes(list.items[index]) ||
          list.items.includes(item))
      ) {
        return false
      }
    }
    return (
      !before.has(path) ||
      !hasTrackedPathChanged(
        readTrackedPathValue(current, segments),
        before.get(path),
      )
    )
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

function omitRecordKey<T>(
  record: Readonly<Record<string, T>>,
  keyToRemove: string,
): Record<string, T> {
  const next = createPathRecord<T>()
  for (const [key, value] of Object.entries(record)) {
    if (key !== keyToRemove) {
      next[key] = value
    }
  }
  return next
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

function focusFirstInvalidControl(formEl: HTMLFormElement): void {
  const candidates = formEl.querySelectorAll<HTMLElement>(
    '[aria-invalid="true"]',
  )
  for (const candidate of candidates) {
    if (isDisabledElement(candidate)) {
      continue
    }
    if (isFocusable(candidate)) {
      candidate.focus()
      return
    }
    // Composite hosts (such as GhostRadioGroup <fieldset aria-invalid="true">)
    // are not themselves focusable; move focus to their first enabled tab stop.
    const firstTabbable = getTabbableElements(candidate)[0]
    if (firstTabbable && !isDisabledElement(firstTabbable)) {
      firstTabbable.focus()
      return
    }
  }
}

/**
 * Schema-backed form orchestration built on Standard Schema v1 (`~standard`),
 * progressive error visibility, monotonic async epochs, and native reset
 * suppression.
 */
export function useGhostForm<
  TSchema extends StandardSchemaV1 = StandardSchemaV1,
  TValues = StandardSchemaV1.InferInput<TSchema>,
>(
  options: UseGhostFormOptions<TSchema, TValues>,
): UseGhostFormReturn<TSchema, TValues> {
  type TOutput = StandardSchemaV1.InferOutput<TSchema>

  const instance = getCurrentInstance()
  const element = shallowRef<HTMLFormElement | null>(null)

  const committedFieldErrors =
    shallowRef<Record<string, readonly string[]>>(createPathRecord())
  const committedFieldIssues =
    shallowRef<Record<string, readonly StandardSchemaV1.Issue[]>>(
      createPathRecord(),
    )
  const committedFormErrors = shallowRef<readonly string[]>([])
  const committedFormIssues = shallowRef<readonly StandardSchemaV1.Issue[]>([])
  const committedIssues = shallowRef<readonly StandardSchemaV1.Issue[]>([])

  // Control errors (date picker spec FE4) are a separate layer from schema and
  // imperative errors: the control owns them, so `clearErrors`,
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

  function markControlsAttempted(path?: string): void {
    for (const entry of controlSources.value) {
      if (path === undefined || entry.path === path) {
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
    const formMessages = getOwnPathValue(committedFieldErrors.value, path) ?? []
    const errors = controlErrorsByPath.value.get(path)
    return errors ? resolveFieldMessages(formMessages, errors) : formMessages
  }

  const controlErrorBridge: GhostFormErrorBridge = {
    register(path, source) {
      const entry: ControlSourceEntry = { path, source }
      controlSources.value = [...controlSources.value, entry]
      return () => {
        controlSources.value = controlSources.value.filter(
          (candidate) => candidate !== entry,
        )
      }
    },
  }

  const isValidatingState = shallowRef(false)
  const isSubmittingState = shallowRef(false)
  const hasSubmittedState = shallowRef(false)
  const submitCountState = shallowRef(0)
  const isValidating = computed(() => isValidatingState.value)
  const isSubmitting = computed(() => isSubmittingState.value)
  const hasSubmitted = computed(() => hasSubmittedState.value)
  const submitCount = computed(() => submitCountState.value)

  const revealedPaths = new Set<string>()
  // Server errors reported while a validation that began before them is still
  // running, by path ('' for the form). Its result must not erase them.
  const lateErrors = new Map<string, readonly string[]>()
  const touchedPaths = shallowRef<ReadonlySet<string>>(new Set())
  const dirtyPaths = shallowRef<ReadonlySet<string>>(new Set())

  // Additive suppression holds keep `isResetting` true across overlapping
  // imperative and native reset batches until every macrotask and flush settles.
  const activeResetHolds = new Set<symbol>()
  const pendingResetCancels = new Set<() => void>()

  let validationEpoch = 0
  let submitEpoch = 0
  let isUnmounted = false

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

  // Seed initialIssues synchronously during setup without invoking validate().
  if (options.initialIssues && options.initialIssues.length > 0) {
    const partitioned = partitionIssues(options.initialIssues)
    for (const path of Object.keys(partitioned.byPath)) {
      revealedPaths.add(path)
    }
    hasSubmittedState.value = true
    committedFieldErrors.value = partitioned.byPath
    committedFieldIssues.value = partitioned.issuesByPath
    committedFormErrors.value = partitioned.formErrors
    committedFormIssues.value = partitioned.formIssues
    committedIssues.value = partitioned.allIssues
  }

  interface PathTracker {
    segments: readonly string[]
    mountedCount: number
    stop: WatchStopHandle
    baseline: unknown
  }

  const pathTrackers = new Map<string, PathTracker>()

  function refreshBaselines(): void {
    const currentValues = toValue(options.values)
    for (const tracker of pathTrackers.values()) {
      tracker.baseline = readPathValue(currentValues, tracker.segments)
    }
  }

  function onPathValueChanged(path: string): void {
    if (isResetting() || isUnmounted) {
      return
    }
    if (!dirtyPaths.value.has(path)) {
      const next = new Set(dirtyPaths.value)
      next.add(path)
      dirtyPaths.value = next
    }

    const validateOn = toValue(options.validateOn) ?? 'submit'
    const revalidateOn = toValue(options.revalidateOn) ?? 'change'

    if (hasSubmitted.value) {
      if (revalidateOn === 'change') {
        void runBackgroundValidation().catch(forwardVueError)
      }
      return
    }

    if (validateOn === 'change') {
      revealedPaths.add(path)
      void runBackgroundValidation().catch(forwardVueError)
    } else if (revealedPaths.has(path) && revalidateOn === 'change') {
      void runBackgroundValidation().catch(forwardVueError)
    }
  }

  function ensurePathTracked(
    path: string,
    fromMountedField = false,
  ): PathTracker | undefined {
    if (!path) return undefined
    const existing = pathTrackers.get(path)
    if (existing) {
      if (fromMountedField) {
        existing.mountedCount += 1
      }
      return existing
    }
    const segments = path.split('.')
    const baseline = readPathValue(toValue(options.values), segments)
    const stop = watch(
      () => readTrackedPathValue(toValue(options.values), segments),
      (next, prev) => {
        if (!hasTrackedPathChanged(next, prev)) {
          return
        }
        onPathValueChanged(path)
      },
    )
    const tracker: PathTracker = {
      segments,
      mountedCount: fromMountedField ? 1 : 0,
      stop,
      baseline,
    }
    pathTrackers.set(path, tracker)
    return tracker
  }

  for (const initialPath of discoverInitialPaths(toValue(options.values))) {
    ensurePathTracked(initialPath, false)
  }
  for (const issuePath of Object.keys(committedFieldErrors.value)) {
    ensurePathTracked(issuePath, false)
  }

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

  function rebuildCommittedIssues(): void {
    const ordered: StandardSchemaV1.Issue[] = []
    for (const list of Object.values(committedFieldIssues.value)) {
      ordered.push(...list)
    }
    ordered.push(...committedFormIssues.value)
    committedIssues.value = ordered
  }

  function applyPartitionedResult(
    partitioned: PartitionedIssues,
    revealAll: boolean,
  ): void {
    if (revealAll) {
      for (const path of Object.keys(partitioned.byPath)) {
        revealedPaths.add(path)
      }
      committedFieldErrors.value = partitioned.byPath
      committedFieldIssues.value = partitioned.issuesByPath
      committedFormErrors.value = partitioned.formErrors
      committedFormIssues.value = partitioned.formIssues
      committedIssues.value = partitioned.allIssues
      return
    }

    const nextFieldErrors = createPathRecord<readonly string[]>()
    const nextFieldIssues =
      createPathRecord<readonly StandardSchemaV1.Issue[]>()
    const nextIssues: StandardSchemaV1.Issue[] = []

    for (const path of revealedPaths) {
      const msgs = getOwnPathValue(partitioned.byPath, path)
      const pathIssues = getOwnPathValue(partitioned.issuesByPath, path)
      if (msgs && msgs.length > 0 && pathIssues && pathIssues.length > 0) {
        nextFieldErrors[path] = msgs
        nextFieldIssues[path] = pathIssues
        nextIssues.push(...pathIssues)
      }
    }

    // Preserve imperative form-level errors set before first submit when
    // partial field validation runs, since schema formErrors are hidden until submit.
    if (committedFormIssues.value.length > 0) {
      nextIssues.push(...committedFormIssues.value)
    }

    committedFieldErrors.value = nextFieldErrors
    committedFieldIssues.value = nextFieldIssues
    committedIssues.value = nextIssues
  }

  function executeValidation():
    | StandardSchemaV1.Result<TOutput>
    | Promise<StandardSchemaV1.Result<TOutput>> {
    const schema = toValue(options.schema)
    const currentValues = toValue(options.values)
    const schemaOptions = toValue(options.schemaOptions)
    return schema['~standard'].validate(currentValues, schemaOptions)
  }

  async function runValidationPass(revealAll: boolean): Promise<{
    aborted: boolean
    result?: StandardSchemaV1.Result<TOutput>
    partitioned?: PartitionedIssues
  }> {
    const runId = ++validationEpoch
    lateErrors.clear()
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

    const issues = resolved.issues ?? []
    const partitioned = partitionIssues(issues)
    for (const path of Object.keys(partitioned.byPath)) {
      ensurePathTracked(path, false)
    }
    applyPartitionedResult(partitioned, revealAll || hasSubmitted.value)
    for (const [path, messages] of [...lateErrors]) {
      if (path) setFieldErrors(path, messages)
      else setFormErrors(messages)
    }

    return {
      aborted: false,
      result: resolved,
      partitioned,
    }
  }

  async function runBackgroundValidation(): Promise<void> {
    await runValidationPass(hasSubmitted.value)
  }

  async function validate(): Promise<GhostFormValidateResult<TOutput>> {
    hasSubmittedState.value = true
    markControlsAttempted()
    const outcome = await runValidationPass(true)
    if (outcome.aborted || !outcome.result) {
      return { valid: false, issues: [] }
    }
    // Read control errors once validation settles, so a change during an
    // async schema check is reflected.
    const issues = [...(outcome.result.issues ?? []), ...collectControlIssues()]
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
    ensurePathTracked(key, false)
    revealedPaths.add(key)
    markControlsAttempted(key)
    const outcome = await runValidationPass(hasSubmitted.value)
    if (outcome.aborted || !outcome.partitioned) {
      return []
    }
    return [
      ...(getOwnPathValue(outcome.partitioned.issuesByPath, key) ?? []),
      ...controlIssuesFor(key),
    ]
  }

  async function submit(
    event: SubmitEvent | null = null,
  ): Promise<GhostFormSubmitResult<TOutput>> {
    if (isSubmittingState.value || isDisposed()) {
      return { status: 'ignored' }
    }

    // Taken before validation: `output` comes from these values, and an edit
    // during an async check does not always restart it.
    const isUnchanged = snapshotPaths(
      () => toValue(options.values),
      [...pathTrackers.values()].map((tracker) => tracker.segments),
    )

    const currentSubmitId = ++submitEpoch
    isSubmittingState.value = true
    hasSubmittedState.value = true
    submitCountState.value += 1
    // Reveal control errors that wait for a validation attempt (uncommitted
    // drafts, required) without committing drafts. `novalidate` suppresses the
    // native `invalid` event that would otherwise do this.
    markControlsAttempted()

    const runId = ++validationEpoch
    lateErrors.clear()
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

    const issues = resolved.issues ?? []
    let partitioned: PartitionedIssues
    try {
      partitioned = partitionIssues(issues)
      for (const path of Object.keys(partitioned.byPath)) {
        ensurePathTracked(path, false)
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
    const submitIssues = [...partitioned.allIssues, ...collectControlIssues()]

    if (submitIssues.length > 0) {
      if (isCurrentSubmit(currentSubmitId)) {
        isSubmittingState.value = false
      }
      const invalidPayload: GhostFormInvalidPayload<TValues> = {
        issues: submitIssues,
        fieldErrors: fieldErrors.value,
        formErrors: committedFormErrors.value,
        values: currentValues,
        event,
      }
      options.onInvalid?.(invalidPayload)

      if (toValue(options.focusInvalidOnSubmit) ?? true) {
        await nextTick()
        const formEl = element.value
        if (
          formEl &&
          formEl.isConnected &&
          isCurrentValidation(runId) &&
          isCurrentSubmit(currentSubmitId) &&
          !isFocusInExternalTrappedScope(formEl)
        ) {
          focusFirstInvalidControl(formEl)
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
        // The response judged the submitted value, not what replaced it.
        if (!isCurrentSubmit(currentSubmitId) || !isUnchanged(path)) {
          return
        }
        setFieldErrors(path, messages)
        if (path && isValidatingState.value) lateErrors.set(path, messages)
      },
      setFormErrors(messages): void {
        if (!isCurrentSubmit(currentSubmitId)) {
          return
        }
        setFormErrors(messages)
        if (isValidatingState.value) lateErrors.set('', messages)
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

    isSubmittingState.value = false
    if (failures.length > 0) {
      // Failures are recorded as they happen, so the first is the original.
      throw failures[0]
    }
    return { status: 'submitted', output }
  }

  function clearAllErrorsState(): void {
    committedFieldErrors.value = createPathRecord()
    committedFieldIssues.value = createPathRecord()
    committedFormErrors.value = []
    committedFormIssues.value = []
    committedIssues.value = []
  }

  function resetCoreState(): void {
    validationEpoch += 1
    submitEpoch += 1
    isValidatingState.value = false
    isSubmittingState.value = false
    hasSubmittedState.value = false
    submitCountState.value = 0
    revealedPaths.clear()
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
    refreshBaselines()
    void nextTick(() => {
      releaseResetSuppression(imperativeHold)
    })
  }

  function clearErrors(path?: GhostFormFieldPath<TValues>): void {
    if (path === undefined) {
      validationEpoch += 1
      isValidatingState.value = false
      clearAllErrorsState()
      return
    }
    const key = path
    lateErrors.delete(key)
    if (!Object.hasOwn(committedFieldErrors.value, key)) {
      return
    }
    committedFieldErrors.value = omitRecordKey(committedFieldErrors.value, key)
    committedFieldIssues.value = omitRecordKey(committedFieldIssues.value, key)

    rebuildCommittedIssues()
  }

  function setFieldErrors(
    path: GhostFormFieldPath<TValues> | (string & {}),
    messages: readonly string[],
  ): void {
    const key = String(path)
    if (!key) {
      return
    }
    ensurePathTracked(key, false)
    lateErrors.delete(key)

    if (messages.length === 0) {
      committedFieldErrors.value = omitRecordKey(
        committedFieldErrors.value,
        key,
      )
      committedFieldIssues.value = omitRecordKey(
        committedFieldIssues.value,
        key,
      )
    } else {
      revealedPaths.add(key)
      const segments = key.split('.')
      const nextFieldErrors = createPathRecord<readonly string[]>()
      Object.assign(nextFieldErrors, committedFieldErrors.value)
      nextFieldErrors[key] = [...messages]
      committedFieldErrors.value = nextFieldErrors

      const nextFieldIssues =
        createPathRecord<readonly StandardSchemaV1.Issue[]>()
      Object.assign(nextFieldIssues, committedFieldIssues.value)
      nextFieldIssues[key] = messages.map((message) => ({
        message,
        path: segments,
      }))
      committedFieldIssues.value = nextFieldIssues
    }

    rebuildCommittedIssues()
  }

  function setFormErrors(messages: readonly string[]): void {
    lateErrors.delete('')
    const nextMessages = [...messages]
    committedFormErrors.value = nextMessages
    committedFormIssues.value = nextMessages.map((message) => ({ message }))
    rebuildCommittedIssues()
  }

  function touchField(path: GhostFormFieldPath<TValues>): void {
    const key = path
    if (!key) return
    ensurePathTracked(key, false)
    if (!touchedPaths.value.has(key)) {
      const next = new Set(touchedPaths.value)
      next.add(key)
      touchedPaths.value = next
    }
  }

  function blurField(path: GhostFormFieldPath<TValues>): void {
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
    } else if (revealedPaths.has(key) && revalidateOn === 'blur') {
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
    const schemaIssues = getOwnPathValue(committedFieldIssues.value, path) ?? []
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
    ensurePathTracked(path, false)
    return dirtyPaths.value.has(path)
  }

  function fieldProps(
    path: GhostFormFieldPath<TValues>,
  ): GhostFormFieldBindings {
    const key = path
    ensurePathTracked(key, false)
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
        void nextTick(() => {
          refreshBaselines()
          releaseResetSuppression(nativeHold)
        })
      })
      if (!settledRef.done) {
        pendingResetCancels.add(settledRef.cancel)
      }

      resetCoreState()
      clearControlsAttempted()
      options.onReset?.(event)
      refreshBaselines()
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
        return committedFieldErrors.value
      }
      const merged = createPathRecord<readonly string[]>()
      Object.assign(merged, committedFieldErrors.value)
      for (const path of controlPaths.keys()) {
        merged[path] = mergedFieldErrors(path)
      }
      return merged
    },
  )
  const formErrors = computed(() => committedFormErrors.value)
  const issues = computed<readonly StandardSchemaV1.Issue[]>(() =>
    controlErrorsByPath.value.size === 0
      ? committedIssues.value
      : [...committedIssues.value, ...collectControlIssues()],
  )
  const isInvalid = computed(
    () =>
      committedFormErrors.value.length > 0 ||
      Object.keys(committedFieldErrors.value).length > 0 ||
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
    novalidate: (toValue(options.novalidate) ?? true) ? true : undefined,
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
      const tracker = ensurePathTracked(path, true)
      return () => {
        if (!tracker) return
        tracker.mountedCount = Math.max(0, tracker.mountedCount - 1)
        if (tracker.mountedCount === 0) {
          tracker.stop()
          pathTrackers.delete(path)
        }
      }
    },
    blurField(path: string): void {
      blurField(path as GhostFormFieldPath<TValues>)
    },
  }

  if (instance && (options.provideContext ?? true)) {
    attachFormErrorBridge(contextValue, controlErrorBridge)
    provide(ghostFormContextKey, contextValue)
  }

  onBeforeUnmount(() => {
    isUnmounted = true
    validationEpoch += 1
    submitEpoch += 1
    isValidatingState.value = false
    isSubmittingState.value = false
    for (const cancel of pendingResetCancels) {
      cancel()
    }
    pendingResetCancels.clear()
    activeResetHolds.clear()
    for (const tracker of pathTrackers.values()) {
      tracker.stop()
    }
    pathTrackers.clear()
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
    submit,
    reset,
    clearErrors,
    setFieldErrors,
    setFormErrors,
    touchField,
    blurField,
  }
}
