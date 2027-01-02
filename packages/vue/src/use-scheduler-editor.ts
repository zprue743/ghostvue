import {
  classifyTypedTime,
  type SchedulerEntry,
  type SchedulerEvent,
  type SchedulerEventId,
  type SchedulerInterval,
  type SchedulerResourceId,
  type SchedulerTypedTime,
} from '@ghostvue/core/scheduler'
import {
  toCalendarDate,
  toCalendarDateTime,
  toTime,
  type CalendarDate,
  type Time,
  type ZonedDateTime,
} from '@internationalized/date'
import { computed, shallowRef, watch } from 'vue'

import {
  defaultFormatTime,
  defaultParseTime,
  inZone,
  instantMs,
  startsOutsideRange,
  usesTwentyFourHourClock,
} from './scheduler-model'
import {
  activeElement,
  changeText,
  exactDuration,
  overlapTitles,
  type SchedulerController,
} from './use-scheduler-controller'

/*
 * The draft of GhostSchedulerEditor (docs/components/scheduler-spec.md,
 * "Editor"): what its fields hold, which instant they name, and the previews
 * and errors that follow from it. It opens and closes with `editing` of the
 * root, and Save goes through the root's one request path.
 *
 * With `resizable` (spec "Changing the length") the editor holds the length as
 * a second draft beside the start, and with `reassignable` the resource as a
 * third.
 */

export type SchedulerEditorField = 'date' | 'time' | 'occurrence' | 'duration'

export interface SchedulerFieldErrors {
  readonly date?: string | undefined
  readonly time?: string | undefined
  readonly occurrence?: string | undefined
  readonly duration?: string | undefined
}

export interface SchedulerEditorState {
  readonly eventId: SchedulerEventId
  /** Editing holds an editable draft; Pending shows the requested start. */
  readonly phase: 'editing' | 'pending'
  /**
   * Until the planner edits a field, the draft stands for the authoritative
   * start instant exactly (spec "Typed times"); Save then calls nothing.
   */
  readonly untouched: boolean
  readonly date: CalendarDate | null
  readonly timeText: string
  readonly occurrence: 'first' | 'second' | undefined
  /** The draft's classification at the last blur, date commit or zone change. */
  readonly typed: SchedulerTypedTime | undefined
  /** Duration field text: the event's elapsed whole minutes until edited. */
  readonly durationText: string
  /**
   * The length is a draft of its own (spec "Changing the length"). Until the
   * planner edits it, it stands for the event's exact elapsed duration, with
   * its seconds, and follows another cause's change.
   */
  readonly durationEdited: boolean
  /**
   * The length the previews use, read when the field was left; `undefined`
   * after an edit to a value Save would refuse. Typing does not change it.
   */
  readonly durationMs: number | undefined
  /**
   * The resource is a draft of its own too (spec "Resource columns"). Until
   * the planner chooses one, it stands for the event's own and follows it.
   */
  readonly resourceId: SchedulerResourceId | undefined
  readonly resourceEdited: boolean
  /*
   * `durationMs` is a length the editor kept, not one read from typed
   * minutes: a reopened pending request's, which may have seconds. Any input
   * in the field clears it, so typed minutes always mean whole minutes.
   */
  readonly durationRetained?: boolean | undefined
  readonly errors: SchedulerFieldErrors
  /** The rejection reason shown in the editor's alert. */
  readonly error: string | undefined
  /** Authoritative times last seen, to tell another cause's change. */
  readonly seenStartMs: number
  readonly seenEndMs: number
  readonly seenResourceId: SchedulerResourceId | undefined
  /** Bumped to re-create the date picker after its value is rewritten. */
  readonly dateKey: number
  /**
   * The requested start while pending. Kept on the editor, not read from the
   * outstanding request, because settlement removes that entry before the
   * render that applies a zone change made in the same tick.
   */
  readonly requested?: ZonedDateTime | undefined
}

const MINUTE_MS = 60_000

/* The longest length the Duration field accepts: 31 days (spec "Changing the length"). */
const MAX_DURATION_MINUTES = 44_640

/* The digits 0 to 9, with spaces around them. */
const DURATION_TEXT = /^\s*(\d+)\s*$/

/** The Duration field's minutes in milliseconds, if Save would accept them. */
function readDuration(text: string): number | undefined {
  const match = DURATION_TEXT.exec(text)
  if (!match) return undefined
  const minutes = Number(match[1])
  return minutes >= 1 && minutes <= MAX_DURATION_MINUTES
    ? minutes * MINUTE_MS
    : undefined
}

