<script setup lang="ts">
import type { ZonedDateTime } from '@internationalized/date'
import {
  computed,
  inject,
  onBeforeUnmount,
  useAttrs,
  useTemplateRef,
  watch,
} from 'vue'

import { formatOffset } from './clock-changes'
import {
  ghostDateTimePickerContextKey,
  type GhostDateTimePickerOccurrenceExposed,
} from './ghost-date-time-picker'
import type { GhostHostAttributes } from './ghost-host-attributes'
import type { GhostRadioGroupExposed } from './ghost-radio-group'
import GhostRadioGroup from './GhostRadioGroup.vue'
import GhostRadioGroupItem from './GhostRadioGroupItem.vue'
import { invokeAttrHandler } from './invoke-attr-handler'
import { useGhostId } from './use-ghost-id'

defineOptions({ inheritAttrs: false })

defineProps</* @vue-ignore */ GhostHostAttributes<'fieldset'>>()

const injected = inject(ghostDateTimePickerContextKey)
if (!injected) {
  throw new Error(
    'GhostDateTimePickerOccurrence must be used inside GhostDateTimePicker',
  )
}
const context = injected
onBeforeUnmount(context.registerOccurrence())

const attrs = useAttrs()
const group = useTemplateRef<GhostRadioGroupExposed>('group')
const errorId = useGhostId('ghost-date-time-picker-occurrence-error')

const options = computed(() =>
  context.occurrences.value.map((occurrence, index) => {
    const which = index === 0 ? 'first' : 'second'
    return {
      which,
      occurrence,
      text: context.messages.value.occurrenceOption({
        which,
        time: context.occurrenceTime.value,
        offset: formatOffset(occurrence.offset),
      }),
    } as const
  }),
)
/** Empty names no option, which keeps the group controlled. */
const chosen = computed(
  () =>
    options.value.find(
      ({ occurrence }) => occurrence === context.chosenOccurrence.value,
    )?.which ?? '',
)

watch(
  () => group.value?.element ?? null,
  (element) => {
    context.occurrenceElement.value = element
  },
  { flush: 'post' },
)
// Before the fieldset leaves the page, while it still holds the focus.
watch(
  () => options.value.length > 0,
  () => {
    const element = group.value?.element
    if (element?.contains(document.activeElement)) context.focusTime()
  },
)
onBeforeUnmount(() => {
  context.occurrenceElement.value = null
})

const OWN_ATTRS = new Set(['class', 'onFocusout', 'onMousedown'])

// Called from the template, because `attrs` is not reactive in a computed.
function hostAttrs(): Record<string, unknown> {
  const rest = Object.fromEntries(
    Object.entries(attrs).filter(([key]) => !OWN_ATTRS.has(key)),
  )
  const descriptions = [
    attrs['aria-describedby'],
    context.occurrenceError.value ? errorId.value : undefined,
  ].filter(Boolean)
  return { ...rest, 'aria-describedby': descriptions.join(' ') || undefined }
}

/** Focus stays in the time input until the choice, so nothing is reported. */
function handleMousedown(event: MouseEvent): void {
  invokeAttrHandler(attrs['onMousedown'], event)
  event.preventDefault()
}

function handleFocusout(event: FocusEvent): void {
  invokeAttrHandler(attrs['onFocusout'], event)
  context.handleFocusOut(event)
}

function choose(which: string): void {
  const option = options.value.find((item) => item.which === which)
  if (!option) return
  // A press does not move focus by itself, see `handleMousedown`.
  group.value?.element
    ?.querySelector<HTMLInputElement>(`input[value="${option.which}"]`)
    ?.focus()
  context.chooseOccurrence(option.occurrence satisfies ZonedDateTime)
}

defineExpose<GhostDateTimePickerOccurrenceExposed>({
  get element() {
    return group.value?.element ?? null
  },
  focus(options?: FocusOptions) {
    group.value?.focus(options)
  },
})
</script>

<template>
  <GhostRadioGroup
    v-if="options.length > 0"
    ref="group"
    v-bind="hostAttrs()"
    :class="['ghost-date-time-picker-occurrence', attrs['class']]"
    :model-value="chosen"
    :disabled="context.isDisabled.value || context.isReadonly.value"
    :invalid="context.occurrenceError.value !== undefined"
    @update:model-value="choose"
    @mousedown="handleMousedown"
    @focusout="handleFocusout"
  >
    <legend data-part="legend">
      {{ context.messages.value.occurrence(context.occurrenceTime.value) }}
    </legend>
    <!-- `form=""` names no form, so the radios never submit an entry. -->
    <label v-for="option in options" :key="option.which" data-part="option">
      <GhostRadioGroupItem :value="option.which" form="" />
      {{ option.text }}
    </label>
    <span :id="errorId" hidden>{{ context.occurrenceError.value }}</span>
  </GhostRadioGroup>
</template>
