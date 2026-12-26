---
layout: page
title: Workspace settings
description: A settings screen built with GhostVue forms, with validation, focus recovery, reset and a simulated save.
---

<script setup>
import { GhostKbd } from '@ghostvue/themes'
import SettingsApp from '../../apps/docs/showcases/workspace-settings/SettingsApp.vue'
import { workspaceSettingsScreen } from '../../apps/docs/showcases/catalog'

// Shared with the examples index card (`apps/docs/showcases/catalog.ts`).
const builtWith = workspaceSettingsScreen.builtWith
</script>

<main class="settings-gallery">
  <header class="settings-gallery__header">
    <h1 class="ghost-docs-page-title">Workspace settings</h1>
    <p>See GhostVue’s form controls validate, recover focus, reset and save together on one settings screen. Saving is simulated and nothing leaves the page.</p>
  </header>
  <ExamplePage :built-with="builtWith">
    <SettingsApp />
    <template v-slot:walkthrough>
      <li>Clear Workspace name, then <GhostKbd size="sm" keys="tab" /> to Workspace handle and type <code>North Star</code>.</li>
      <li>Press <GhostKbd size="sm" keys="tab" /> until you reach Save settings, then press <GhostKbd size="sm" keys="enter" />. Focus moves to Workspace name, and the page announces how many fields need attention.</li>
      <li>Type <code>Northstar Studio</code>. Its error clears, and the summary above Save settings shrinks to one field.</li>
      <li>Move to Reset and press <GhostKbd size="sm" keys="enter" /> to discard your changes.</li>
      <li>Press <GhostKbd size="sm" keys="enter" /> on Save settings again. The button shows that it is saving, then a toast confirms the save.</li>
    </template>
    <template v-slot:source>

::: code-group

<<< @/../apps/docs/showcases/workspace-settings/WorkspaceSettings.vue [WorkspaceSettings.vue]

<<< @/../apps/docs/showcases/workspace-settings/settings.ts [settings.ts]

<<< @/../apps/docs/showcases/workspace-settings/workspace-settings.css [workspace-settings.css]

<<< @/../apps/docs/showcases/workspace-settings/SettingsApp.vue [SettingsApp.vue]

<<< @/../apps/docs/showcases/workspace-settings/main.ts [main.ts]

:::

</template>
  </ExamplePage>
</main>
