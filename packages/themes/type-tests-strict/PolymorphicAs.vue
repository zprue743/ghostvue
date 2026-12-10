<script setup lang="ts">
// Group 2: props for a component `as` target. GhostLink, GhostBreadcrumbLink
// and the overlay, menu and disclosure triggers take the target as a type
// parameter, so the target's props are checked (RouterLink requires `to`,
// GhostButton's `size` is a union) and an element target keeps its own
// attributes.
import { defineComponent, h } from 'vue'
import { RouterLink } from 'vue-router'
import {
  GhostAccordion as GhostHeadlessAccordion,
  GhostAccordionItem as GhostHeadlessAccordionItem,
  GhostAccordionTrigger as GhostHeadlessAccordionTrigger,
  GhostBreadcrumb as GhostHeadlessBreadcrumb,
  GhostBreadcrumbLink as GhostHeadlessBreadcrumbLink,
  GhostContextMenu as GhostHeadlessContextMenu,
  GhostContextMenuTrigger as GhostHeadlessContextMenuTrigger,
  GhostDialog as GhostHeadlessDialog,
  GhostDialogTrigger as GhostHeadlessDialogTrigger,
  GhostDropdownMenu as GhostHeadlessDropdownMenu,
  GhostDropdownMenuTrigger as GhostHeadlessDropdownMenuTrigger,
  GhostLink as GhostHeadlessLink,
} from '@ghostvue/vue'

import {
  GhostAccordion,
  GhostAccordionItem,
  GhostAccordionTrigger,
  GhostBreadcrumb,
  GhostBreadcrumbLink,
  GhostButton,
  GhostCollapsible,
  GhostCollapsibleTrigger,
  GhostContextMenu,
  GhostContextMenuTrigger,
  GhostDialog,
  GhostDialogTrigger,
  GhostDrawer,
  GhostDrawerTrigger,
  GhostDropdownMenu,
  GhostDropdownMenuTrigger,
  GhostHoverCard,
  GhostHoverCardTrigger,
  GhostLink,
  GhostMenubar,
  GhostMenubarMenu,
  GhostMenubarTrigger,
  GhostPopover,
  GhostPopoverTrigger,
  GhostTooltip,
  GhostTooltipTrigger,
} from '../src/components'

function onClick(event: MouseEvent): void {
  void event
}

/** A component target whose own prop is named `href`. */
const HrefLink = defineComponent({
  props: { href: { type: String, required: true } },
  setup(props, { slots }) {
    return () => h('a', { href: props.href }, slots['default']?.())
  },
})
</script>

