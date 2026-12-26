<script setup lang="ts">
import {
  computed,
  mergeProps,
  nextTick,
  provide,
  shallowRef,
  toRef,
  useAttrs,
  useTemplateRef,
} from 'vue'

import { useNativeFormReset } from './form-reset'
import { useConfigMessages } from './ghost-config-provider'
import {
  ghostFileUploadContextKey,
  type GhostFileUploadRejection,
  type GhostFileUploadValidate,
} from './ghost-file-upload'
import type { GhostHostAttributes } from './ghost-host-attributes'
import {
  ghostPromptComposerContextKey,
  type GhostPromptComposerDraft,
  type GhostPromptComposerExposed,
  type GhostPromptComposerMessages,
  type GhostPromptComposerSlotProps,
} from './ghost-prompt-composer'
import { useControllableState } from './use-controllable-state'
import { useGhostFileUpload } from './use-ghost-file-upload'

/*
 * One draft of text and files, sent once, and a separate Stop. The rules P1 to
 * P13 cited in the parts are in docs/components/prompt-composer-spec.md.
 */
defineOptions({ inheritAttrs: false })

const props = withDefaults(
  defineProps<
    {
      /** The draft text (`v-model`). `undefined` is uncontrolled. */
      modelValue?: string | undefined
      /** First text when `modelValue` is omitted, and the text a form reset restores. */
      defaultValue?: string
      /** The draft's files (`v-model:files`). `undefined` is uncontrolled. */
      files?: File[] | undefined
      /** First files when `files` is omitted, and the files a form reset restores. */
      defaultFiles?: File[]
      /** Accepts files. While `false`, the file upload parts are disabled. */
      attachments?: boolean
      /** Native `accept` grammar: a picker hint that is also enforced on intake. */
      accept?: string | undefined
      /** Most files in one draft. Floored; not finite or below 1 is unlimited. */
      maxFiles?: number | undefined
      /** Per-file limit in bytes; equal is accepted. Not finite or negative is unset. */
      maxFileSize?: number | undefined
      /** Synchronous, pure check after `accept` and `maxFileSize`; return a string to reject. */
      validate?: GhostFileUploadValidate | undefined
      /** A reply is on its way. Nothing can be sent, Stop is shown, and writing goes on. */
      busy?: boolean
      /** The app's own reason not to send yet, such as a running upload. Writing goes on. */
      submitDisabled?: boolean
      /** Disables every part. */
      disabled?: boolean
      /** Text overrides, merged over the defaults. */
      messages?: Partial<GhostPromptComposerMessages>
    } & /* @vue-ignore */ GhostHostAttributes<'form'>
  >(),
  {
    modelValue: undefined,
    defaultValue: '',
    files: undefined,
    defaultFiles: () => [],
    attachments: false,
    accept: undefined,
    maxFiles: undefined,
    maxFileSize: undefined,
    validate: undefined,
    busy: false,
    submitDisabled: false,
    disabled: false,
    messages: () => ({}),
  },
)

const configMessages = useConfigMessages('promptComposer', () => props.messages)
// Never undefined, for the parts and the upload.
const texts = computed(() => configMessages.value ?? {})

const emit = defineEmits<{
  /** On every edit, and with `''` when a draft is sent. */
  'update:modelValue': [text: string]
  /** On every change of the files, and with `[]` when a draft with files is sent. */
  'update:files': [files: File[]]
  /** Once per sent draft, after the composer has emptied itself. */
  send: [draft: GhostPromptComposerDraft]
  /** Each time Stop is activated. */
  stop: []
  /** Chosen, dropped or pasted files that were not added. */
  reject: [rejections: GhostFileUploadRejection[]]
}>()

defineSlots<{
  /** The parts, in the app's own layout. */
  default?(props: GhostPromptComposerSlotProps): unknown
}>()

const attrs = useAttrs()
const formRef = useTemplateRef<HTMLFormElement>('form')
const pickerRef = useTemplateRef<HTMLInputElement>('picker')
const input = shallowRef<HTMLTextAreaElement | null>(null)
const trigger = shallowRef<HTMLElement | null>(null)

// Captured once, like the seeds of the two models.
const defaultText = props.defaultValue

