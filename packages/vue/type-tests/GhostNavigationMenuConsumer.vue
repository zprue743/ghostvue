<script setup lang="ts">
import { ref, useTemplateRef } from 'vue'

import {
  GhostNavigationMenu,
  GhostNavigationMenuContent,
  GhostNavigationMenuItem,
  GhostNavigationMenuList,
  GhostNavigationMenuTrigger,
  type GhostNavigationMenuExposed,
  type GhostNavigationMenuItemProps,
  type GhostNavigationMenuProps,
  type GhostNavigationMenuTriggerSlotProps,
} from '../src'

import { markUsed } from './mark-used'

const open = ref<string>()
const menu = useTemplateRef<GhostNavigationMenuExposed>('menu')
const element: HTMLElement | null | undefined = menu.value?.element

const props: GhostNavigationMenuProps = {
  modelValue: undefined,
  orientation: 'vertical',
}
// @ts-expect-error the value of an item is a string
const item: GhostNavigationMenuItemProps = { value: 1 }

function describeState({ open }: GhostNavigationMenuTriggerSlotProps): string {
  return open ? 'open' : 'closed'
}

markUsed([element, props, item])
</script>

<template>
  <GhostNavigationMenu
    ref="menu"
    v-model="open"
    aria-label="Main"
    :open-on-hover="false"
    :close-delay="500"
  >
    <GhostNavigationMenuList class="list">
      <GhostNavigationMenuItem value="products">
        <GhostNavigationMenuTrigger v-slot="slotProps" :disabled="false">
          Products {{ describeState(slotProps) }}
        </GhostNavigationMenuTrigger>
        <GhostNavigationMenuContent id="products" class="panel">
          <a href="/billing">Billing</a>
        </GhostNavigationMenuContent>
      </GhostNavigationMenuItem>
      <GhostNavigationMenuItem>
        <a href="/pricing">Pricing</a>
      </GhostNavigationMenuItem>
    </GhostNavigationMenuList>
  </GhostNavigationMenu>
</template>
