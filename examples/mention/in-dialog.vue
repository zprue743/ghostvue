<script setup lang="ts">
import { computed, ref } from 'vue'

import {
  GhostButton,
  GhostDialog,
  GhostDialogClose,
  GhostDialogContent,
  GhostDialogOverlay,
  GhostDialogTitle,
  GhostDialogTrigger,
  GhostMention,
  GhostMentionContent,
  GhostMentionInput,
  GhostMentionOption,
  type GhostMentionSearch,
} from '@ghostvue/themes'

const people = ['mary', 'mark', 'jamal']
const note = ref('')
const query = ref('')

const matches = computed(() =>
  people.filter((handle) => handle.startsWith(query.value.toLowerCase())),
)

function search(event: GhostMentionSearch): void {
  query.value = event.query
}
</script>

<template>
  <GhostDialog>
    <GhostDialogTrigger :as="GhostButton">Add a note</GhostDialogTrigger>
    <GhostDialogOverlay />
    <GhostDialogContent class="note">
      <GhostDialogTitle>Add a note</GhostDialogTitle>
      <GhostMention v-model="note" @search="search">
        <GhostMentionInput
          aria-label="Note"
          placeholder="Type @ to mention someone"
          :rows="3"
        />
        <GhostMentionContent>
          <GhostMentionOption
            v-for="handle in matches"
            :key="handle"
            :value="handle"
            :text-value="handle"
          />
        </GhostMentionContent>
      </GhostMention>
      <GhostDialogClose :as="GhostButton">Done</GhostDialogClose>
    </GhostDialogContent>
  </GhostDialog>
</template>

<style scoped>
.note {
  display: grid;
  gap: var(--ghost-space-stack-sm);
  justify-items: start;
}
</style>
