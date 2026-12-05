<script setup lang="ts">
// Group 2: props for a component `as` target. GhostLink and
// GhostBreadcrumbLink take the target as a type parameter, so the target's
// props are checked (RouterLink requires `to`) and an element target keeps
// its own attributes.
import { defineComponent, h } from 'vue'
import { RouterLink } from 'vue-router'
import {
  GhostBreadcrumb as GhostHeadlessBreadcrumb,
  GhostBreadcrumbLink as GhostHeadlessBreadcrumbLink,
  GhostLink as GhostHeadlessLink,
} from '@ghostvue/vue'

import {
  GhostBreadcrumb,
  GhostBreadcrumbLink,
  GhostButton,
  GhostLink,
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
</template>
