<script setup lang="ts">
import { ref } from 'vue'

import {
  GhostContextMenu,
  GhostContextMenuContent,
  GhostContextMenuItem,
  GhostContextMenuTrigger,
  GhostDialog,
  GhostDialogContent,
  GhostDialogTitle,
  GhostDialogTrigger,
  GhostListbox,
  GhostListboxGroup,
  GhostListboxLabel,
  GhostListboxOption,
} from '@ghostvue/vue'

/*
 * GhostListbox fixtures for the browser tests (docs/components/listbox-spec.md,
 * "Test plan"). The mail walkthroughs run on examples/listbox/mail-list and
 * mail-list-multiple; this section covers loop and disabled options, removal
 * from a key handler, typeahead, scrolling, disabled and empty lists, a
 * dialog, context-menu vetoes, and the 1,000-option performance fixture.
 */

const letters = ref([
  { value: 'alpha', label: 'Alpha' },
  { value: 'bravo', label: 'Bravo', disabled: true },
  { value: 'charlie', label: 'Charlie' },
  { value: 'delta', label: 'Delta' },
  { value: 'echo', label: 'Echo' },
])
const letter = ref<string | undefined>(undefined)

// App shortcut: Delete removes the focused row. The listbox moves focus to
// the next row by its removal rule.
function removeOnDelete(event: KeyboardEvent, value: string): void {
  if (event.key !== 'Delete') return
  event.preventDefault()
  letters.value = letters.value.filter((item) => item.value !== value)
}

const projects = [
  'Design review',
  'Design system',
  'Docs',
  'Dashboards',
  'Deploy',
  'Billing',
]
const picked = ref<string[]>([])

const longList = Array.from({ length: 40 }, (_, index) => ({
  value: `row-${String(index + 1)}`,
  label: `Row ${String(index + 1)}`,
}))

const emptyItems = ref<string[]>([])

const triggerDisabled = ref(false)
const groupedPick = ref<string | undefined>('inbox')
const menuLog = ref('')
// A menu action that disables the row it was opened on: closing the menu must
// not return focus to the now-disabled row.
const mutedFolders = ref<string[]>([])

const perfRows = ref<{ value: string; label: string }[]>([])
function renderPerfRows(): void {
  perfRows.value = Array.from({ length: 1000 }, (_, index) => ({
    value: `perf-${String(index + 1)}`,
    label: `Option ${String(index + 1)}`,
  }))
}
const perfPick = ref<string[]>([])
</script>

