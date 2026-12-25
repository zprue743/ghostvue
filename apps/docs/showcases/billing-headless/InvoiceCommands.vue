<script setup lang="ts">
import { computed, ref } from 'vue'
import {
  GhostButton,
  GhostCommandPalette,
  GhostCommandPaletteContent,
  GhostCommandPaletteEmpty,
  GhostCommandPaletteGroup,
  GhostCommandPaletteInput,
  GhostCommandPaletteItem,
  GhostCommandPaletteLabel,
  GhostCommandPaletteList,
  GhostCommandPaletteOverlay,
  GhostCommandPaletteTitle,
  GhostCommandPaletteTrigger,
  type GhostCommandPaletteCommandPayload,
} from '@ghostvue/vue'

import {
  invoiceActionIds,
  type InvoiceActionState,
} from '../billing-ops/invoice-actions'

/**
 * The command palette: the same actions as the action row and the row menus,
 * for the selected invoices, plus the CSV export. It only reports the chosen
 * command. The workspace decides whether that command may still run.
 */
const props = defineProps<{
  actions: readonly InvoiceActionState[]
  /** Names the selection, such as "INV-1049" or "3 selected invoices". */
  selection: string | undefined
  triggerId: string
}>()
const emit = defineEmits<{
  run: [id: InvoiceActionState['id']]
  exportCsv: []
}>()

const EXPORT_COMMAND = 'export-csv'
const search = ref('')

function matches(label: string): boolean {
  return label.toLowerCase().includes(search.value.trim().toLowerCase())
}

const visibleActions = computed(() =>
  props.actions.filter((action) => action.visible && matches(action.label)),
)

function runCommand({ id }: GhostCommandPaletteCommandPayload): void {
  if (id === EXPORT_COMMAND) {
    emit('exportCsv')
    return
  }
  const action = invoiceActionIds.find((entry) => entry === id)
  if (action) emit('run', action)
}
</script>

<template>
  <GhostCommandPalette v-model:search="search" @command="runCommand">
    <GhostCommandPaletteTrigger
      :id="triggerId"
      :as="GhostButton"
      data-variant="outline"
      >Commands</GhostCommandPaletteTrigger
    >
    <GhostCommandPaletteOverlay class="ledger-scrim" />
    <GhostCommandPaletteContent class="ledger ledger-commands">
      <GhostCommandPaletteTitle>Commands</GhostCommandPaletteTitle>
      <GhostCommandPaletteInput placeholder="Search commands" />
      <GhostCommandPaletteList>
        <GhostCommandPaletteGroup v-if="visibleActions.length">
          <GhostCommandPaletteLabel>{{ selection }}</GhostCommandPaletteLabel>
          <GhostCommandPaletteItem
            v-for="action in visibleActions"
            :id="action.id"
            :key="action.id"
            :disabled="!action.enabled"
            :text-value="action.label"
            >{{ action.label }}</GhostCommandPaletteItem
          >
        </GhostCommandPaletteGroup>
        <GhostCommandPaletteGroup v-if="matches('Export CSV')">
          <GhostCommandPaletteLabel>Invoice list</GhostCommandPaletteLabel>
          <GhostCommandPaletteItem :id="EXPORT_COMMAND" text-value="Export CSV"
            >Export CSV</GhostCommandPaletteItem
          >
        </GhostCommandPaletteGroup>
        <GhostCommandPaletteEmpty>No commands found.</GhostCommandPaletteEmpty>
      </GhostCommandPaletteList>
      <p v-if="!selection" class="ledger-commands__hint">
        Select invoices in the table to act on them from here.
      </p>
    </GhostCommandPaletteContent>
  </GhostCommandPalette>
</template>
