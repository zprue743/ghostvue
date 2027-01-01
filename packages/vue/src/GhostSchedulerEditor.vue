<script setup lang="ts">
import { computed, nextTick, shallowRef, watch } from 'vue'

import type {
  GhostDatePickerError,
  GhostDatePickerSlotProps,
} from './ghost-date-picker'
import type { GhostHostAttributes } from './ghost-host-attributes'
import GhostButton from './GhostButton.vue'
import GhostCalendarGrid from './GhostCalendarGrid.vue'
import GhostCalendarHeader from './GhostCalendarHeader.vue'
import GhostCalendarHeading from './GhostCalendarHeading.vue'
import GhostCalendarNextButton from './GhostCalendarNextButton.vue'
import GhostCalendarPrevButton from './GhostCalendarPrevButton.vue'
import GhostDatePicker from './GhostDatePicker.vue'
import GhostDatePickerCalendar from './GhostDatePickerCalendar.vue'
import GhostDatePickerContent from './GhostDatePickerContent.vue'
import GhostDatePickerInput from './GhostDatePickerInput.vue'
import GhostDatePickerTrigger from './GhostDatePickerTrigger.vue'
import GhostDialog from './GhostDialog.vue'
import GhostDialogContent from './GhostDialogContent.vue'
import GhostDialogDescription from './GhostDialogDescription.vue'
import GhostDialogOverlay from './GhostDialogOverlay.vue'
import GhostDialogTitle from './GhostDialogTitle.vue'
import GhostField from './GhostField.vue'
import GhostFieldControl from './GhostFieldControl.vue'
import GhostFieldDescription from './GhostFieldDescription.vue'
import GhostFieldError from './GhostFieldError.vue'
import GhostFieldLabel from './GhostFieldLabel.vue'
import GhostInlineAlert from './GhostInlineAlert.vue'
import GhostInput from './GhostInput.vue'
import GhostRadioGroup from './GhostRadioGroup.vue'
import GhostRadioGroupItem from './GhostRadioGroupItem.vue'
import GhostVisuallyHidden from './GhostVisuallyHidden.vue'
import { BUILT_IN_POPUP_OFFSET } from './popup-position'
import { useSchedulerContext } from './scheduler-context'
import { activeElement } from './use-scheduler-controller'
import {
  useSchedulerEditor,
  type SchedulerEditorField,
} from './use-scheduler-editor'

/*
 * The built-in editor of a GhostSchedulerRoot (docs/components/
 * scheduler-spec.md, "Editor"): a modal dialog with the start of an event, and
 * with its length and resource where they can change. It opens while `editing`
 * has an event. An application that leaves it out shows its own form instead.
 * Attributes go to the dialog.
 *
 * Built-in controls carry the class and attributes of their standalone themed
 * component, so a theme scope styles them like that component: Cancel is a
 * neutral GhostButton beside the default Save. None of them sets `data-themed`,
 * which would theme them on unthemed pages too.
 */
defineOptions({ inheritAttrs: false })

defineProps</* @vue-ignore */ GhostHostAttributes<'div'>>()

const scheduler = useSchedulerContext('GhostSchedulerEditor')
const {
  props: root,
  messages: text,
  format,
  baseId,
  idOf,
  zoneLabel,
} = scheduler

const editor = useSchedulerEditor(scheduler, {
  uncommittedDate: () => {
    const state = fieldElement('date')?.dataset['schedulerDateState']
    return state === 'unreadable' || state === 'unconfirmed'
  },
  calendarOpen: () =>
    fieldElement('date')?.dataset['schedulerDateOpen'] !== undefined,
})
const draft = editor.editor

function onResourceChange(event: Event): void {
  if (event.target instanceof HTMLSelectElement) {
    editor.setDraftResource(event.target.value)
  }
}

const editorOpen = computed(() => draft.value !== null)
/* Also while the application's own `request` for this event is outstanding. */
const pendingOpen = computed(
  () =>
    draft.value?.phase === 'pending' ||
    scheduler.isPending(draft.value?.eventId ?? ''),
)

