import { computed, nextTick, ref, shallowRef } from 'vue'

import { findControl, isColorPair, settingIds } from './controls'
import {
  readTheme,
  type ReadTheme,
  type UnreadableTheme,
} from './files/read-theme'
import type { ThemeAnswer, ThemeColors } from './generate-theme'
import { latestOnly } from './latest-only'
import type { MeasuredPair } from './measure-contrast'
import { describeProblems, type SettingProblem } from './problems'
import { loadWork, saveWork } from './saved-work'
import {
  changeStart,
  differingSettings,
  nearestStart,
  readSetting,
  resetSetting,
  sameValue,
  startingPoints,
  writeSetting,
  type SettingId,
  type SettingValue,
  type StartId,
  type StudioState,
  type ThemeSettings,
} from './settings'

/** A theme that `defineTheme` made, with the settings it is made from. */
export interface ShownTheme {
  settings: ThemeSettings
  css: string
  paletteCss: string
  colors: ThemeColors
  contrast: readonly MeasuredPair[]
}

/** A theme that someone opened. */
export interface OpenedTheme extends ReadTheme {
  fromLink: boolean
  /** Whether there were other settings before, which an undo brings back. */
  replaced: boolean
}

/** Changes of one setting that follow each other this fast are one step. */
const SAME_STEP_MS = 1_000
const STEP_LIMIT = 200
/** How many of the steps that opened a theme are saved. */
const SAVED_STEPS = 5

/**
 * The preview shares its thread with the page, and a new theme styles all of it
 * again. On a fast computer that is over before anyone notices. Where the page
 * stands still for longer than this, a slider would stick to its place while it
 * is dragged, so the preview waits until the value has rested.
 */
const LONG_DRAWING_MS = 100
const REST_MS = 300

export type ThemeStudio = ReturnType<typeof useThemeStudio>

/**
 * The state of Theme Studio: the settings, the steps to undo and redo, the last
 * good theme and the problems of a bad one.
 *
 * @param generate - Makes a theme. For the preview, it is never called while it
 * still works on the settings before.
 * @param drawn - Resolves when the page has drawn the theme that has become
 * `shown`, with the milliseconds that it stood still. The next theme is made
 * after that.
 */
