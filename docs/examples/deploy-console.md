---
layout: page
title: Deploy console
description: A keyboard-first deploy console built with GhostVue's tree, menus, command palette and tabs.
---

<script setup>
import { GhostKbd } from '@ghostvue/themes'
import DeployApp from '../../apps/docs/showcases/deploy-console/DeployApp.vue'
import { deployConsoleScreen } from '../../apps/docs/showcases/catalog'

// Shared with the examples index card (`apps/docs/showcases/catalog.ts`).
const builtWith = deployConsoleScreen.builtWith
</script>

<main class="deploy-gallery">
  <header class="deploy-gallery__header">
    <h1 class="ghost-docs-page-title">Deploy console</h1>
    <p>Move through services, menus and commands without leaving the keyboard. Promotions and rollbacks run on sample data.</p>
  </header>
  <ExamplePage :built-with="builtWith">
    <DeployApp />
    <template v-slot:walkthrough>
      <li>Press <GhostKbd size="sm" keys="tab" /> until the Commands button has focus, then press <GhostKbd size="sm" :keys="['mod', 'k']" /> to open the command palette. The shortcut works anywhere inside the console; outside it, <GhostKbd size="sm" :keys="['mod', 'k']" /> still opens the docs search.</li>
      <li>Type <code>promote checkout</code>, then press <GhostKbd size="sm" keys="down" /> and <GhostKbd size="sm" keys="enter" />. The rollout bar fills, and a status message says when the release is live.</li>
      <li>Press <GhostKbd size="sm" :keys="['mod', 'k']" /> again, type <code>edge-gateway staging</code> and press <GhostKbd size="sm" keys="down" /> and <GhostKbd size="sm" keys="enter" /> to jump to that service. Focus lands on its row in the service tree.</li>
      <li>Press <GhostKbd size="sm" :keys="['shift', 'F10']" /> to open the row’s context menu, move with <GhostKbd size="sm" keys="down" />, and press <GhostKbd size="sm" keys="esc" /> to close it. Focus returns to the row.</li>
      <li>Press <GhostKbd size="sm" :keys="['shift', 'tab']" /> to reach the menubar, then use <GhostKbd size="sm" keys="right" /> and <GhostKbd size="sm" keys="down" /> to open the View menu and choose Logs.</li>
    </template>
    <template v-slot:source>

::: code-group

<<< @/../apps/docs/showcases/deploy-console/DeployConsole.vue [DeployConsole.vue]

<<< @/../apps/docs/showcases/deploy-console/DeploymentDetail.vue [DeploymentDetail.vue]

<<< @/../apps/docs/showcases/deploy-console/deployments.ts [deployments.ts]

<<< @/../apps/docs/showcases/deploy-console/deploy-console.css [deploy-console.css]

<<< @/../apps/docs/showcases/deploy-console/DeployApp.vue [DeployApp.vue]

<<< @/../apps/docs/showcases/deploy-console/main.ts [main.ts]

:::

</template>
  </ExamplePage>
</main>
