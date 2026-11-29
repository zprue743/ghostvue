<script setup lang="ts" generic="Multiple extends boolean = false">
import {
  computed,
  provide,
  shallowReactive,
  shallowRef,
  toRaw,
  useTemplateRef,
  watch,
  type ComponentPublicInstance,
  type Ref,
} from 'vue'

import {
  ghostSelectContextKey,
  type GhostSelectContext,
  type GhostSelectContextBase,
  type GhostSelectMessages,
  type GhostSelectModelValue,
  type GhostSelectValueInput,
} from './ghost-select'
import { useNativeFormReset } from './form-reset'
import {
  useGhostSelect,
  type GhostSelectFormInputProps,
} from './use-ghost-select'

defineOptions({ inheritAttrs: false })

const props = withDefaults(
  defineProps<{
    /**
     * Selects the `string[]` model. Defaults to `false`. Read once at setup;
     * changing it after mount is unsupported (GHOST019).
     */
    multiple?: Multiple
    modelValue?: GhostSelectValueInput<Multiple> | undefined
    defaultValue?: GhostSelectValueInput<Multiple> | undefined
    name?: string | undefined
    form?: string | undefined
    disabled?: boolean
    required?: boolean
    invalid?: boolean
    open?: boolean | undefined
    defaultOpen?: boolean
    placeholder?: string | undefined
    messages?: GhostSelectMessages | undefined
  }>(),
  {
    // `multiple` has no runtime default: `false` cannot be typed as the type
    // parameter, and `readMultiple` already reads an omitted flag as `false`.
    modelValue: undefined,
    defaultValue: undefined,
    name: undefined,
    form: undefined,
    disabled: false,
    required: false,
    invalid: false,
    open: undefined,
    defaultOpen: false,
    placeholder: undefined,
    messages: undefined,
  },
)

const emit = defineEmits<{
  'update:modelValue': [value: GhostSelectModelValue<Multiple>]
  'update:open': [open: boolean]
}>()

const formInput = useTemplateRef<HTMLInputElement>('formInput')
const triggerElement = shallowRef<HTMLElement | null>(null)

// Function refs keyed per mirror so reorders and swaps between the reset
// anchor and member mirrors never leave a stale element in the list.
const mirrorElements = shallowReactive(new Map<string, HTMLInputElement>())

function mirrorKey(mirror: GhostSelectFormInputProps): string {
  // Member keys carry a `v:` prefix, so the anchor key never collides with a
  // member value.
  return mirror.name === undefined ? '\u0000anchor' : `v:${mirror.value}`
}

function setMirrorElement(
  key: string,
  el: Element | ComponentPublicInstance | null,
): void {
  if (el instanceof HTMLInputElement) {
    mirrorElements.set(key, el)
  } else {
    mirrorElements.delete(key)
  }
}

/*
 * The compiler cannot resolve the generic `Multiple` to a runtime `Boolean`
 * type, so Vue does not cast a bare `multiple` attribute: it arrives as `''`.
 * Treat that like native boolean attributes do.
 */
function readMultiple(value: unknown): boolean {
  return value === true || value === ''
}

const select = useGhostSelect<Multiple>({
  multiple: () => readMultiple(props.multiple),
  modelValue: () => props.modelValue,
  defaultValue: () => props.defaultValue,
  open: () => props.open,
  defaultOpen: () => props.defaultOpen,
  disabled: () => props.disabled,
  required: () => props.required,
  invalid: () => props.invalid,
  name: () => props.name,
  form: () => props.form,
  placeholder: () => props.placeholder,
  messages: () => props.messages,
  onValueChange: (value) => {
    emit('update:modelValue', value)
  },
  onOpenChange: (next) => {
    emit('update:open', next)
  },
  getFormInput: () => formInput.value,
  getFormInputs: () => currentMirrors(),
})

const {
  multiple: isMultiple,
  formInputs,
  formInputProps,
  applyFormReset,
  syncFormValidity,
  handleFormInputInvalid,
  isOpen,
} = select

/** Rendered multiple-mode mirrors in model order (anchor when empty). */
function currentMirrors(): HTMLInputElement[] {
  const elements = toRaw(mirrorElements)
  return formInputs.value
    .map((mirror) => elements.get(mirrorKey(mirror)))
    .filter((el): el is HTMLInputElement => el !== undefined)
}

/**
 * The element that owns the form association: the single mirror, or in
 * multiple mode the current first mirror (a member or the reset anchor), read
 * at call time so a swap between them never loses a reset. The trigger only
 * when `name` is unset, matching published single-mode behavior.
 */
