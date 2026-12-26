<script setup lang="ts">
import { shallowRef } from 'vue'

import {
  GhostBreadcrumb,
  GhostBreadcrumbEllipsis,
  GhostBreadcrumbItem,
  GhostBreadcrumbLink,
  GhostBreadcrumbList,
  GhostBreadcrumbPage,
  GhostBreadcrumbSeparator,
  GhostButton,
  GhostSwitch,
} from '@ghostvue/themes'

const folders = [
  { name: 'Documents', href: '#documents' },
  { name: 'Contracts', href: '#contracts' },
  { name: 'Suppliers in Europe', href: '#suppliers' },
]

const narrow = shallowRef(false)
</script>

<template>
  <div class="demo">
    <label class="toggle">
      <GhostSwitch v-model="narrow" />
      Narrow panel
    </label>

    <header class="header" :class="{ narrow }">
      <GhostBreadcrumb class="trail" aria-label="Folder path">
        <GhostBreadcrumbList>
          <GhostBreadcrumbItem>
            <GhostBreadcrumbLink href="#home">Home</GhostBreadcrumbLink>
            <GhostBreadcrumbSeparator />
          </GhostBreadcrumbItem>
          <GhostBreadcrumbItem class="collapsed">
            <GhostBreadcrumbEllipsis label="Show parent folders">
              <GhostBreadcrumbLink
                v-for="folder in folders"
                :key="folder.href"
                :href="folder.href"
              >
                {{ folder.name }}
              </GhostBreadcrumbLink>
            </GhostBreadcrumbEllipsis>
            <GhostBreadcrumbSeparator />
          </GhostBreadcrumbItem>
          <GhostBreadcrumbItem
            v-for="folder in folders"
            :key="folder.href"
            class="middle"
          >
            <GhostBreadcrumbLink class="name" :href="folder.href">
              {{ folder.name }}
            </GhostBreadcrumbLink>
            <GhostBreadcrumbSeparator />
          </GhostBreadcrumbItem>
          <GhostBreadcrumbItem>
            <GhostBreadcrumbPage class="name">
              Northwind frame agreement 2027
            </GhostBreadcrumbPage>
          </GhostBreadcrumbItem>
        </GhostBreadcrumbList>
      </GhostBreadcrumb>
      <GhostButton size="sm" variant="outline">Share</GhostButton>
    </header>
  </div>
</template>

<style scoped>
.demo {
  display: grid;
  gap: var(--ghost-space-gap-md);
}

.toggle {
  align-items: center;
  display: flex;
  gap: var(--ghost-space-gap-sm);
}

.header {
  align-items: center;
  border: var(--ghost-border-hairline-width) solid var(--ghost-border-default);
  border-radius: var(--ghost-radius-md);
  display: flex;
  gap: var(--ghost-space-gap-md);
  padding: var(--ghost-space-inset-sm);
}

.narrow {
  max-inline-size: 24rem;
}

/* A size container takes no width from its content, so the trail asks for it. */
.trail {
  container-type: inline-size;
  flex: 1;
}

@container (width > 30rem) {
  .collapsed {
    display: none;
  }
}

@container (width <= 30rem) {
  .middle {
    display: none;
  }
}

.name {
  max-inline-size: 10rem;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
