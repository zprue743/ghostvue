<script setup lang="ts">
// The unstyled items, options, field triggers and other interactive parts whose
// attributes follow their `as` target, next to the links, overlay triggers and
// close parts in PolymorphicAs.vue. Every part has a valid target, an element
// target and the usage that must fail. The parts stand alone because only
// their types are checked. `tests/integration/polymorphic-as.test.ts` fails
// when a part with an `as` prop is missing here.
import { RouterLink } from 'vue-router'
import {
  GhostCalendarNextButton,
  GhostCalendarPrevButton,
  GhostCard,
  GhostColorPickerTrigger,
  GhostComboboxInput,
  GhostComboboxOption,
  GhostComboboxTrigger,
  GhostCommandPaletteInput,
  GhostCommandPaletteItem,
  GhostCommandPaletteTrigger,
  GhostContextMenuCheckboxItem,
  GhostContextMenuItem,
  GhostContextMenuRadioItem,
  GhostDropdownMenuCheckboxItem,
  GhostDropdownMenuItem,
  GhostDropdownMenuRadioItem,
  GhostListboxOption,
  GhostMentionInput,
  GhostMenubarCheckboxItem,
  GhostMenubarItem,
  GhostMenubarRadioItem,
  GhostNavigationShellContent,
  GhostNavigationShellTrigger,
  GhostScrollSpyLink,
  GhostSegmentedControlItem,
  GhostSelectOption,
  GhostSelectTrigger,
  GhostTabsTrigger,
  GhostToggleGroupItem,
  GhostTreeSelectTrigger,
  GhostTreeTrigger,
} from '@ghostvue/vue'

import {
  GhostButton,
  GhostCard as GhostThemedCard,
  GhostInput,
} from '../src/components'

function onClick(event: MouseEvent): void {
  void event
}
</script>

