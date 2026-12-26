<script setup lang="ts">
import {
  computed,
  nextTick,
  onBeforeUnmount,
  onDeactivated,
  ref,
  shallowRef,
  useAttrs,
  useTemplateRef,
  watch,
} from 'vue'

import { useNativeFormReset } from './form-reset'
import { useConfigMessages } from './ghost-config-provider'
import {
  defaultGhostEditableMessages,
  type GhostEditableCancelDetail,
  type GhostEditableCancelReason,
  type GhostEditableExposed,
  type GhostEditableHostAttributes,
  type GhostEditableOwnProps,
} from './ghost-editable'
import GhostVisuallyHidden from './GhostVisuallyHidden.vue'
import { isImeComposing } from './is-ime-composing'
import { useControllableState } from './use-controllable-state'
import { useGhostId } from './use-ghost-id'

defineOptions({ inheritAttrs: false })

const props = withDefaults(
  defineProps<
    GhostEditableOwnProps & /* @vue-ignore */ GhostEditableHostAttributes
  >(),
  {
    modelValue: undefined,
    defaultValue: '',
    editing: undefined,
    defaultEditing: false,
    commitOn: 'blur',
    placeholder: undefined,
    validate: undefined,
    invalid: false,
    disabled: false,
    readonly: false,
    name: undefined,
    form: undefined,
    messages: undefined,
  },
)
const emit = defineEmits<{
  'update:modelValue': [value: string]
  'update:editing': [editing: boolean]
  cancel: [detail: GhostEditableCancelDetail]
}>()
defineSlots<{ display?(props: { value: string }): unknown }>()

const attrs = useAttrs()
const root = useTemplateRef<HTMLElement>('root')
const trigger = useTemplateRef<HTMLButtonElement>('trigger')
const input = useTemplateRef<HTMLInputElement>('input')
const editableId = useGhostId('ghost-editable')

// Captured once, so a later defaultValue does not move the reset baseline.
const resetValue = props.defaultValue
const value = useControllableState<string>({
  prop: () => props.modelValue,
  defaultValue: resetValue,
  onChange: (next) => {
    emit('update:modelValue', next)
  },
})
const editing = useControllableState<boolean>({
  prop: () => props.editing,
  defaultValue: props.defaultEditing,
  onChange: (next) => {
    emit('update:editing', next)
  },
})

const isLocked = computed(() => props.disabled || props.readonly)
const isOpen = computed(() => editing.value && !isLocked.value)
const configMessages = useConfigMessages('editable', () => props.messages)
const text = computed(() => ({
  ...defaultGhostEditableMessages,
  ...configMessages.value,
}))

const draft = ref(value.value)
/** The committed value that the draft started from. */
let base = value.value
/** False once the edit ended, so the blur that closing causes does nothing. */
let isActive = isOpen.value
const error = shallowRef<string>()

const status = shallowRef('')
let statusTimer: ReturnType<typeof setTimeout> | undefined

function announce(message: string): void {
  clearTimeout(statusTimer)
  // Emptied first, so the same message is announced again.
  status.value = ''
  void nextTick(() => {
    status.value = message
    // A heading around the control must not keep the message in its name.
    statusTimer = setTimeout(() => {
      status.value = ''
    }, 3000)
  })
}

const hasFocus = () =>
  root.value?.contains(root.value.ownerDocument.activeElement) === true

function start(): void {
  isActive = true
  base = value.value
  draft.value = base
  error.value = undefined
}

function focusField(): void {
  input.value?.focus()
  input.value?.select()
}

/** Leaves edit mode once. The caller handles what happens to the draft. */
function close(returnFocus: boolean): void {
  isActive = false
  error.value = undefined
  editing.value = false
  void nextTick(() => {
    if (isOpen.value) {
      // The parent keeps the field open, so the current value is the new draft.
      if (!isActive) start()
    } else if (returnFocus) {
      // A disabled button takes no focus, and plain text has none.
      ;(isLocked.value ? root.value : trigger.value)?.focus()
    }
  })
}

function save(returnFocus: boolean): void {
  isActive = false
  value.value = draft.value
  close(returnFocus)
}

function discard(
  reason: GhostEditableCancelReason,
  returnFocus = hasFocus(),
): void {
  if (!isActive) return
  const lost = draft.value
  close(returnFocus)
  if (lost !== value.value) emit('cancel', { reason, draft: lost })
}

function commit(returnFocus = hasFocus()): boolean {
  if (!isActive) return true
  const message = props.validate?.(draft.value)
  if (message) {
    error.value = message
    announce(message)
    return false
  }
  save(returnFocus)
  return true
}

/** The control goes away, which counts as leaving the field. */
function leave(): void {
  if (!isActive) return
  if (props.commitOn === 'blur' && !props.validate?.(draft.value)) save(false)
  else discard('closed', false)
}

function handleInput(event: Event): void {
  draft.value = (event.target as HTMLInputElement).value
  error.value = undefined
}

function handleBlur(event: FocusEvent): void {
  if (props.commitOn !== 'blur') return
  // The field stays the active element when only the window loses focus.
  const field = event.target as HTMLInputElement
  if ((field.getRootNode() as Document).activeElement !== field) commit(false)
}

function handleEditKeydown(event: KeyboardEvent): void {
  if (isImeComposing(event)) return
  if (event.key === 'Escape') {
    event.preventDefault()
    discard('user', true)
  } else if (event.key === 'Enter' && event.target === input.value) {
    event.preventDefault()
    // The press that opened the field can still be held.
    if (!event.repeat) commit(true)
  }
}

