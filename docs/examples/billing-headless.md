---
layout: page
title: Billing & Invoices, headless
description: The Billing & Invoices screen rebuilt from @ghostvue/vue alone and styled by one short stylesheet.
---

<script setup>
import {
  GhostKbd,
  GhostToastProvider,
  GhostToastViewport,
} from '@ghostvue/vue'
import BillingWorkspace from '../../apps/docs/showcases/billing-headless/BillingWorkspace.vue'
import { billingLayers } from '../../apps/docs/showcases/catalog'

const screen = billingLayers.headless
const layers = {
  themed: billingLayers.themed.link,
  headless: billingLayers.headless.link,
  current: 'headless',
}
</script>

<!--
  Docs chrome around the app, matching the themed page's header. The app's
  own styling is all in billing-headless.css.
-->
<style>
.ledger-gallery {
  inline-size: min(100% - 2rem, 72rem);
  margin-inline: auto;
  padding-block: clamp(1.75rem, 5vw, 4rem) 4rem;
  color: var(--ghost-surface-fg);
}

.ledger-gallery__header {
  display: grid;
  gap: var(--ghost-space-gap-sm);
  margin-block-end: var(--ghost-space-inset-lg);
}

.ledger-gallery__header p {
  margin: 0;
  color: var(--ghost-text-muted);
}

.ledger-gallery__header a {
  color: var(--vp-c-brand-1);
  text-decoration: underline;
}
</style>

<main class="ledger-gallery">
  <header class="ledger-gallery__header">
    <h1 class="ghost-docs-page-title">Billing &amp; Invoices, headless</h1>
    <p>The <a href="/examples/billing">Billing &amp; Invoices</a> screen again, with the same markup, keyboard support and ARIA. Every component comes from <code>@ghostvue/vue</code>; nothing comes from <code>@ghostvue/themes</code>. All of the styling is in <code>billing-headless.css</code>, which selects <code>data-part</code> and <code>data-state</code> hooks. Open View source to read it beside the app. The theme and density controls change the docs around the app, not the app. Actions use sample data.</p>
  </header>
  <ExamplePage :built-with="screen.builtWith" :layers="layers">
    <GhostToastProvider>
      <BillingWorkspace />
      <GhostToastViewport class="ledger ledger-toasts" />
    </GhostToastProvider>
    <template v-slot:walkthrough>
      <li>Make sure the Single-key shortcuts switch in the app header is on (it turns <GhostKbd keys="s" /> and <GhostKbd keys="m" /> off, and remembers your choice). Then press <GhostKbd keys="s" /> to focus Search invoices.</li>
      <li>Type <code>1031</code>, then press <GhostKbd keys="enter" /> to jump to the matching invoice ID.</li>
      <li>Press <GhostKbd keys="enter" /> to open the invoice drawer, then <GhostKbd keys="esc" /> to close it; focus returns to the invoice ID.</li>
      <li>Press <GhostKbd :keys="['shift', 'tab']" /> to reach the row’s checkbox, then <GhostKbd keys="space" /> to select it.</li>
      <li>Press <GhostKbd keys="m" /> to mark the selected invoice paid.</li>
    </template>
    <template v-slot:source>

::: code-group

<<< @/../apps/docs/showcases/billing-headless/billing-headless.css [billing-headless.css]

<<< @/../apps/docs/showcases/billing-headless/BillingWorkspace.vue [BillingWorkspace.vue]

<<< @/../apps/docs/showcases/billing-headless/InvoiceInspector.vue [InvoiceInspector.vue]

<<< @/../apps/docs/showcases/billing-ops/invoice-actions.ts [invoice-actions.ts]

<<< @/../apps/docs/showcases/billing-headless/InvoiceCommands.vue [InvoiceCommands.vue]

<<< @/../apps/docs/showcases/billing-headless/InvoiceRefundDialogContent.vue [InvoiceRefundDialogContent.vue]

<<< @/../apps/docs/showcases/billing-ops/invoices.ts [invoices.ts]

:::

</template>
  </ExamplePage>
</main>
