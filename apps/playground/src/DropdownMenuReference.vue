<script setup lang="ts">
import { ref } from 'vue'

import {
  GhostDropdownMenu,
  GhostDropdownMenuCheckboxItem,
  GhostDropdownMenuContent,
  GhostDropdownMenuItem,
  GhostDropdownMenuLabel,
  GhostDropdownMenuRadioGroup,
  GhostDropdownMenuRadioItem,
  GhostDropdownMenuSeparator,
  GhostDropdownMenuTrigger,
  GhostSubmenu,
  GhostSubmenuContent,
  GhostSubmenuTrigger,
} from '@ghostvue/vue'

const showHidden = ref(false)
const sort = ref('a')
const includeNotes = ref(false)
const reordered = ref(false)
const selection = ref('')
</script>

<template>
  <section
    aria-labelledby="dropdown-menu-heading"
    class="dropdown-menu-section"
  >
    <h2 id="dropdown-menu-heading">GhostDropdownMenu</h2>

    <div class="dropdown-menu-row">
      <GhostDropdownMenu>
        <GhostDropdownMenuTrigger data-testid="dropdown-basic-trigger">
          Open menu
        </GhostDropdownMenuTrigger>
        <GhostDropdownMenuContent
          data-testid="dropdown-basic-content"
          class="dropdown-demo-surface"
          :offset="8"
          placement="bottom-start"
        >
          <GhostDropdownMenuLabel>Workspace</GhostDropdownMenuLabel>
          <GhostDropdownMenuSeparator decorative />
          <GhostDropdownMenuItem data-testid="dropdown-basic-item-edit">
            Edit file
          </GhostDropdownMenuItem>
          <GhostDropdownMenuItem
            data-testid="dropdown-basic-item-disabled"
            disabled
          >
            Disabled action
          </GhostDropdownMenuItem>
          <GhostDropdownMenuSeparator decorative />
          <GhostDropdownMenuCheckboxItem
            v-model:checked="showHidden"
            data-testid="dropdown-checkbox-item"
          >
            Show hidden files
          </GhostDropdownMenuCheckboxItem>
          <GhostDropdownMenuSeparator decorative />
          <GhostDropdownMenuRadioGroup v-model="sort">
            <GhostDropdownMenuRadioItem
              value="a"
              data-testid="dropdown-radio-a"
            >
              Option A
            </GhostDropdownMenuRadioItem>
            <GhostDropdownMenuRadioItem
              value="b"
              data-testid="dropdown-radio-b"
            >
              Option B
            </GhostDropdownMenuRadioItem>
          </GhostDropdownMenuRadioGroup>
        </GhostDropdownMenuContent>
      </GhostDropdownMenu>

      <button type="button" data-testid="dropdown-outside-target">
        Outside control
      </button>
    </div>
    <div class="dropdown-menu-row" data-testid="nested-dropdown-fixture">
      <button type="button" data-testid="before-nested-dropdown">
        Before menu
      </button>
      <GhostDropdownMenu>
        <GhostDropdownMenuTrigger>Nested file actions</GhostDropdownMenuTrigger>
        <GhostDropdownMenuContent
          aria-label="Nested file actions"
          class="dropdown-demo-surface"
          :portal="false"
          placement="bottom-start"
        >
          <GhostSubmenu v-if="!reordered" key="disabled">
            <GhostSubmenuTrigger disabled>Unavailable</GhostSubmenuTrigger>
            <GhostSubmenuContent>Unavailable actions</GhostSubmenuContent>
          </GhostSubmenu>
          <GhostSubmenu key="export">
            <GhostSubmenuTrigger>Export file</GhostSubmenuTrigger>
            <GhostSubmenuContent portal class="dropdown-demo-surface">
              <GhostDropdownMenuCheckboxItem v-model:checked="includeNotes">
                Include notes
              </GhostDropdownMenuCheckboxItem>
              <GhostDropdownMenuItem @select.prevent="reordered = true"
                >Refresh formats</GhostDropdownMenuItem
              >
              <GhostDropdownMenuItem v-if="reordered" @select.prevent
                >SVG</GhostDropdownMenuItem
              >
              <GhostDropdownMenuItem @select="selection = 'PDF'"
                >PDF</GhostDropdownMenuItem
              >
              <GhostSubmenu>
                <GhostSubmenuTrigger>Advanced</GhostSubmenuTrigger>
                <GhostSubmenuContent class="dropdown-demo-surface">
                  <GhostDropdownMenuItem @select="selection = 'Plain text'"
                    >Plain text</GhostDropdownMenuItem
                  >
                </GhostSubmenuContent>
              </GhostSubmenu>
            </GhostSubmenuContent>
          </GhostSubmenu>
          <GhostSubmenu key="share">
            <GhostSubmenuTrigger>Share file</GhostSubmenuTrigger>
            <GhostSubmenuContent class="dropdown-demo-surface">
              <GhostDropdownMenuItem @select="selection = 'Share link'"
                >Copy link</GhostDropdownMenuItem
              >
            </GhostSubmenuContent>
          </GhostSubmenu>
        </GhostDropdownMenuContent>
      </GhostDropdownMenu>
      <button type="button" data-testid="after-nested-dropdown">
        After menu
      </button>
      <label>File search <input type="search" /></label>
      <output aria-label="Selected action">{{ selection }}</output>
    </div>
  </section>
</template>

<style scoped>
.dropdown-menu-section {
  display: grid;
  gap: 1rem;
  margin-block: 1.5rem;
}

.dropdown-menu-row {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
}

:global(.dropdown-demo-surface) {
  background: #ffffff;
  border: 1px solid #111827;
  color: #111827;
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  min-inline-size: 12rem;
  padding: 0.5rem;
  z-index: 1000;
}
</style>
