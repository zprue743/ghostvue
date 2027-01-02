import {
  isSameGanttSchedule,
  type GanttSchedule,
  type GanttScheduledDates,
} from '@ghostvue/core/gantt'
import { CalendarDate } from '@internationalized/date'
import { computed, nextTick, shallowRef, watch } from 'vue'

import type { GanttController } from './use-gantt-controller'

/*
 * The draft of GhostGanttEditor (docs/components/gantt-spec.md#gantt-editor). It opens
 * and closes with `editing` of the chart, and Save goes the way of a drag.
 */

/** An editor field name, matching `GanttMessages['dateRequired']`. */
export type GanttEditorField = 'start' | 'finish' | 'date'

interface GanttEditorState {
  /** What a span and a milestone have, or the fields of a task without dates. */
  readonly fields: readonly GanttEditorField[]
  /** Authoritative schedule the draft was last reset from. */
  readonly baseline: GanttSchedule
}

export function useGanttEditor(
  gantt: GanttController,
  /** Focuses the first field. */
  focusField: () => void,
) {
  const { closeEditor, editing, getSchedule, messages } = gantt

  const state = shallowRef<GanttEditorState>()
  const draft = shallowRef<
    Readonly<Partial<Record<GanttEditorField, CalendarDate | null>>>
  >({})
  const fieldErrors = shallowRef<Partial<Record<GanttEditorField, string>>>({})
  const notice = shallowRef('')

  const task = computed(() =>
    gantt.hierarchy.value.byId.get(editing.value ?? ''),
  )

  function reset(schedule: GanttSchedule): void {
    state.value = {
      fields: schedule.kind === 'milestone' ? ['date'] : ['start', 'finish'],
      baseline: schedule,
    }
    draft.value = schedule.kind === 'unscheduled' ? {} : schedule
    fieldErrors.value = {}
    notice.value = ''
  }

  // At once, so that the draft is there with the first render of the dialog.
  watch(
    editing,
    () => {
      if (task.value) reset(getSchedule(task.value))
      else state.value = undefined
    },
    { flush: 'sync', immediate: true },
  )

  /* D3: an external date change resets the draft and keeps the editor open. */
  // Copied, to notice an application that changes the dates in place.
  const latest = () => task.value && { ...getSchedule(task.value) }
  watch(latest, (schedule) => {
    const last = state.value
    const now = task.value
    if (!now || !schedule || !last) return
    if (isSameGanttSchedule(schedule, last.baseline)) return
    // Read before the fields change, while one of them still has the focus.
    const hadFocus =
      document.activeElement?.closest('[data-gantt-field]') != null
    reset(schedule)
    notice.value = messages.value.editorRefreshed(now, gantt.format.value)
    gantt.announceOwn(notice.value)
    if (hadFocus && state.value?.fields.length !== last.fields.length) {
      // The focused field was replaced: focus the new set's first field.
      void nextTick(focusField)
    }
  })

  /*
   * Field errors stay until the next Save. Clearing them when a date is committed,
   * which happens on blur, would shift the layout between pressing and releasing
   * the Save button, so the click would miss it.
   */
  function setDraft(field: GanttEditorField, value: unknown): void {
    draft.value = {
      ...draft.value,
      [field]: value instanceof CalendarDate ? value : null,
    }
  }

  function validate(): GanttScheduledDates | undefined {
    const text = messages.value
    const { start, finish, date } = draft.value
    const errors: Partial<Record<GanttEditorField, string>> = {}
    for (const field of state.value?.fields ?? []) {
      if (!draft.value[field]) errors[field] = text.dateRequired(field)
    }
    if (start && finish && finish.compare(start) < 0) {
      errors.finish = text.finishBeforeStart
    }
    fieldErrors.value = errors
    if (Object.keys(errors).length > 0) return undefined
    if (date) return { kind: 'milestone', date }
    return start && finish ? { kind: 'span', start, finish } : undefined
  }

  /** Save: validate structurally, close, return focus, then ask if changed. */
  async function save(): Promise<void> {
    const edited = task.value
    const proposed = edited && validate()
    if (!proposed) return
    if (!gantt.requests.canStart()) {
      // The application asked for another change while the dialog was open.
      notice.value = messages.value.pending
      return
    }
    await closeEditor()
    gantt.emitRequest(edited, proposed)
  }

  return { task, state, draft, fieldErrors, notice, setDraft, save }
}
