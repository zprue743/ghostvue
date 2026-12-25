<script setup lang="ts">
import {
  GhostNavigationMenu,
  GhostNavigationMenuContent,
  GhostNavigationMenuItem,
  GhostNavigationMenuList,
  GhostNavigationMenuTrigger,
} from '@ghostvue/vue'
</script>

<template>
  <GhostNavigationMenu aria-label="Library" class="menu">
    <GhostNavigationMenuList class="list">
      <GhostNavigationMenuItem value="books" class="item">
        <GhostNavigationMenuTrigger v-slot="{ open }">
          Books <span aria-hidden="true">{{ open ? '−' : '+' }}</span>
        </GhostNavigationMenuTrigger>
        <GhostNavigationMenuContent class="panel">
          <a href="#fiction">Fiction</a>
          <a href="#history">History</a>
        </GhostNavigationMenuContent>
      </GhostNavigationMenuItem>
      <GhostNavigationMenuItem>
        <a href="#events">Events</a>
      </GhostNavigationMenuItem>
    </GhostNavigationMenuList>
  </GhostNavigationMenu>
</template>

<style scoped>
.menu {
  /* Room for the open panel in this preview. */
  min-block-size: 8rem;
}

.list {
  display: flex;
  align-items: center;
  gap: 1rem;
  margin: 0;
  padding: 0;
  list-style: none;
}

.item {
  position: relative;
}

.panel {
  position: absolute;
  inset-block-start: 100%;
  inset-inline-start: 0;
  z-index: 1;
  display: grid;
  gap: 0.5rem;
  min-inline-size: 10rem;
  padding: 0.75rem;
  border: 1px solid GrayText;
  background: Canvas;
  color: CanvasText;
}

.panel a {
  color: LinkText;
}
</style>
