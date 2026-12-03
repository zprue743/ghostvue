---
layout: page
title: Workspace settings
description: A settings screen built with GhostVue forms, with validation, focus recovery, reset and a simulated save.
---

<script setup>
import {
  GhostKbd,
  GhostToastProvider,
  GhostToastViewport,
} from '@ghostvue/themes'
import WorkspaceSettings from '../../apps/docs/showcases/workspace-settings/WorkspaceSettings.vue'

// Every component the example renders, in reading order of the source files.
const builtWith = [
  { name: 'GhostForm', slug: 'form' },
  { name: 'GhostField', slug: 'field' },
  { name: 'GhostInput', slug: 'input' },
  { name: 'GhostTextarea', slug: 'textarea' },
  { name: 'GhostFileUpload', slug: 'file-upload' },
  { name: 'GhostCombobox', slug: 'combobox' },
  { name: 'GhostSelect', slug: 'select' },
  { name: 'GhostTagsInput', slug: 'tags-input' },
  { name: 'GhostRadioGroup', slug: 'radio-group' },
  { name: 'GhostNumberInput', slug: 'number-input' },
  { name: 'GhostSwitch', slug: 'switch' },
  { name: 'GhostCheckboxGroup', slug: 'checkbox-group' },
  { name: 'GhostInlineAlert', slug: 'inline-alert' },
  { name: 'GhostButton', slug: 'button' },
  { name: 'GhostDialog', slug: 'dialog' },
  { name: 'GhostToast', slug: 'toast' },
]
</script>

<main class="settings-gallery">
  <header class="settings-gallery__header">
    <h1 class="ghost-docs-page-title">Workspace settings</h1>
    <p>See GhostVue’s form controls validate, recover focus, reset and save together on one settings screen. Saving is simulated and nothing leaves the page.</p>
  </header>
  <ExamplePage :built-with="builtWith">
    <GhostToastProvider>
      <WorkspaceSettings />
      <GhostToastViewport />
    </GhostToastProvider>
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

:::

</template>
  </ExamplePage>
</main>