<template>
  <!-- Menu items -->
  <GhostDropdownMenuItem :as="RouterLink" to="/a" replace
    >Label</GhostDropdownMenuItem
  >
  <!-- @vue-expect-error RouterLink requires `to`. -->
  <GhostDropdownMenuItem :as="RouterLink">Label</GhostDropdownMenuItem>
  <!-- @vue-expect-error `to` must be a route location. -->
  <GhostDropdownMenuItem :as="RouterLink" :to="42">Label</GhostDropdownMenuItem>
  <GhostDropdownMenuItem as="a" href="/a" @click="onClick"
    >Label</GhostDropdownMenuItem
  >
  <!-- @vue-expect-error The default element is not an anchor. -->
  <GhostDropdownMenuItem href="/a">Label</GhostDropdownMenuItem>

  <GhostContextMenuItem :as="RouterLink" to="/a" replace
    >Label</GhostContextMenuItem
  >
  <!-- @vue-expect-error RouterLink requires `to`. -->
  <GhostContextMenuItem :as="RouterLink">Label</GhostContextMenuItem>
  <!-- @vue-expect-error `to` must be a route location. -->
  <GhostContextMenuItem :as="RouterLink" :to="42">Label</GhostContextMenuItem>
  <GhostContextMenuItem as="a" href="/a" @click="onClick"
    >Label</GhostContextMenuItem
  >
  <!-- @vue-expect-error The default element is not an anchor. -->
  <GhostContextMenuItem href="/a">Label</GhostContextMenuItem>

  <GhostMenubarItem :as="RouterLink" to="/a" replace>Label</GhostMenubarItem>
  <!-- @vue-expect-error RouterLink requires `to`. -->
  <GhostMenubarItem :as="RouterLink">Label</GhostMenubarItem>
  <!-- @vue-expect-error `to` must be a route location. -->
  <GhostMenubarItem :as="RouterLink" :to="42">Label</GhostMenubarItem>
  <GhostMenubarItem as="a" href="/a" @click="onClick">Label</GhostMenubarItem>
  <!-- @vue-expect-error The default element is not an anchor. -->
  <GhostMenubarItem href="/a">Label</GhostMenubarItem>

  <GhostDropdownMenuCheckboxItem :as="RouterLink" to="/a" replace
    >Label</GhostDropdownMenuCheckboxItem
  >
  <!-- @vue-expect-error RouterLink requires `to`. -->
  <GhostDropdownMenuCheckboxItem :as="RouterLink"
    >Label</GhostDropdownMenuCheckboxItem
  >
  <!-- @vue-expect-error `to` must be a route location. -->
  <GhostDropdownMenuCheckboxItem :as="RouterLink" :to="42"
    >Label</GhostDropdownMenuCheckboxItem
  >
  <GhostDropdownMenuCheckboxItem as="a" href="/a" @click="onClick"
    >Label</GhostDropdownMenuCheckboxItem
  >
  <!-- @vue-expect-error The default element is not an anchor. -->
  <GhostDropdownMenuCheckboxItem href="/a">Label</GhostDropdownMenuCheckboxItem>

  <GhostContextMenuCheckboxItem :as="RouterLink" to="/a" replace
    >Label</GhostContextMenuCheckboxItem
  >
  <!-- @vue-expect-error RouterLink requires `to`. -->
  <GhostContextMenuCheckboxItem :as="RouterLink"
    >Label</GhostContextMenuCheckboxItem
  >
  <!-- @vue-expect-error `to` must be a route location. -->
  <GhostContextMenuCheckboxItem :as="RouterLink" :to="42"
    >Label</GhostContextMenuCheckboxItem
  >
  <GhostContextMenuCheckboxItem as="a" href="/a" @click="onClick"
    >Label</GhostContextMenuCheckboxItem
  >
  <!-- @vue-expect-error The default element is not an anchor. -->
  <GhostContextMenuCheckboxItem href="/a">Label</GhostContextMenuCheckboxItem>

  <GhostMenubarCheckboxItem :as="RouterLink" to="/a" replace
    >Label</GhostMenubarCheckboxItem
  >
  <!-- @vue-expect-error RouterLink requires `to`. -->
  <GhostMenubarCheckboxItem :as="RouterLink">Label</GhostMenubarCheckboxItem>
  <!-- @vue-expect-error `to` must be a route location. -->
  <GhostMenubarCheckboxItem :as="RouterLink" :to="42"
    >Label</GhostMenubarCheckboxItem
  >
  <GhostMenubarCheckboxItem as="a" href="/a" @click="onClick"
    >Label</GhostMenubarCheckboxItem
  >
  <!-- @vue-expect-error The default element is not an anchor. -->
  <GhostMenubarCheckboxItem href="/a">Label</GhostMenubarCheckboxItem>

  <GhostDropdownMenuRadioItem value="a" :as="RouterLink" to="/a" replace
    >Label</GhostDropdownMenuRadioItem
  >
  <!-- @vue-expect-error RouterLink requires `to`. -->
  <GhostDropdownMenuRadioItem value="a" :as="RouterLink"
    >Label</GhostDropdownMenuRadioItem
  >
  <!-- @vue-expect-error `to` must be a route location. -->
  <GhostDropdownMenuRadioItem value="a" :as="RouterLink" :to="42"
    >Label</GhostDropdownMenuRadioItem
  >
  <GhostDropdownMenuRadioItem value="a" as="a" href="/a" @click="onClick"
    >Label</GhostDropdownMenuRadioItem
  >
  <!-- @vue-expect-error The default element is not an anchor. -->
  <GhostDropdownMenuRadioItem value="a" href="/a"
    >Label</GhostDropdownMenuRadioItem
  >

  <GhostContextMenuRadioItem value="a" :as="RouterLink" to="/a" replace
    >Label</GhostContextMenuRadioItem
  >
  <!-- @vue-expect-error RouterLink requires `to`. -->
  <GhostContextMenuRadioItem value="a" :as="RouterLink"
    >Label</GhostContextMenuRadioItem
  >
  <!-- @vue-expect-error `to` must be a route location. -->
  <GhostContextMenuRadioItem value="a" :as="RouterLink" :to="42"
    >Label</GhostContextMenuRadioItem
  >
  <GhostContextMenuRadioItem value="a" as="a" href="/a" @click="onClick"
    >Label</GhostContextMenuRadioItem
  >
  <!-- @vue-expect-error The default element is not an anchor. -->
  <GhostContextMenuRadioItem value="a" href="/a"
    >Label</GhostContextMenuRadioItem
  >

  <GhostMenubarRadioItem value="a" :as="RouterLink" to="/a" replace
    >Label</GhostMenubarRadioItem
  >
  <!-- @vue-expect-error RouterLink requires `to`. -->
  <GhostMenubarRadioItem value="a" :as="RouterLink"
    >Label</GhostMenubarRadioItem
  >
  <!-- @vue-expect-error `to` must be a route location. -->
  <GhostMenubarRadioItem value="a" :as="RouterLink" :to="42"
    >Label</GhostMenubarRadioItem
  >
  <GhostMenubarRadioItem value="a" as="a" href="/a" @click="onClick"
    >Label</GhostMenubarRadioItem
  >
  <!-- @vue-expect-error The default element is not an anchor. -->
  <GhostMenubarRadioItem value="a" href="/a">Label</GhostMenubarRadioItem>

  <!-- Tabs, toggles and segments -->
  <GhostTabsTrigger value="a" :as="RouterLink" to="/a" replace
    >Label</GhostTabsTrigger
  >
  <!-- @vue-expect-error RouterLink requires `to`. -->
  <GhostTabsTrigger value="a" :as="RouterLink">Label</GhostTabsTrigger>
  <!-- @vue-expect-error `to` must be a route location. -->
  <GhostTabsTrigger value="a" :as="RouterLink" :to="42">Label</GhostTabsTrigger>
  <GhostTabsTrigger value="a" as="a" href="/a" @click="onClick"
    >Label</GhostTabsTrigger
  >
  <!-- @vue-expect-error The default element is not an anchor. -->
  <GhostTabsTrigger value="a" href="/a">Label</GhostTabsTrigger>

  <GhostToggleGroupItem value="a" :as="RouterLink" to="/a" replace
    >Label</GhostToggleGroupItem
  >
  <!-- @vue-expect-error RouterLink requires `to`. -->
  <GhostToggleGroupItem value="a" :as="RouterLink">Label</GhostToggleGroupItem>
  <!-- @vue-expect-error `to` must be a route location. -->
  <GhostToggleGroupItem value="a" :as="RouterLink" :to="42"
    >Label</GhostToggleGroupItem
  >
  <GhostToggleGroupItem value="a" as="a" href="/a" @click="onClick"
    >Label</GhostToggleGroupItem
  >
  <!-- @vue-expect-error The default element is not an anchor. -->
  <GhostToggleGroupItem value="a" href="/a">Label</GhostToggleGroupItem>

  <GhostSegmentedControlItem value="a" :as="RouterLink" to="/a" replace
    >Label</GhostSegmentedControlItem
  >
  <!-- @vue-expect-error RouterLink requires `to`. -->
  <GhostSegmentedControlItem value="a" :as="RouterLink"
    >Label</GhostSegmentedControlItem
  >
  <!-- @vue-expect-error `to` must be a route location. -->
  <GhostSegmentedControlItem value="a" :as="RouterLink" :to="42"
    >Label</GhostSegmentedControlItem
  >
  <GhostSegmentedControlItem value="a" as="a" href="/a" @click="onClick"
    >Label</GhostSegmentedControlItem
  >
  <!-- @vue-expect-error The default element is not an anchor. -->
  <GhostSegmentedControlItem value="a" href="/a"
    >Label</GhostSegmentedControlItem
  >

  <!-- Field triggers -->
  <GhostSelectTrigger :as="GhostButton" variant="soft" size="sm"
    >Label</GhostSelectTrigger
  >
  <!-- @vue-expect-error `variant` must be a GhostButton variant. -->
  <GhostSelectTrigger :as="GhostButton" variant="loud"
    >Label</GhostSelectTrigger
  >
  <GhostSelectTrigger as="a" href="/a" @click="onClick"
    >Label</GhostSelectTrigger
  >
  <!-- @vue-expect-error The default element is not an anchor. -->
  <GhostSelectTrigger href="/a">Label</GhostSelectTrigger>

  <GhostComboboxTrigger :as="GhostButton" variant="soft" size="sm"
    >Label</GhostComboboxTrigger
  >
  <!-- @vue-expect-error `variant` must be a GhostButton variant. -->
  <GhostComboboxTrigger :as="GhostButton" variant="loud"
    >Label</GhostComboboxTrigger
  >
  <GhostComboboxTrigger as="a" href="/a" @click="onClick"
    >Label</GhostComboboxTrigger
  >
  <!-- @vue-expect-error The default element is not an anchor. -->
  <GhostComboboxTrigger href="/a">Label</GhostComboboxTrigger>

  <GhostTreeSelectTrigger :as="GhostButton" variant="soft" size="sm"
    >Label</GhostTreeSelectTrigger
  >
  <!-- @vue-expect-error `variant` must be a GhostButton variant. -->
  <GhostTreeSelectTrigger :as="GhostButton" variant="loud"
    >Label</GhostTreeSelectTrigger
  >
  <GhostTreeSelectTrigger as="a" href="/a" @click="onClick"
    >Label</GhostTreeSelectTrigger
  >
  <!-- @vue-expect-error The default element is not an anchor. -->
  <GhostTreeSelectTrigger href="/a">Label</GhostTreeSelectTrigger>

  <GhostColorPickerTrigger :as="GhostButton" variant="soft" size="sm"
    >Label</GhostColorPickerTrigger
  >
  <!-- @vue-expect-error `variant` must be a GhostButton variant. -->
  <GhostColorPickerTrigger :as="GhostButton" variant="loud"
    >Label</GhostColorPickerTrigger
  >
  <GhostColorPickerTrigger as="a" href="/a" @click="onClick"
    >Label</GhostColorPickerTrigger
  >
  <!-- @vue-expect-error The default element is not an anchor. -->
  <GhostColorPickerTrigger href="/a">Label</GhostColorPickerTrigger>

  <GhostCommandPaletteTrigger :as="GhostButton" variant="soft" size="sm"
    >Label</GhostCommandPaletteTrigger
  >
  <!-- @vue-expect-error `variant` must be a GhostButton variant. -->
  <GhostCommandPaletteTrigger :as="GhostButton" variant="loud"
    >Label</GhostCommandPaletteTrigger
  >
  <GhostCommandPaletteTrigger as="a" href="/a" @click="onClick"
    >Label</GhostCommandPaletteTrigger
  >
  <!-- @vue-expect-error The default element is not an anchor. -->
  <GhostCommandPaletteTrigger href="/a">Label</GhostCommandPaletteTrigger>

  <!-- Calendar navigation -->
  <GhostCalendarPrevButton :as="GhostButton" variant="soft" size="sm"
    >Label</GhostCalendarPrevButton
  >
  <!-- @vue-expect-error `variant` must be a GhostButton variant. -->
  <GhostCalendarPrevButton :as="GhostButton" variant="loud"
    >Label</GhostCalendarPrevButton
  >
  <GhostCalendarPrevButton as="a" href="/a" @click="onClick"
    >Label</GhostCalendarPrevButton
  >
  <!-- @vue-expect-error The default element is not an anchor. -->
  <GhostCalendarPrevButton href="/a">Label</GhostCalendarPrevButton>

  <GhostCalendarNextButton :as="GhostButton" variant="soft" size="sm"
    >Label</GhostCalendarNextButton
  >
  <!-- @vue-expect-error `variant` must be a GhostButton variant. -->
  <GhostCalendarNextButton :as="GhostButton" variant="loud"
    >Label</GhostCalendarNextButton
  >
  <GhostCalendarNextButton as="a" href="/a" @click="onClick"
    >Label</GhostCalendarNextButton
  >
  <!-- @vue-expect-error The default element is not an anchor. -->
  <GhostCalendarNextButton href="/a">Label</GhostCalendarNextButton>

  <!-- Text fields -->
  <GhostComboboxInput :as="GhostInput" size="sm" />
  <!-- @vue-expect-error `size` must be a GhostInput size. -->
  <GhostComboboxInput :as="GhostInput" size="xl" />
  <GhostComboboxInput as="textarea" :rows="2" />
  <!-- @vue-expect-error An input has no `rows`. -->
  <GhostComboboxInput :rows="2" />

  <GhostCommandPaletteInput :as="GhostInput" size="sm" />
  <!-- @vue-expect-error `size` must be a GhostInput size. -->
  <GhostCommandPaletteInput :as="GhostInput" size="xl" />
  <GhostCommandPaletteInput as="textarea" :rows="2" />
  <!-- @vue-expect-error An input has no `rows`. -->
  <GhostCommandPaletteInput :rows="2" />

  <GhostMentionInput :rows="2" />
  <GhostMentionInput :as="GhostInput" size="sm" />
  <!-- @vue-expect-error `size` must be a GhostInput size. -->
  <GhostMentionInput :as="GhostInput" size="xl" />
  <!-- @vue-expect-error The field is a component, not a tag. -->
  <GhostMentionInput as="textarea" />

  <!-- Options -->
  <GhostSelectOption value="a" :as="RouterLink" to="/a" replace
    >Label</GhostSelectOption
  >
  <!-- @vue-expect-error RouterLink requires `to`. -->
  <GhostSelectOption value="a" :as="RouterLink">Label</GhostSelectOption>
  <!-- @vue-expect-error `to` must be a route location. -->
  <GhostSelectOption value="a" :as="RouterLink" :to="42"
    >Label</GhostSelectOption
  >
  <GhostSelectOption value="a" as="a" href="/a" @click="onClick"
    >Label</GhostSelectOption
  >
  <!-- @vue-expect-error The default element is not an anchor. -->
  <GhostSelectOption value="a" href="/a">Label</GhostSelectOption>

  <GhostComboboxOption value="a" :as="RouterLink" to="/a" replace
    >Label</GhostComboboxOption
  >
  <!-- @vue-expect-error RouterLink requires `to`. -->
  <GhostComboboxOption value="a" :as="RouterLink">Label</GhostComboboxOption>
  <!-- @vue-expect-error `to` must be a route location. -->
  <GhostComboboxOption value="a" :as="RouterLink" :to="42"
    >Label</GhostComboboxOption
  >
  <GhostComboboxOption value="a" as="a" href="/a" @click="onClick"
    >Label</GhostComboboxOption
  >
  <!-- @vue-expect-error The default element is not an anchor. -->
  <GhostComboboxOption value="a" href="/a">Label</GhostComboboxOption>

  <GhostCommandPaletteItem id="a" :as="RouterLink" to="/a" replace
    >Label</GhostCommandPaletteItem
  >
  <!-- @vue-expect-error RouterLink requires `to`. -->
  <GhostCommandPaletteItem id="a" :as="RouterLink"
    >Label</GhostCommandPaletteItem
  >
  <!-- @vue-expect-error `to` must be a route location. -->
  <GhostCommandPaletteItem id="a" :as="RouterLink" :to="42"
    >Label</GhostCommandPaletteItem
  >
  <GhostCommandPaletteItem id="a" as="a" href="/a" @click="onClick"
    >Label</GhostCommandPaletteItem
  >
  <!-- @vue-expect-error The default element is not an anchor. -->
  <GhostCommandPaletteItem id="a" href="/a">Label</GhostCommandPaletteItem>

  <GhostListboxOption value="a" as="li" @click="onClick"
    >Label</GhostListboxOption
  >
  <!-- @vue-expect-error A list item has no `href`. -->
  <GhostListboxOption value="a" as="li" href="/a">Label</GhostListboxOption>
  <!-- @vue-expect-error The option takes a tag, not a component. -->
  <GhostListboxOption value="a" :as="RouterLink">Label</GhostListboxOption>

  <!-- Navigation -->
  <GhostTreeTrigger :as="RouterLink" to="/a" replace>Label</GhostTreeTrigger>
  <!-- @vue-expect-error RouterLink requires `to`. -->
  <GhostTreeTrigger :as="RouterLink">Label</GhostTreeTrigger>
  <!-- @vue-expect-error `to` must be a route location. -->
  <GhostTreeTrigger :as="RouterLink" :to="42">Label</GhostTreeTrigger>
  <GhostTreeTrigger as="a" href="/a" @click="onClick">Label</GhostTreeTrigger>
  <!-- @vue-expect-error The default element is not an anchor. -->
  <GhostTreeTrigger href="/a">Label</GhostTreeTrigger>

  <GhostScrollSpyLink target="a" :as="RouterLink" to="/a"
    >Label</GhostScrollSpyLink
  >
  <!-- @vue-expect-error RouterLink requires `to`. -->
  <GhostScrollSpyLink target="a" :as="RouterLink">Label</GhostScrollSpyLink>
  <GhostScrollSpyLink target="a" as="a" href="#a" rel="up"
    >Label</GhostScrollSpyLink
  >
  <!-- @vue-expect-error An anchor belongs to no form. -->
  <GhostScrollSpyLink target="a" type="submit" form="a"
    >Label</GhostScrollSpyLink
  >

  <GhostNavigationShellTrigger :as="GhostButton" variant="soft" size="sm"
    >Label</GhostNavigationShellTrigger
  >
  <!-- @vue-expect-error `variant` must be a GhostButton variant. -->
  <GhostNavigationShellTrigger :as="GhostButton" variant="loud"
    >Label</GhostNavigationShellTrigger
  >
  <GhostNavigationShellTrigger as="a" href="/a" @click="onClick"
    >Label</GhostNavigationShellTrigger
  >
  <!-- @vue-expect-error The default element is not an anchor. -->
  <GhostNavigationShellTrigger href="/a">Label</GhostNavigationShellTrigger>

  <GhostNavigationShellContent :as="GhostThemedCard" interactive="spotlight"
    >Label</GhostNavigationShellContent
  >
  <!-- @vue-expect-error `interactive` must be a GhostCard effect. -->
  <GhostNavigationShellContent :as="GhostThemedCard" interactive="glow"
    >Label</GhostNavigationShellContent
  >
  <GhostNavigationShellContent as="form" action="/a"
    >Label</GhostNavigationShellContent
  >
  <!-- @vue-expect-error A division has no `action`. -->
  <GhostNavigationShellContent action="/a">Label</GhostNavigationShellContent>

  <!-- Whole-card actions -->
  <GhostCard as="a" href="/a" target="_blank">Label</GhostCard>
  <GhostCard as="button" type="submit" @click="onClick">Label</GhostCard>
  <!-- @vue-expect-error An article has no `href`. -->
  <GhostCard href="/a">Label</GhostCard>
  <!-- @vue-expect-error A button has no `href`. -->
  <GhostCard as="button" href="/a">Label</GhostCard>
  <!-- @vue-expect-error The card takes a tag, not a component. -->
  <GhostCard :as="RouterLink" to="/a">Label</GhostCard>
</template>
