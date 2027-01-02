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
import type { GhostHostAttributes } from './ghost-host-attributes'
import { BUILT_IN_POPUP_OFFSET } from './popup-position'
import { useGanttEditor, type GanttEditorField } from './use-gantt-editor'

/*
 * The Edit dates dialog of a GhostGanttRoot
 * (docs/components/gantt-spec.md#gantt-editor). It is open while `editing` has a
 * task. An application that leaves it out shows its own form instead, or none when
 * dates are edited in the table. Attributes go to the dialog.
 */
defineOptions({ inheritAttrs: false })

defineProps</* @vue-ignore */ GhostHostAttributes<'div'>>()

const {
  gantt,
  props: root,
  baseId,
  locale,
} = useGanttContext('GhostGanttEditor')
const text = gantt.messages
gantt.reads.editing = true

const { task, state, draft, fieldErrors, notice, setDraft, save } =
  useGanttEditor(gantt, () => {
    document
      .querySelector<HTMLElement>(
        `[data-gantt-editor="${baseId.value}"] [data-gantt-field] input`,
      )
      ?.focus()
  })

function onOpenChange(open: boolean): void {
  if (!open) void gantt.closeEditor()
}

const fieldId = (field: GanttEditorField) => `${baseId.value}-field-${field}`
const fieldErrorId = (field: GanttEditorField) =>
  `${baseId.value}-field-${field}-error`
const errorId = computed(() => `${baseId.value}-editor-error`)
const noticeId = computed(() => `${baseId.value}-editor-notice`)

const error = computed(() => task.value && gantt.getError(task.value.id))

const fieldLabel = (field: GanttEditorField) =>
  field === 'start'
    ? text.value.fieldStart
    : field === 'finish'
      ? text.value.fieldFinish
      : text.value.fieldDate

function fieldDescription(field: GanttEditorField): string | undefined {
  const ids: string[] = []
  if (fieldErrors.value[field] !== undefined) ids.push(fieldErrorId(field))
  if (error.value !== undefined) ids.push(errorId.value)
  if (notice.value) ids.push(noticeId.value)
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

async function submitForm(event: Event): Promise<void> {
  event.preventDefault()
  const form = event.currentTarget
  await nextTick()
  if (
    form instanceof HTMLFormElement &&
    form.querySelector('[data-gantt-unparsed]')
  ) {
    return
  }
  await save()
}
</script>

<template>
  <GhostDialog :open="state !== undefined" @update:open="onOpenChange">
    <GhostDialogOverlay
      v-if="state"
      :portal-to="root.portalTo"
      data-ghost-gantt-editor-overlay
    />
    <GhostDialogContent
      v-if="state && task"
      :portal-to="root.portalTo"
      v-bind="$attrs"
      :data-gantt-editor="baseId"
      data-ghost-gantt-editor
      :return-focus="gantt.editorReturnElement"
    >
      <GhostDialogTitle>{{ text.editDates(task) }}</GhostDialogTitle>
      <p v-if="notice" :id="noticeId" data-part="editor-notice">
        {{ notice }}
      </p>
      <p v-if="error !== undefined" :id="errorId" data-part="error">
        {{ error }}
      </p>
      <form
        novalidate
        data-part="editor-form"
        @submit="void submitForm($event)"
      >
        <div
          v-for="field in state.fields"
          :key="field"
          :data-gantt-field="field"
          data-part="field"
        >
          <label :for="fieldId(field)">{{ fieldLabel(field) }}</label>
          <GhostDatePicker
            :model-value="draft[field] ?? null"
            :locale="locale"
            :today="root.today"
            :invalid="fieldErrors[field] !== undefined"
            @update:model-value="setDraft(field, $event)"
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
                :portal-to="root.portalTo"
              />
            </template>
          </GhostDatePicker>
          <span
            v-if="fieldErrors[field] !== undefined"
            :id="fieldErrorId(field)"
            data-part="field-error"
            >{{ fieldErrors[field] }}</span
          >
        </div>
        <button
          type="button"
          class="ghost-button"
          data-part="cancel"
          data-tone="neutral"
          @click="void gantt.closeEditor()"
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