const endsAtText = computed(() => {
  const proposal = editor.draftProposal.value
  return proposal ? text.value.endsAt(proposal, format.value) : undefined
})

const draftOverlapsText = computed(() => {
  const titles = editor.draftOverlapTitles.value
  return titles.length > 0 ? text.value.draftOverlaps(titles) : undefined
})

const saveDescribedBy = computed(() => {
  const ids: string[] = []
  if (endsAtText.value !== undefined) ids.push(idOf('ends-at'))
  if (draftOverlapsText.value !== undefined) ids.push(idOf('draft-overlaps'))
  if (editor.draftNote.value !== undefined)
    ids.push(idOf('draft-outside-range'))
  if (draft.value?.error !== undefined) ids.push(idOf('rejection'))
  return ids.length > 0 ? ids.join(' ') : undefined
})

const occurrenceOptions = computed(() => {
  const typed = draft.value?.typed
  if (typed?.kind !== 'repeated') return []
  return (['first', 'second'] as const).map((value) => ({
    value,
    label: text.value.occurrence(typed[value], value, format.value),
  }))
})

const occurrenceLabel = computed(() => {
  const time = editor.occurrenceTime.value
  return time ? text.value.fieldOccurrence(time, format.value) : ''
})

/* Every picker error code maps to a scheduler message (spec "Editor"). */
function pickerMessage(error: GhostDatePickerError): string {
  if (error.code === 'required') return text.value.dateRequired
  if (error.code === 'uncommitted') return text.value.dateUnconfirmed
  return text.value.dateUnreadable
}

/*
 * Save reads the committed date only. Text the picker could not parse keeps
 * the previous committed value, so the input reports it, and Save reads the
 * report after the blur commit from pressing Save has rendered.
 */
function dateState(picker: GhostDatePickerSlotProps): string | undefined {
  if (
    picker.errors.some(
      (error) => error.code === 'parse' || error.code === 'incomplete',
    )
  ) {
    return 'unreadable'
  }
  return picker.pending ? 'unconfirmed' : undefined
}

function editorElement(): HTMLElement | null {
  if (typeof document === 'undefined') return null
  for (const element of document.querySelectorAll<HTMLElement>(
    '[data-scheduler-editor]',
  )) {
    if (element.dataset['schedulerEditor'] === baseId.value) return element
  }
  return null
}

function fieldElement(field: SchedulerEditorField): HTMLElement | null {
  const container = editorElement()?.querySelector<HTMLElement>(
    `[data-scheduler-part="${field}-field"]`,
  )
  if (!container) return null
  if (field === 'occurrence') {
    return (
      container.querySelector<HTMLElement>('input[type="radio"]:checked') ??
      container.querySelector<HTMLElement>('input[type="radio"]')
    )
  }
  // The picker also renders a hidden input that carries the committed value.
  return container.querySelector<HTMLElement>('input:not([type="hidden"])')
}

function initialFocus(): HTMLElement | null {
  if (pendingOpen.value) {
    return (
      editorElement()?.querySelector<HTMLElement>(
        '[data-scheduler-part="cancel"]',
      ) ?? null
    )
  }
  return fieldElement('date')
}

/*
 * When the controller rewrites the draft, the picker shows the new date by
 * itself unless it holds text it could not commit. Only then is it
 * re-created, and only while its calendar is closed, so the focused control
 * is never destroyed inside an open calendar. Focus on the re-created
 * input or trigger is put back, because an external change never moves
 * focus. Malformed text typed before opening the calendar survives a
 * rewrite while it is open, and Save reports it.
 */
