<script setup lang="ts">
import {
  computed,
  inject,
  onBeforeUnmount,
  onMounted,
  useTemplateRef,
} from 'vue'

import type { GhostHostAttributes } from './ghost-host-attributes'
import {
  ghostTagGroupContextKey,
  type GhostTagExposed,
  type GhostTagProps,
} from './ghost-tag'
import { useGhostId } from './use-ghost-id'

const props = withDefaults(
  defineProps<GhostTagProps & /* @vue-ignore */ GhostHostAttributes<'span'>>(),
  { removable: false, disabled: false },
)
const emit = defineEmits<{ remove: [] }>()
const slots = defineSlots<{ default?(): unknown; removeIcon?(): unknown }>()

const group = inject(ghostTagGroupContextKey, null)
const element = useTemplateRef<HTMLElement>('element')
const removeButton = useTemplateRef<HTMLButtonElement>('removeButton')
const tagId = useGhostId('ghost-tag')

// The browser joins "Remove" and the label text, so the name follows a label
// that changes and is complete in server HTML.
const removeName = computed(() => {
  const custom = props.messages?.removeLabel?.trim()
  return custom
    ? { 'aria-label': custom }
    : {
        'aria-label': 'Remove',
        'aria-labelledby': `${tagId.value}-remove ${tagId.value}-label`,
      }
})

function requestRemoval(): void {
  if (!props.disabled) emit('remove')
}

function handleKeydown(event: KeyboardEvent): void {
  if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
  const isDelete = event.key === 'Delete' || event.key === 'Backspace'
  // Focus moves to the next tag after a removal, so a held key would otherwise
  // empty the group. Browsers repeat the native click for a held Enter.
  if (event.repeat && (isDelete || event.key === 'Enter')) {
    event.preventDefault()
  } else if (isDelete) {
    event.preventDefault()
    requestRemoval()
  }
}

const registration = {
  get element() {
    return element.value
  },
  get removeButton() {
    return removeButton.value
  },
}
onMounted(() => group?.register(registration))
onBeforeUnmount(() => group?.unregister(registration))

defineExpose<GhostTagExposed>({
  get element() {
    return element.value
  },
  focus() {
    removeButton.value?.focus()
  },
})
</script>

<template>
  <component
    :is="group ? 'li' : 'span'"
    ref="element"
    class="ghost-tag"
    data-part="root"
    :data-disabled="removable && disabled ? '' : undefined"
  >
    <span :id="`${tagId}-label`" data-part="label"><slot /></span>
    <button
      v-if="removable"
      :id="`${tagId}-remove`"
      ref="removeButton"
      type="button"
      data-part="remove"
      v-bind="removeName"
      :aria-disabled="disabled ? 'true' : undefined"
      @click="requestRemoval"
      @keydown="handleKeydown"
    >
      <span v-if="slots.removeIcon" data-part="remove-icon" aria-hidden="true"
        ><slot name="removeIcon"
      /></span>
    </button>
  </component>
</template>