function handleTriggerKeydown(event: KeyboardEvent): void {
  // The press that committed can still be held, and would open the field again.
  if (event.key === 'Enter' && event.repeat) event.preventDefault()
}

// One watcher, so a parent that closes the field and changes the value together
// has closed it.
watch([isOpen, value], ([open, next], [wasOpen]) => {
  if (open !== wasOpen) {
    if (open) {
      start()
      void nextTick(focusField)
    } else discard('closed')
  } else if (isActive && next !== base) {
    if (draft.value === base) {
      base = next
      draft.value = next
      return
    }
    if (draft.value !== next) announce(text.value.changedElsewhere(props.label))
    discard('changed')
  }
})

onBeforeUnmount(() => {
  clearTimeout(statusTimer)
  leave()
})
onDeactivated(leave)

useNativeFormReset(
  () =>
    root.value?.querySelector<HTMLInputElement>('input[type="hidden"]') ??
    trigger.value ??
    input.value ??
    root.value,
  () => {
    discard('closed')
    value.value = resetValue
  },
)

const isEmpty = computed(() => value.value.trim() === '')
const joinIds = (...ids: unknown[]) =>
  ids.filter(Boolean).join(' ') || undefined

/** `class`, `style` and `data-*` go to the root, and the rest to the control. */
function splitAttrs() {
  const rootAttrs: Record<string, unknown> = {}
  const fieldAttrs: Record<string, unknown> = {}
  for (const [name, attribute] of Object.entries(attrs)) {
    if (name === 'class' || name === 'style' || name.startsWith('data-'))
      rootAttrs[name] = attribute
    // A display with a value cannot be left out, so required has no meaning.
    else if (!/^(id|required|aria-required|aria-describedby)$/.test(name))
      fieldAttrs[name] = attribute
  }
  return {
    root: rootAttrs,
    field: fieldAttrs,
    id: attrs['id'] as string | undefined,
    describedBy: attrs['aria-describedby'] as string | undefined,
  }
}

defineExpose<GhostEditableExposed>({
  get element() {
    return input.value ?? trigger.value
  },
  focus(options) {
    ;(input.value ?? trigger.value)?.focus(options)
  },
  edit() {
    if (!isLocked.value) editing.value = true
  },
  commit: () => commit(),
  cancel() {
    discard('user')
  },
})
</script>

<template>
  <span
    ref="root"
    v-bind="splitAttrs().root"
    class="ghost-editable"
    data-part="root"
    :data-state="isOpen ? 'editing' : 'display'"
    :data-empty="isEmpty ? '' : undefined"
    :data-invalid="invalid || error ? '' : undefined"
    :data-disabled="disabled ? '' : undefined"
    :data-readonly="readonly ? '' : undefined"
    :tabindex="isLocked ? -1 : undefined"
  >
    <template v-if="isOpen">
      <input
        :id="splitAttrs().id ?? `${editableId}-input`"
        ref="input"
        enterkeyhint="done"
        v-bind="splitAttrs().field"
        type="text"
        data-part="input"
        :value="draft"
        :placeholder="placeholder"
        :aria-label="label"
        :aria-invalid="
          invalid || error ? 'true' : ($attrs['aria-invalid'] as 'true')
        "
        :aria-describedby="
          joinIds(error && `${editableId}-error`, splitAttrs().describedBy)
        "
        @input="handleInput"
        @blur="handleBlur"
        @keydown="handleEditKeydown"
      />
      <template v-if="commitOn === 'action'">
        <button
          type="button"
          data-part="save"
          @click="commit(true)"
          @keydown="handleEditKeydown"
        >
          {{ text.save }}
        </button>
        <button
          type="button"
          data-part="cancel"
          @click="discard('user', true)"
          @keydown="handleEditKeydown"
        >
          {{ text.cancel }}
        </button>
      </template>
      <span v-if="error" :id="`${editableId}-error`" data-part="error">{{
        error
      }}</span>
    </template>
    <template v-else>
      <!-- The id is on the button, so its own text has to outrank a <label>. -->
      <button
        v-if="!readonly || disabled"
        :id="splitAttrs().id ?? `${editableId}-trigger`"
        ref="trigger"
        type="button"
        data-part="trigger"
        :disabled="disabled"
        :aria-labelledby="`${editableId}-display`"
        :aria-describedby="
          joinIds(`${editableId}-edit`, splitAttrs().describedBy)
        "
        @click="editing = true"
        @keydown="handleTriggerKeydown"
      >
        <span :id="`${editableId}-display`" data-part="display"
          ><slot v-if="!isEmpty" name="display" :value="value">{{ value }}</slot
          ><template v-else>{{ placeholder || label }}</template></span
        >
      </button>
      <span
        v-else
        :id="splitAttrs().id"
        data-part="display"
        :aria-describedby="splitAttrs().describedBy"
        ><slot v-if="!isEmpty" name="display" :value="value">{{ value }}</slot
        ><template v-else>{{ placeholder }}</template></span
      >
      <span v-if="!readonly || disabled" :id="`${editableId}-edit`" hidden>{{
        text.edit(label)
      }}</span>
    </template>
    <GhostVisuallyHidden role="status">{{ status }}</GhostVisuallyHidden>
    <input
      v-if="name || form"
      type="hidden"
      :name="name"
      :form="form"
      :value="value"
      :disabled="disabled"
    />
  </span>
</template>
