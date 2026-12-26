<script
  setup
  lang="ts"
  generic="
    Multiple extends boolean = false,
    Seed extends GhostSelectValueInput<Multiple> | undefined =
      GhostSelectValueInput<Multiple> | undefined
  "
>
import {
  computed,
  provide,
  shallowRef,
  useTemplateRef,
  watch,
  type ComponentPublicInstance,
} from 'vue'

import { useConfigMessages } from './ghost-config-provider'
import {
  ghostSelectContextKey,
  type GhostSelectExposed,
  type GhostSelectModelValue,
  type GhostSelectProps,
  type GhostSelectValueInput,
} from './ghost-select'
import { useNativeFormReset } from './form-reset'
import { useGhostSelect } from './use-ghost-select'
import { warnRenderlessRootAttrs } from './renderless-root-attrs'

// GhostSelect renders no element of its own, only its slot and hidden form
// inputs. inheritAttrs stays off so attributes never land on those internal
// nodes, and GHOST124 reports them instead of dropping them silently.
defineOptions({ inheritAttrs: false })

if (process.env.NODE_ENV !== 'production') {
  warnRenderlessRootAttrs(
    'GhostSelect',
    'GhostSelectTrigger or GhostSelectContent',
  )
}

// `Seed` is the type of `defaultValue`; a string seed narrows the scalar
// `update:modelValue` payload to `string`. Its default is the wide input type,
// so an omitted `defaultValue` keeps `string | undefined` and an explicit
// `GhostSelect<false>` still accepts any string `defaultValue`.
// `defaultValue` has no default entry: `undefined` is not assignable to a
// string `Seed`, and an omitted optional prop is `undefined` at runtime anyway.
const props = withDefaults(defineProps<GhostSelectProps<Multiple, Seed>>(), {
  modelValue: undefined,
  name: undefined,
  form: undefined,
  disabled: false,
  required: false,
  invalid: false,
  open: undefined,
  defaultOpen: false,
  placeholder: undefined,
  messages: undefined,
})

const emit = defineEmits<{
  'update:modelValue': [value: GhostSelectModelValue<Multiple, Seed>]
  'update:open': [open: boolean]
}>()

const formInput = useTemplateRef<HTMLInputElement>('formInput')
const formMirrorElements: (HTMLInputElement | null)[] = []
const mirrorPrimary = shallowRef<HTMLInputElement | null>(null)
const triggerElement = shallowRef<HTMLElement | null>(null)

// Vue casts a present Boolean attribute before setup. Only omission needs
// the scalar default represented by the root's default type argument.
function rootMode<Mode extends boolean>(flag: Mode | undefined): Mode {
  return (flag ?? false) as Mode
}

const configMessages = useConfigMessages('select', () => props.messages)

const selectState = useGhostSelect<Multiple>({
  multiple: () => rootMode(props.multiple),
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
  messages: () => configMessages.value,
  onValueChange: (value) => {
    // Sound narrowing: in scalar mode the only write of `undefined` is a native
    // form reset, which restores `defaultValue`. A string `Seed` means that
    // reset writes a string, so the payload is `string` (see the narrowed
    // v-model typing amendment in docs/components/select-spec.md).
    // ESLint's parser does not apply the SFC `generic` attribute to `emit`, so
    // it reports this cast as unnecessary. vue-tsc needs it.
    // eslint-disable-next-line @typescript-eslint/no-unnecessary-type-assertion -- see above
    emit('update:modelValue', value as GhostSelectModelValue<Multiple, Seed>)
  },
  onOpenChange: (next) => {
    emit('update:open', next)
  },
  getFormInputs: () =>
    formInput.value ? [formInput.value] : formMirrorElements,
})