<template>
  <section class="listbox-reference" aria-labelledby="listbox-reference-title">
    <h1 id="listbox-reference-title">Listbox fixtures</h1>

    <h2 id="listbox-loop-label">Loop and disabled</h2>
    <GhostListbox
      v-model="letter"
      class="listbox-reference__list"
      data-testid="listbox-loop"
      aria-labelledby="listbox-loop-label"
      loop
    >
      <GhostListboxOption
        v-for="item in letters"
        :key="item.value"
        :value="item.value"
        :disabled="item.disabled ?? false"
        @keydown="removeOnDelete($event, item.value)"
      >
        {{ item.label }}
      </GhostListboxOption>
    </GhostListbox>

    <h2 id="listbox-typeahead-label">Typeahead</h2>
    <GhostListbox
      v-model="picked"
      multiple
      class="listbox-reference__list"
      data-testid="listbox-typeahead"
      aria-labelledby="listbox-typeahead-label"
    >
      <GhostListboxOption v-for="name in projects" :key="name" :value="name">
        {{ name }}
      </GhostListboxOption>
    </GhostListbox>

    <h2 id="listbox-scroll-label">Scrolled</h2>
    <GhostListbox
      class="listbox-reference__list listbox-reference__list--scroll"
      data-testid="listbox-scroll"
      aria-labelledby="listbox-scroll-label"
    >
      <GhostListboxOption
        v-for="item in longList"
        :key="item.value"
        :value="item.value"
      >
        {{ item.label }}
      </GhostListboxOption>
    </GhostListbox>

    <h2 id="listbox-disabled-label">Disabled</h2>
    <GhostListbox
      class="listbox-reference__list listbox-reference__list--scroll"
      data-testid="listbox-disabled"
      aria-labelledby="listbox-disabled-label"
      default-value="row-2"
      disabled
    >
      <GhostListboxOption
        v-for="item in longList"
        :key="item.value"
        :value="item.value"
      >
        {{ item.label }}
      </GhostListboxOption>
    </GhostListbox>

    <h2 id="listbox-empty-label">Empty</h2>
    <button
      type="button"
      data-testid="listbox-empty-add"
      @click="
        emptyItems = [...emptyItems, `Item ${String(emptyItems.length + 1)}`]
      "
    >
      Add item
    </button>
    <GhostContextMenu>
      <GhostContextMenuTrigger as="div" focus-target="descendant">
        <GhostListbox
          class="listbox-reference__list"
          data-testid="listbox-empty"
          aria-labelledby="listbox-empty-label"
          aria-describedby="listbox-empty-text"
        >
          <GhostListboxOption
            v-for="item in emptyItems"
            :key="item"
            :value="item"
          >
            {{ item }}
          </GhostListboxOption>
        </GhostListbox>
      </GhostContextMenuTrigger>
      <GhostContextMenuContent class="listbox-reference__menu">
        <GhostContextMenuItem>Rename</GhostContextMenuItem>
      </GhostContextMenuContent>
    </GhostContextMenu>
    <p v-if="emptyItems.length === 0" id="listbox-empty-text">No items yet.</p>

    <h2 id="listbox-menu-label">Context menu vetoes</h2>
    <label>
      <input
        v-model="triggerDisabled"
        type="checkbox"
        data-testid="listbox-menu-disable"
      />
      Disable menu
    </label>
    <GhostContextMenu>
      <GhostContextMenuTrigger
        as="div"
        focus-target="descendant"
        :disabled="triggerDisabled"
      >
        <GhostListbox
          v-model="groupedPick"
          class="listbox-reference__list listbox-reference__list--padded"
          data-testid="listbox-menu"
          aria-labelledby="listbox-menu-label"
        >
          <GhostListboxGroup>
            <GhostListboxLabel>Folders</GhostListboxLabel>
            <GhostListboxOption value="inbox">Inbox</GhostListboxOption>
            <GhostListboxOption
              value="drafts"
              :disabled="mutedFolders.includes('drafts')"
            >
              Drafts
            </GhostListboxOption>
            <GhostListboxOption value="spam" disabled>Spam</GhostListboxOption>
          </GhostListboxGroup>
        </GhostListbox>
      </GhostContextMenuTrigger>
      <GhostContextMenuContent class="listbox-reference__menu">
        <GhostContextMenuItem
          @select="menuLog = `Opened ${String(groupedPick)}`"
        >
          Open
        </GhostContextMenuItem>
        <GhostContextMenuItem
          @select="
            mutedFolders = groupedPick
              ? [...mutedFolders, groupedPick]
              : mutedFolders
          "
        >
          Mute
        </GhostContextMenuItem>
      </GhostContextMenuContent>
    </GhostContextMenu>
    <p data-testid="listbox-menu-log">{{ menuLog }}</p>

    <GhostContextMenu>
      <GhostContextMenuTrigger as="div" focus-target="descendant">
        <GhostListbox
          class="listbox-reference__list"
          data-testid="listbox-menu-disabled"
          aria-label="Disabled folders"
          disabled
        >
          <GhostListboxOption value="a">Archive</GhostListboxOption>
        </GhostListbox>
      </GhostContextMenuTrigger>
      <GhostContextMenuContent class="listbox-reference__menu">
        <GhostContextMenuItem>Open</GhostContextMenuItem>
      </GhostContextMenuContent>
    </GhostContextMenu>

    <h2>Dialog</h2>
    <GhostDialog>
      <GhostDialogTrigger data-testid="listbox-dialog-open">
        Choose a letter
      </GhostDialogTrigger>
      <GhostDialogContent class="listbox-reference__dialog">
        <GhostDialogTitle id="listbox-dialog-title">Letters</GhostDialogTitle>
        <GhostListbox aria-labelledby="listbox-dialog-title">
          <GhostListboxOption value="x">X-ray</GhostListboxOption>
          <GhostListboxOption value="y">Yankee</GhostListboxOption>
        </GhostListbox>
      </GhostDialogContent>
    </GhostDialog>

    <h2 id="listbox-perf-label">Performance</h2>
    <button
      type="button"
      data-testid="listbox-perf-render"
      @click="renderPerfRows"
    >
      Render 1,000 options
    </button>
    <GhostListbox
      v-model="perfPick"
      multiple
      class="listbox-reference__list listbox-reference__list--scroll"
      data-testid="listbox-perf"
      aria-labelledby="listbox-perf-label"
    >
      <GhostListboxOption
        v-for="item in perfRows"
        :key="item.value"
        :value="item.value"
      >
        {{ item.label }}
      </GhostListboxOption>
    </GhostListbox>
  </section>
</template>

<style>
.listbox-reference__list {
  border: 1px solid CanvasText;
  max-inline-size: 16rem;
  min-block-size: 1.5rem;
}

.listbox-reference__list--scroll {
  max-block-size: 8rem;
  overflow: auto;
}

.listbox-reference__list--padded {
  padding: 1rem;
}

.listbox-reference__list [role='option'] {
  padding: 0.25rem 0.5rem;
}

.listbox-reference__list [role='option'][aria-selected='true'] {
  background: CanvasText;
  color: Canvas;
}

.listbox-reference__menu {
  background: Canvas;
  border: 1px solid CanvasText;
  color: CanvasText;
  padding: 0.25rem;
  z-index: 50;
}

.listbox-reference__menu [role='menuitem']:focus {
  background: CanvasText;
  color: Canvas;
}

.listbox-reference__dialog {
  background: Canvas;
  border: 1px solid CanvasText;
  color: CanvasText;
  inset: 2rem auto auto 2rem;
  padding: 1rem;
  position: fixed;
  z-index: 60;
}
</style>
