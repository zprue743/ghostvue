<script setup lang="ts">
import { ref } from 'vue'
import { expectTypeOf } from 'vitest'

import {
  GhostDropdownMenuContent,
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
</template>
