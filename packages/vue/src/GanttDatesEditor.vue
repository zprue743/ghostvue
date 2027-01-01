<script setup lang="ts">
import { computed, nextTick } from 'vue'

import GhostDatePicker from './GhostDatePicker.vue'
import GhostDatePickerContent from './GhostDatePickerContent.vue'
import GhostDatePickerInput from './GhostDatePickerInput.vue'
import GhostDatePickerTrigger from './GhostDatePickerTrigger.vue'
import GhostDialog from './GhostDialog.vue'
import GhostDialogContent from './GhostDialogContent.vue'
import GhostDialogOverlay from './GhostDialogOverlay.vue'
import GhostDialogTitle from './GhostDialogTitle.vue'
import { useGanttContext } from './gantt-context'
import type {
  GhostDatePickerErrorCode,
  GhostDatePickerSlotProps,
} from './ghost-date-picker'
import { BUILT_IN_POPUP_OFFSET } from './popup-position'
import type { GanttEditorField } from './use-gantt-controller'

/* The Edit dates dialog of GhostGanttRoot. Not exported. */
const { gantt, props, baseId, locale } = useGanttContext('GanttDatesEditor')
const text = gantt.messages

const editorOpen = computed(() => gantt.editor.value !== null)

function onEditorOpenChange(open: boolean): void {
  if (!open) gantt.cancelEditor()
}

const fieldId = (field: GanttEditorField) => `${baseId.value}-field-${field}`
const fieldErrorId = (field: GanttEditorField) =>
  `${baseId.value}-field-${field}-error`
const editorErrorId = computed(() => `${baseId.value}-editor-error`)
const editorNoticeId = computed(() => `${baseId.value}-editor-notice`)

const editorError = computed(() => {
  const state = gantt.editor.value
  return state ? gantt.getError(state.taskId) : undefined
})

const editorFields = computed<GanttEditorField[]>(() =>
  gantt.editor.value?.fields === 'milestone' ? ['date'] : ['start', 'finish'],
)

const fieldLabel = (field: GanttEditorField) =>
  field === 'start'
    ? text.value.fieldStart
    : field === 'finish'
      ? text.value.fieldFinish
      : text.value.fieldDate

const fieldValue = (field: GanttEditorField) =>
  field === 'start'
    ? gantt.draftStart.value
    : field === 'finish'
      ? gantt.draftFinish.value
      : gantt.draftDate.value

function fieldDescription(field: GanttEditorField): string | undefined {
  const ids: string[] = []
  if (gantt.fieldErrors.value[field] !== undefined)
    ids.push(fieldErrorId(field))
  if (editorError.value !== undefined) ids.push(editorErrorId.value)
  if (gantt.editorNotice.value) ids.push(editorNoticeId.value)
  return ids.length > 0 ? ids.join(' ') : undefined
}

/*
 * Save reads committed dates only. Text a picker could not parse keeps the
 * previous committed value, so saving then would propose dates other than
 * the ones shown. The picker reports such text (its own error, or a pending
 * draft) and Save waits for the planner to fix it. The check runs after the
 * blur commit from pressing Save has rendered.
 */
/* Only text the picker could not turn into a committed date blocks Save. */
const UNPARSED_CODES: ReadonlySet<GhostDatePickerErrorCode> = new Set([
  'parse',
  'incomplete',
  'uncommitted',
])

function hasUnparsedText(picker: GhostDatePickerSlotProps): boolean {
  return (
    picker.pending ||
    picker.errors.some((error) => UNPARSED_CODES.has(error.code))
  )
}

async function onEditorSubmit(event: Event): Promise<void> {
  event.preventDefault()
  const form = event.currentTarget
  await nextTick()
  if (
    form instanceof HTMLFormElement &&
    form.querySelector('[data-gantt-unparsed]')
  ) {
    return
  }
  await gantt.saveEditor()
}
</script>

<template>
  <GhostDialog :open="editorOpen" @update:open="onEditorOpenChange">
    <GhostDialogOverlay
      v-if="editorOpen"
      :portal-to="props.portalTo"
      data-ghost-gantt-editor-overlay
    />
    <GhostDialogContent
      v-if="editorOpen && gantt.editorTask.value"
      :portal-to="props.portalTo"
      :data-gantt-editor="baseId"
      data-ghost-gantt-editor
      :return-focus="gantt.editorReturnElement"
    >
      <GhostDialogTitle>{{
        text.editDates(gantt.editorTask.value)
      }}</GhostDialogTitle>
      <p
        v-if="gantt.editorNotice.value"
        :id="editorNoticeId"
        data-part="editor-notice"
      >
        {{ gantt.editorNotice.value }}
      </p>
      <p v-if="editorError !== undefined" :id="editorErrorId" data-part="error">
        {{ editorError }}
      </p>
      <form
        novalidate
        data-part="editor-form"
        @submit="void onEditorSubmit($event)"
      >
        <div
          v-for="field in editorFields"
          :key="field"
          :data-gantt-field="field"
          data-part="field"
        >
          <label :for="fieldId(field)">{{ fieldLabel(field) }}</label>
          <GhostDatePicker
            :model-value="fieldValue(field)"
            :locale="locale"
            :today="props.today"
            :invalid="gantt.fieldErrors.value[field] !== undefined"
            @update:model-value="gantt.setDraft(field, $event)"
          >
            <template #default="picker">
              <div class="ghost-input-group">
                <GhostDatePickerInput
                  :id="fieldId(field)"
                  :aria-describedby="fieldDescription(field)"
                  :data-gantt-unparsed="
                    hasUnparsedText(picker) ? '' : undefined
                  "
                />
                <GhostDatePickerTrigger />
              </div>
              <GhostDatePickerContent
                :offset="BUILT_IN_POPUP_OFFSET"
                :portal-to="props.portalTo"
              />
            </template>
          </GhostDatePicker>
          <span
            v-if="gantt.fieldErrors.value[field] !== undefined"
            :id="fieldErrorId(field)"
            data-part="field-error"
            >{{ gantt.fieldErrors.value[field] }}</span
          >
        </div>
        <button
          type="button"
          class="ghost-button"
          data-part="cancel"
          data-tone="neutral"
          @click="gantt.cancelEditor()"
        >
          {{ text.cancel }}
        </button>
        <button type="submit" class="ghost-button" data-part="save">
          {{ text.save }}
        </button>
      </form>
    </GhostDialogContent>
  </GhostDialog>
</template>
