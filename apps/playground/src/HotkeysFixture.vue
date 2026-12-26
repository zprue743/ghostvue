<script setup lang="ts">
import { defineComponent, h, onMounted, ref, useTemplateRef } from 'vue'

import {
  GhostButton,
  GhostDialog,
  GhostDialogContent,
  GhostDialogTitle,
  GhostDialogTrigger,
  GhostDropdownMenu,
  GhostDropdownMenuContent,
  GhostDropdownMenuItem,
  GhostDropdownMenuTrigger,
  GhostPopover,
  GhostPopoverContent,
  GhostPopoverTrigger,
  GhostSelect,
  GhostSelectContent,
  GhostSelectOption,
  GhostSelectTrigger,
  GhostTree,
  GhostTreeItem,
  GhostTreeTrigger,
} from '@ghostvue/themes'
import {
  GhostDataGrid,
  useGhostHotkeys,
  type DataGridColumnDef,
} from '@ghostvue/vue'

import HotkeysPalette from './HotkeysPalette.vue'

/*
 * Test-only page for tests/e2e/ghost-hotkeys.spec.ts. Every shortcut writes
 * its owner to the log, so a test sees which handler answered and how often.
 */
const log = ref<string[]>([])

const Hotkeys = defineComponent({
  props: { owner: { type: String, required: true } },
  setup(props) {
    const answer = (name: string) => () => {
      log.value.push(`${props.owner}:${name}`)
    }
    useGhostHotkeys([
      { keys: 's', handler: answer('s') },
      { keys: 'd', handler: answer('d') },
      { keys: ['mod', 'j'], handler: answer('mod+j'), allowInEditable: true },
      { keys: ['mod', 'b'], handler: answer('mod+b') },
      { keys: 'enter', handler: answer('enter') },
      { keys: 'space', handler: answer('space') },
      { keys: 'esc', handler: answer('esc') },
      { keys: 'right', handler: answer('right') },
    ])
    return () => null
  },
})

// `?late` opens the popover before the page registers its shortcuts, so the
// popover's own document listener is the first one to see Escape.
const late = new URLSearchParams(location.search).has('late')
const ready = ref(!late)

interface Service {
  name: string
  owner: string
}
const columns: DataGridColumnDef<Service>[] = [
  { id: 'name', accessorKey: 'name', header: 'Name', rowHeader: true },
  { id: 'owner', accessorKey: 'owner', header: 'Owner', editable: true },
]
const rows: Service[] = [{ name: 'Billing', owner: 'Mia' }]

const shadowHost = useTemplateRef<HTMLElement>('shadowHost')
onMounted(() => {
  if (late) setTimeout(() => (ready.value = true), 50)
  const root = shadowHost.value?.attachShadow({ mode: 'open' })
  const input = document.createElement('input')
  input.setAttribute('aria-label', 'Shadow field')
  root?.append(input)
})
const Plans = defineComponent(
  () => () =>
    h(GhostSelect, { modelValue: undefined }, () => [
      h(GhostSelectTrigger, { 'aria-label': 'Plan' }, () => 'Choose'),
      h(GhostSelectContent, () => [
        h(GhostSelectOption, { value: 'dev' }, () => 'Developer'),
        h(GhostSelectOption, { value: 'team' }, () => 'Team'),
      ]),
    ]),
)
</script>

<template>
  <main>
    <h1>Hotkeys</h1>
    <output aria-label="Log">{{ log.join(' ') }}</output>
    <GhostButton @click="log.push('button:click')">Plain button</GhostButton>
    <a href="#target" @click="log.push('link:click')">Link</a>
    <label><input type="checkbox" /> Checkbox</label>
    <input aria-label="Volume" type="range" min="0" max="10" value="5" />
    <label><input type="radio" name="size" checked /> Small</label>
    <label><input type="radio" name="size" /> Large</label>
    <input aria-label="Input" />
    <textarea aria-label="Textarea"></textarea>
    <select aria-label="Native select">
      <option>Alpha</option>
      <option>Delta</option>
    </select>
    <div contenteditable="true" role="textbox" aria-label="Editor">Text</div>
    <div ref="shadowHost"></div>

    <GhostPopover :default-open="late">
      <GhostPopoverTrigger>Popover</GhostPopoverTrigger>
      <GhostPopoverContent aria-label="Details">Details</GhostPopoverContent>
    </GhostPopover>

    <GhostDropdownMenu>
      <GhostDropdownMenuTrigger>Menu</GhostDropdownMenuTrigger>
      <GhostDropdownMenuContent>
        <GhostDropdownMenuItem>Archive</GhostDropdownMenuItem>
        <GhostDropdownMenuItem>Duplicate</GhostDropdownMenuItem>
      </GhostDropdownMenuContent>
    </GhostDropdownMenu>

    <Plans />

    <GhostTree aria-label="Files">
      <GhostTreeItem value="docs">
        <GhostTreeTrigger>docs</GhostTreeTrigger>
      </GhostTreeItem>
      <GhostTreeItem value="source">
        <GhostTreeTrigger>source</GhostTreeTrigger>
      </GhostTreeItem>
    </GhostTree>

    <GhostDataGrid
      aria-label="Services"
      :columns="columns"
      :data="rows"
      :get-row-id="(row) => row.name"
    />

    <GhostDialog>
      <GhostDialogTrigger>Open dialog</GhostDialogTrigger>
      <GhostDialogContent>
        <GhostDialogTitle>Outer</GhostDialogTitle>
        <Hotkeys owner="outer" />
        <button type="button">Outer action</button>
        <Plans />
        <GhostDialog>
          <GhostDialogTrigger>Open confirm</GhostDialogTrigger>
          <GhostDialogContent>
            <GhostDialogTitle>Inner</GhostDialogTitle>
            <button type="button">Inner action</button>
          </GhostDialogContent>
        </GhostDialog>
      </GhostDialogContent>
    </GhostDialog>
    <HotkeysPalette name="Files" scoped />
    <HotkeysPalette name="Everything" />
    <Hotkeys v-if="ready" owner="page" />
  </main>
</template>
