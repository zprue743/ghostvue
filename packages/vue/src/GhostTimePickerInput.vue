<script setup lang="ts">
import {
  computed,
  inject,
  nextTick,
  onBeforeUnmount,
  useAttrs,
  useTemplateRef,
  watch,
} from 'vue'

import { getFieldErrorBridge } from './control-error-bridge'
import { ghostFieldContextKey } from './ghost-field'
import type { GhostHostAttributes } from './ghost-host-attributes'
import {
  ghostTimePickerContextKey,
  type GhostTimePickerInputExposed,
} from './ghost-time-picker'
import { invokeAttrHandler } from './invoke-attr-handler'
import { isImeComposing } from './is-ime-composing'
import { timePickerOptionId } from './time-picker-value'
import { useGhostId } from './use-ghost-id'

defineOptions({ inheritAttrs: false })

const props = withDefaults(
  defineProps<
    {
      /** Combines with the root `disabled` (for example from `GhostFieldControl`). */
      disabled?: boolean
      /** Combines with root errors (for example from `GhostFieldControl`). */
      invalid?: boolean
      /** Combines with the root `required` (for example from `GhostFieldControl`). */
      required?: boolean
    } & /* @vue-ignore */ GhostHostAttributes<'input', 'disabled' | 'required'>
  >(),
  { disabled: false, invalid: false, required: false },
)

const injected = inject(ghostTimePickerContextKey)
if (!injected) {
  throw new Error('GhostTimePickerInput must be used inside GhostTimePicker')
}
const context = injected

// The field around this input receives the picker's errors. Set in setup, so
// the server render and hydration agree.
const hostField = getFieldErrorBridge(inject(ghostFieldContextKey, null))
if (hostField) {
  context.setHostField(hostField)
  onBeforeUnmount(() => {
    context.setHostField(null)
  })
}

const attrs = useAttrs()
const element = useTemplateRef<HTMLInputElement>('element')
const generatedId = useGhostId('ghost-time-picker-input')

const isDisabled = computed(() => context.isDisabled.value || props.disabled)
const isInvalid = computed(
  () => props.invalid || context.errors.value.length > 0,
)

/** Owned by the picker, or called by its handlers. */
const OWN_ATTRS = new Set([
  'aria-describedby',
  'class',
  'form',
  'id',
  'name',
  'onBlur',
  'onInput',
  'onInvalid',
  'onKeydown',
  'type',
  'value',
])

function state(): string | undefined {
  if (isDisabled.value) return 'disabled'
  if (isInvalid.value) return 'invalid'
  return context.isReadonly.value ? 'readonly' : undefined
}

/** Without a list this is a plain text input. */
function comboboxAttrs(): Record<string, unknown> {
  if (!context.hasContent.value) return {}
  const highlighted = context.highlightedOption.value
  return {
    role: 'combobox',
    'aria-autocomplete': 'none',
    'aria-haspopup': 'listbox',
    'aria-expanded': String(context.isOpen.value),
    'aria-controls': context.contentId.value,
    'aria-activedescendant':
      highlighted && timePickerOptionId(context.contentId.value, highlighted),
  }
}

// Called from the template, because `attrs` is not reactive in a computed.
function hostAttrs(): Record<string, unknown> {
  const rest = Object.fromEntries(
    Object.entries(attrs).filter(([key]) => !OWN_ATTRS.has(key)),
  )
  const descriptions = [
    attrs['aria-describedby'],
    context.describesErrors.value ? context.errorId.value : undefined,
  ].filter(Boolean)
  return {
    autocomplete: 'off',
    // `1430` needs no other key. AM and PM do.
    inputmode: context.hourCycle.value === 'h23' ? 'numeric' : 'text',
    ...rest,
    ...comboboxAttrs(),
    id: attrs['id'] ?? generatedId.value,
    type: 'text',
    value: context.text.value,
    form: context.form.value,
    disabled: isDisabled.value || undefined,
    readonly: context.isReadonly.value || undefined,
    required: context.isRequired.value || props.required || undefined,
    'aria-invalid': isInvalid.value || undefined,
    'aria-describedby': descriptions.join(' ') || undefined,
    'data-part': 'input',
    'data-state': state(),
  }
}

function handleInput(event: Event): void {
  invokeAttrHandler(attrs['onInput'], event)
  if (event.target instanceof HTMLInputElement) {
    context.setDraft(event.target.value)
  }
}

function handleArrow(event: KeyboardEvent): void {
  // Shift selects text, and Control and Command belong to the browser.
  if (event.shiftKey || event.ctrlKey || event.metaKey) return
  if (event.altKey && event.key === 'ArrowUp') {
    if (context.isOpen.value) {
      event.preventDefault()
      context.close()
    }
    return
  }
  if (!context.hasContent.value || !context.canOpen.value) return
  event.preventDefault()
  if (context.isOpen.value) {
    context.moveHighlight(event.key === 'ArrowDown' ? 1 : -1)
  } else {
    context.openList()
  }
}

function handleEnter(event: KeyboardEvent): void {
  const highlighted = context.highlightedOption.value
  if (highlighted) {
    event.preventDefault()
    context.selectOption(highlighted)
    return
  }
  // The first Enter commits changed text. The next one submits the form.
  if (context.pending.value) event.preventDefault()
  // Unchanged text too: a rejected draft can have left its error behind.
  if (context.commitText()) context.close()
}

function handleEscape(event: KeyboardEvent): void {
  // Prevented, so that a dialog around the picker stays open.
  if (context.isOpen.value) {
    event.preventDefault()
    context.close()
    return
  }
  if (context.canRevert.value) event.preventDefault()
  context.revertText()
}

function handleKeydown(event: KeyboardEvent): void {
  invokeAttrHandler(attrs['onKeydown'], event)
  // Keys of an input method choose a candidate and never commit.
  if (event.defaultPrevented || isImeComposing(event)) return
  if (event.key === 'ArrowDown' || event.key === 'ArrowUp') handleArrow(event)
  else if (event.key === 'Enter') handleEnter(event)
  else if (event.key === 'Escape') handleEscape(event)
  // Leaving commits the text. The highlight is not chosen.
  else if (event.key === 'Tab') context.close()
}

function handleBlur(event: FocusEvent): void {
  invokeAttrHandler(attrs['onBlur'], event)
  context.handleFocusOut(event)
}

function handleInvalid(event: Event): void {
  invokeAttrHandler(attrs['onInvalid'], event)
  context.markValidationAttempted()
}

watch(
  [element, context.validityMessage],
  ([input, message]) => {
    context.inputElement.value = input
    input?.setCustomValidity(message)
  },
  { flush: 'post' },
)
onBeforeUnmount(() => {
  context.inputElement.value = null
})

// A native reset empties the field. Vue writes it again only when the bound
// text changes.
watch(context.resetVersion, async () => {
  await nextTick()
  const input = element.value
  if (input && input.value !== context.text.value) {
    input.value = context.text.value
  }
})

defineExpose<GhostTimePickerInputExposed>({
  get element() {
    return element.value
  },
  focus(options?: FocusOptions) {
    element.value?.focus(options)
  },
  blur() {
    element.value?.blur()
  },
})
</script>

<template>
  <input
    ref="element"
    :class="['ghost-time-picker-input', attrs['class']]"
    v-bind="hostAttrs()"
    @input="handleInput"
    @keydown="handleKeydown"
    @blur="handleBlur"
    @invalid="handleInvalid"
  />
</template>
