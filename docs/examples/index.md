---
layout: page
title: Examples
description: Browse a live Billing & Invoices application built with GhostVue.
---

<script setup>
import {
  GhostKbd,
  GhostToastProvider,
  GhostToastViewport,
} from '@ghostvue/themes'
import BillingWorkspace from '../../apps/docs/showcases/billing-ops/BillingWorkspace.vue'

// Every component the example renders, in reading order of the source files.
const builtWith = [
  { name: 'GhostDataTable', slug: 'data-table' },
  { name: 'GhostSegmentedControl', slug: 'segmented-control' },
  { name: 'GhostSelect', slug: 'select' },
  { name: 'GhostSwitch', slug: 'switch' },
  { name: 'GhostInput', slug: 'input' },
  { name: 'GhostDatePicker', slug: 'date-picker' },
  { name: 'GhostDropdownMenu', slug: 'dropdown-menu' },
  { name: 'GhostPagination', slug: 'pagination' },
  { name: 'GhostBadge', slug: 'badge' },
  { name: 'GhostButton', slug: 'button' },
  { name: 'GhostDrawer', slug: 'drawer' },
  { name: 'GhostDialog', slug: 'dialog' },
  { name: 'GhostAvatar', slug: 'avatar' },
  { name: 'GhostTable', slug: 'table' },
  { name: 'GhostField', slug: 'field' },
  { name: 'GhostTextarea', slug: 'textarea' },
  { name: 'GhostToast', slug: 'toast' },
]
</script>

<main class="billing-gallery">
  <header class="billing-gallery__header">
    <h1 class="ghost-docs-page-title">Billing &amp; Invoices</h1>
    <p>Explore how GhostVue’s tables, filters, and overlays work together in a billing workspace. Actions use sample data.</p>
  </header>
  <ExamplePage :built-with="builtWith">
    <GhostToastProvider>
      <BillingWorkspace />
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

<<< @/../apps/docs/showcases/billing-ops/invoices.ts [invoices.ts]

<<< @/../apps/docs/showcases/billing-ops/billing-ops.css [billing-ops.css]

:::

</template>
  </ExamplePage>
</main>
