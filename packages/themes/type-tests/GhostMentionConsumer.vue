<script setup lang="ts">
import { ref, useTemplateRef } from 'vue'

import {
  GhostInput,
  GhostMention,
  GhostMentionContent,
  GhostMentionInput,
  GhostMentionOption,
  type GhostMentionInputExposed,
} from '../src/components'

const note = ref('')
const input = useTemplateRef<GhostMentionInputExposed>('input')
</script>

<template>
  <GhostMention v-model="note">
    <!-- `size` belongs to the themed fields. -->
    <GhostMentionInput
      ref="input"
      size="sm"
      submit-on-enter
      @focus="input?.element?.select()"
    />
    <GhostMentionInput :as="GhostInput" size="lg" type="search" />
    <!-- @vue-expect-error There are three sizes. -->
    <GhostMentionInput size="huge" />
    <!-- @vue-expect-error A type that GhostInput does not support. -->
    <GhostMentionInput :as="GhostInput" type="checkbox" />
    <GhostMentionContent placement="top-start" class="list">
      <GhostMentionOption value="u1" text-value="mary" />
    </GhostMentionContent>
  </GhostMention>
  <!-- @vue-expect-error An unknown side. -->
  <GhostMentionContent placement="middle" />
</template>
