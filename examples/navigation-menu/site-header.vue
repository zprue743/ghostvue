<script setup lang="ts">
import {
  GhostNavigationMenu,
  GhostNavigationMenuContent,
  GhostNavigationMenuItem,
  GhostNavigationMenuList,
  GhostNavigationMenuTrigger,
} from '@ghostvue/themes'
</script>

<template>
  <!-- In your app, use RouterLink. It sets aria-current by itself. -->
  <header class="site-header">
    <strong>Harbor</strong>
    <GhostNavigationMenu aria-label="Main">
      <GhostNavigationMenuList>
        <GhostNavigationMenuItem value="products">
          <GhostNavigationMenuTrigger>Products</GhostNavigationMenuTrigger>
          <GhostNavigationMenuContent>
            <ul>
              <li><a href="#billing">Billing</a></li>
              <li><a href="#invoices">Invoices</a></li>
              <li><a href="#reports">Reports</a></li>
            </ul>
          </GhostNavigationMenuContent>
        </GhostNavigationMenuItem>
        <GhostNavigationMenuItem value="resources">
          <GhostNavigationMenuTrigger>Resources</GhostNavigationMenuTrigger>
          <GhostNavigationMenuContent>
            <ul>
              <li><a href="#guides">Guides</a></li>
              <li><a href="#api">API reference</a></li>
              <li><a href="#status">Status</a></li>
            </ul>
          </GhostNavigationMenuContent>
        </GhostNavigationMenuItem>
        <GhostNavigationMenuItem>
          <a href="#pricing" aria-current="page">Pricing</a>
        </GhostNavigationMenuItem>
        <GhostNavigationMenuItem>
          <a href="#contact">Contact</a>
        </GhostNavigationMenuItem>
      </GhostNavigationMenuList>
    </GhostNavigationMenu>
  </header>
</template>

<style scoped>
.site-header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  align-content: start;
  gap: 0.5rem 1.5rem;
  /* Room for the open panel in this preview. */
  min-block-size: 12rem;
}
</style>
