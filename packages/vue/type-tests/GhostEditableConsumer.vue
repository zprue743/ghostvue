<script setup lang="ts">
import { ref, useTemplateRef } from 'vue'

import {
  GhostEditable,
  type GhostEditableCancelDetail,
  type GhostEditableCancelReason,
  type GhostEditableCommitOn,
  type GhostEditableExposed,
  type GhostEditableMessages,
  type GhostEditableProps,
} from '../src'

import { markUsed } from './mark-used'

const title = ref('Q3 launch')
const editing = ref(false)
const commitOn: GhostEditableCommitOn = 'action'
const messages: Partial<GhostEditableMessages> = {
  edit: (label) => `Change ${label}`,
}
const validate: GhostEditableProps['validate'] = (draft) =>
  draft ? undefined : 'Enter a title.'
const editable = useTemplateRef<GhostEditableExposed>('editable')
const onCancel = ({ reason, draft }: GhostEditableCancelDetail) => {
  const lost: GhostEditableCancelReason = reason
  if (lost !== 'user' && editable.value?.commit() === false) title.value = draft
}
markUsed(onCancel)
</script>

<template>
  <GhostEditable
    ref="editable"
    v-model="title"
    v-model:editing="editing"
    class="title"
    label="Title"
    name="title"
    autocomplete="off"
    :commit-on="commitOn"
    :messages="messages"
    :validate="validate"
    @cancel="onCancel"
  >
    <template #display="{ value }">{{ value.trim() }}</template>
  </GhostEditable>
  <!-- @vue-expect-error The label names the field. -->
  <GhostEditable model-value="A" />
  <!-- @vue-expect-error The value is a string. -->
  <GhostEditable label="Title" :model-value="3" />
</template>
