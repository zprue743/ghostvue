<script setup lang="ts">
import { computed, ref, watch } from 'vue'

import {
  GhostButton,
  GhostCommandPalette,
  GhostCommandPaletteContent,
  GhostCommandPaletteEmpty,
  GhostCommandPaletteInput,
  GhostCommandPaletteItem,
  GhostCommandPaletteList,
  GhostCommandPaletteOverlay,
  GhostCommandPaletteTitle,
  GhostCommandPaletteTrigger,
  type GhostCommandPaletteCommandPayload,
} from '@ghostvue/themes'

type Page = 'home' | 'project' | 'region'

interface Command {
  id: string
  label: string
  /** Opens this page instead of running something. */
  opens?: Page
}

// Ids differ between pages, so a new page starts with nothing highlighted.
const pages: Record<Page, { name: string; commands: readonly Command[] }> = {
  home: {
    name: 'All commands',
    commands: [
      { id: 'open-project', label: 'Open project…', opens: 'project' },
      { id: 'change-region', label: 'Change region…', opens: 'region' },
      { id: 'invite', label: 'Invite a teammate' },
    ],
  },
  project: {
    name: 'Open project',
    commands: [
      { id: 'project-checkout', label: 'checkout-api' },
      { id: 'project-edge', label: 'edge-gateway' },
      { id: 'project-billing', label: 'billing-worker' },
    ],
  },
  region: {
    name: 'Change region',
    commands: [
      { id: 'region-us', label: 'us-east' },
      { id: 'region-eu', label: 'eu-west' },
      { id: 'region-ap', label: 'ap-south' },
    ],
  },
}

const open = ref(false)
const query = ref('')
const page = ref<Page>('home')
const lastCommand = ref('None yet')

const commands = computed(() => {
  const text = query.value.trim().toLowerCase()
  return pages[page.value].commands.filter(({ label }) =>
    label.toLowerCase().includes(text),
  )
})

function goTo(next: Page): void {
  page.value = next
  query.value = ''
}

function onCommand({ id }: GhostCommandPaletteCommandPayload): void {
  const command = pages[page.value].commands.find((entry) => entry.id === id)
  if (!command) return
  if (command.opens) {
    goTo(command.opens)
    return
  }
  lastCommand.value =
    page.value === 'home'
      ? command.label
      : `${pages[page.value].name}: ${command.label}`
  open.value = false
}

/** Backspace in an empty input goes back one page. */
function onKeydown(event: KeyboardEvent): void {
  // WebKit reports the key that ends an IME composition only as code 229.
  // `keyCode` is deprecated, but no other signal exists.
  const { keyCode } = event as { keyCode?: number }
  if (event.isComposing || keyCode === 229) return
  // A held key clears the text and stops there.
  if (event.key !== 'Backspace' || event.repeat) return
  if (query.value !== '' || page.value === 'home') return
  event.preventDefault()
  goTo('home')
}

watch(open, (isOpen) => {
  if (isOpen) goTo('home')
})

// Focus stays in the input, so the announcement is what names a new page.
const messages = {
  results: (count: number) => {
    const results = `${String(count)} ${count === 1 ? 'result' : 'results'}`
    return page.value === 'home'
      ? results
      : `${pages[page.value].name}, ${results}`
  },
}
</script>

<template>
  <div class="palette-pages">
    <GhostCommandPalette
      v-model:open="open"
      v-model:search="query"
      highlight-first
      :close-on-select="false"
      :messages="messages"
      @command="onCommand"
    >
      <template #default="{ focusInput }">
        <GhostCommandPaletteTrigger :as="GhostButton" variant="outline">
          Open commands
        </GhostCommandPaletteTrigger>
        <GhostCommandPaletteOverlay />
        <GhostCommandPaletteContent>
          <GhostCommandPaletteTitle>Commands</GhostCommandPaletteTitle>
          <div v-if="page !== 'home'" class="palette-pages__path">
            <GhostButton
              size="sm"
              variant="ghost"
              tone="neutral"
              @click="(goTo('home'), focusInput())"
            >
              Back to all commands
            </GhostButton>
            <span>{{ pages[page].name }}</span>
          </div>
          <GhostCommandPaletteInput
            placeholder="Type a command or search"
            @keydown="onKeydown"
          />
          <GhostCommandPaletteList>
            <GhostCommandPaletteItem
              v-for="command in commands"
              :id="command.id"
              :key="command.id"
              :text-value="command.label"
            >
              {{ command.label }}
            </GhostCommandPaletteItem>
            <GhostCommandPaletteEmpty
              >Nothing matches.</GhostCommandPaletteEmpty
            >
          </GhostCommandPaletteList>
        </GhostCommandPaletteContent>
      </template>
    </GhostCommandPalette>
    <p class="palette-pages__status">
      Last command: <output>{{ lastCommand }}</output>
    </p>
  </div>
</template>

<style scoped>
.palette-pages {
  display: grid;
  gap: var(--ghost-space-gap-sm);
  justify-items: start;
}

.palette-pages__path {
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  font-size: var(--ghost-type-size-sm);
  gap: var(--ghost-space-gap-sm);
}

.palette-pages__status {
  color: var(--ghost-text-muted);
  font-size: var(--ghost-type-size-sm);
  margin: 0;
}
</style>
