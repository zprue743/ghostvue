<script setup lang="ts">
import { ref } from 'vue'

import * as themed from '@ghostvue/themes'
import * as headless from '@ghostvue/vue'

import ListExits from './ListExits.vue'

/*
 * Browser fixture for the exits of menus, submenus and lists
 * (tests/e2e/surface-exits.spec.ts; presence spec, "Exits for menus and
 * lists"). The query picks the host, so each test loads the case it measures:
 *
 * - `kind`: `dropdown` (default), `context`, `menubar`, `select` or `combobox`.
 * - `inline`: present to render every surface without a portal.
 * - `headless`: present to use the parts without a theme.
 * - `grouped`: present to put the combobox options in a group.
 */
const query = new URLSearchParams(location.search)
const kind = query.get('kind') ?? 'dropdown'
const portal = !query.has('inline')
const isHeadless = query.has('headless')
const parts = isHeadless ? headless : themed
// The class on the page would style headless parts too.
document.body.classList.toggle('ghost-theme', !isHeadless)

const menu = {
  dropdown: {
    root: parts.GhostDropdownMenu,
    trigger: parts.GhostDropdownMenuTrigger,
    content: parts.GhostDropdownMenuContent,
    item: parts.GhostDropdownMenuItem,
  },
  context: {
    root: parts.GhostContextMenu,
    trigger: parts.GhostContextMenuTrigger,
    content: parts.GhostContextMenuContent,
    item: parts.GhostContextMenuItem,
  },
  menubar: {
    root: parts.GhostMenubarMenu,
    trigger: parts.GhostMenubarTrigger,
    content: parts.GhostMenubarContent,
    item: parts.GhostMenubarItem,
  },
}[kind === 'context' || kind === 'menubar' ? kind : 'dropdown']

const names = kind === 'menubar' ? ['File', 'Edit', 'View'] : ['File']
const mounted = ref(true)
const deleted = ref(0)
const events = ref<string[]>([])

function record(name: string, open: boolean): void {
  events.value.push(`${name}:${String(open)}`)
}
</script>

<template>
  <div class="surface-exits">
    <button type="button" data-testid="before">Before</button>
    <ListExits
      v-if="mounted && (kind === 'select' || kind === 'combobox')"
      :kind="kind"
      :portal="portal"
      :unthemed="isHeadless"
      :grouped="query.has('grouped')"
      @open="record('list', $event)"
    />
    <component
      :is="kind === 'menubar' ? parts.GhostMenubar : 'div'"
      v-else-if="mounted"
      v-bind="kind === 'menubar' ? { 'aria-label': 'Document' } : {}"
    >
      <component
        :is="menu.root"
        v-for="name in names"
        :key="name"
        @update:open="record(name, $event)"
      >
        <component :is="menu.trigger" :data-testid="`${name}-trigger`">
          {{ name }}
        </component>
        <component
          :is="menu.content"
          :portal="portal"
          :aria-label="name"
          :data-testid="`${name}-content`"
        >
          <component :is="menu.item" @select="deleted += 1">Delete</component>
          <component
            :is="parts.GhostSubmenu"
            v-for="child in ['Share', 'Export']"
            :key="child"
            @update:open="record(child, $event)"
          >
            <component :is="parts.GhostSubmenuTrigger">{{ child }}</component>
            <component
              :is="parts.GhostSubmenuContent"
              :portal="portal"
              :data-testid="`${name}-${child}-content`"
            >
              <component :is="menu.item">{{ child }} link</component>
              <component :is="parts.GhostSubmenu">
                <component :is="parts.GhostSubmenuTrigger">
                  {{ child }} more
                </component>
                <component
                  :is="parts.GhostSubmenuContent"
                  :portal="portal"
                  :data-testid="`${name}-${child}-more-content`"
                >
                  <component :is="menu.item">{{ child }} by mail</component>
                </component>
              </component>
            </component>
          </component>
        </component>
      </component>
    </component>
    <button
      v-if="kind !== 'select' && kind !== 'combobox'"
      type="button"
      data-testid="after"
    >
      After
    </button>
    <button
      type="button"
      class="surface-exits-unmount"
      data-testid="unmount"
      @click="mounted = false"
    >
      Unmount
    </button>
    <p data-testid="deleted">{{ deleted }}</p>
    <p data-testid="events">{{ events.join(' ') }}</p>
  </div>
</template>

<style>
.surface-exits {
  block-size: 600px;
  box-sizing: border-box;
  padding: 80px 200px;
}

/* Where no surface opens over it. */
.surface-exits-unmount {
  inset-block-start: 8px;
  inset-inline-start: 8px;
  position: fixed;
}
</style>