export function useThemeStudio(
  generate: (settings: ThemeSettings) => Promise<ThemeAnswer>,
  drawn: () => Promise<number>,
) {
  const state = shallowRef<StudioState>({
    start: 'default',
    settings: startingPoints.default.settings,
  })
  const past = shallowRef<readonly StudioState[]>([])
  const future = shallowRef<readonly StudioState[]>([])
  const shown = shallowRef<ShownTheme>()
  const problems = shallowRef<readonly SettingProblem[]>([])
  const problemTitle = computed(() => {
    if (problems.value.length === 0) return ''
    return problems.value.some(({ ids }) => ids.length > 0)
      ? 'The preview shows your last working theme'
      : 'The preview cannot show your theme'
  })
  /** What happened without a visible change at the control, for a live region. */
  const message = ref('')

  const changed = computed(
    () =>
      new Set(
        differingSettings(
          settingIds,
          state.value.settings,
          startingPoints[state.value.start].settings,
        ),
      ),
  )

  let slow = false
  const request = latestOnly(
    generate,
    async (answer: ThemeAnswer, settings: ThemeSettings) => {
      // The value is moving again, and will rest again.
      if (slow && settings !== state.value.settings) return
      if ('failures' in answer) {
        const before = problemTitle.value
        problems.value = describeProblems(answer.failures, settings)
        save()
        if (problemTitle.value !== before) void say(`${problemTitle.value}.`)
        return
      }
      problems.value = []
      shown.value = { settings, ...answer }
      save()
      slow = (await drawn()) > LONG_DRAWING_MS
    },
  )

  /** The states that an opened theme took the place of. */
  const replaced = new WeakSet<StudioState>()

  function save(): void {
    const good = shown.value?.settings
    saveWork({
      state: state.value,
      // A link must not cost anyone their own work, not even after a reload.
      replaced: past.value
        .filter((step) => replaced.has(step))
        .slice(-SAVED_STEPS),
      ...(good && good !== state.value.settings && { shown: good }),
    })
  }

  let resting: ReturnType<typeof setTimeout> | undefined

  function apply(next: StudioState, rest = 0): void {
    state.value = next
    save()
    clearTimeout(resting)
    if (rest === 0) request(next.settings)
    else resting = setTimeout(request, rest, next.settings)
  }

  let lastEdit: { id: SettingId; time: number } | undefined

  function step(next: StudioState, edited?: SettingId): void {
    const time = Date.now()
    const sameStep =
      edited !== undefined &&
      edited === lastEdit?.id &&
      time - lastEdit.time < SAME_STEP_MS
    if (!sameStep) past.value = [...past.value, state.value].slice(-STEP_LIMIT)
    lastEdit = edited === undefined ? undefined : { id: edited, time }
    future.value = []
    const rest = slow && edited !== undefined ? REST_MS : 0
    const before = past.value.at(-1)
    if (sameStep && before && sameState(before, next)) {
      // A slider that is back where it was. There is nothing left to undo.
      past.value = past.value.slice(0, -1)
      lastEdit = undefined
      apply(before, rest)
      return
    }
    apply(next, rest)
  }

  /** Emptied first, so that the same message twice is said twice. */
  async function say(text: string): Promise<void> {
    message.value = ''
    await nextTick()
    message.value = text
  }

  function set(id: SettingId, value: SettingValue): void {
    const { settings } = state.value
    const next = writeSetting(settings, id, value)
    // Emptying a field with the default in it changes nothing either.
    if (sameValue(readSetting(settings, id), readSetting(next, id))) return
    step({ ...state.value, settings: next }, id)
  }

  /**
   * Sets an exact color for one mode. `defineTheme` takes both, so the other one
   * stays as it is in the theme. While the preview still shows another palette,
   * both get the new color: one from the old palette would go unnoticed.
   */
  function setExactColor(
    id: SettingId,
    mode: 'light' | 'dark',
    color: string,
  ): void {
    const control = findControl(id)
    if (control?.kind !== 'exact') return
    const { settings } = state.value
    const own = readSetting(settings, id)
    const good = shown.value
    const palette =
      good &&
      differingSettings(settingIds, good.settings, settings).every(
        (other) => other === 'name' || other.startsWith('overrides.'),
      )
        ? good.colors[control.token]
        : undefined
    set(id, {
      light: color,
      dark: color,
      ...(isColorPair(own) ? own : palette),
      [mode]: color,
    })
  }

  function reset(id: SettingId): void {
    step(resetSetting(state.value, id))
    void say(`${labelOf(id)} is reset.`)
  }

  function resetAll(): void {
    if (changed.value.size === 0) return
    const { start } = state.value
    step({ start, settings: startingPoints[start].settings })
    void say('All settings are reset. You can undo this.')
  }

  function startFrom(start: StartId): void {
    if (start !== state.value.start) {
      step(changeStart(settingIds, state.value, start))
    }
  }

  function undo(): void {
    const previous = past.value.at(-1)
    if (!previous) return
    const current = state.value
    past.value = past.value.slice(0, -1)
    future.value = [current, ...future.value]
    lastEdit = undefined
    if (current.settings === opened.value?.settings) opened.value = undefined
    apply(previous)
    void say(`Undone: ${describeStep(previous, current)}.`)
  }

  function redo(): void {
    const [next, ...rest] = future.value
    if (!next) return
    const current = state.value
    past.value = [...past.value, current]
    future.value = rest
    lastEdit = undefined
    apply(next)
    void say(`Redone: ${describeStep(current, next)}.`)
  }

  /** The theme that was opened last, until that is undone or put away. */
  const opened = shallowRef<OpenedTheme>()
  /** Why the last link did not open. A dialog shows its own problems. */
  const linkProblem = ref('')

  let openings = 0

  /**
   * Opens an exported stylesheet, settings as JSON or a link in the place of the
   * current settings. An opening is outdated when another one has started since,
   * or when `stopOpening` was called.
   */
  async function openTheme(
    text: string,
    fromLink = false,
  ): Promise<'opened' | 'outdated' | UnreadableTheme> {
    openings += 1
    const opening = openings
    const theme = await readTheme(text, generate)
    if (opening !== openings) return 'outdated'
    if ('problem' in theme) return theme
    const { settings, leftOut } = theme
    const next = { start: nearestStart(settingIds, settings), settings }
    const isNew = !sameState(state.value, next)
    if (isNew) {
      replaced.add(state.value)
      step(next)
    }
    linkProblem.value = ''
    opened.value = { ...theme, fromLink, replaced: isNew }
    void say(
      [
        `${settings.name} is open.`,
        ...(isNew ? ['You can undo this.'] : []),
        ...(leftOut.length > 0 ? ['Some settings were left out.'] : []),
      ].join(' '),
    )
    return 'opened'
  }

  function stopOpening(): void {
    openings += 1
  }

  async function openLink(link: string): Promise<void> {
    const result = await openTheme(link, true)
    if (typeof result === 'string') return
    opened.value = undefined
    linkProblem.value = result.problem
    void say(`The link did not open. ${result.problem}`)
  }

  function dismissOpened(): void {
    opened.value = undefined
    linkProblem.value = ''
  }

  /** Takes up the saved work and makes the first theme. */
  function open(): void {
    const work = loadWork()
    if (work) {
      state.value = work.state
      past.value = work.replaced ?? []
      for (const step of past.value) replaced.add(step)
      // The current settings had a problem. The theme from before it is shown
      // first, and stays when the problem is still there.
      if (work.shown) request(work.shown)
    }
    request(state.value.settings)
  }

  return {
    state,
    shown,
    problems,
    /** What the problems mean for the preview. Empty when there are none. */
    problemTitle,
    message,
    /** The settings that differ from the starting point. */
    changed,
    canUndo: computed(() => past.value.length > 0),
    canRedo: computed(() => future.value.length > 0),
    opened,
    linkProblem,
    open,
    openTheme,
    openLink,
    stopOpening,
    dismissOpened,
    set,
    setExactColor,
    reset,
    resetAll,
    startFrom,
    undo,
    redo,
  }
}

function sameState(left: StudioState, right: StudioState): boolean {
  return (
    left.start === right.start &&
    differingSettings(settingIds, left.settings, right.settings).length === 0
  )
}

function labelOf(id: SettingId): string {
  return findControl(id)?.label ?? id
}

function describeStep(from: StudioState, to: StudioState): string {
  if (from.start !== to.start) return 'starting point'
  const ids = differingSettings(settingIds, from.settings, to.settings)
  const [first] = ids
  return ids.length === 1 && first
    ? labelOf(first)
    : `${String(ids.length)} settings`
}