function formOwnerElement(): HTMLElement | null {
  if (isMultiple.value) {
    return currentMirrors()[0] ?? triggerElement.value
  }
  return formInput.value ?? triggerElement.value
}

useNativeFormReset(formOwnerElement, applyFormReset)

const openedAtMount = shallowRef(isOpen.value)
watch(isOpen, (next) => {
  if (!next) {
    openedAtMount.value = false
  }
})

watch(
  () => formInput.value,
  (el) => {
    if (el) {
      syncFormValidity()
    }
  },
  { flush: 'post', immediate: true },
)

if (isMultiple.value) {
  // Mirrors mount after setup and change identity as the selection changes.
  watch(
    () => [...mirrorElements.values()],
    () => {
      syncFormValidity()
    },
    { flush: 'post', immediate: true },
  )
}

function onFormInputInvalid(event: Event): void {
  handleFormInputInvalid()
  triggerElement.value?.focus()
  if (event.cancelable) {
    event.preventDefault()
  }
}

const customTriggerId = shallowRef<string | null>(null)
const customContentId = shallowRef<string | null>(null)
const triggerRegistered = shallowRef(false)
const contentElement = shallowRef<HTMLElement | null>(null)
const openFocusFromEnd = shallowRef(false)

const contextBase: GhostSelectContextBase = {
  openFocusFromEnd,
  selectedValues: select.selectedValues,
  isOpen,
  open: select.open,
  close: select.close,
  disabled: select.disabled,
  required: select.required,
  invalid: select.invalid,
  placeholder: select.placeholder,
  listSeparator: select.listSeparator,
  defaultTriggerId: select.triggerId,
  defaultContentId: select.contentId,
  triggerId: computed(() => customTriggerId.value ?? select.triggerId.value),
  contentId: computed(() => customContentId.value ?? select.contentId.value),
  triggerElement,
  contentElement,
  triggerRegistered,
  openedAtMount,
  setTriggerElement(element) {
    triggerElement.value = element
  },
  setContentElement(element) {
    contentElement.value = element
  },
  setTriggerId(id) {
    customTriggerId.value = id
  },
  setContentId(id) {
    customContentId.value = id
  },
  setTriggerRegistered(registered) {
    triggerRegistered.value = registered
  },
  registerOption: select.registerOption,
  unregisterOption: select.unregisterOption,
  setOptionDisabled: select.setOptionDisabled,
  setOptionTextValue: select.setOptionTextValue,
  select: select.select,
  isSelected: select.isSelected,
  isOptionDisabled: select.isOptionDisabled,
  optionOrder: select.optionOrder,
  getOptionText: select.getOptionText,
  handleTypeahead: select.handleTypeahead,
  focusOptionByValue: select.focusOptionByValue,
  focusFirstEnabledOption: select.focusFirstEnabledOption,
  labelVersion: select.labelVersion,
}

/*
 * The discriminant is a plain literal fixed at setup (S7), so parts and
 * consumers can narrow on `ctx.multiple`. The casts restate what `isMultiple`
 * already guarantees about the selection ref's shape.
 */
const context: GhostSelectContext = isMultiple.value
  ? {
      ...contextBase,
      multiple: true,
      selectedValue: select.selectedValue as Readonly<Ref<readonly string[]>>,
      replaceSelection: select.replaceSelection,
    }
  : {
      ...contextBase,
      multiple: false,
      selectedValue: select.selectedValue as Ref<string | undefined>,
    }

provide(ghostSelectContextKey, context)

defineExpose({
  get element() {
    return formOwnerElement()
  },
  focus(options?: FocusOptions) {
    triggerElement.value?.focus(options)
  },
  blur() {
    triggerElement.value?.blur()
  },
})
</script>

<template>
  <slot />
  <template v-if="isMultiple">
    <input
      v-for="mirror in formInputs"
      :key="mirrorKey(mirror)"
      :ref="(el) => setMirrorElement(mirrorKey(mirror), el)"
      v-bind="mirror"
      @keydown.prevent
      @beforeinput.prevent
      @paste.prevent
      @invalid="onFormInputInvalid"
    />
  </template>
  <input
    v-else-if="formInputProps.name !== undefined"
    ref="formInput"
    v-bind="formInputProps"
    @keydown.prevent
    @beforeinput.prevent
    @paste.prevent
    @invalid="onFormInputInvalid"
  />
</template>