<template>
  <!-- Headless GhostLink -->
  <GhostHeadlessLink :as="GhostButton" variant="soft" tone="neutral">
    Open settings
  </GhostHeadlessLink>
  <GhostHeadlessLink
    :as="RouterLink"
    to="/settings"
    replace
    aria-label="Settings"
    @click="onClick"
  >
    Settings
  </GhostHeadlessLink>
  <GhostHeadlessLink :as="RouterLink" :to="{ name: 'settings' }" disabled>
    Settings
  </GhostHeadlessLink>
  <GhostHeadlessLink as="a" href="/docs" target="_blank"
    >Docs</GhostHeadlessLink
  >
  <!-- @vue-expect-error RouterLink requires `to`. -->
  <GhostHeadlessLink :as="RouterLink">Settings</GhostHeadlessLink>
  <!-- @vue-expect-error `to` must be a route location. -->
  <GhostHeadlessLink :as="RouterLink" :to="42">Settings</GhostHeadlessLink>

  <!--
    GhostLink keeps `href` for a native anchor only, so a component target
    never receives it: the type does not offer it to the target.
  -->
  <!-- @vue-expect-error `href` is not forwarded to a component target. -->
  <GhostHeadlessLink :as="HrefLink" href="/settings"
    >Settings</GhostHeadlessLink
  >
  <!-- @vue-expect-error `href` is not forwarded to a component target. -->
  <GhostHeadlessLink :as="RouterLink" to="/settings" href="/settings">
    Settings
  </GhostHeadlessLink>

  <!-- Themed GhostLink -->
  <GhostLink :as="RouterLink" to="/settings" appearance="button" tone="neutral">
    Settings
  </GhostLink>
  <GhostLink as="a" href="/docs" variant="subtle">Docs</GhostLink>
  <!-- @vue-expect-error RouterLink requires `to`. -->
  <GhostLink :as="RouterLink">Settings</GhostLink>
  <!-- @vue-expect-error `to` must be a route location. -->
  <GhostLink :as="RouterLink" :to="42">Settings</GhostLink>

  <!-- @vue-expect-error `href` is not forwarded to a component target. -->
  <GhostLink :as="HrefLink" href="/settings">Settings</GhostLink>

  <!-- Headless GhostBreadcrumbLink -->
  <GhostHeadlessBreadcrumb>
    <GhostHeadlessBreadcrumbLink :as="RouterLink" to="/docs">
      Docs
    </GhostHeadlessBreadcrumbLink>
    <GhostHeadlessBreadcrumbLink href="/docs" rel="up"
      >Docs</GhostHeadlessBreadcrumbLink
    >
    <!-- GhostBreadcrumbLink forwards every attribute, `href` included. -->
    <GhostHeadlessBreadcrumbLink :as="HrefLink" href="/docs">
      Docs
    </GhostHeadlessBreadcrumbLink>
    <GhostHeadlessBreadcrumbLink as="button" type="button" @click="onClick">
      Docs
    </GhostHeadlessBreadcrumbLink>
    <!-- @vue-expect-error RouterLink requires `to`. -->
    <GhostHeadlessBreadcrumbLink :as="RouterLink"
      >Docs</GhostHeadlessBreadcrumbLink
    >
    <!-- @vue-expect-error `to` must be a route location. -->
    <GhostHeadlessBreadcrumbLink :as="RouterLink" :to="42">
      Docs
    </GhostHeadlessBreadcrumbLink>
  </GhostHeadlessBreadcrumb>

  <!-- Themed GhostBreadcrumbLink -->
  <GhostBreadcrumb>
    <GhostBreadcrumbLink :as="RouterLink" to="/docs">Docs</GhostBreadcrumbLink>
    <GhostBreadcrumbLink href="/docs">Docs</GhostBreadcrumbLink>
    <GhostBreadcrumbLink :as="HrefLink" href="/docs">Docs</GhostBreadcrumbLink>
    <!-- @vue-expect-error RouterLink requires `to`. -->
    <GhostBreadcrumbLink :as="RouterLink">Docs</GhostBreadcrumbLink>
    <!-- @vue-expect-error `to` must be a route location. -->
    <GhostBreadcrumbLink :as="RouterLink" :to="42">Docs</GhostBreadcrumbLink>
  </GhostBreadcrumb>
  <!--
    Triggers. Overlay triggers (dialog, drawer, popover, tooltip, hover card),
    menu triggers (dropdown menu, context menu, menubar) and disclosure
    triggers (collapsible, accordion) type a component target's props, so a
    trigger composed onto a themed button checks `variant` and `size`.
  -->

  <!-- Headless overlay trigger -->
  <GhostHeadlessDialog>
    <GhostHeadlessDialogTrigger :as="GhostButton" variant="soft" size="sm">
      Open
    </GhostHeadlessDialogTrigger>
    <GhostHeadlessDialogTrigger type="submit" form="settings" @click="onClick">
      Open
    </GhostHeadlessDialogTrigger>
    <GhostHeadlessDialogTrigger as="a" href="#settings"
      >Open</GhostHeadlessDialogTrigger
    >
    <!-- @vue-expect-error `size` must be a GhostButton size. -->
    <GhostHeadlessDialogTrigger :as="GhostButton" size="xl">
      Open
    </GhostHeadlessDialogTrigger>
    <!-- @vue-expect-error RouterLink requires `to`. -->
    <GhostHeadlessDialogTrigger :as="RouterLink"
      >Open</GhostHeadlessDialogTrigger
    >
  </GhostHeadlessDialog>

  <!-- Themed overlay triggers -->
  <GhostDialog>
    <GhostDialogTrigger :as="GhostButton" variant="soft" size="sm" disabled>
      Open
    </GhostDialogTrigger>
    <GhostDialogTrigger :as="RouterLink" to="/settings"
      >Open</GhostDialogTrigger
    >
    <GhostDialogTrigger type="submit" @click="onClick">Open</GhostDialogTrigger>
    <!-- @vue-expect-error `variant` must be a GhostButton variant. -->
    <GhostDialogTrigger :as="GhostButton" variant="loud"
      >Open</GhostDialogTrigger
    >
    <!-- @vue-expect-error RouterLink requires `to`. -->
    <GhostDialogTrigger :as="RouterLink">Open</GhostDialogTrigger>
    <!-- @vue-expect-error `href` belongs to an anchor, not the default button. -->
    <GhostDialogTrigger href="/settings">Open</GhostDialogTrigger>
  </GhostDialog>
  <GhostDrawer>
    <GhostDrawerTrigger :as="GhostButton" variant="ghost" size="lg">
      Open
    </GhostDrawerTrigger>
    <!-- @vue-expect-error `size` must be a GhostButton size. -->
    <GhostDrawerTrigger :as="GhostButton" size="xl">Open</GhostDrawerTrigger>
  </GhostDrawer>
  <GhostPopover>
    <GhostPopoverTrigger :as="GhostButton" variant="outline" size="sm">
      Open
    </GhostPopoverTrigger>
    <GhostPopoverTrigger as="a" href="#details">Open</GhostPopoverTrigger>
    <!-- @vue-expect-error `size` must be a GhostButton size. -->
    <GhostPopoverTrigger :as="GhostButton" size="xl">Open</GhostPopoverTrigger>
  </GhostPopover>
  <GhostTooltip>
    <GhostTooltipTrigger :as="GhostButton" variant="ghost" icon-only>
      i
    </GhostTooltipTrigger>
    <!-- @vue-expect-error `size` must be a GhostButton size. -->
    <GhostTooltipTrigger :as="GhostButton" size="xl">i</GhostTooltipTrigger>
  </GhostTooltip>
  <GhostHoverCard>
    <GhostHoverCardTrigger :as="RouterLink" to="/people/1">
      Profile
    </GhostHoverCardTrigger>
    <GhostHoverCardTrigger :as="GhostButton" variant="soft" size="sm">
      Profile
    </GhostHoverCardTrigger>
    <!-- @vue-expect-error RouterLink requires `to`. -->
    <GhostHoverCardTrigger :as="RouterLink">Profile</GhostHoverCardTrigger>
  </GhostHoverCard>

  <!-- Headless menu triggers -->
  <GhostHeadlessDropdownMenu>
    <GhostHeadlessDropdownMenuTrigger
      :as="GhostButton"
      variant="soft"
      size="sm"
    >
      Actions
    </GhostHeadlessDropdownMenuTrigger>
    <!-- @vue-expect-error `size` must be a GhostButton size. -->
    <GhostHeadlessDropdownMenuTrigger :as="GhostButton" size="xl">
      Actions
    </GhostHeadlessDropdownMenuTrigger>
  </GhostHeadlessDropdownMenu>
  <GhostHeadlessContextMenu>
    <GhostHeadlessContextMenuTrigger :long-press-delay="300" title="Canvas">
      Canvas
    </GhostHeadlessContextMenuTrigger>
    <GhostHeadlessContextMenuTrigger :as="GhostButton" variant="ghost">
      Canvas
    </GhostHeadlessContextMenuTrigger>
  </GhostHeadlessContextMenu>

  <!-- Themed menu triggers -->
  <GhostDropdownMenu>
    <GhostDropdownMenuTrigger :as="GhostButton" variant="soft" size="sm">
      Actions
    </GhostDropdownMenuTrigger>
    <!-- @vue-expect-error `variant` must be a GhostButton variant. -->
    <GhostDropdownMenuTrigger :as="GhostButton" variant="loud">
      Actions
    </GhostDropdownMenuTrigger>
  </GhostDropdownMenu>
  <GhostContextMenu>
    <GhostContextMenuTrigger
      :as="GhostButton"
      variant="outline"
      size="sm"
      :long-press-delay="300"
      focus-target="self"
    >
      Canvas
    </GhostContextMenuTrigger>
    <GhostContextMenuTrigger :long-press-delay="300" title="Canvas">
      Canvas
    </GhostContextMenuTrigger>
    <!-- @vue-expect-error `size` must be a GhostButton size. -->
    <GhostContextMenuTrigger :as="GhostButton" size="xl"
      >Canvas</GhostContextMenuTrigger
    >
  </GhostContextMenu>
  <GhostMenubar>
    <GhostMenubarMenu>
      <GhostMenubarTrigger :as="GhostButton" variant="ghost" size="sm">
        File
      </GhostMenubarTrigger>
      <!-- @vue-expect-error `size` must be a GhostButton size. -->
      <GhostMenubarTrigger :as="GhostButton" size="xl"
        >File</GhostMenubarTrigger
      >
    </GhostMenubarMenu>
  </GhostMenubar>

  <!-- Headless disclosure trigger -->
  <GhostHeadlessAccordion type="single">
    <GhostHeadlessAccordionItem value="billing">
      <GhostHeadlessAccordionTrigger :as="GhostButton" variant="ghost" block>
        Billing
      </GhostHeadlessAccordionTrigger>
      <!-- @vue-expect-error `size` must be a GhostButton size. -->
      <GhostHeadlessAccordionTrigger :as="GhostButton" size="xl">
        Billing
      </GhostHeadlessAccordionTrigger>
    </GhostHeadlessAccordionItem>
  </GhostHeadlessAccordion>

  <!-- Themed disclosure triggers -->
  <GhostCollapsible>
    <GhostCollapsibleTrigger :as="GhostButton" variant="soft" size="sm">
      Details
    </GhostCollapsibleTrigger>
    <!-- @vue-expect-error `size` must be a GhostButton size. -->
    <GhostCollapsibleTrigger :as="GhostButton" size="xl">
      Details
    </GhostCollapsibleTrigger>
  </GhostCollapsible>
  <GhostAccordion type="single">
    <GhostAccordionItem value="billing">
      <GhostAccordionTrigger :as="GhostButton" variant="ghost" size="sm">
        Billing
      </GhostAccordionTrigger>
      <GhostAccordionTrigger type="button" @click="onClick"
        >Billing</GhostAccordionTrigger
      >
      <!-- @vue-expect-error `size` must be a GhostButton size. -->
      <GhostAccordionTrigger :as="GhostButton" size="xl"
        >Billing</GhostAccordionTrigger
      >
    </GhostAccordionItem>
  </GhostAccordion>
</template>
