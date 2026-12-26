<script setup lang="ts">
import {
  computed,
  nextTick,
  provide,
  shallowRef,
  useTemplateRef,
  watch,
} from 'vue'

import {
  channelsToHex,
  emptyColorChannels,
  hexToChannels,
  parseHexColor,
  type ColorPickerChannels,
} from './color-picker-color'
import { logGhostCode } from './dev-codes'
import { useNativeFormReset } from './form-reset'
import {
  defaultGhostColorPickerMessages,
  ghostColorPickerContextKey,
  type GhostColorPickerExposed,
  type GhostColorPickerProps,
} from './ghost-color-picker'
import { useConfigMessages } from './ghost-config-provider'
import { warnRenderlessRootAttrs } from './renderless-root-attrs'
import type { ComboboxDialogLabel } from './use-combobox-dialog-trigger'
import { useControllableState } from './use-controllable-state'
import { useGhostSelect } from './use-ghost-select'

// Renders its slot and a hidden form input, so attributes have nowhere to go.
defineOptions({ inheritAttrs: false })

if (process.env.NODE_ENV !== 'production') {
  warnRenderlessRootAttrs(
    'GhostColorPicker',
    'GhostColorPickerTrigger, GhostColorPickerContent or GhostColorPickerPanel',
  )
}

const props = withDefaults(defineProps<GhostColorPickerProps>(), {
  modelValue: undefined,
  defaultValue: null,
  open: undefined,
  defaultOpen: false,
  swatches: () => [],
  alpha: false,
  disabled: false,
  required: false,
  invalid: false,
  name: undefined,
  form: undefined,
  messages: undefined,
})

const emit = defineEmits<{
  /** Every change of the color, as `#rrggbb`, or `#rrggbbaa` with `alpha`. */
  'update:modelValue': [value: string | null]
  'update:open': [open: boolean]
}>()

defineSlots<{ default?(): unknown }>()

// Captured once, so a later defaultValue does not move the reset baseline.
const resetValue = props.defaultValue
const model = useControllableState<string | null>({
  prop: () => props.modelValue,
  defaultValue: resetValue,
  onChange: (next) => {
    emit('update:modelValue', next)
  },
})
const color = computed(() => parseHexColor(model.value))
const value = computed(() => (color.value === null ? null : model.value))
const configMessages = useConfigMessages('colorPicker', () => props.messages)

const allMessages = computed(() => ({
  ...defaultGhostColorPickerMessages,
  ...configMessages.value,
}))
const formInput = useTemplateRef<HTMLInputElement>('formInput')

// Open state, form entry and validation of a select whose value is the color.
const select = useGhostSelect({
  modelValue: () => value.value ?? '',
  open: () => props.open,
  defaultOpen: () => props.defaultOpen,
  disabled: () => props.disabled,
  required: () => props.required,
  invalid: () => props.invalid,
  name: () => props.name,
  form: () => props.form,
  messages: () => ({ required: allMessages.value.required }),
  onOpenChange: (open) => {
    emit('update:open', open)
  },
  getFormInput: () => formInput.value,
})
const { isOpen, formInputProps } = select

/** The color that is left when the opacity cannot be chosen. */
const supported = (hex: string) => (props.alpha ? hex : `${hex.slice(0, 7)}ff`)

const channels = shallowRef<ColorPickerChannels>(emptyColorChannels)
/** Keeps the hue and saturation that the current color does not show. */
function syncChannels(): void {
  if (color.value === null) {
    channels.value = emptyColorChannels
  } else if (channelsToHex(channels.value) !== color.value) {
    channels.value = hexToChannels(color.value, channels.value.hue)
  }
}
syncChannels()

const draft = shallowRef<string | null>(null)
const draftInvalid = shallowRef(false)
function setDraft(text: string): void {
  draft.value = text === (value.value ?? '') ? null : text
  draftInvalid.value = false
}
function discardDraft(): void {
  setDraft(value.value ?? '')
}

watch(model, () => {
  discardDraft()
  syncChannels()
})

