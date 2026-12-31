<script setup lang="ts">
import type { CalendarDate } from '@internationalized/date'
import { computed } from 'vue'

import { isPickerDate, parseIsoDate, toIsoDate } from './date-picker-value'
import type {
  GhostDatePickerError,
  GhostDatePickerValue,
} from './ghost-date-picker'
import GhostDatePicker from './GhostDatePicker.vue'
import GhostDatePickerContent from './GhostDatePickerContent.vue'
import GhostDatePickerInput from './GhostDatePickerInput.vue'
import GhostDatePickerTrigger from './GhostDatePickerTrigger.vue'
import { useQueryRuleEditor } from './query-builder-context'
import { QueryBuilderPendingProbe } from './query-builder-pending-probe'
import { BUILT_IN_POPUP_OFFSET } from './popup-position'

/*
 * Date value editor (spec §Composition): a GhostDatePicker for `on`,
 * `before` and `after`, and for `between` two single-date pickers labelled
 * "From" and "To". Values are ISO strings in the draft, converted with the
 * picker's strict ISO helpers, so expressions stay JSON-native.
 *
 * `between` uses two single pickers rather than one range-mode picker
 * because the spec's draft contract needs each end on its own: a range with
 * only a start is the draft value `{ start, end: null }` and reports
 * `value-incomplete` on the "To" input, and a start after the end is stored
 * and reports `range-order` (spec §Incomplete date range). A range-mode
 * picker commits only complete, ordered ranges, so it could hold neither.
 *
 * Calendar buttons take ids derived from the rule, so focus returns to them
 * when the editor remounts (a native form reset).
 *
 * Typed text a picker has not committed (half-typed or unparseable) is not
 * in the draft. Each picker's `pending` slot state is reported through the
 * same pending path a custom editor uses, so Apply reports `value-pending`
 * with the picker's own error message when it shows one (spec §Composition).
 */

type End = 'start' | 'end'

const { ctx, editor } = useQueryRuleEditor()

const range = computed(() => editor.rule.value.operator === 'between')

const bounds = computed(() => {
  const field = editor.field.value
  const read = (bound: string | undefined): CalendarDate | undefined =>
    bound === undefined ? undefined : (parseIsoDate(bound) ?? undefined)
  return field?.type === 'date'
    ? { min: read(field.min), max: read(field.max) }
    : { min: undefined, max: undefined }
})

/** A draft date as the picker's controlled value; `null` is empty. */
function toPicker(value: unknown): CalendarDate | null {
  return typeof value === 'string' ? parseIsoDate(value) : null
}

const single = computed(() => toPicker(editor.rule.value.value))

const ends = computed<{ start: string | null; end: string | null }>(() => {
  const value = editor.rule.value.value
  if (typeof value === 'object' && 'start' in value && 'end' in value) {
    return { start: value.start, end: value.end }
  }
  return { start: null, end: null }
})

const invalid = computed(
  () => editor.controlProps.value['aria-invalid'] === 'true',
)

function isoOf(value: GhostDatePickerValue): string | null {
  // Single-mode pickers commit a CalendarDate or null.
  return isPickerDate(value) ? toIsoDate(value) : null
}

function onSingle(value: GhostDatePickerValue): void {
  ctx.setValue(editor.rule.value.id, isoOf(value) ?? undefined)
}

/** Clearing both ends removes the value; one end keeps a partial range. */
function onEnd(end: End, value: GhostDatePickerValue): void {
  const next = { ...ends.value, [end]: isoOf(value) }
  ctx.setValue(
    editor.rule.value.id,
    next.start === null && next.end === null ? undefined : next,
  )
}

/*
 * Pending text per picker. The rule is pending while either picker is, with
 * the first picker's message. `null` is only sent after a message was, so an
 * editor that unmounts with its rule never addresses a removed rule.
 */
const pendingByPicker = new Map<End | 'single', string>()
let sent: string | null = null

function report(picker: End | 'single', message: string | null): void {
  if (message === null) pendingByPicker.delete(picker)
  else pendingByPicker.set(picker, message)
  const holder = (['single', 'start', 'end'] as const).find((name) =>
    pendingByPicker.has(name),
  )
  const next = holder === undefined ? null : (pendingByPicker.get(holder) ?? '')
  ctx.setPendingControl(
    editor.rule.value.id,
    holder === 'end' ? editor.ids.value.valueEnd : null,
  )
  if (next === sent) return
  sent = next
  ctx.setPending(editor.rule.value.id, next)
}