const text = useControllableState<string>({
  prop: () => props.modelValue,
  defaultValue: defaultText,
  onChange: (next) => {
    emit('update:modelValue', next)
  },
})

const files = useControllableState<File[]>({
  prop: () => props.files,
  defaultValue: [...props.defaultFiles],
  onChange: (next) => {
    emit('update:files', next)
  },
})

// The list stays here, because the upload's own clear() announces (P3).
const upload = useGhostFileUpload({
  modelValue: files,
  defaultValue: () => props.defaultFiles,
  accept: () => props.accept,
  maxFiles: () => props.maxFiles,
  maxFileSize: () => props.maxFileSize,
  validate: toRef(props, 'validate'),
  disabled: () => props.disabled || !props.attachments,
  messages: texts,
  picker: pickerRef,
  // Focus after the last removal. A composer that only takes pasted files has
  // no trigger.
  trigger: () => trigger.value ?? input.value,
  onChange: (next) => {
    files.value = next
  },
  onReject: (rejections) => {
    emit('reject', rejections)
  },
})

provide(ghostFileUploadContextKey, {
  upload,
  triggerId: computed(() => upload.triggerProps.value.id),
  // Both belong to a GhostFileUpload around a form control. Here they would
  // describe the attach button with the text of the message field.
  describedBy: computed(() => undefined),
  fieldLabelId: computed(() => undefined),
  messages: texts,
  setTriggerElement(element) {
    trigger.value = element
  },
})

const canSend = computed(
  () =>
    !props.busy &&
    !props.submitDisabled &&
    !props.disabled &&
    (text.value.trim() !== '' || files.value.length > 0),
)

// A bound model still holds the sent draft until the parent renders (P3).
let settling = false

function canSubmit(): boolean {
  return canSend.value && !settling
}

function send(): void {
  if (!canSubmit()) return
  const draft = { text: text.value, files: [...files.value] }
  settling = true
  try {
    text.value = ''
    if (files.value.length > 0) files.value = []
    emit('send', draft)
  } finally {
    void nextTick(() => {
      settling = false
    })
  }
}

function handleSubmit(event: Event): void {
  // A consumer listener ran before this one.
  const canceled = event.defaultPrevented
  event.preventDefault()
  if (!canceled) send()
}

// Through the picker, a control of this form that is always there.
useNativeFormReset(
  () => pickerRef.value,
  () => {
    text.value = defaultText
    upload.applyFormReset()
  },
)

provide(ghostPromptComposerContextKey, {
  text,
  defaultText,
  busy: computed(() => props.busy),
  disabled: computed(() => props.disabled),
  canSend,
  messages: texts,
  canSubmit,
  addPastedFiles(pasted) {
    if (upload.isDisabled.value) return false
    upload.addFiles(pasted)
    return true
  },
  input,
  stop() {
    emit('stop')
  },
})

// Called from the template, not computed: a spread of `attrs` tracks no key
// that is still absent.
function getBindings() {
  return mergeProps(attrs, {
    class: 'ghost-prompt-composer',
    'data-part': 'root',
    'data-busy': props.busy ? '' : undefined,
    'data-can-send': canSend.value ? '' : undefined,
    onSubmit: handleSubmit,
  })
}

const slotProps = computed((): GhostPromptComposerSlotProps => ({
  entries: upload.entries.value,
  rejections: upload.rejections.value,
  remaining: upload.remaining.value,
  clearRejections: upload.clearRejections,
  openPicker: upload.openPicker,
  canSend: canSend.value,
  busy: props.busy,
}))

const { pickerProps, liveRegionProps, announcement } = upload

defineExpose<GhostPromptComposerExposed>({
  get element() {
    return formRef.value
  },
  focus(options?: FocusOptions) {
    input.value?.focus(options)
  },
  blur() {
    input.value?.blur()
  },
  openPicker: upload.openPicker,
})
</script>

<template>
  <form ref="form" v-bind="getBindings()">
    <slot v-bind="slotProps" />
    <!-- Neither is a styling hook. The live region is always mounted, so that the
      first announcement is not lost. -->
    <input ref="picker" v-bind="pickerProps" :data-part="undefined" />
    <div v-bind="liveRegionProps" :data-part="undefined">
      <span v-if="announcement.text" :key="announcement.key">{{
        announcement.text
      }}</span>
    </div>
  </form>
</template>
