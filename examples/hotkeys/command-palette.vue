<script setup lang="ts">
import { ref } from 'vue'

import {
  GhostButton,
  GhostCard,
  GhostCommandPalette,
  GhostCommandPaletteContent,
  GhostCommandPaletteEmpty,
  GhostCommandPaletteInput,
  GhostCommandPaletteItem,
  GhostCommandPaletteList,
  GhostCommandPaletteOverlay,
  GhostCommandPaletteTitle,
  GhostCommandPaletteTrigger,
  GhostInput,
  GhostKbd,
  GhostSwitch,
  type GhostCommandPaletteCommandPayload,
} from '@ghostvue/themes'
import { useGhostHotkeys } from '@ghostvue/vue'

const issues = ref(['Export skips archived projects', 'Invoice total is empty'])
const singleKeys = ref(true)
const paletteOpen = ref(false)

const commands = [
  { id: 'new-issue', label: 'New issue' },
  { id: 'clear', label: 'Clear the list' },
] as const

function addIssue(): void {
  issues.value.push(`Untitled issue ${String(issues.value.length + 1)}`)
}

function runCommand({ id }: GhostCommandPaletteCommandPayload): void {
  if (id === 'new-issue') addIssue()
  else issues.value = []
}

// Mod+K is the usual choice. This page uses Mod+J, because the search of the
// documentation site owns Mod+K.
useGhostHotkeys([
  {
    keys: ['mod', 'j'],
    handler: () => {
      paletteOpen.value = true
    },
    allowInEditable: true,
  },
  { keys: 'n', handler: addIssue, disabled: () => !singleKeys.value },
])
</script>

<template>
  <GhostCard class="issue-keys">
    <template #header>
      <div class="issue-keys__bar">
        <GhostButton
          :aria-keyshortcuts="singleKeys ? 'N' : undefined"
          @click="addIssue"
        >
          New issue
          <GhostKbd v-if="singleKeys" keys="n" size="sm" />
        </GhostButton>
        <GhostCommandPalette v-model:open="paletteOpen" @command="runCommand">
          <GhostCommandPaletteTrigger
            :as="GhostButton"
            variant="outline"
            aria-keyshortcuts="Control+J Meta+J"
          >
            Commands
            <GhostKbd :keys="['mod', 'j']" size="sm" />
          </GhostCommandPaletteTrigger>
          <GhostCommandPaletteOverlay />
          <GhostCommandPaletteContent>
            <GhostCommandPaletteTitle>Commands</GhostCommandPaletteTitle>
            <GhostCommandPaletteInput placeholder="Type a command" />
            <GhostCommandPaletteList>
              <GhostCommandPaletteItem
                v-for="command in commands"
                :id="command.id"
                :key="command.id"
              >
                {{ command.label }}
              </GhostCommandPaletteItem>
              <GhostCommandPaletteEmpty
                >No commands found.</GhostCommandPaletteEmpty
              >
            </GhostCommandPaletteList>
          </GhostCommandPaletteContent>
        </GhostCommandPalette>
      </div>
    </template>

    <div class="issue-keys__body">
      <GhostInput
        class="issue-keys__comment"
        aria-label="Comment"
        placeholder="Type n here: no new issue"
      />
      <ul v-if="issues.length > 0" class="issue-keys__list">
        <li v-for="issue in issues" :key="issue">{{ issue }}</li>
      </ul>
      <p v-else class="issue-keys__list">No issues.</p>
      <div class="issue-keys__setting">
        <GhostSwitch id="single-keys" v-model="singleKeys" />
        <label for="single-keys">Single-key shortcuts</label>
      </div>
    </div>
  </GhostCard>
</template>

<style scoped>
.issue-keys {
  inline-size: 100%;
  max-inline-size: 28rem;
}

.issue-keys__bar {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
}

.issue-keys__body {
  display: grid;
  gap: 1rem;
  justify-items: start;
}

.issue-keys__comment {
  inline-size: 100%;
}

.issue-keys__setting {
  align-items: center;
  display: flex;
  gap: 0.75rem;
}

.issue-keys__list {
  margin: 0;
  padding-inline-start: 1.25rem;
}

p.issue-keys__list {
  padding: 0;
}
</style>