/** The picker's shown error explains pending text; else the default message. */
function pendingMessage(
  pending: boolean,
  errors: readonly GhostDatePickerError[],
): string | null {
  if (!pending) return null
  return (
    errors.find((error) => error.code !== 'external-invalid')?.message ?? ''
  )
}

const reporters = {
  single: (message: string | null) => {
    report('single', message)
  },
  start: (message: string | null) => {
    report('start', message)
  },
  end: (message: string | null) => {
    report('end', message)
  },
}
</script>

<template>
  <div
    v-if="range"
    role="group"
    :aria-labelledby="editor.controlProps.value['aria-labelledby']"
  >
    <span :id="editor.ids.value.valueStartLabel" data-part="label">{{
      ctx.message('rangeStart')
    }}</span>
    <GhostDatePicker
      v-slot="{ pending, errors }"
      :model-value="toPicker(ends.start)"
      :min-value="bounds.min"
      :max-value="bounds.max"
      :disabled="editor.controlProps.value.disabled"
      :invalid="invalid"
      @update:model-value="onEnd('start', $event)"
    >
      <div class="ghost-input-group">
        <GhostDatePickerInput
          :id="editor.controlProps.value.id"
          :aria-labelledby="editor.ids.value.valueStartLabel"
          :aria-describedby="editor.controlProps.value['aria-describedby']"
        />
        <GhostDatePickerTrigger
          :id="`${editor.controlProps.value.id}-calendar`"
          :aria-describedby="editor.ids.value.valueStartLabel"
        />
      </div>
      <GhostDatePickerContent
        :offset="BUILT_IN_POPUP_OFFSET"
        class="ghost-query-builder-calendar"
      />
      <QueryBuilderPendingProbe
        :message="pendingMessage(pending, errors)"
        :report="reporters.start"
      />
    </GhostDatePicker>
    <span :id="editor.ids.value.valueEndLabel" data-part="label">{{
      ctx.message('rangeEnd')
    }}</span>
    <GhostDatePicker
      v-slot="{ pending, errors }"
      :model-value="toPicker(ends.end)"
      :min-value="bounds.min"
      :max-value="bounds.max"
      :disabled="editor.controlProps.value.disabled"
      :invalid="invalid"
      @update:model-value="onEnd('end', $event)"
    >
      <div class="ghost-input-group">
        <GhostDatePickerInput
          :id="editor.ids.value.valueEnd"
          :aria-labelledby="editor.ids.value.valueEndLabel"
          :aria-describedby="editor.controlProps.value['aria-describedby']"
        />
        <GhostDatePickerTrigger
          :id="`${editor.ids.value.valueEnd}-calendar`"
          :aria-describedby="editor.ids.value.valueEndLabel"
        />
      </div>
      <GhostDatePickerContent
        :offset="BUILT_IN_POPUP_OFFSET"
        class="ghost-query-builder-calendar"
      />
      <QueryBuilderPendingProbe
        :message="pendingMessage(pending, errors)"
        :report="reporters.end"
      />
    </GhostDatePicker>
  </div>
  <GhostDatePicker
    v-else
    v-slot="{ pending, errors }"
    :model-value="single"
    :min-value="bounds.min"
    :max-value="bounds.max"
    :disabled="editor.controlProps.value.disabled"
    :invalid="invalid"
    @update:model-value="onSingle"
  >
    <div class="ghost-input-group">
      <GhostDatePickerInput
        :id="editor.controlProps.value.id"
        :aria-labelledby="editor.controlProps.value['aria-labelledby']"
        :aria-describedby="editor.controlProps.value['aria-describedby']"
      />
      <GhostDatePickerTrigger
        :id="`${editor.controlProps.value.id}-calendar`"
      />
    </div>
    <GhostDatePickerContent
      :offset="BUILT_IN_POPUP_OFFSET"
      class="ghost-query-builder-calendar"
    />
    <QueryBuilderPendingProbe
      :message="pendingMessage(pending, errors)"
      :report="reporters.single"
    />
  </GhostDatePicker>
</template>
