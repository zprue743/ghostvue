<script setup lang="ts">
import { ref } from 'vue'
import { expectTypeOf } from 'vitest'

import {
  GhostContextMenuContent,
  GhostContextMenuItem,
  GhostDropdownMenuContent,
  GhostMenubarContent,
  GhostMenubarItem,
  GhostSubmenu,
  GhostSubmenuContent,
  GhostSubmenuTrigger,
  type GhostSubmenuContentProps,
} from '../src'

const open = ref(false)
const destination: GhostSubmenuContentProps['portalTo'] = 'body'
type OpenUpdate = NonNullable<
  InstanceType<typeof GhostSubmenu>['$props']['onUpdate:open']
>
expectTypeOf<Parameters<OpenUpdate>[0]>().toEqualTypeOf<boolean>()
function selectAction(event: Event): void {
  event.preventDefault()
}
</script>

<template>
  <GhostDropdownMenuContent>
    <GhostSubmenu v-model:open="open">
      <GhostSubmenuTrigger>Export</GhostSubmenuTrigger>
      <GhostSubmenuContent portal :portal-to="destination">
        Export formats
      </GhostSubmenuContent>
    </GhostSubmenu>
  </GhostDropdownMenuContent>
  <GhostContextMenuContent>
    <GhostSubmenu v-model:open="open">
      <GhostSubmenuTrigger>Open with</GhostSubmenuTrigger>
      <GhostSubmenuContent>
        <GhostContextMenuItem @select="selectAction"
          >Preview</GhostContextMenuItem
        >
      </GhostSubmenuContent>
    </GhostSubmenu>
  </GhostContextMenuContent>
  <GhostMenubarContent>
    <GhostSubmenu>
      <GhostSubmenuTrigger>Export</GhostSubmenuTrigger>
      <GhostSubmenuContent portal :portal-to="destination">
        <GhostMenubarItem @select="selectAction">Markdown</GhostMenubarItem>
      </GhostSubmenuContent>
    </GhostSubmenu>
  </GhostMenubarContent>
</template>
