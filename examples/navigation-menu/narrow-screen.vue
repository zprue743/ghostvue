<script setup lang="ts">
import {
  GhostButton,
  GhostDrawer,
  GhostDrawerClose,
  GhostDrawerContent,
  GhostDrawerOverlay,
  GhostDrawerTitle,
  GhostDrawerTrigger,
  GhostNavigationMenu,
  GhostNavigationMenuContent,
  GhostNavigationMenuItem,
  GhostNavigationMenuList,
  GhostNavigationMenuTrigger,
} from '@ghostvue/themes'
import { ref } from 'vue'

const isOpen = ref(false)

const sections = [
  { value: 'products', label: 'Products', links: ['Billing', 'Invoices'] },
  { value: 'resources', label: 'Resources', links: ['Guides', 'Status'] },
]

function closeOnLink(event: MouseEvent) {
  if (event.target instanceof Element && event.target.closest('a')) {
    isOpen.value = false
  }
}
</script>

<template>
  <!-- In your app, a media query shows either this or the horizontal menu. -->
  <GhostDrawer v-model:open="isOpen">
    <GhostDrawerTrigger :as="GhostButton" variant="outline">
      Menu
    </GhostDrawerTrigger>
    <GhostDrawerOverlay />
    <GhostDrawerContent>
      <GhostDrawerTitle>Harbor</GhostDrawerTitle>
      <GhostNavigationMenu
        aria-label="Main"
        orientation="vertical"
        @click="closeOnLink"
      >
        <GhostNavigationMenuList>
          <GhostNavigationMenuItem
            v-for="section in sections"
            :key="section.value"
            :value="section.value"
          >
            <GhostNavigationMenuTrigger>
              {{ section.label }}
            </GhostNavigationMenuTrigger>
            <GhostNavigationMenuContent>
              <ul>
                <li v-for="link in section.links" :key="link">
                  <a :href="`#${link.toLowerCase()}`">{{ link }}</a>
                </li>
              </ul>
            </GhostNavigationMenuContent>
          </GhostNavigationMenuItem>
          <GhostNavigationMenuItem>
            <a href="#pricing">Pricing</a>
          </GhostNavigationMenuItem>
        </GhostNavigationMenuList>
      </GhostNavigationMenu>
      <GhostDrawerClose :as="GhostButton" variant="outline">
        Close
      </GhostDrawerClose>
    </GhostDrawerContent>
  </GhostDrawer>
</template>