const {
  multiple: isMultiple,
  selectedValues,
  isOpen,
  open: openListbox,
  close,
  triggerId: defaultTriggerId,
  contentId: defaultContentId,
  disabled: isDisabled,
  required: isRequired,
  invalid: isInvalid,
  placeholder: resolvedPlaceholder,
  messages: resolvedMessages,
  optionOrder,
  registerOption,
  unregisterOption,
  setOptionDisabled,
  setOptionTextValue,
  select,
  isSelected,
  isOptionDisabled,
  getOptionText,
  handleTypeahead,
  focusOptionByValue,
  focusFirstEnabledOption,
  formInputProps,
  formInputs,
  applyFormReset,
  syncFormValidity,
  handleFormInputInvalid,
  labelVersion,
} = selectState

function setFormMirror(
  el: Element | ComponentPublicInstance | null,
  index: number,
): void {
  formMirrorElements.length = formInputs.value.length
  if (index < formInputs.value.length) {
    formMirrorElements[index] = el instanceof HTMLInputElement ? el : null
  }
  const nextPrimary = formMirrorElements[0] ?? null
  if (mirrorPrimary.value !== nextPrimary) {
    mirrorPrimary.value = nextPrimary
  }
}

const primaryFormMirror = computed<HTMLInputElement | null>(() =>
  isMultiple.value ? mirrorPrimary.value : formInput.value,
)

useNativeFormReset(
  () => primaryFormMirror.value ?? triggerElement.value,
  applyFormReset,
)

const openedAtMount = shallowRef(isOpen.value)
watch(isOpen, (next) => {
  if (!next) {
    openedAtMount.value = false
  }
})

watch(
  () => [formInput.value, mirrorPrimary.value, formInputs.value],
  () => {
    syncFormValidity()
  },
  { flush: 'post', immediate: true },
)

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

const baseContext = {
  openFocusFromEnd,
  selectedValues,
  isOpen,
  open: openListbox,
  close,
  disabled: isDisabled,
  required: isRequired,
  invalid: isInvalid,
  placeholder: resolvedPlaceholder,
  messages: resolvedMessages,
  defaultTriggerId,
  defaultContentId,
  triggerId: computed(() => customTriggerId.value ?? defaultTriggerId.value),
  contentId: computed(() => customContentId.value ?? defaultContentId.value),
  triggerElement,
  contentElement,
  triggerRegistered,
  openedAtMount,
  setTriggerElement(element: HTMLElement | null) {
    triggerElement.value = element
  },
  setContentElement(element: HTMLElement | null) {
    contentElement.value = element
  },
  setTriggerId(id: string | null) {
    customTriggerId.value = id
  },
  setContentId(id: string | null) {
    customContentId.value = id
  },
  setTriggerRegistered(registered: boolean) {
    triggerRegistered.value = registered
  },
  registerOption,
  unregisterOption,
  setOptionDisabled,
  setOptionTextValue,
  select,
  isSelected,
  isOptionDisabled,
  optionOrder,
  getOptionText,
  handleTypeahead,
  focusOptionByValue,
  focusFirstEnabledOption,
  labelVersion,
}

provide(
  ghostSelectContextKey,
  'replaceSelection' in selectState
    ? {
        ...baseContext,
        multiple: true,
        selectedValue: selectState.selectedValue,
        replaceSelection: selectState.replaceSelection,
      }
    : {
        ...baseContext,
        multiple: false,
        selectedValue: selectState.selectedValue,
      },
)

defineExpose<GhostSelectExposed>({
  get element() {
    return primaryFormMirror.value ?? triggerElement.value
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
  <input
    v-if="!isMultiple && formInputProps.name !== undefined"
    ref="formInput"
    v-bind="formInputProps"
    @keydown.prevent
    @beforeinput.prevent
    @paste.prevent
    @invalid="onFormInputInvalid"
  />
  <template v-else-if="isMultiple">
    <input
      v-for="(mirror, index) in formInputs"
      :key="`${mirror.name ?? ''}-${mirror.value}-${index}`"
      :ref="(el) => setFormMirror(el, index)"
      v-bind="mirror"
      @keydown.prevent
      @beforeinput.prevent
      @paste.prevent
      @invalid="onFormInputInvalid"
    />
  </template>
</template>
