<script setup lang="ts">
import { reactive, ref } from 'vue'

import * as parts from '@ghostvue/themes'

/*
 * Browser fixture for pointer travel toward a submenu
 * (tests/e2e/submenu-pointer-travel.spec.ts; submenu spec, "Pointer travel").
 * The query picks the case, so each test loads what it measures:
 *
 * - `kind`: `dropdown` (default), `context` or `menubar`.
 * - `portal`: present to teleport every surface to `<body>`.
 * - `flip`: present to put the menu against the inline-end edge of the
 *   window, so each child flips to the other side of its trigger.
 * - `rtl`: present to lay the page out right to left.
 *
 * Each child sits 32 px away from its trigger, on whichever side it opened,
 * so there is a real gap to cross. The default theme puts it flush.
 */
const query = new URLSearchParams(location.search)
const kind = query.get('kind') ?? 'dropdown'
const portal = query.has('portal')
const flip = query.has('flip')
const dir = query.has('rtl') ? 'rtl' : 'ltr'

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

const children = reactive(
  ['Share', 'Export', 'Print'].map((name) => ({ name, disabled: false })),
)
const mounted = ref(true)
const events = ref<string[]>([])

function record(name: string, value: string): void {
  events.value.push(`${name}:${value}`)
}

function disable(name: string): void {
  const child = children.find((candidate) => candidate.name === name)
  if (child) child.disabled = true
}

function remove(name: string): void {
  const index = children.findIndex((candidate) => candidate.name === name)
  if (index >= 0) children.splice(index, 1)
}
</script>

<template>
  <div class="submenu-travel" :class="{ 'is-flipped': flip }" :dir="dir">
    <component
      :is="kind === 'menubar' ? parts.GhostMenubar : 'div'"
      v-if="mounted"
      class="submenu-travel-host"
      v-bind="kind === 'menubar' ? { 'aria-label': 'Document' } : {}"
    >
      <component :is="menu.root" @update:open="record('File', String($event))">
        <component
          :is="menu.trigger"
          class="submenu-travel-trigger"
          data-testid="File-trigger"
        >
          File
        </component>
        <component
          :is="menu.content"
          :portal="portal"
          aria-label="File"
          data-testid="File-content"
        >
          <component :is="menu.item" @select="record('Delete', 'select')">
            Delete
          </component>
          <component
            :is="parts.GhostSubmenu"
            v-for="child in children"
            :key="child.name"
            @update:open="record(child.name, String($event))"
          >
            <component
              :is="parts.GhostSubmenuTrigger"
              :disabled="child.disabled"
            >
              {{ child.name }}
            </component>
            <component
              :is="parts.GhostSubmenuContent"
              :portal="portal"
              :data-testid="`${child.name}-content`"
            >
              <component
                :is="menu.item"
                v-for="index in 5"
                :key="index"
                @select="record(child.name, `select-${index}`)"
              >
                {{ child.name }} {{ index }}
              </component>
            </component>
          </component>
          <component :is="menu.item" @select="record('Rename', 'select')">
            Rename
          </component>
        </component>
      </component>
    </component>
    <button
      type="button"
      data-testid="disable-Export"
      @click="disable('Export')"
    >
      Disable Export
    </button>
    <button type="button" data-testid="remove-Export" @click="remove('Export')">
      Remove Export
    </button>
    <button type="button" data-testid="unmount" @click="mounted = false">
      Unmount
    </button>
    <p data-testid="events">{{ events.join(' ') }}</p>
  </div>
</template>

<style>
.submenu-travel {
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 8px;
  min-block-size: 700px;
  padding: 40px 260px;
}

.submenu-travel.is-flipped {
  align-items: flex-end;
  /* Room for the menu itself, but not for a child after it. */
  padding-inline: 32px;
}

.submenu-travel-host {
  margin-block-end: 420px;
}

.submenu-travel-trigger {
  display: inline-block;
  min-inline-size: 120px;
  padding: 8px;
}

[data-part='sub-content'][data-placement^='right'] {
  margin-left: 32px;
}

[data-part='sub-content'][data-placement^='left'] {
  margin-left: -32px;
}
</style>
