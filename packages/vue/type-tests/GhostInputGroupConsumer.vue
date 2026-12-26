<script setup lang="ts">
import { ref, useTemplateRef } from 'vue'

import {
  GhostField,
  GhostFieldControl,
  GhostInput,
  GhostInputGroup,
  GhostInputGroupText,
  type GhostInputGroupControlProps,
  type GhostInputGroupExposed,
  type GhostInputGroupTextExposed,
} from '../src'

import { markUsed } from './mark-used'

const host = ref('example.com')
const group = useTemplateRef<GhostInputGroupExposed>('group')
const text = useTemplateRef<GhostInputGroupTextExposed>('text')

function readControl(control: GhostInputGroupControlProps): string {
  return control.id
}

function focusGroup(): HTMLElement | null {
  group.value?.focus({ preventScroll: true })
  return text.value?.element ?? null
}

markUsed(focusGroup)
</script>

<template>
  <GhostField>
    <GhostFieldControl v-slot="field">
      <!-- The field's slot props bind to the group, and the group's to the input. -->
      <GhostInputGroup
        ref="group"
        v-slot="control"
        v-bind="field"
        class="address"
        @click="readControl(field)"
      >
        <GhostInputGroupText id="scheme" ref="text"
          >https://</GhostInputGroupText
        >
        <GhostInput v-bind="control" v-model="host" name="host" />
        <!-- @vue-expect-error decorative is a boolean -->
        <GhostInputGroupText decorative="yes">x</GhostInputGroupText>
      </GhostInputGroup>
    </GhostFieldControl>
  </GhostField>
  <!-- @vue-expect-error invalid is a boolean -->
  <GhostInputGroup invalid="yes" />
</template>
