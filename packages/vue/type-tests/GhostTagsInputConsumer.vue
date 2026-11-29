<script setup lang="ts">
import { ref, useTemplateRef } from 'vue'
import {
  GhostTagsInput,
  type GhostTagsInputExposed,
  type GhostTagsInputMessages,
} from '../src'

const tags = ref<string[]>([])
const initial: readonly string[] = ['Vue']
const messages: Partial<GhostTagsInputMessages> = {
  removeLabel: (value) => value.toUpperCase(),
}
const editor = useTemplateRef<GhostTagsInputExposed>('editor')
const focus = () => editor.value?.focus()
</script>

<template>
  <GhostTagsInput
    ref="editor"
    v-model="tags"
    :default-value="initial"
    :messages="messages"
  >
    <template #tag="{ value }">{{ value.toUpperCase() }}</template>
  </GhostTagsInput>
  <GhostTagsInput :default-value="initial" :delimiters="[',', ';']" />
  <button type="button" @click="focus">Focus</button>
</template>