const pickerKey = shallowRef(0)
let restoreDateFocus: 'input' | 'trigger' | null = null
watch(
  () => draft.value?.dateKey,
  () => {
    const input = fieldElement('date')
    if (input?.dataset['schedulerDateState'] === undefined) return
    if (input.dataset['schedulerDateOpen'] !== undefined) return
    const active =
      typeof document === 'undefined' ? null : document.activeElement
    const field = input.closest('[data-scheduler-part="date-field"]')
    restoreDateFocus =
      active === input
        ? 'input'
        : active instanceof HTMLElement && field?.contains(active)
          ? 'trigger'
          : null
    pickerKey.value += 1
  },
  { flush: 'pre' },
)
watch(
  pickerKey,
  () => {
    const target = restoreDateFocus
    restoreDateFocus = null
    if (target === 'input') fieldElement('date')?.focus()
    else if (target === 'trigger') {
      editorElement()
        ?.querySelector<HTMLElement>(
          '[data-scheduler-part="date-field"] [data-part="trigger"]',
        )
        ?.focus()
    }
  },
  { flush: 'post' },
)

watch(
  editor.fieldFocusRequests,
  ({ field }) => {
    void nextTick(() => {
      fieldElement(field)?.focus()
    })
  },
  { flush: 'post' },
)

function onEditorOpenChange(open: boolean): void {
  if (!open) scheduler.closeEditor()
}

async function requestSave(): Promise<void> {
  // Let the blur commit of a focused field render first.
  await nextTick()
  const dateInput = fieldElement('date')
  const problem = dateInput?.dataset['schedulerDateState']
  editor.save(
    problem === 'unreadable' || problem === 'unconfirmed' ? problem : undefined,
  )
  /*
   * Pending disables the fields. A field that saved with Enter would lose
   * focus to the page when it is disabled, so focus moves to Save first,
   * which stays focusable while busy (spec "State model": focus stays on
   * Save).
   */
  if (pendingOpen.value) {
    const active =
      typeof document === 'undefined' ? null : document.activeElement
    const editorRoot = editorElement()
    const save = editorRoot?.querySelector<HTMLElement>(
      '[data-scheduler-part="save"]',
    )
    if (save && active instanceof HTMLElement && editorRoot?.contains(active)) {
      save.focus()
    }
  }
}

function onEditorSubmit(event: Event): void {
  event.preventDefault()
  if (pendingOpen.value) return
  void requestSave()
}

/*
 * A press on Save or Cancel leaves focus in the field. Losing it on the press
 * would commit the draft, and a note that appears above the buttons moves
 * them out from under the pointer, so the release would miss and the click
 * be lost. The click commits the field instead, by moving focus to Save
 * before the form submits. `detail` is 0 for the click a browser dispatches
 * on Save for `Enter` in a field, which keeps focus where it is.
 */
function onActionMousedown(event: MouseEvent): void {
  event.preventDefault()
}
function onSaveClick(event: MouseEvent): void {
  if (event.detail > 0 && event.currentTarget instanceof HTMLElement) {
    event.currentTarget.focus()
  }
}

/*
 * Enter in the Date field's text input, with its calendar closed, commits
 * the field and then acts as Save (spec "Typed times"). The picker cancels
 * the form's implicit submission when it commits edited text, so Save runs
 * here then; otherwise the implicit submission saves.
 */
function onDateKeydown(
  event: KeyboardEvent,
  picker: GhostDatePickerSlotProps,
): void {
  if (event.key !== 'Enter' || picker.open) return
  queueMicrotask(() => {
    if (event.defaultPrevented) void requestSave()
  })
}

/* Enter in the occurrence group acts as Save. */
function onOccurrenceKeydown(event: KeyboardEvent): void {
  if (event.key !== 'Enter' || event.defaultPrevented) return
  event.preventDefault()
  void requestSave()
}
</script>

