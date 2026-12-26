---
layout: page
title: Billing & Invoices
description: Browse a live Billing & Invoices application built with GhostVue.
---

<script setup>
import {
  GhostKbd,
  GhostToastProvider,
  GhostToastViewport,
} from '@ghostvue/themes'
import BillingWorkspace from '../../apps/docs/showcases/billing-ops/BillingWorkspace.vue'
import BillingRecovery from '../../apps/docs/showcases/billing-ops/BillingRecovery.vue'
import { billingLayers, billingScreen } from '../../apps/docs/showcases/catalog'

// Shared with the examples index card (`apps/docs/showcases/catalog.ts`). The
// alert is only in the recovery section, which the headless page leaves out.
const builtWith = [
  ...billingScreen.builtWith,
  { name: 'GhostInlineAlert', slug: 'inline-alert' },
]
// Links this page and its headless rebuild from the example toolbar.
const layers = {
  themed: billingLayers.themed.link,
  headless: billingLayers.headless.link,
  current: 'themed',
}
</script>

<main class="billing-gallery">
  <header class="billing-gallery__header">
    <h1 class="ghost-docs-page-title">Billing &amp; Invoices</h1>
    <p>Search, filter and act on invoices in one app built from GhostVue tables, filters and overlays. Actions use sample data.</p>
  </header>
  <ExamplePage :built-with="builtWith" :layers="layers">
    <GhostToastProvider>
      <BillingWorkspace />
      <BillingRecovery />
      <GhostToastViewport />
    </GhostToastProvider>
    <template v-slot:walkthrough>
      <li>Make sure the Single-key shortcuts switch in the app header is on (it turns <GhostKbd size="sm" keys="s" /> and <GhostKbd size="sm" keys="m" /> off, and remembers your choice). Then press <GhostKbd size="sm" keys="s" /> to focus Search invoices.</li>
      <li>Type <code>1031</code>, then press <GhostKbd size="sm" keys="enter" /> to jump to the matching invoice ID.</li>
      <li>Press <GhostKbd size="sm" keys="enter" /> to open the invoice drawer, then <GhostKbd size="sm" keys="esc" /> to close it; focus returns to the invoice ID.</li>
      <li>Press <GhostKbd size="sm" :keys="['shift', 'tab']" /> to reach the row’s checkbox, then <GhostKbd size="sm" keys="space" /> to select it.</li>
      <li>Press <GhostKbd size="sm" keys="m" /> to mark the selected invoice paid.</li>
    </template>
    <template v-slot:source>

::: code-group

<<< @/../apps/docs/showcases/billing-ops/BillingWorkspace.vue [BillingWorkspace.vue]

<<< @/../apps/docs/showcases/billing-ops/InvoiceInspector.vue [InvoiceInspector.vue]

<<< @/../apps/docs/showcases/billing-ops/InvoiceRefundDialogContent.vue [InvoiceRefundDialogContent.vue]

<<< @/../apps/docs/showcases/billing-ops/invoice-actions.ts [invoice-actions.ts]

<<< @/../apps/docs/showcases/billing-ops/InvoiceCommands.vue [InvoiceCommands.vue]

<<< @/../apps/docs/showcases/billing-ops/invoices.ts [invoices.ts]

<<< @/../apps/docs/showcases/billing-ops/BillingRecovery.vue [BillingRecovery.vue]

<<< @/../apps/docs/showcases/billing-ops/InvoiceEmailDialogContent.vue [InvoiceEmailDialogContent.vue]

<<< @/../apps/docs/showcases/billing-ops/billing-server.ts [billing-server.ts]

<<< @/../apps/docs/showcases/billing-ops/change-problem.ts [change-problem.ts]

<<< @/../apps/docs/showcases/billing-ops/billing-ops.css [billing-ops.css]

:::

</template>
  </ExamplePage>
</main>
