<script setup lang="ts">
import { useTemplateRef } from 'vue'

import {
  GhostTag,
  GhostTagGroup,
  type GhostTagExposed,
  type GhostTagGroupExposed,
  type GhostTagMessages,
} from '../src'

import { markUsed } from './mark-used'

const messages: Partial<GhostTagMessages> = { removeLabel: 'Remove Ana' }
const tag = useTemplateRef<GhostTagExposed>('tag')
const group = useTemplateRef<GhostTagGroupExposed>('group')
const removeAna = () => {
  tag.value?.focus()
  markUsed(group.value?.element?.children.length)
}
</script>

<template>
  <GhostTagGroup id="people" ref="group" aria-label="People">
    <GhostTag
      ref="tag"
      class="person"
      title="Ana Silva"
      removable
      :disabled="false"
      :messages="messages"
      @remove="removeAna"
    >
      Ana
      <template #removeIcon>x</template>
    </GhostTag>
    <!-- @vue-expect-error The name is a string, not a function of the label. -->
    <GhostTag removable :messages="{ removeLabel: () => 'Remove Ben' }">
      Ben
    </GhostTag>
  </GhostTagGroup>
</template>
