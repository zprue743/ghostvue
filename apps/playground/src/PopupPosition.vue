<script setup lang="ts">
import {
  GhostBreadcrumb,
  GhostBreadcrumbEllipsis,
  GhostBreadcrumbItem,
  GhostBreadcrumbLink,
  GhostBreadcrumbList,
  GhostButton,
  GhostCitation,
  GhostColorPicker,
  GhostColorPickerContent,
  GhostColorPickerPanel,
  GhostColorPickerTrigger,
  GhostCombobox,
  GhostComboboxContent,
  GhostComboboxInput,
  GhostComboboxOption,
  GhostContextMenu,
  GhostContextMenuContent,
  GhostContextMenuItem,
  GhostContextMenuTrigger,
  GhostDatePicker,
  GhostDatePickerContent,
  GhostDatePickerInput,
  GhostDatePickerTrigger,
  GhostDropdownMenu,
  GhostDropdownMenuContent,
  GhostDropdownMenuItem,
  GhostDropdownMenuTrigger,
  GhostHoverCard,
  GhostHoverCardContent,
  GhostHoverCardTrigger,
  GhostMention,
  GhostMentionContent,
  GhostMentionInput,
  GhostMentionOption,
  GhostMenubar,
  GhostMenubarContent,
  GhostMenubarItem,
  GhostMenubarMenu,
  GhostMenubarTrigger,
  GhostPopover,
  GhostPopoverContent,
  GhostPopoverTrigger,
  GhostSelect,
  GhostSelectContent,
  GhostSelectOption,
  GhostSelectTrigger,
  GhostSubmenu,
  GhostSubmenuContent,
  GhostSubmenuTrigger,
  GhostTimePicker,
  GhostTimePickerContent,
  GhostTimePickerInput,
  GhostTooltip,
  GhostTooltipContent,
  GhostTooltipTrigger,
  GhostTreeSelect,
  GhostTreeSelectContent,
  GhostTreeSelectTrigger,
} from '@ghostvue/themes'

/*
 * Browser fixture for the distance and the edge of every popup
 * (tests/e2e/popup-position.spec.ts), and for the room it leaves at the edge of
 * the window (tests/e2e/popup-edge.spec.ts). The query shows one popup at a time:
 *
 * - `kind`: the component, by the name used below.
 * - `at`: `middle` (default), or `top` or `bottom` for a trigger so close to
 *   that window edge that the popup has to open on its other side, or `start`
 *   or `end` for one that touches that side edge.
 * - `offset`, `flip`, `shift`: passed to the content as JSON; its own default
 *   when absent.
 * - `anchor`, `popup`: a width in pixels, for the trigger and the content.
 * - `text`: the label of the only item, or the text of the popup.
 *
 * Without these widths the trigger is narrow and the popup wide, so its edge
 * shows.
 */
const query = new URLSearchParams(location.search)
const kind = query.get('kind') ?? 'popover'
const at = query.get('at') ?? 'middle'
const anchorWidth = query.get('anchor')
const popupWidth = query.get('popup')
const contentProps: Record<string, unknown> = {}
for (const name of ['offset', 'flip', 'shift']) {
  const value = query.get(name)
  if (value !== null) contentProps[name] = JSON.parse(value) as unknown
}
if (popupWidth !== null) {
  contentProps['style'] = {
    boxSizing: 'border-box',
    inlineSize: `${popupWidth}px`,
    maxInlineSize: 'none',
  }
}

const long = query.get('text') ?? 'A line that is much wider than the trigger'
const items = [{ value: 'long', label: long }]
</script>

