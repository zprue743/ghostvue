<script setup lang="ts">
import * as themed from '@ghostvue/themes'
import * as headless from '@ghostvue/vue'

/*
 * Browser fixture for menus and combobox lists longer than the room beside
 * their trigger (tests/e2e/menu-overflow.spec.ts). The query places the
 * trigger and picks the variant, so each test loads the case it measures:
 *
 * - `kind`: `dropdown` (default), `context`, `menubar` or `combobox`.
 * - `top`: distance from the top of the page to the trigger, in pixels.
 * - `count`, `sub`: number of items in the menu and in its submenu.
 * - `at`: the item that opens the submenu; there is none when absent.
 * - `portal`, `subopen`, `headless`: present to turn the variant on.
 *
 * The page is taller than any test window, so a page scroll would show.
 */
const query = new URLSearchParams(location.search)
const kind = query.get('kind') ?? 'dropdown'
const top = Number(query.get('top') ?? 60)
const count = Number(query.get('count') ?? 50)
const sub = Number(query.get('sub') ?? 50)
const at = Number(query.get('at') ?? 0)
const subOpen = query.has('subopen')
const portal = query.has('portal')
const isHeadless = query.has('headless')

const parts = isHeadless ? headless : themed
const menu = {
  dropdown: {
    content: parts.GhostDropdownMenuContent,
    item: parts.GhostDropdownMenuItem,
  },
  context: {
    content: parts.GhostContextMenuContent,
    item: parts.GhostContextMenuItem,
  },
  menubar: {
    content: parts.GhostMenubarContent,
    item: parts.GhostMenubarItem,
  },
}[kind === 'context' || kind === 'menubar' ? kind : 'dropdown']
</script>

<template>
  <div class="menu-overflow" :style="{ paddingBlockStart: `${top}px` }">
    <component :is="parts.GhostCombobox" v-if="kind === 'combobox'">
      <component
        :is="parts.GhostComboboxInput"
        aria-label="Option"
        data-testid="overflow-trigger"
      />
      <component
        :is="parts.GhostComboboxContent"
        data-testid="overflow-content"
        :class="{ 'app-list': isHeadless }"
      >
        <component
          :is="parts.GhostComboboxOption"
          v-for="index in count"
          :key="index"
          :value="String(index)"
        >
          Item {{ index }}
        </component>
      </component>
    </component>

    <component
      :is="
        kind === 'context'
          ? parts.GhostContextMenu
          : kind === 'menubar'
            ? parts.GhostMenubar
            : parts.GhostDropdownMenu
      "
      v-else
    >
      <component
        :is="kind === 'menubar' ? parts.GhostMenubarMenu : 'div'"
        v-bind="kind === 'menubar' ? { value: 'items' } : {}"
      >
        <component
          :is="
            kind === 'context'
              ? parts.GhostContextMenuTrigger
              : kind === 'menubar'
                ? parts.GhostMenubarTrigger
                : parts.GhostDropdownMenuTrigger
          "
          data-testid="overflow-trigger"
        >
          Items
        </component>
        <component
          :is="menu.content"
          data-testid="overflow-content"
          aria-label="Items"
          :class="{ 'app-menu': isHeadless }"
        >
          <template v-for="index in count" :key="index">
            <component
              :is="parts.GhostSubmenu"
              v-if="index === at"
              :default-open="subOpen"
            >
              <component :is="parts.GhostSubmenuTrigger">More</component>
              <component
                :is="parts.GhostSubmenuContent"
                data-testid="overflow-sub-content"
                :portal="portal"
                :class="{ 'app-menu': isHeadless }"
              >
                <component :is="menu.item" v-for="child in sub" :key="child">
                  Child {{ child }}
                </component>
              </component>
            </component>
            <component :is="menu.item" v-else>Item {{ index }}</component>
          </template>
        </component>
      </component>
    </component>
  </div>
</template>

<style>
.menu-overflow {
  block-size: 3000px;
  box-sizing: border-box;
  padding-inline: 300px;
}

/* An app that caps its menus from the public property, without a theme. */
.app-menu {
  background: Canvas;
  box-sizing: border-box;
  max-block-size: min(20rem, var(--ghost-menu-available-height));
  overflow: auto;
}

.app-menu > * {
  display: block;
}

.app-list {
  background: Canvas;
  box-sizing: border-box;
  max-block-size: min(20rem, var(--ghost-combobox-available-height));
  overflow: auto;
}
</style>