<template>
  <GhostDialog :open="editorOpen" @update:open="onEditorOpenChange">
    <GhostDialogOverlay v-if="editorOpen" :portal-to="root.portalTo" />
    <GhostDialogContent
      v-if="draft && editor.editorRecord.value"
      :portal-to="root.portalTo"
      v-bind="$attrs"
      :data-scheduler-editor="baseId"
      data-scheduler-part="editor"
      :aria-describedby="`${idOf('editor-current')} ${idOf('editor-zone')}`"
      :initial-focus="initialFocus"
      :return-focus="scheduler.editorReturnElement"
    >
      <GhostDialogTitle>{{
        text.editorTitle(editor.editorRecord.value)
      }}</GhostDialogTitle>
      <GhostDialogDescription>
        <span :id="idOf('editor-current')">{{
          text.editorCurrent(editor.editorRecord.value, format)
        }}</span>
        {{ ' ' }}
        <span :id="idOf('editor-zone')">{{ zoneLabel }}</span>
      </GhostDialogDescription>
      <form novalidate @submit="onEditorSubmit">
        <GhostField
          :invalid="draft.errors.date !== undefined ? true : undefined"
          :disabled="pendingOpen"
          data-scheduler-part="date-field"
        >
          <GhostFieldLabel>{{ text.fieldDate }}</GhostFieldLabel>
          <!-- Re-created when a rewrite meets text the picker could not
               commit; see pickerKey. -->
          <GhostDatePicker
            :key="pickerKey"
            :model-value="draft.date"
            :locale="scheduler.locale()"
            :format-hint="text.dateFormatHint"
            :validation-message="pickerMessage"
            :disabled="pendingOpen"
            @update:model-value="editor.setDraftDate($event)"
          >
            <template #default="picker">
              <div class="ghost-input-group">
                <GhostFieldControl v-slot="field">
                  <GhostDatePickerInput
                    v-bind="field"
                    :data-scheduler-date-state="dateState(picker)"
                    :data-scheduler-date-open="picker.open ? '' : undefined"
                    @keydown="onDateKeydown($event, picker)"
                  />
                </GhostFieldControl>
                <GhostDatePickerTrigger :aria-label="text.datePickerTrigger" />
              </div>
              <GhostDatePickerContent
                :offset="BUILT_IN_POPUP_OFFSET"
                :aria-label="text.datePickerDialog"
                :close-label="text.datePickerClose"
                :portal-to="root.portalTo"
              >
                <GhostDatePickerCalendar>
                  <GhostCalendarHeader :aria-label="text.calendarNavigation">
                    <GhostCalendarPrevButton
                      :aria-label="text.calendarPrevious"
                      >{{ text.calendarPrevious }}</GhostCalendarPrevButton
                    >
                    <GhostCalendarHeading />
                    <GhostCalendarNextButton :aria-label="text.calendarNext">{{
                      text.calendarNext
                    }}</GhostCalendarNextButton>
                  </GhostCalendarHeader>
                  <GhostCalendarGrid />
                </GhostDatePickerCalendar>
              </GhostDatePickerContent>
            </template>
          </GhostDatePicker>
          <GhostFieldError v-slot="{ message }">{{
            draft.errors.date ?? message
          }}</GhostFieldError>
        </GhostField>
        <GhostField
          :invalid="draft.errors.time !== undefined ? true : undefined"
          :disabled="pendingOpen"
          data-scheduler-part="time-field"
        >
          <GhostFieldLabel>{{ text.fieldTime }}</GhostFieldLabel>
          <GhostFieldDescription>{{ text.timeHint }}</GhostFieldDescription>
          <GhostFieldControl v-slot="field">
            <GhostInput
              v-bind="field"
              type="text"
              inputmode="text"
              autocomplete="off"
              :model-value="draft.timeText"
              @update:model-value="
                editor.setDraftTimeText(String($event ?? ''))
              "
              @blur="editor.onTimeBlur()"
            />
          </GhostFieldControl>
          <GhostFieldError>{{ draft.errors.time }}</GhostFieldError>
        </GhostField>
        <GhostField
          v-if="occurrenceOptions.length > 0"
          :invalid="draft.errors.occurrence !== undefined ? true : undefined"
          :disabled="pendingOpen"
          data-scheduler-part="occurrence-field"
        >
          <GhostFieldLabel :id="idOf('occurrence-label')">{{
            occurrenceLabel
          }}</GhostFieldLabel>
          <!-- Always controlled: '' names no option, so a cleared choice
               shows no selection without switching to uncontrolled. -->
          <GhostFieldControl v-slot="field">
            <GhostRadioGroup
              v-bind="field"
              :aria-labelledby="idOf('occurrence-label')"
              :model-value="draft.occurrence ?? ''"
              @update:model-value="editor.setOccurrence($event)"
              @keydown="onOccurrenceKeydown"
            >
              <label
                v-for="option in occurrenceOptions"
                :key="option.value"
                data-part="occurrence-option"
              >
                <GhostRadioGroupItem :value="option.value" />
                {{ option.label }}
              </label>
            </GhostRadioGroup>
          </GhostFieldControl>
          <GhostFieldError>{{ draft.errors.occurrence }}</GhostFieldError>
        </GhostField>
        <!-- A length in elapsed minutes, not an end time, because minutes
             always name one instant (spec S17). Enter submits the form. -->
        <GhostField
          v-if="editor.editorResizable.value"
          :invalid="draft.errors.duration !== undefined ? true : undefined"
          :disabled="pendingOpen"
          data-scheduler-part="duration-field"
        >
          <GhostFieldLabel>{{ text.fieldDuration }}</GhostFieldLabel>
          <GhostFieldControl v-slot="field">
            <GhostInput
              v-bind="field"
              type="text"
              inputmode="numeric"
              autocomplete="off"
              :model-value="draft.durationText"
              @update:model-value="
                editor.setDraftDurationText(String($event ?? ''))
              "
              @blur="editor.onDurationBlur()"
            />
          </GhostFieldControl>
          <GhostFieldError>{{ draft.errors.duration }}</GhostFieldError>
        </GhostField>
        <!-- A native select, so it adds little to every scheduler (S27). -->
        <GhostField
          v-if="editor.editorReassignable.value"
          :disabled="pendingOpen"
          data-scheduler-part="resource-field"
        >
          <GhostFieldLabel>{{ text.columnResource }}</GhostFieldLabel>
          <GhostFieldControl v-slot="field">
            <select
              :id="field.id"
              class="ghost-input"
              :disabled="field.disabled"
              @change="onResourceChange"
            >
              <option
                v-for="option in scheduler.resources.value"
                :key="option.id"
                :value="option.id"
                :selected="option.id === draft.resourceId"
              >
                {{ option.title }}
              </option>
            </select>
          </GhostFieldControl>
        </GhostField>
        <GhostInlineAlert
          v-if="endsAtText !== undefined"
          :id="idOf('ends-at')"
          announce="off"
          data-scheduler-part="ends-at"
        >
          <template #message>{{ endsAtText }}</template>
        </GhostInlineAlert>
        <GhostInlineAlert
          v-if="draftOverlapsText !== undefined"
          :id="idOf('draft-overlaps')"
          announce="off"
          data-scheduler-part="draft-overlaps"
        >
          <template #message>{{ draftOverlapsText }}</template>
        </GhostInlineAlert>
        <GhostInlineAlert
          v-if="editor.draftNote.value !== undefined"
          :id="idOf('draft-outside-range')"
          announce="off"
          data-tone="warning"
          data-scheduler-part="draft-outside-range"
        >
          <template #message>{{ editor.draftNote.value }}</template>
        </GhostInlineAlert>
        <GhostInlineAlert
          v-if="draft.error !== undefined"
          :id="idOf('rejection')"
          announce="off"
          data-tone="danger"
          data-scheduler-part="reschedule-error"
        >
          <template #message>{{ draft.error }}</template>
        </GhostInlineAlert>
        <GhostButton
          type="button"
          data-scheduler-part="cancel"
          data-tone="neutral"
          @mousedown="onActionMousedown"
          @click="scheduler.closeEditor()"
          >{{ pendingOpen ? text.close : text.cancel }}</GhostButton
        >
        <GhostButton
          type="submit"
          :loading="pendingOpen"
          :aria-describedby="saveDescribedBy"
          data-scheduler-part="save"
          @mousedown="onActionMousedown"
          @click="onSaveClick"
          >{{ pendingOpen ? text.pending : text.save }}</GhostButton
        >
      </form>
      <GhostVisuallyHidden
        role="status"
        aria-live="polite"
        data-part="status"
        >{{ editor.status.value }}</GhostVisuallyHidden
      >
    </GhostDialogContent>
  </GhostDialog>
</template>
