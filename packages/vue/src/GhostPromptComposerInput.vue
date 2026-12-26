<script setup lang="ts">
import {
  inject,
  mergeProps,
  nextTick,
  onBeforeUnmount,
  onMounted,
  useAttrs,
  useTemplateRef,
} from 'vue'

import { logGhostCode } from './dev-codes'
import type { GhostHostAttributes } from './ghost-host-attributes'
import {
  ghostPromptComposerContextKey,
  type GhostPromptComposerInputExposed,
} from './ghost-prompt-composer'
import type { GhostTextareaExposed } from './ghost-textarea'
import GhostTextarea from './GhostTextarea.vue'
import { isImeComposing } from './is-ime-composing'

defineOptions({ inheritAttrs: false })

const props = withDefaults(
  defineProps<
    {
      /** Accepted for wrappers such as a mention input; the root's draft wins. */
      modelValue?: string | undefined
      /** Accepted for wrappers such as a mention input; the root's `defaultValue` wins. */
      defaultValue?: string | undefined
      /** Stops editing and sending with `Enter`. Send still sends. */
      readonly?: boolean
      /** Smallest height in rows. */
      rows?: number
      /** Largest height in rows while `autoResize` is on; longer text scrolls. */
      maxRows?: number
      /** Grow with the text. */
      autoResize?: boolean
      /** `Enter` sends the draft. `false` makes `Enter` a new line. */
      submitOnEnter?: boolean
    } & /* @vue-ignore */ GhostHostAttributes<'textarea', 'readonly' | 'rows'>
  >(),
  {
    modelValue: undefined,
    defaultValue: undefined,
    readonly: false,
    rows: 1,
    maxRows: 8,
    autoResize: true,
    submitOnEnter: true,
  },
)

const emit = defineEmits<{
  /** With every edit, after the root's own update. */
  'update:modelValue': [value: string]
}>()

const injected = inject(ghostPromptComposerContextKey)
if (!injected) {
  throw new Error(
    'GhostPromptComposerInput must be used inside GhostPromptComposer',
  )
}
const { text, defaultText, canSubmit, addPastedFiles, input } = injected
const isDisabled = injected.disabled

const attrs = useAttrs()
const textarea = useTemplateRef<GhostTextareaExposed>('textarea')

function update(value: string): void {
  text.value = value
  emit('update:modelValue', value)
}

/** Whether the clipboard text is nothing but the names of its files (P9). */
function isNamesOf(files: readonly File[], clipboardText: string): boolean {
  const lines = clipboardText.split(/[\r\n]+/).filter((line) => line.trim())
  const names = files.map(({ name }) => name)
  return lines.sort().join('\n') === names.sort().join('\n')
}

function handlePaste(event: ClipboardEvent): void {
  const { clipboardData } = event
  if (event.defaultPrevented || props.readonly || !clipboardData) return
  const files = Array.from(clipboardData.files)
  if (files.length === 0) return
  const pasted = clipboardData.getData('text/plain')
  if (pasted.trim() !== '' && !isNamesOf(files, pasted)) return
  if (addPastedFiles(files)) event.preventDefault()
}

/**
 * Runs before the textarea's own Enter handling. That asks the form to submit,
 * which would validate its other controls even when nothing can be sent (P2).
 */
function handleKeydown(event: KeyboardEvent): void {
  if (
    props.submitOnEnter &&
    event.key === 'Enter' &&
    !event.shiftKey &&
    !event.altKey &&
    !event.ctrlKey &&
    !event.metaKey &&
    !isImeComposing(event) &&
    !canSubmit()
  ) {
    event.preventDefault()
  }
}

// Called from the template, not computed: a spread of `attrs` tracks no key
// that is still absent.
function getBindings() {
  return mergeProps(attrs, {
    class: 'ghost-prompt-composer-input',
    'data-part': 'input',
    // Only when set, so a `disabled` on the input itself still counts.
    ...(isDisabled.value ? { disabled: true } : {}),
    onKeydown: handleKeydown,
    onPaste: handlePaste,
  })
}

onMounted(() => {
  input.value = textarea.value?.element ?? null
})
onBeforeUnmount(() => {
  input.value = null
})

if (process.env.NODE_ENV !== 'production') {
  onMounted(async () => {
    // A parent can add the name from its own mounted hook, as in GhostButton.
    await nextTick()
    await nextTick()
    const element = input.value
    if (
      element &&
      !element.getAttribute('aria-label')?.trim() &&
      !element.getAttribute('aria-labelledby')?.trim() &&
      element.labels.length === 0
    ) {
      logGhostCode('GHOST182')
    }
  })
}

defineExpose<GhostPromptComposerInputExposed>({
  get element() {
    return textarea.value?.element ?? null
  },
  focus(options?: FocusOptions) {
    textarea.value?.focus(options)
  },
  blur() {
    textarea.value?.blur()
  },
})
</script>

<template>
  <GhostTextarea
    ref="textarea"
    v-bind="getBindings()"
    :model-value="text"
    :default-value="defaultText"
    :readonly="readonly"
    :rows="rows"
    :max-rows="maxRows"
    :auto-resize="autoResize"
    :submit-on-enter="submitOnEnter"
    @update:model-value="update"
  />
</template>
