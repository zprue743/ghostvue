<script setup lang="ts">
import { ref } from 'vue'

import {
  GhostButton,
  GhostDropdownMenu,
  GhostDropdownMenuCheckboxItem,
  GhostDropdownMenuContent,
  GhostDropdownMenuItem,
  GhostDropdownMenuTrigger,
  GhostSubmenu,
  GhostSubmenuContent,
  GhostSubmenuTrigger,
} from '@ghostvue/themes'

const includeNotes = ref(false)
const message = ref('Choose a format to export this report.')

function exportReport(format: string): void {
  message.value = `Prepared ${format}${includeNotes.value ? ' with notes' : ''}.`
}
</script>

<template>
  <div>
    <GhostDropdownMenu>
      <GhostDropdownMenuTrigger
        :as="GhostButton"
        variant="outline"
        tone="neutral"
      >
        Report actions
      </GhostDropdownMenuTrigger>
      <GhostDropdownMenuContent aria-label="Report actions">
        <GhostDropdownMenuItem @select="message = 'Report copied.'">
          Copy report
        </GhostDropdownMenuItem>
        <GhostSubmenu>
          <GhostSubmenuTrigger>Export</GhostSubmenuTrigger>
          <GhostSubmenuContent portal>
            <GhostDropdownMenuCheckboxItem v-model:checked="includeNotes">
              Include notes
            </GhostDropdownMenuCheckboxItem>
            <GhostDropdownMenuItem @select="exportReport('PDF')">
              PDF
            </GhostDropdownMenuItem>
            <GhostDropdownMenuItem @select="exportReport('CSV')">
              CSV
            </GhostDropdownMenuItem>
          </GhostSubmenuContent>
        </GhostSubmenu>
      </GhostDropdownMenuContent>
    </GhostDropdownMenu>
    <p role="status">{{ message }}</p>
  </div>
</template>
