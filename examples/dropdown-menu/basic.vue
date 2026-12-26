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
} from '@ghostvue/vue'

const showHidden = ref(false)
const sort = ref('name')
</script>

<template>
  <GhostDropdownMenu>
    <GhostDropdownMenuTrigger class="file-actions-trigger">
      File actions
    </GhostDropdownMenuTrigger>
    <GhostDropdownMenuContent
      class="file-actions-menu"
      :offset="8"
      placement="bottom-start"
    >
      <GhostDropdownMenuLabel>Actions</GhostDropdownMenuLabel>
      <GhostDropdownMenuSeparator decorative />
      <GhostDropdownMenuItem>Edit</GhostDropdownMenuItem>
      <GhostDropdownMenuItem disabled>Archive (disabled)</GhostDropdownMenuItem>
      <GhostDropdownMenuSeparator decorative />
      <GhostDropdownMenuCheckboxItem v-model:checked="showHidden">
        Show hidden files
      </GhostDropdownMenuCheckboxItem>
      <GhostDropdownMenuSeparator decorative />
      <GhostDropdownMenuRadioGroup v-model="sort">
        <GhostDropdownMenuRadioItem value="name">
          Sort by name
        </GhostDropdownMenuRadioItem>
        <GhostDropdownMenuRadioItem value="date">
          Sort by date
        </GhostDropdownMenuRadioItem>
      </GhostDropdownMenuRadioGroup>
    </GhostDropdownMenuContent>
  </GhostDropdownMenu>
</template>

<style scoped>
/*
 * Bare state styles keyed on the parts' data hooks; copy and restyle.
 * The panel portals to <body> but its element and the items carry this
 * file's scope attribute, so no :deep() is needed.
 */
.file-actions-trigger::after {
  display: inline-block;
  margin-inline-start: 0.375rem;
  content: '\25BE' / '';
}

.file-actions-trigger[data-state='open']::after {
  transform: rotate(180deg);
}

/* An opaque, layered panel above page content. */
.file-actions-menu {
  z-index: 50;
  min-inline-size: 11rem;
  padding: 0.25rem;
  border: 1px solid var(--ghost-elevation-3-border, GrayText);
  border-radius: 0.375rem;
  background: var(--ghost-elevation-3-bg, Canvas);
  box-shadow: var(--ghost-elevation-3-shadow, 0 0.5rem 1.5rem rgb(0 0 0 / 20%));
  color: var(--ghost-surface-fg, CanvasText);
}

/* Matches item, checkbox-item and radio-item; flex drops the indent
   that template whitespace would add after the mark. */
.file-actions-menu [data-part$='item'] {
  display: flex;
  padding-block: 0.375rem;
  padding-inline: 0.5rem 0.75rem;
  cursor: default;
}

.file-actions-menu [data-part$='item']::before {
  flex: none;
  inline-size: 1.25rem;
  content: '';
}

.file-actions-menu [data-part='checkbox-item'][data-state='checked']::before {
  content: '\2713' / '';
}

.file-actions-menu [data-part='radio-item'][data-state='checked']::before {
  content: '\2022' / '';
}

/* Focus roves through the items, so it is the highlight. */
.file-actions-menu [data-part$='item']:focus {
  /* Transparent until forced colors draws it in place of the fill. */
  outline: 2px solid transparent;
  outline-offset: -2px;
  background: var(--ghost-action-primary-bg, Highlight);
  color: var(--ghost-action-primary-fg, HighlightText);
}

.file-actions-menu [data-part$='item'][data-disabled] {
  opacity: 0.5;
}

.file-actions-menu [data-part='label'] {
  padding-block: 0.25rem;
  padding-inline: 1.75rem 0.75rem;
  color: var(--ghost-text-muted, GrayText);
  font-size: 0.8125rem;
}

.file-actions-menu [data-part='separator'] {
  margin-block: 0.25rem;
  border-block-start: 1px solid var(--ghost-border-default, GrayText);
}
</style>
