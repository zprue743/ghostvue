<script setup lang="ts">
import * as themed from '@ghostvue/themes'
import * as headless from '@ghostvue/vue'
import { computed, ref } from 'vue'

/*
 * Browser fixture for popovers and hover cards longer than the room beside
 * their trigger (tests/e2e/popover-overflow.spec.ts). The query places the
 * trigger and picks the variant, so each test loads the case it measures:
 *
 * - `kind`: `popover` (default), `hover-card`, `shared`, `ellipsis` or
 *   `color`.
 * - `top`: distance from the top of the page to the trigger, in pixels.
 * - `close`: `closeDelay` of a hover card, in milliseconds.
 * - `lines`: lines of text after the controls.
 * - `before`: lines of text before a button at the end.
 * - `control`: `none`, `button` (default) or `text`.
 * - `css`: what a headless app sets on the content: `none`, `room` (the
 *   available height) or `own` (a limit of its own). Themed when absent.
 * - `inline`, `dialog`, `autofocus`, `menu`: present to turn the variant on.
 *
 * The page is taller than any test window, so a page scroll would show.
 */
const query = new URLSearchParams(location.search)
const kind = query.get('kind') ?? 'popover'
const top = Number(query.get('top') ?? 60)
const lines = ref(Number(query.get('lines') ?? 60))
const before = Number(query.get('before') ?? 0)
const control = query.get('control') ?? 'button'
const css = query.get('css')
const portal = !query.has('inline')
const isDialog = query.has('dialog')
const autofocus = query.has('autofocus')
const hasMenu = query.has('menu')

const parts = css ? headless : themed
// The page is a theme host, and the recipes reach the headless classes in one.
if (css) document.body.classList.remove('ghost-theme')
const isHover = kind === 'hover-card' || kind === 'shared'
const root = isHover ? parts.GhostHoverCard : parts.GhostPopover
const trigger = isHover
  ? parts.GhostHoverCardTrigger
  : parts.GhostPopoverTrigger
const content = isHover
  ? parts.GhostHoverCardContent
  : parts.GhostPopoverContent

const rootProps = isHover
  ? { openDelay: 0, closeDelay: Number(query.get('close') ?? 2000) }
  : {}
const triggers = kind === 'shared' ? ['First', 'Second'] : [undefined]

const note = ref('')
// A new object on each keystroke, as an app that binds one inline gets.
const offset = computed(() => ({ mainAxis: note.value === 'far' ? 8 : 4 }))
const color = ref<string | null>('#1d4ed8')
</script>

<template>
  <div class="popover-overflow" :style="{ paddingBlockStart: `${top}px` }">
    <component
      :is="isDialog ? parts.GhostDialog : 'div'"
      v-bind="isDialog ? { defaultOpen: true } : {}"
    >
      <component
        :is="isDialog ? parts.GhostDialogContent : 'div'"
        v-bind="isDialog ? { 'aria-label': 'Settings' } : {}"
      >
        <button type="button">Before</button>

        <component :is="parts.GhostBreadcrumb" v-if="kind === 'ellipsis'">
          <component :is="parts.GhostBreadcrumbList">
            <component :is="parts.GhostBreadcrumbItem">
              <component :is="parts.GhostBreadcrumbEllipsis">
                <component
                  :is="parts.GhostBreadcrumbLink"
                  v-for="index in lines"
                  :key="index"
                  :href="`#level-${index}`"
                >
                  Level {{ index }}
                </component>
              </component>
            </component>
          </component>
        </component>

        <component
          :is="parts.GhostColorPicker"
          v-else-if="kind === 'color'"
          v-model="color"
        >
          <component :is="parts.GhostColorPickerTrigger" aria-label="Color" />
          <component
            :is="parts.GhostColorPickerContent"
            data-testid="overflow-content"
          >
            <component :is="parts.GhostColorPickerPanel" />
          </component>
        </component>

        <component :is="root" v-else v-bind="rootProps">
          <component
            :is="trigger"
            v-for="name in triggers"
            :key="name"
            :trigger-value="name"
            as="button"
            type="button"
            data-testid="overflow-trigger"
          >
            {{ name ?? 'Open' }}
          </component>
          <component
            :is="content"
            v-slot="{ value } = { value: undefined }"
            data-testid="overflow-content"
            aria-label="Details"
            :class="css ? ['app-surface', `app-surface-${css}`] : undefined"
            :offset="offset"
            :portal="portal"
          >
            <p>Start of {{ value ?? 'the text' }}</p>
            <button v-if="control === 'button'" type="button">Action</button>
            <label v-if="control === 'text'">
              Note <input v-model="note" type="text" />
            </label>
            <button v-if="autofocus" type="button" data-autofocus>Main</button>
            <component :is="parts.GhostDropdownMenu" v-if="hasMenu">
              <component :is="parts.GhostDropdownMenuTrigger"> Menu </component>
              <component
                :is="parts.GhostDropdownMenuContent"
                :portal="false"
                data-testid="overflow-menu"
              >
                <component
                  :is="parts.GhostDropdownMenuItem"
                  v-for="index in 8"
                  :key="index"
                >
                  Item {{ index }}
                </component>
              </component>
            </component>
            <p v-for="index in lines" :key="index">Line {{ index }}</p>
            <p v-for="index in before" :key="index">Text {{ index }}</p>
            <button v-if="before" type="button">Last</button>
            <p data-testid="overflow-end">End of {{ value ?? 'the text' }}</p>
          </component>
        </component>

        <button type="button">After</button>
      </component>
    </component>
    <button type="button" @click="lines = 2">Shorten</button>
  </div>
</template>

<style>
.popover-overflow {
  block-size: 3000px;
  box-sizing: border-box;
  padding-inline: 300px;
}

.app-surface {
  background: Canvas;
  border: 1px solid;
  box-sizing: border-box;
}

.app-surface-room {
  max-block-size: var(--ghost-popover-available-height);
  overflow: auto;
}

.app-surface-own {
  max-block-size: 10rem;
  overflow: auto;
}
</style>
