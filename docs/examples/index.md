---
layout: page
title: Examples
description: Screens from Tideline, one product built with GhostVue. Each card is a live preview that follows the theme, appearance and density you pick.
---

<script setup>
import { onMounted } from 'vue'
import { GhostToastProvider } from '@ghostvue/themes'
import BillingWorkspace from '../../apps/docs/showcases/billing-ops/BillingWorkspace.vue'
import DeployConsole from '../../apps/docs/showcases/deploy-console/DeployConsole.vue'
import WorkspaceSettings from '../../apps/docs/showcases/workspace-settings/WorkspaceSettings.vue'
import {
  billingScreen,
  deployConsoleScreen,
  workspaceSettingsScreen,
} from '../../apps/docs/showcases/catalog'
import ExampleCard from '../../apps/docs/.vitepress/theme/ExampleCard.vue'
import ExamplePreviewControls from '../../apps/docs/.vitepress/theme/ExamplePreviewControls.vue'
import { redirectLegacyBillingHash } from '../../apps/docs/.vitepress/theme/example-gallery-redirect'

const names = (screen) => screen.builtWith.map((component) => component.name)

/*
 * Until the gallery landed, /examples/ was the billing page. Hash links into
 * it cannot be redirected by the host, so they are forwarded here.
 */
onMounted(redirectLegacyBillingHash)
</script>

<main class="ghost-example-gallery">
  <header class="ghost-example-gallery__header">
    <h1 class="ghost-docs-page-title">Examples</h1>
    <p>Screens from Tideline, one developer platform built with GhostVue. Each card is a live preview; open one to use the screen, read its source and try it with the keyboard.</p>
  </header>
  <!--
    A labelled group, not role="toolbar", for the same reason as on each
    example page: every radio group is already one Tab stop with its own
    arrow keys.
  -->
  <div class="ghost-example-page__toolbar" role="group" aria-label="Previews">
    <ExamplePreviewControls />
  </div>
  <!-- One provider for every preview; the previews never raise a toast. -->
  <GhostToastProvider>
    <ul class="ghost-example-gallery__cards">
      <li>
        <ExampleCard :title="billingScreen.title" :link="billingScreen.link" :purpose="billingScreen.purpose" :components="names(billingScreen)">
          <BillingWorkspace />
        </ExampleCard>
      </li>
      <li>
        <ExampleCard :title="workspaceSettingsScreen.title" :link="workspaceSettingsScreen.link" :purpose="workspaceSettingsScreen.purpose" :components="names(workspaceSettingsScreen)">
          <WorkspaceSettings />
        </ExampleCard>
      </li>
      <li>
        <ExampleCard :title="deployConsoleScreen.title" :link="deployConsoleScreen.link" :purpose="deployConsoleScreen.purpose" :components="names(deployConsoleScreen)">
          <DeployConsole />
        </ExampleCard>
      </li>
    </ul>
  </GhostToastProvider>
</main>