const changes = shallowRef(0)
function change(next: string | null): void {
  discardDraft()
  if (next !== color.value) {
    // Without alpha, only a restored color can still have an opacity.
    const isShort = !props.alpha && next?.endsWith('ff')
    model.value = next && (isShort ? next.slice(0, 7) : next)
  }
  // A controlled parent has rendered its answer by then.
  void nextTick(() => {
    syncChannels()
    changes.value += 1
  })
}

function setColor(next: string | null, moved?: ColorPickerChannels): void {
  if (props.disabled) return
  if (moved) channels.value = moved
  change(next && supported(next))
}

function restoreColor(start: string | null, from: ColorPickerChannels): void {
  if (props.disabled) return
  channels.value = from
  change(start)
}

function setChannels(moved: Partial<ColorPickerChannels>): void {
  const next = { ...channels.value, ...moved }
  if (!props.alpha) next.opacity = 100
  setColor(channelsToHex(next), next)
}

function commitDraft(reason: 'enter' | 'leave'): void {
  if (draft.value === null) return
  const text = draft.value.trim()
  const typed = parseHexColor(text.startsWith('#') ? text : `#${text}`)
  if (typed !== null || text === '') setColor(typed)
  else if (reason === 'enter') draftInvalid.value = true
  else discardDraft()
}

const swatches = computed(() =>
  props.swatches.flatMap(({ value: supplied, label }) => {
    const hex = parseHexColor(supplied)
    return hex === null ? [] : [{ value: supported(hex), label }]
  }),
)

if (process.env.NODE_ENV !== 'production') {
  watch(
    model,
    (supplied) => {
      if (supplied !== null && color.value === null) {
        logGhostCode('GHOST197', { value: JSON.stringify(supplied) })
      }
    },
    { immediate: true },
  )
  watch(
    () => props.swatches,
    (supplied) => {
      for (const swatch of supplied) {
        if (parseHexColor(swatch.value) === null) {
          logGhostCode('GHOST198', {
            label: swatch.label,
            value: JSON.stringify(swatch.value),
          })
        }
      }
    },
    { immediate: true },
  )
}

function close(): void {
  commitDraft('leave')
  select.close()
}
// The parent can close the content too, and the text field goes with it.
watch(isOpen, (open) => {
  if (!open) commitDraft('leave')
})

const triggerElement = shallowRef<HTMLElement | null>(null)
const panelElement = shallowRef<HTMLElement | null>(null)
const focusContent = shallowRef<((options?: FocusOptions) => void) | null>(null)

function focus(options?: FocusOptions): void {
  if (triggerElement.value) triggerElement.value.focus(options)
  else focusContent.value?.(options)
}

useNativeFormReset(
  () => formInput.value ?? triggerElement.value ?? panelElement.value,
  () => {
    change(parseHexColor(resetValue))
  },
)
watch(formInput, select.syncFormValidity, { flush: 'post' })

function onFormInputInvalid(event: Event): void {
  select.handleFormInputInvalid()
  focus()
  event.preventDefault()
}

provide(ghostColorPickerContextKey, {
  isOpen,
  open: select.open,
  close,
  disabled: select.disabled,
  required: select.required,
  invalid: select.invalid,
  defaultTriggerId: select.triggerId,
  defaultContentId: select.contentId,
  contentId: shallowRef<string | null>(null),
  triggerElement,
  triggerLabel: shallowRef<ComboboxDialogLabel>({}),
  focusContent,
  value,
  color,
  channels,
  alpha: computed(() => props.alpha),
  messages: allMessages,
  swatches,
  swatchIndex: computed(() =>
    swatches.value.findIndex((swatch) => swatch.value === color.value),
  ),
  changes,
  setColor,
  restoreColor,
  setChannels,
  text: computed(() => draft.value ?? value.value ?? ''),
  hasDraft: computed(() => draft.value !== null),
  draftInvalid,
  setDraft,
  commitDraft,
  discardDraft,
  panelElement,
})

defineExpose<GhostColorPickerExposed>({ focus })
</script>

<template>
  <slot />
  <input
    v-if="formInputProps.name !== undefined"
    ref="formInput"
    v-bind="formInputProps"
    @keydown.prevent
    @beforeinput.prevent
    @paste.prevent
    @invalid="onFormInputInvalid"
  />
</template>
