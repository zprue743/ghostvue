<script setup lang="ts">
import {
  GhostBreadcrumb,
  GhostBreadcrumbItem,
  GhostBreadcrumbLink,
  GhostBreadcrumbList,
  GhostBreadcrumbPage,
  GhostBreadcrumbSeparator,
} from '@ghostvue/vue'
</script>

<template>
  <div class="breadcrumb-demo">
    <GhostBreadcrumb aria-label="Project trail">
      <GhostBreadcrumbList>
        <GhostBreadcrumbItem>
          <GhostBreadcrumbLink href="#">Home</GhostBreadcrumbLink>
          <GhostBreadcrumbSeparator />
        </GhostBreadcrumbItem>
        <GhostBreadcrumbItem>
          <GhostBreadcrumbLink href="#">Projects</GhostBreadcrumbLink>
          <GhostBreadcrumbSeparator />
        </GhostBreadcrumbItem>
        <GhostBreadcrumbItem>
          <GhostBreadcrumbPage>GhostVue</GhostBreadcrumbPage>
        </GhostBreadcrumbItem>
      </GhostBreadcrumbList>
    </GhostBreadcrumb>
  </div>
</template>

<!--
  The headless parts render semantic markup only. This consumer CSS lays the
  trail out inline and styles the parts through their data-part hooks; the
  system-color fallbacks keep it readable without a theme.
-->
<style>
.breadcrumb-demo [data-part='list'] {
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: 0.25rem;
  list-style: none;
  margin: 0;
  padding: 0;
}

.breadcrumb-demo [data-part='item'] {
  align-items: center;
  display: inline-flex;
  gap: 0.25rem;
  margin: 0;
}

.breadcrumb-demo [data-part='link'] {
  color: var(--ghost-text-primary, LinkText);
}

.breadcrumb-demo [data-part='link']:focus-visible {
  outline: var(--ghost-focus-ring-width, 2px) solid
    var(--ghost-focus-ring-color, Highlight);
  outline-offset: 2px;
}

.breadcrumb-demo [data-part='separator'] {
  color: var(--ghost-text-muted, GrayText);
}

.breadcrumb-demo [data-part='page'] {
  color: var(--ghost-text-default, CanvasText);
  font-weight: 600;
}
</style>