<template>
  <div
    class="popup-position"
    :data-at="at"
    :style="
      anchorWidth === null
        ? undefined
        : { '--popup-position-anchor': `${anchorWidth}px` }
    "
  >
    <GhostSelect v-if="kind === 'select'">
      <GhostSelectTrigger data-anchor aria-label="Select">
        Pick
      </GhostSelectTrigger>
      <GhostSelectContent v-bind="contentProps">
        <GhostSelectOption value="long">{{ long }}</GhostSelectOption>
      </GhostSelectContent>
    </GhostSelect>

    <GhostCombobox v-else-if="kind === 'combobox'">
      <GhostComboboxInput data-anchor aria-label="Combobox" />
      <GhostComboboxContent v-bind="contentProps">
        <GhostComboboxOption value="long">{{ long }}</GhostComboboxOption>
      </GhostComboboxContent>
    </GhostCombobox>

    <GhostTreeSelect v-else-if="kind === 'tree-select'" :items="items">
      <GhostTreeSelectTrigger data-anchor aria-label="Tree select">
        Pick
      </GhostTreeSelectTrigger>
      <GhostTreeSelectContent v-bind="contentProps" />
    </GhostTreeSelect>

    <GhostDropdownMenu v-else-if="kind === 'dropdown-menu'">
      <GhostDropdownMenuTrigger :as="GhostButton" data-anchor>
        Menu
      </GhostDropdownMenuTrigger>
      <GhostDropdownMenuContent v-bind="contentProps">
        <GhostDropdownMenuItem>{{ long }}</GhostDropdownMenuItem>
      </GhostDropdownMenuContent>
    </GhostDropdownMenu>

    <!-- A menu at the trigger, whose submenu has no room beside it on a phone. -->
    <GhostDropdownMenu v-else-if="kind === 'submenu'">
      <GhostDropdownMenuTrigger :as="GhostButton" data-anchor>
        Menu
      </GhostDropdownMenuTrigger>
      <GhostDropdownMenuContent>
        <GhostSubmenu>
          <GhostSubmenuTrigger>More</GhostSubmenuTrigger>
          <GhostSubmenuContent>
            <GhostDropdownMenuItem>{{ long }}</GhostDropdownMenuItem>
          </GhostSubmenuContent>
        </GhostSubmenu>
      </GhostDropdownMenuContent>
    </GhostDropdownMenu>

    <!-- Opens at the pointer, so its trigger covers the window. -->
    <GhostContextMenu v-else-if="kind === 'context-menu'">
      <GhostContextMenuTrigger data-anchor class="popup-position-area">
        Area
      </GhostContextMenuTrigger>
      <GhostContextMenuContent v-bind="contentProps">
        <GhostContextMenuItem>{{ long }}</GhostContextMenuItem>
      </GhostContextMenuContent>
    </GhostContextMenu>

    <GhostMenubar v-else-if="kind === 'menubar'" aria-label="Bar">
      <GhostMenubarMenu value="file">
        <GhostMenubarTrigger data-anchor>File</GhostMenubarTrigger>
        <GhostMenubarContent v-bind="contentProps">
          <GhostMenubarItem>{{ long }}</GhostMenubarItem>
        </GhostMenubarContent>
      </GhostMenubarMenu>
    </GhostMenubar>

    <GhostDatePicker v-else-if="kind === 'date-picker'">
      <GhostDatePickerInput data-anchor aria-label="Date" />
      <GhostDatePickerTrigger data-opener />
      <GhostDatePickerContent v-bind="contentProps" />
    </GhostDatePicker>

    <GhostTimePicker v-else-if="kind === 'time-picker'">
      <GhostTimePickerInput data-anchor aria-label="Time" />
      <GhostTimePickerContent v-bind="contentProps" />
    </GhostTimePicker>

    <GhostColorPicker v-else-if="kind === 'color-picker'">
      <GhostColorPickerTrigger data-anchor aria-label="Color" />
      <GhostColorPickerContent v-bind="contentProps">
        <GhostColorPickerPanel />
      </GhostColorPickerContent>
    </GhostColorPicker>

    <GhostMention v-else-if="kind === 'mention'">
      <GhostMentionInput data-anchor aria-label="Comment" />
      <GhostMentionContent v-bind="contentProps">
        <!-- Too tall for the room below the first line of the field. -->
        <GhostMentionOption
          v-for="value in ['a', 'b', 'c']"
          :key="value"
          :value="value"
          :text-value="value"
        >
          {{ long }}
        </GhostMentionOption>
      </GhostMentionContent>
    </GhostMention>

    <GhostPopover v-else-if="kind === 'popover'">
      <GhostPopoverTrigger :as="GhostButton" data-anchor>
        Open
      </GhostPopoverTrigger>
      <GhostPopoverContent v-bind="contentProps">{{
        long
      }}</GhostPopoverContent>
    </GhostPopover>

    <GhostHoverCard v-else-if="kind === 'hover-card'">
      <GhostHoverCardTrigger as="a" href="#card" data-anchor>
        Card
      </GhostHoverCardTrigger>
      <GhostHoverCardContent v-bind="contentProps">
        <a href="#inside">{{ long }}</a>
      </GhostHoverCardContent>
    </GhostHoverCard>

    <GhostTooltip v-else-if="kind === 'tooltip'">
      <GhostTooltipTrigger :as="GhostButton" data-anchor
        >Tip</GhostTooltipTrigger
      >
      <GhostTooltipContent v-bind="contentProps">{{
        long
      }}</GhostTooltipContent>
    </GhostTooltip>

    <GhostBreadcrumb v-else-if="kind === 'breadcrumb'">
      <GhostBreadcrumbList>
        <GhostBreadcrumbItem>
          <GhostBreadcrumbEllipsis>
            <GhostBreadcrumbLink href="#level">{{ long }}</GhostBreadcrumbLink>
          </GhostBreadcrumbEllipsis>
        </GhostBreadcrumbItem>
      </GhostBreadcrumbList>
    </GhostBreadcrumb>

    <GhostCitation
      v-else-if="kind === 'citation'"
      :index="1"
      href="https://docs.example.com/exports"
      :title="long"
    />
  </div>
</template>

<style>
.popup-position {
  position: fixed;
  inset-inline-start: 45%;
  inset-block-start: 45%;
}

.popup-position[data-at='top'] {
  inset-block-start: 12px;
}

.popup-position[data-at='bottom'] {
  inset-block: auto 12px;
}

.popup-position[data-at='start'] {
  inset-inline-start: 0;
}

.popup-position[data-at='end'] {
  inset-inline: auto 0;
}

.popup-position-area {
  inset: 0;
  position: fixed;
}

.popup-position[style*='--popup-position-anchor'] [data-anchor] {
  box-sizing: border-box;
  inline-size: var(--popup-position-anchor);
}

/* A popup is never narrower than its trigger. */
.popup-position :is(input, textarea) {
  inline-size: 90px;
}
</style>