/*
 * The edited length Save uses: the kept length while it is retained and the
 * field has had no input since, otherwise the typed whole minutes.
 */
function editedDuration(state: SchedulerEditorState): number | undefined {
  return state.durationRetained === true && state.durationMs !== undefined
    ? state.durationMs
    : readDuration(state.durationText)
}

/** An unedited length: the event's exact duration, written in whole minutes. */
function durationFields(
  event: SchedulerEvent,
): Pick<
  SchedulerEditorState,
  'durationText' | 'durationEdited' | 'durationMs' | 'durationRetained'
> {
  const duration = exactDuration(event)
  return {
    durationText: String(Math.floor(duration / MINUTE_MS)),
    durationEdited: false,
    durationMs: duration,
    durationRetained: false,
  }
}

export interface SchedulerEditorOptions {
  /**
   * Whether the Date field holds text its picker has not committed (unreadable
   * or unconfirmed). The picker emits no value for it, so only the component
   * can tell.
   */
  uncommittedDate: () => boolean
  /** Whether the calendar is open, which makes the editor inert. */
  calendarOpen: () => boolean
}

/*
 * Runs after the browser has painted the current DOM once. A live region that
 * becomes exposed and gets its text in one frame is not announced, so text
 * for it waits for the frame after.
 */
function afterNextPaint(callback: () => void): void {
  requestAnimationFrame(() => {
    requestAnimationFrame(callback)
  })
}

