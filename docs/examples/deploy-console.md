---
layout: page
title: Deploy console
description: A keyboard-first deploy console built with GhostVue's tree, menus, command palette and tabs.
---

<script setup>
import {
  GhostKbd,
  GhostToastProvider,
  GhostToastViewport,
} from '@ghostvue/themes'
import DeployConsole from '../../apps/docs/showcases/deploy-console/DeployConsole.vue'

// Every component the example renders, in reading order of the source files.
const builtWith = [
  { name: 'GhostCommandPalette', slug: 'command-palette' },
  { name: 'GhostKbd', slug: 'kbd' },
  { name: 'GhostMenubar', slug: 'menubar' },
  { name: 'GhostTree', slug: 'tree' },
  { name: 'GhostContextMenu', slug: 'context-menu' },
  { name: 'GhostBadge', slug: 'badge' },
  { name: 'GhostButton', slug: 'button' },
  { name: 'GhostTooltip', slug: 'tooltip' },
  { name: 'GhostProgress', slug: 'progress' },
  { name: 'GhostTabs', slug: 'tabs' },
  { name: 'GhostScrollArea', slug: 'scroll-area' },
  { name: 'GhostToast', slug: 'toast' },
]
</script>

<main class="deploy-gallery">
  <header class="deploy-gallery__header">
    <h1 class="ghost-docs-page-title">Deploy console</h1>
    <p>Move through services, menus and commands without leaving the keyboard. Promotions and rollbacks run on sample data.</p>
  </header>
  <ExamplePage :built-with="builtWith">
    <GhostToastProvider>
      <DeployConsole />
      <GhostToastViewport />
    </GhostToastProvider>
    <template v-slot:walkthrough>
      <li>Press <GhostKbd size="sm" keys="tab" /> until the Commands button has focus, then press <GhostKbd size="sm" :keys="['mod', 'k']" /> to open the command palette. The shortcut works anywhere inside the console; outside it, <GhostKbd size="sm" :keys="['mod', 'k']" /> still opens the docs search.</li>
      <li>Type <code>promote checkout</code> and press <GhostKbd size="sm" keys="enter" />. The rollout bar fills, and a status message says when the release is live.</li>
      <li>Press <GhostKbd size="sm" :keys="['mod', 'k']" /> again, type <code>edge-gateway staging</code> and press <GhostKbd size="sm" keys="enter" /> to jump to that service. Focus lands on its row in the service tree.</li>
      <li>Press <GhostKbd size="sm" :keys="['shift', 'F10']" /> to open the row’s context menu, move with <GhostKbd size="sm" keys="down" />, and press <GhostKbd size="sm" keys="esc" /> to close it. Focus returns to the row.</li>
      <li>Press <GhostKbd size="sm" :keys="['shift', 'tab']" /> to reach the menubar, then use <GhostKbd size="sm" keys="right" /> and <GhostKbd size="sm" keys="down" /> to open the View menu and choose Logs.</li>
    </template>
    <template v-slot:source>

::: code-group

<<< @/../apps/docs/showcases/deploy-console/DeployConsole.vue [DeployConsole.vue]

<<< @/../apps/docs/showcases/deploy-console/DeploymentDetail.vue [DeploymentDetail.vue]

<<< @/../apps/docs/showcases/deploy-console/deployments.ts [deployments.ts]

<<< @/../apps/docs/showcases/deploy-console/deploy-console.css [deploy-console.css]

:::

</template>
  </ExamplePage>
</main>
