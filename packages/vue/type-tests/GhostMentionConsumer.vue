<script setup lang="ts">
import { ref, useTemplateRef } from 'vue'

import {
  GhostInput,
  GhostMention,
  GhostMentionContent,
  GhostMentionEmpty,
  GhostMentionInput,
  GhostMentionOption,
  type GhostMentionExposed,
  type GhostMentionInputExposed,
  type GhostMentionMessages,
  type GhostMentionSearch,
  type GhostMentionSelection,
  type GhostMentionTrigger,
} from '../src'

const message = ref('')
const triggers: readonly GhostMentionTrigger[] = [
  { char: '@' },
  { char: '/', at: 'line' },
]
const messages: Partial<GhostMentionMessages> = {
  results: (count) => String(count),
}
const mention = useTemplateRef<GhostMentionExposed>('mention')
const input = useTemplateRef<GhostMentionInputExposed>('input')

function search({ trigger, query, requestId }: GhostMentionSearch): string {
  return `${trigger}${query}${requestId.toFixed()}`
}
function select(selection: GhostMentionSelection): void {
  input.value?.element?.setSelectionRange(selection.start, selection.end)
  mention.value?.close()
}
</script>

<template>
  <GhostMention
    ref="mention"
    v-model="message"
    :triggers="triggers"
    :messages="messages"
    loading
    @search="search"
    @select="select"
  >
    <template #default="{ open, trigger, query }">
      <!-- Without `as`, the props of GhostTextarea are known. -->
      <GhostMentionInput
        ref="input"
        aria-label="Message"
        :rows="2"
        auto-resize
        submit-on-enter
        :data-open="open"
        @keydown.esc="mention?.blur()"
      />
      <GhostMentionContent
        placement="top-start"
        :offset="4"
        class="list"
        portal-to="#app"
      >
        <GhostMentionOption
          value="u1"
          :text-value="query + (trigger?.toUpperCase() ?? '')"
          insert-text=""
          disabled
        >
          <template #default="{ highlighted }">{{ !highlighted }}</template>
        </GhostMentionOption>
        <GhostMentionEmpty class="empty">None</GhostMentionEmpty>
      </GhostMentionContent>
    </template>
  </GhostMention>
  <GhostMention>
    <GhostMentionInput :as="GhostInput" type="search" name="title" />
    <!-- @vue-expect-error A type that GhostInput does not support. -->
    <GhostMentionInput :as="GhostInput" type="checkbox" />
    <!-- @vue-expect-error GhostTextarea takes a number of rows. -->
    <GhostMentionInput rows="two" />
    <!-- @vue-expect-error An option needs its word. -->
    <GhostMentionOption value="u1" />
  </GhostMention>
  <!-- @vue-expect-error There are two places. -->
  <GhostMention :triggers="[{ char: '@', at: 'page' }]" />
</template>