export function useSchedulerEditor<TEvent extends SchedulerEvent>(
  scheduler: SchedulerController<TEvent>,
  options: SchedulerEditorOptions,
) {
  const {
    props,
    messages,
    format,
    timeZone,
    layout,
    resources,
    resourceOf,
    isEditable,
    isResizable,
    isReassignable,
    editing,
    outstanding,
    endEditing,
    announce,
  } = scheduler
  const editor = shallowRef<SchedulerEditorState | null>(null)
  const status = shallowRef('')

  const parseTime = (text: string) =>
    (props.parseTime ?? defaultParseTime)(text)
  const twentyFourHour = computed(() =>
    usesTwentyFourHourClock(scheduler.locale()),
  )
  const formatTime = (time: Time) =>
    props.formatTime
      ? props.formatTime(time)
      : defaultFormatTime(time, twentyFourHour.value)

  // ---- Out-of-range note -------------------------------------------------------------

  /** Bumped to discard a note that was not sent yet. */
  let noteSeq = 0

  /*
   * The out-of-range note, sent once through the editor's status element
   * (spec "Out-of-range draft note", "Announcement"). A date chosen in the
   * calendar commits while the calendar still keeps the editor inert, so
   * that note waits until the editor has been painted interactive again.
   */
  function announceNote(note: string): void {
    noteSeq += 1
    const seq = noteSeq
    const applies = () => seq === noteSeq && note === draftNote.value
    if (options.calendarOpen()) {
      afterNextPaint(() => {
        if (applies()) announce(note, applies)
      })
    } else {
      announce(note, applies)
    }
  }

  // ---- Draft -------------------------------------------------------------------------

  /** The draft fields for an instant, written in the display zone. */
  function draftFor(instant: ZonedDateTime): {
    date: CalendarDate
    timeText: string
  } {
    const local = inZone(instant, timeZone.value)
    const time = toTime(local)
    return {
      date: toCalendarDate(local),
      // Whole minutes; an untouched draft never reads this text back.
      timeText: formatTime(time.set({ second: 0, millisecond: 0 })),
    }
  }

  /** An unedited resource: the event's own. */
  const resourceFields = (event: SchedulerEvent) => ({
    resourceId: resourceOf(event)?.id,
    resourceEdited: false,
  })

  /** What the Resource field offers. */
  const resourceChoices = computed(() =>
    scheduler.resourceChoices(editorRecord.value),
  )
  /** Whether the chosen resource has left `resources`, or takes no events. */
  const choiceLeft = (state: SchedulerEditorState) =>
    state.resourceEdited &&
    resources.value !== undefined &&
    !resourceChoices.value.some(({ id }) => id === state.resourceId)

  /*
   * A draft whose start is the authoritative one. An edited length in `kept`
   * is kept with its error, and so is an edited resource, because the drafts
   * are separate (spec "Changing the length"); otherwise they are the event's
   * own.
   */
  function untouchedState(
    base: Pick<SchedulerEditorState, 'eventId' | 'error' | 'dateKey'>,
    event: SchedulerEvent,
    kept?: SchedulerEditorState,
  ): SchedulerEditorState {
    const start = inZone(event.start, timeZone.value)
    const draft = draftFor(start)
    const keepDuration = kept?.durationEdited === true
    return {
      ...base,
      phase: 'editing',
      untouched: true,
      date: draft.date,
      timeText: draft.timeText,
      occurrence: undefined,
      typed: undefined,
      ...(keepDuration
        ? {
            durationText: kept.durationText,
            durationEdited: true,
            durationMs: kept.durationMs,
            durationRetained: kept.durationRetained,
          }
        : durationFields(event)),
      ...(kept?.resourceEdited === true
        ? { resourceId: kept.resourceId, resourceEdited: true }
        : resourceFields(event)),
      errors:
        keepDuration && kept.errors.duration !== undefined
          ? { duration: kept.errors.duration }
          : {},
      seenStartMs: instantMs(event.start),
      seenEndMs: instantMs(event.end),
      seenResourceId: resourceOf(event)?.id,
      dateKey: base.dateKey + 1,
    }
  }
  /** Starts the draft for an event, or shows its outstanding request. */
  function open(entry: SchedulerEntry<TEvent>): SchedulerEditorState {
    const { event, id } = entry
    const waiting = outstanding.value.get(id)
    if (!waiting) {
      return classify(
        untouchedState(
          {
            eventId: id,
            error: scheduler.lateErrors.value.get(id),
            dateKey: 0,
          },
          event,
        ),
        event,
      )
    }
    // One outstanding request per event: reopen it as pending, with the
    // requested start and length.
    const { request, edits } = waiting
    const { proposed } = request
    const requestedMs = exactDuration(proposed)
    return draftAt(
      {
        eventId: id,
        phase: 'pending',
        // An unedited start stays the authoritative instant, with its
        // seconds, so a retry after a rejection does not move it.
        untouched: !edits.start,
        date: null,
        timeText: '',
        occurrence: undefined,
        typed: undefined,
        durationText: String(Math.floor(requestedMs / MINUTE_MS)),
        durationEdited: edits.duration && isResizable(event),
        durationMs: requestedMs,
        durationRetained: true,
        resourceId: request.resource?.proposed,
        resourceEdited: edits.resource && isReassignable(event),
        errors: {},
        error: undefined,
        seenStartMs: entry.startMs,
        seenEndMs: entry.endMs,
        seenResourceId: resourceOf(event)?.id,
        dateKey: 0,
        requested: proposed.start,
      },
      proposed.start,
      event,
    )
  }

  /*
   * Classifies the draft (spec "Typed times"): on Start time blur, on a
   * committed date, and when the zone changes. A repeated reading shows the
   * occurrence field; its choice is kept while the reading is unchanged, and
   * preselected only for the authoritative instant's own reading. A skipped
   * reading shows its gap at once. An unreadable time waits for Save.
   */
  function classify(
    state: SchedulerEditorState,
    event: SchedulerEvent,
  ): SchedulerEditorState {
    const text = state.timeText.trim()
    if (state.date === null || text.length === 0) {
      return { ...state, typed: undefined, occurrence: undefined }
    }
    const time = parseTime(text)
    if (!time) return { ...state, typed: undefined, occurrence: undefined }
    const typed = classifyTypedTime(
      state.date,
      time.set({ second: 0, millisecond: 0 }),
      timeZone.value,
    )
    let occurrence: 'first' | 'second' | undefined
    let occurrenceError = state.errors.occurrence
    if (typed.kind === 'repeated') {
      const previous = state.typed
      const sameReading =
        previous?.kind === 'repeated' &&
        previous.first.compare(typed.first) === 0
      occurrence = sameReading ? state.occurrence : undefined
      if (!sameReading) {
        occurrenceError = undefined
        // The authoritative instant's own reading keeps its occurrence.
        const start = event.start
        if (typed.first.compare(start) === 0) occurrence = 'first'
        else if (typed.second.compare(start) === 0) occurrence = 'second'
      }
    } else {
      occurrenceError = undefined
    }
    // The text parsed, so only a skipped reading is still a Start time error.
    const timeError =
      typed.kind === 'skipped'
        ? messages.value.skippedTime(typed.gap, format.value)
        : undefined
    return {
      ...state,
      typed,
      occurrence,
      errors: {
        ...state.errors,
        time: timeError,
        occurrence: occurrenceError,
      },
    }
  }

  function editorEvent(): TEvent | undefined {
    const state = editor.value
    return state ? layout.value.entryById.get(state.eventId)?.event : undefined
  }

  /*
   * Applies a planner's commit and announces the out-of-range note it shows.
   * A field commit also announces a changed text; an occurrence choice only
   * the first appearance, because each arrow key in the group would otherwise
   * talk over the radio's own reading. Every other change of the note comes
   * from the application and is silent.
   */
  function commitDraft(
    next: SchedulerEditorState,
    source: 'field' | 'occurrence',
  ): void {
    const before = draftNote.value
    editor.value = next
    const after = draftNote.value
    if (after === undefined || after === before) return
    if (source === 'field' || before === undefined) announceNote(after)
  }

  function setDraftDate(value: unknown): void {
    const state = editor.value
    const event = editorEvent()
    if (state?.phase !== 'editing' || !event) return
    const date =
      value !== null &&
      typeof value === 'object' &&
      'calendar' in value &&
      !('start' in value)
        ? (value as CalendarDate)
        : null
    commitDraft(
      classify(
        {
          ...state,
          untouched: false,
          date,
          errors: { ...state.errors, date: undefined },
        },
        event,
      ),
      'field',
    )
  }

  function setDraftTimeText(text: string): void {
    const state = editor.value
    if (state?.phase !== 'editing' || state.timeText === text) return
    // Typing does not classify, so nothing changes while the planner is mid-entry.
    editor.value = { ...state, untouched: false, timeText: text }
  }

  function onTimeBlur(): void {
    const state = editor.value
    const event = editorEvent()
    if (state?.phase !== 'editing' || !event) return
    // An emptied field clears the reading, its occurrence and its previews;
    // the required-time error itself waits for Save.
    commitDraft(classify(state, event), 'field')
  }

  function setDraftDurationText(text: string): void {
    const state = editor.value
    if (state?.phase !== 'editing' || state.durationText === text) return
    // Typing does not update the previews; leaving the field does.
    editor.value = {
      ...state,
      durationEdited: true,
      durationRetained: false,
      durationText: text,
    }
  }

  /** Leaving the Duration field updates the end preview and the overlap note. */
  function onDurationBlur(): void {
    const state = editor.value
    // A retained length stays exact until the field gets input.
    if (
      state?.phase !== 'editing' ||
      !state.durationEdited ||
      state.durationRetained === true
    ) {
      return
    }
    const durationMs = readDuration(state.durationText)
    // A usable value clears an earlier error, as a readable time does; an
    // unusable one is reported only on Save.
    const errors =
      durationMs !== undefined && state.errors.duration !== undefined
        ? { ...state.errors, duration: undefined }
        : state.errors
    if (durationMs !== state.durationMs || errors !== state.errors) {
      commitDraft({ ...state, durationMs, errors }, 'field')
    }
  }

  function setOccurrence(value: unknown): void {
    const state = editor.value
    if (state?.phase !== 'editing') return
    if (value !== 'first' && value !== 'second') return
    commitDraft(
      {
        ...state,
        untouched: false,
        occurrence: value,
        errors: { ...state.errors, occurrence: undefined },
      },
      'occurrence',
    )
  }

  function setDraftResource(resourceId: SchedulerResourceId): void {
    const state = editor.value
    if (state?.phase !== 'editing') return
    editor.value = { ...state, resourceId, resourceEdited: true }
  }

  /** Asks the component to focus a field after the next render. */
  const fieldFocusRequests = shallowRef<{
    field: SchedulerEditorField
    seq: number
  }>({ field: 'date', seq: 0 })

  function focusField(field: SchedulerEditorField): void {
    fieldFocusRequests.value = { field, seq: fieldFocusRequests.value.seq + 1 }
  }

  /**
   * Save (spec "Editor"). `dateProblem` is the Date field's own state read
   * from the picker after the blur commit from pressing Save has rendered.
   */
  function save(dateProblem: 'unreadable' | 'unconfirmed' | undefined): void {
    const state = editor.value
    if (state?.phase !== 'editing') return
    const id = state.eventId
    const entry = layout.value.entryById.get(id)
    // The application can have requested a change of this event meanwhile.
    if (!entry || outstanding.value.has(id)) return
    if (!isEditable(entry.event)) {
      // Last-moment guard before any other outcome of Save.
      endEditing({ kind: 'event', id })
      announce(messages.value.noLongerEditable(entry.event.title))
      return
    }
    // The length counts only while `resizable` allows this event.
    const durationEdited = state.durationEdited && isResizable(entry.event)
    // So does the resource.
    const resourceEdited = state.resourceEdited && isReassignable(entry.event)
    // Date text the picker could not commit is an edit too, even though the
    // picker emitted no value for it, so it is validated below.
    const startUntouched = state.untouched && dateProblem === undefined
    if (startUntouched && !durationEdited && !resourceEdited) {
      // The draft is the authoritative instant itself: nothing to request.
      endEditing({ kind: 'event', id })
      return
    }
    const text = messages.value
    const errors: {
      date?: string
      time?: string
      occurrence?: string
      duration?: string
    } = {}
    // An untouched start is the authoritative instant, with its seconds.
    let classified: SchedulerEditorState = state
    let time: Time | undefined
    if (!startUntouched) {
      if (dateProblem === 'unreadable') errors.date = text.dateUnreadable
      else if (dateProblem === 'unconfirmed') errors.date = text.dateUnconfirmed
      else if (state.date === null) errors.date = text.dateRequired
      const timeText = state.timeText.trim()
      time = timeText.length > 0 ? parseTime(timeText) : undefined
      if (timeText.length === 0) errors.time = text.timeRequired
      else if (!time) errors.time = text.timeUnreadable
      // Without a readable date and time the draft names no reading, so no
      // earlier classification (occurrence field, previews) is kept.
      classified = { ...state, typed: undefined, occurrence: undefined }
      if (errors.date === undefined && time && state.date !== null) {
        classified = classify(state, entry.event)
        const typed = classified.typed
        if (typed?.kind === 'skipped') {
          errors.time = text.skippedTime(typed.gap, format.value)
        } else if (typed?.kind === 'repeated' && !classified.occurrence) {
          errors.occurrence = text.occurrenceRequired(
            time.set({ second: 0, millisecond: 0 }),
            format.value,
          )
        }
      }
    }
    // Checked last, and only when edited, so an event of 30 seconds or 40
    // days can still be moved (spec "Changing the length").
    const durationMs = durationEdited
      ? editedDuration(state)
      : exactDuration(entry.event)
    if (durationEdited) {
      classified = { ...classified, durationMs }
      if (durationMs === undefined) errors.duration = text.durationUnreadable
    }
    const first = (['date', 'time', 'occurrence', 'duration'] as const).find(
      (field) => errors[field] !== undefined,
    )
    if (first) {
      editor.value = { ...classified, errors }
      focusField(first)
      return
    }
    const typed = classified.typed
    const instant = startUntouched
      ? entry.event.start
      : typed?.kind === 'unique'
        ? typed.instant
        : typed?.kind === 'repeated'
          ? classified.occurrence === 'second'
            ? typed.second
            : typed.first
          : undefined
    if (!instant || durationMs === undefined) return
    const ownResource = resourceOf(entry.event)?.id
    const resourceId = resourceEdited ? state.resourceId : ownResource
    // A request is made when the start, the end or the resource differs (spec
    // "Requests").
    if (
      instant.compare(entry.event.start) === 0 &&
      durationMs === exactDuration(entry.event) &&
      resourceId === ownResource
    ) {
      endEditing({ kind: 'event', id })
      return
    }
    const request = scheduler.buildRequest(
      entry.event,
      instant,
      durationMs,
      resourceId,
    )
    const refusal = scheduler.refusalOf(request, entry.event)
    // `Enter` in Start time reaches Save without a blur, so this is also the
    // commit that can show the note. The request is never held back for it.
    commitDraft(
      {
        ...classified,
        ...(refusal === undefined && {
          phase: 'pending',
          requested: request.proposed.start,
        }),
        error: refusal,
        errors: {},
      },
      'field',
    )
    if (refusal !== undefined) {
      announce(refusal)
      return
    }
    void scheduler.issueRequest(entry.event, request, {
      start: !startUntouched,
      duration: durationEdited,
      resource: resourceEdited,
    })
  }

  /** Back to the draft after a rejection (spec "State model"). */
  function rejected(
    entry: SchedulerEntry<TEvent>,
    reason: string | undefined,
  ): boolean {
    const state = editor.value
    if (!state) return false
    noteSeq += 1
    const { event } = entry
    // Times seen now are the authoritative ones; changes made while pending
    // are not another cause's change. An unedited length is the restored
    // record's own; an edit that `resizable` no longer allows was discarded
    // with its field.
    const durationDraft =
      state.durationEdited && isResizable(event) ? {} : durationFields(event)
    const choiceGone = choiceLeft(state)
    const resourceDraft =
      state.resourceEdited && isReassignable(event) && !choiceGone
        ? {}
        : resourceFields(event)
    // An unedited start is retried as the authoritative instant, so its
    // fields must not keep showing the start that was requested.
    const startMoved =
      state.untouched &&
      state.requested !== undefined &&
      instantMs(state.requested) !== entry.startMs
    const next: SchedulerEditorState = {
      ...state,
      ...durationDraft,
      ...resourceDraft,
      phase: 'editing',
      requested: undefined,
      error: reason,
      seenStartMs: entry.startMs,
      seenEndMs: entry.endMs,
      seenResourceId: resourceOf(event)?.id,
    }
    editor.value = startMoved
      ? classify(
          {
            ...next,
            ...draftFor(event.start),
            typed: undefined,
            occurrence: undefined,
            dateKey: state.dateKey + 1,
          },
          event,
        )
      : next
    return choiceGone
  }

  scheduler.addEditor({
    status,
    isPending: () => editor.value?.phase === 'pending',
    rejected,
  })

  // ---- Record changes ----------------------------------------------------------------

  /*
   * Follows another cause's change of the edited event (spec "State model").
   * The root ends editing when the event goes away or becomes read-only.
   * Changes while the event's own request is outstanding are rendered but
   * never announced.
   */
  watch([layout, timeZone], ([current, zone], [, previousZone]) => {
    const state = editor.value
    if (!state) return
    if (state.phase === 'pending') {
      const { requested } = state
      const record = editorRecord.value
      if (zone !== previousZone && requested && record) {
        // The fields show the requested start; a zone change rewrites them
        // and keeps that instant (spec "Display zone"), so Save after a
        // rejection proposes the same instant again, even when the outcome
        // settled in the same tick as the zone change.
        editor.value = draftAt(state, requested, record)
      }
      return
    }
    const entry = current.entryById.get(state.eventId)
    if (!entry) return
    let next = state
    const change = changeText(
      scheduler,
      entry,
      state.seenStartMs,
      state.seenEndMs,
      state.seenResourceId,
    )
    const seenResourceId = resourceOf(entry.event)?.id
    if (seenResourceId !== state.seenResourceId) {
      next = { ...next, seenResourceId }
      if (!next.resourceEdited) {
        next = { ...next, ...resourceFields(entry.event) }
      }
    }
    if (change !== undefined) {
      // Another cause changed the times or the resource (spec S14). The
      // start, the length and the resource are separate drafts: each
      // unedited one follows the change, and each edited one is kept (spec
      // "Changing the length").
      next = { ...next, seenStartMs: entry.startMs, seenEndMs: entry.endMs }
      if (state.untouched) {
        next = classify(
          untouchedState(
            {
              eventId: state.eventId,
              error: state.error,
              dateKey: state.dateKey,
            },
            entry.event,
            state,
          ),
          entry.event,
        )
      } else if (zone !== previousZone) {
        // An edited start is kept; when the zone changed in the same
        // update, it is rewritten in the new zone like any other change
        // of zone, so its fields never show old-zone readings.
        next = rewriteForZone(next, entry.event, previousZone)
      }
      if (!next.durationEdited) {
        next = { ...next, ...durationFields(entry.event) }
      }
      if (!outstanding.value.has(state.eventId)) announce(change)
    } else if (zone !== previousZone) {
      next = rewriteForZone(next, entry.event, previousZone)
    }
    const choiceGone = choiceLeft(next)
    if (choiceGone) next = { ...next, ...resourceFields(entry.event) }
    if (
      choiceGone ||
      (change !== undefined &&
        (!state.untouched || state.durationEdited || state.resourceEdited))
    ) {
      announce(messages.value.reviewDraft)
    }
    if (next !== state) editor.value = next
  })

  /*
   * Display-zone change in an open editor (spec "Display zone"): an
   * untouched draft follows the authoritative start; an edited, valid draft
   * keeps its instant and is rewritten in the new zone; an incomplete or
   * invalid draft keeps its text, is classified again in the new zone, and
   * is checked again at the next Save.
   */
  function rewriteForZone(
    state: SchedulerEditorState,
    event: SchedulerEvent,
    previousZone: string,
  ): SchedulerEditorState {
    if (options.uncommittedDate()) {
      // Date text the picker could not commit is an edit (see save), and the
      // draft it leaves is invalid: keep every field as typed, so the Date
      // field is not re-created and its text survives, and classify the
      // reading again in the new zone. Save checks it again.
      return classify({ ...state, untouched: false }, event)
    }
    if (state.untouched) {
      return classify(
        untouchedState(
          {
            eventId: state.eventId,
            error: state.error,
            dateKey: state.dateKey,
          },
          event,
          state,
        ),
        event,
      )
    }
    const instant = draftInstant(state, previousZone)
    // An incomplete or invalid draft keeps its text; its reading is
    // classified again in the new zone, so a repeated or skipped reading
    // shows the new zone's occurrences or gap rather than the old ones.
    if (!instant) return classify(state, event)
    return draftAt(state, instant, event)
  }

  /*
   * The draft fields for one instant in the current display zone, classified,
   * with the occurrence that names that instant when its reading is repeated.
   * Used for a valid draft and for a pending editor's requested start, so a
   * zone change never changes the instant the fields stand for.
   */
  function draftAt(
    state: SchedulerEditorState,
    instant: ZonedDateTime,
    event: SchedulerEvent,
  ): SchedulerEditorState {
    const draft = draftFor(instant)
    const rewritten: SchedulerEditorState = {
      ...state,
      date: draft.date,
      timeText: draft.timeText,
      typed: undefined,
      occurrence: undefined,
      dateKey: state.dateKey + 1,
    }
    const classified = classify(rewritten, event)
    if (classified.typed?.kind === 'repeated') {
      return {
        ...classified,
        occurrence:
          classified.typed.first.compare(instant) === 0 ? 'first' : 'second',
      }
    }
    return classified
  }

  /** The instant an edited draft names in a zone, if it names exactly one. */
  function draftInstant(
    state: SchedulerEditorState,
    zone: string,
  ): ZonedDateTime | undefined {
    if (state.date === null) return undefined
    const time = parseTime(state.timeText.trim())
    if (!time) return undefined
    const typed = classifyTypedTime(
      state.date,
      time.set({ second: 0, millisecond: 0 }),
      zone,
    )
    if (typed.kind === 'unique') return typed.instant
    if (typed.kind === 'repeated' && state.occurrence) {
      return state.occurrence === 'first' ? typed.first : typed.second
    }
    return undefined
  }

  // ---- Editor derived state -----------------------------------------------------------

  /** The record the editor names: shown, or remembered while pending. */
  const editorRecord = computed<TEvent | undefined>(() => {
    const id = editor.value?.eventId
    if (id === undefined) return undefined
    return (
      layout.value.entryById.get(id)?.event ??
      outstanding.value.get(id)?.event ??
      props.events.find((event) => event.id === id)
    )
  })

  /** Whether the editor shows the Duration field (spec "Changing the length"). */
  const editorResizable = computed(() => {
    const event = editorRecord.value
    return event ? isResizable(event) : false
  })

  /** The same for the Resource field (spec "Resource columns"). */
  const editorReassignable = computed(() => {
    const event = editorRecord.value
    return event ? isReassignable(event) : false
  })

  /*
   * When `resizable` or `reassignable` stops allowing the event, the field and
   * any edit in it go away and the start is kept. Focus in the field moves to
   * Start time, so it is not left on a removed control.
   */
  function dropField(
    allowed: boolean,
    field: string,
    own: (
      state: SchedulerEditorState,
      event: TEvent,
    ) => Partial<SchedulerEditorState>,
  ): void {
    const state = editor.value
    const event = editorRecord.value
    // Also while pending: the request already made is unchanged, but the
    // draft a rejection returns to must not keep the discarded edit.
    if (allowed || !state || !event) return
    const active = activeElement()
    const inField =
      active instanceof HTMLElement &&
      active.closest(`[data-scheduler-part="${field}-field"]`) !== null
    editor.value = { ...state, ...own(state, event) }
    // A pending editor's fields are disabled, so focus is on its buttons.
    if (inField && state.phase === 'editing') focusField('time')
  }
  watch(editorResizable, (allowed) => {
    dropField(allowed, 'duration', (state, event) => ({
      ...durationFields(event),
      errors: { ...state.errors, duration: undefined },
    }))
  })
  watch(editorReassignable, (allowed) => {
    dropField(allowed, 'resource', (_, event) => resourceFields(event))
  })

  const proposalFor = (
    event: TEvent,
    start: ZonedDateTime,
    durationMs: number,
  ) => scheduler.buildRequest(event, start, durationMs, undefined).proposed

  /** The proposed interval while the draft names one instant and a usable length. */
  const draftProposal = computed<SchedulerInterval | undefined>(() => {
    const state = editor.value
    const event = editorRecord.value
    if (!state || !event) return undefined
    if (state.phase === 'pending') {
      return outstanding.value.get(state.eventId)?.request.proposed
    }
    const instant = state.untouched
      ? inZone(event.start, timeZone.value)
      : draftInstantFromTyped(state)
    if (!instant) return undefined
    // An unedited length is the event's exact one, which follows changes.
    const durationMs =
      state.durationEdited && editorResizable.value
        ? state.durationMs
        : exactDuration(event)
    if (durationMs === undefined) return undefined
    return proposalFor(event, instant, durationMs)
  })

  function draftInstantFromTyped(
    state: SchedulerEditorState,
  ): ZonedDateTime | undefined {
    const typed = state.typed
    if (!typed || typed.kind === 'skipped') return undefined
    if (typed.kind === 'unique') return typed.instant
    if (!state.occurrence) return undefined
    return state.occurrence === 'first' ? typed.first : typed.second
  }

  const draftOverlapTitles = computed<string[]>(() => {
    const proposal = draftProposal.value
    const event = editorRecord.value
    if (!proposal || !event) return []
    return overlapTitles(scheduler, event, proposal, editor.value?.resourceId)
  })

  /*
   * The proposed interval while its start is outside `range` (spec "When the
   * note appears"). While pending it reads the editor's own requested start:
   * settlement removes the outstanding request before the next render, and an
   * optimistic update can make the authoritative start equal to it.
   */
  const draftOutsideRange = computed<SchedulerInterval | undefined>(() => {
    const state = editor.value
    const event = editorRecord.value
    if (!state || !event) return undefined
    let proposed = draftProposal.value
    if (state.phase === 'pending') {
      // A request for only a new length proposes no other start.
      if (state.untouched) return undefined
      proposed = state.requested
        ? proposalFor(event, state.requested, exactDuration(event))
        : undefined
    } else if (proposed?.start.compare(event.start) === 0) {
      // Save would request nothing.
      return undefined
    }
    return proposed &&
      startsOutsideRange(layout.value, instantMs(proposed.start))
      ? proposed
      : undefined
  })

  /** The note's text while it applies; the editor renders and announces it. */
  const draftNote = computed(() => {
    const proposed = draftOutsideRange.value
    return proposed
      ? messages.value.draftOutsideRange(proposed, format.value)
      : undefined
  })

  /*
   * The status element never keeps a note that no longer applies: a screen
   * reader that reads through the dialog would find it. Emptying it is not
   * announced, and a later message there is left alone.
   */
  watch(draftNote, (_, previous) => {
    if (previous !== undefined && status.value.includes(previous)) {
      status.value = ''
    }
  })

  /** The typed time named by the occurrence field, for its label. */
  const occurrenceTime = computed<Time | undefined>(() => {
    const typed = editor.value?.typed
    if (typed?.kind !== 'repeated') return undefined
    const wall = toCalendarDateTime(typed.first)
    return toTime(wall)
  })

  // At once, so the draft is there when `openReschedule` returns, also when
  // the editor is set up later than that.
  watch(
    editing,
    (id) => {
      const entry = layout.value.entryById.get(id ?? '')
      // An outcome or a closed editor makes a note that was not sent yet moot.
      noteSeq += 1
      status.value = ''
      editor.value = entry ? open(entry) : null
    },
    { flush: 'sync', immediate: true },
  )

  return {
    editor,
    status,
    editorRecord,
    editorResizable,
    editorReassignable,
    draftProposal,
    draftOverlapTitles,
    draftNote,
    occurrenceTime,
    fieldFocusRequests,
    setDraftDate,
    setDraftTimeText,
    onTimeBlur,
    setDraftDurationText,
    onDurationBlur,
    setOccurrence,
    setDraftResource,
    resourceChoices,
    save,
  }
}
