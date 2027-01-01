<script setup lang="ts">
import {
  GhostNavigationMenu,
  GhostNavigationMenuContent,
  GhostNavigationMenuItem,
  GhostNavigationMenuList,
  GhostNavigationMenuTrigger,
} from '@ghostvue/themes'

const groups = [
  {
    title: 'Get paid',
    links: [
      { label: 'Invoices', text: 'Send and track', href: '#invoices' },
      { label: 'Subscriptions', text: 'Bill every month', href: '#plans' },
    ],
  },
  {
    title: 'Stay on top',
    links: [
      { label: 'Reports', text: 'Revenue and churn', href: '#reports' },
      { label: 'Taxes', text: 'Rates for 40 countries', href: '#taxes' },
    ],
  },
]
</script>

<template>
  <header class="shop-header">
    <GhostNavigationMenu aria-label="Shop" class="wide-menu">
      <GhostNavigationMenuList>
        <GhostNavigationMenuItem value="products">
          <GhostNavigationMenuTrigger>Products</GhostNavigationMenuTrigger>
          <GhostNavigationMenuContent data-width="full">
            <div class="columns">
              <section v-for="group in groups" :key="group.title">
                <h2>{{ group.title }}</h2>
                <ul>
                  <li v-for="link in group.links" :key="link.href">
                    <a :href="link.href">{{ link.label }}</a>
                    <span>{{ link.text }}</span>
                  </li>
                </ul>
              </section>
              <a class="featured" href="#release">
                <strong>What is new</strong>
                <span>Payment links and faster payouts</span>
              </a>
            </div>
          </GhostNavigationMenuContent>
        </GhostNavigationMenuItem>
        <GhostNavigationMenuItem>
          <a href="#customers">Customers</a>
        </GhostNavigationMenuItem>
        <GhostNavigationMenuItem>
          <a href="#docs">Docs</a>
        </GhostNavigationMenuItem>
      </GhostNavigationMenuList>
    </GhostNavigationMenu>
  </header>
</template>

<style scoped>
.shop-header {
  /* Room for the open panel in this preview. */
  min-block-size: 20rem;
}

@media (max-width: 40rem) {
  .shop-header {
    min-block-size: 32rem;
  }
}

.wide-menu {
  inline-size: 100%;
}

.columns {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(11rem, 1fr));
  gap: 1.25rem;
  padding: 0.5rem;
}

.columns h2 {
  margin: 0 0 0.5rem;
  font-size: 0.875rem;
  color: var(--ghost-text-muted);
}

.columns ul {
  display: grid;
  gap: 0.75rem;
  margin: 0;
  padding: 0;
  list-style: none;
}

.columns li span,
.featured span {
  display: block;
  font-size: 0.875rem;
  color: var(--ghost-text-muted);
}

.columns a {
  color: inherit;
}

.columns li a {
  font-weight: 600;
}

.columns .featured {
  display: grid;
  align-content: end;
  padding: 1rem;
  border-radius: var(--ghost-radius-md);
  background: var(--ghost-surface-muted-bg);
  text-decoration: none;
}
</style>
