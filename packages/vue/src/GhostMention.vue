<script setup lang="ts">
import { provide } from 'vue'

import {
  ghostMentionContextKey,
  type GhostMentionExposed,
  type GhostMentionMessages,
  type GhostMentionSearch,
  type GhostMentionSelection,
  type GhostMentionSlotProps,
  type GhostMentionTrigger,
} from './ghost-mention'
import { warnRenderlessRootAttrs } from './renderless-root-attrs'
import { useMentionController } from './use-mention-controller'
import { visuallyHiddenStyle } from './use-ghost-visually-hidden'

// Renders its slot and a live region, so attributes have nowhere to go.
defineOptions({ inheritAttrs: false })

if (process.env.NODE_ENV !== 'production') {
  warnRenderlessRootAttrs(
    'GhostMention',
    'GhostMentionInput or GhostMentionContent',
  )
}

const props = withDefaults(
  defineProps<{
    /** Controlled text. */
    modelValue?: string | undefined
    /** Initial uncontrolled text and form reset baseline. Read once at setup. */
    defaultValue?: string
    /** Characters that start suggestions. Defaults to `@`. */
    triggers?: readonly GhostMentionTrigger[] | undefined
    /** Results are on the way, so no suggestion can be chosen by key. */
    loading?: boolean
    /** Text overrides. */
    messages?: Partial<GhostMentionMessages> | undefined
  }>(),
  {
    modelValue: undefined,
    defaultValue: '',
    triggers: undefined,
    loading: false,
    messages: undefined,
  },
)

const emit = defineEmits<{
  /** Every edit of the field, and each chosen suggestion. */
  'update:modelValue': [value: string]
  /** A suggestion started or its query changed. */
  search: [search: GhostMentionSearch]
  /** The field contains a chosen suggestion. */
  select: [selection: GhostMentionSelection]
}>()

defineSlots<{ default?(props: GhostMentionSlotProps): unknown }>()

const mention = useMentionController(props, {
  update(value) {
    emit('update:modelValue', value)
  },
  search(search) {
    emit('search', search)
  },
  select(selection) {
    emit('select', selection)
  },
})
const { announcement, dismiss, field, match, open } = mention

provide(ghostMentionContextKey, mention)

defineExpose<GhostMentionExposed>({
  get element() {
    return field.value
  },
  focus(options?: FocusOptions) {
    field.value?.focus(options)
  },
  blur() {
    field.value?.blur()
  },
  close: dismiss,
})
</script>

<template>
  <slot :open="open" :trigger="match?.char" :query="match?.query ?? ''" />
  <div
    class="ghost-visually-hidden"
    :style="visuallyHiddenStyle"
    aria-live="polite"
    aria-atomic="true"
    data-part="announcer"
  >
    {{ announcement }}
  </div>
</template>
