<script setup lang="ts">
import { ref } from 'vue'

import {
  GhostDropdownMenu,
  GhostDropdownMenuContent,
  GhostDropdownMenuItem,
  GhostDropdownMenuTrigger,
  GhostSubmenu,
  GhostSubmenuContent,
  GhostSubmenuTrigger,
} from '@ghostvue/vue'

const message = ref('No file shared yet.')
</script>

<template>
  <div>
    <GhostDropdownMenu>
      <GhostDropdownMenuTrigger>Share file</GhostDropdownMenuTrigger>
      <GhostDropdownMenuContent
        class="share-menu"
        :offset="8"
        placement="bottom-start"
      >
        <GhostDropdownMenuItem @select="message = 'Link copied.'">
          Copy link
        </GhostDropdownMenuItem>
        <GhostSubmenu>
          <GhostSubmenuTrigger>Send to</GhostSubmenuTrigger>
          <GhostSubmenuContent class="share-menu">
            <GhostDropdownMenuItem @select="message = 'Sent by email.'">
              Email
            </GhostDropdownMenuItem>
            <GhostSubmenu>
              <GhostSubmenuTrigger>Team</GhostSubmenuTrigger>
              <GhostSubmenuContent class="share-menu">
                <GhostDropdownMenuItem @select="message = 'Sent to Design.'">
                  Design
                </GhostDropdownMenuItem>
                <GhostDropdownMenuItem @select="message = 'Sent to Support.'">
                  Support
                </GhostDropdownMenuItem>
              </GhostSubmenuContent>
            </GhostSubmenu>
          </GhostSubmenuContent>
        </GhostSubmenu>
        <GhostSubmenu>
          <GhostSubmenuTrigger disabled>Publish to</GhostSubmenuTrigger>
          <GhostSubmenuContent class="share-menu">
            <GhostDropdownMenuItem>Website</GhostDropdownMenuItem>
          </GhostSubmenuContent>
        </GhostSubmenu>
      </GhostDropdownMenuContent>
    </GhostDropdownMenu>
    <p role="status">{{ message }}</p>
  </div>
</template>

<style>
/*
 * Headless menus ship behavior and positioning only, so this sample brings its
 * own consumer CSS. Colors read GhostVue semantic tokens when a theme is loaded
 * and fall back to CSS system colors. The highlight follows focus.
 */
.share-menu {
  background-color: var(--ghost-elevation-3-bg, Canvas);
  border: 1px solid var(--ghost-elevation-3-border, GrayText);
  border-radius: var(--ghost-radius-md, 0.375rem);
  box-sizing: border-box;
  color: var(--ghost-surface-fg, CanvasText);
  min-inline-size: 10rem;
  padding: 0.25rem;
  z-index: 50;
}

.share-menu [role='menuitem'] {
  background: none;
  border: 0;
  border-radius: var(--ghost-radius-sm, 0.25rem);
  box-sizing: border-box;
  color: inherit;
  cursor: default;
  display: block;
  font: inherit;
  inline-size: 100%;
  /* A transparent outline turns into a visible ring under forced colors. */
  outline: 2px solid transparent;
  outline-offset: -2px;
  padding: 0.375rem 0.75rem;
  text-align: start;
}

.share-menu [data-part='sub-trigger']::after {
  content: '\203A' / '';
  float: inline-end;
}

.share-menu [role='menuitem']:focus {
  background-color: var(--ghost-action-primary-bg, Highlight);
  color: var(--ghost-action-primary-fg, HighlightText);
}

.share-menu [role='menuitem'][aria-disabled='true'] {
  color: var(--ghost-text-muted, GrayText);
  cursor: not-allowed;
}

/* Muted text is plain text in forced colors, so disabled asks for gray. */
@media (forced-colors: active) {
  .share-menu [role='menuitem'][aria-disabled='true'] {
    color: GrayText;
  }
}
</style>
