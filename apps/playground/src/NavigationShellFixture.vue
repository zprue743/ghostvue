<script setup lang="ts">
/**
 * Test-only fixture for `/navigation-shell.html`: a themed shell that owns the
 * whole page, as in an app. The docs examples sit inside a canvas, so they
 * cannot show the sticky rail, page scrolling, or the markup before mount.
 *
 * Query: `server` stops before mount, `dir=rtl` flips the page, `subtree=rtl`
 * flips the shell alone, `breakpoint` is passed on, `trigger=none` leaves out
 * the menu button, and `default-open` starts uncontrolled with `defaultOpen`.
 * `close-as=button|wrapper` passes the drawer's close button, and puts the same
 * button beside the shell to compare with.
 */
import { ref } from 'vue'

import {
  GhostButton,
  GhostDropdownMenu,
  GhostDropdownMenuContent,
  GhostDropdownMenuItem,
  GhostDropdownMenuTrigger,
  GhostNavigationShell,
  GhostNavigationShellContent,
  GhostNavigationShellPanel,
  GhostNavigationShellTrigger,
  type GhostNavigationShellBreakpoint,
} from '@ghostvue/themes'

import PlainCloseButton from './PlainCloseButton.vue'

const params = new URLSearchParams(window.location.search)
const breakpoint = (params.get('breakpoint') ??
  'md') as GhostNavigationShellBreakpoint
const hasTrigger = params.get('trigger') !== 'none'
const subtreeDir = params.get('subtree') === 'rtl' ? 'rtl' : undefined

const closeAs = {
  button: GhostButton,
  wrapper: PlainCloseButton,
}[params.get('close-as') ?? '']

const open = ref(false)
const state = params.has('default-open')
  ? () => ({ defaultOpen: true })
  : () => ({
      open: open.value,
      'onUpdate:open': (next: boolean) => {
        open.value = next
      },
    })
</script>

<template>
  <GhostNavigationShell
    v-bind="state()"
    :breakpoint="breakpoint"
    :dir="subtreeDir"
  >
    <GhostNavigationShellPanel v-bind="closeAs ? { closeAs } : {}">
      <ul class="fixture-links">
        <li><a href="#overview" aria-current="page">Overview</a></li>
        <li><a href="#pricing">Pricing</a></li>
        <li><a href="#overview" target="_blank">New tab</a></li>
      </ul>
      <GhostDropdownMenu>
        <GhostDropdownMenuTrigger :as="GhostButton" size="sm">
          Workspace
        </GhostDropdownMenuTrigger>
        <GhostDropdownMenuContent>
          <GhostDropdownMenuItem>Northwind</GhostDropdownMenuItem>
          <GhostDropdownMenuItem>Contoso</GhostDropdownMenuItem>
        </GhostDropdownMenuContent>
      </GhostDropdownMenu>
    </GhostNavigationShellPanel>

    <GhostNavigationShellContent>
      <header>
        <component :is="closeAs" v-if="closeAs" data-testid="beside-shell">
          Close
        </component>
        <GhostNavigationShellTrigger v-if="hasTrigger" :as="GhostButton">
          Menu
        </GhostNavigationShellTrigger>
        <button type="button" @click="open = true">Open from page</button>
      </header>
      <main>
        <h1 id="overview">Overview</h1>
        <div class="fixture-space"></div>
        <h2 id="pricing">Pricing</h2>
        <div class="fixture-space"></div>
      </main>
    </GhostNavigationShellContent>
  </GhostNavigationShell>
</template>

<style scoped>
.fixture-links {
  margin: 0;
  padding: 0;
  list-style: none;
}

.fixture-space {
  block-size: 150vh;
}
</style>
