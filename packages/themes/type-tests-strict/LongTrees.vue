<script setup lang="ts">
// The slot of a long tree has the type of the app's own items, also of nested
// ones, in both packages.
import * as Headless from '@ghostvue/vue'
import { useTemplateRef } from 'vue'

import { GhostTree, GhostTreeVirtualItems } from '../src/index'
import type {
  GhostTreeVirtualItem,
  GhostTreeVirtualItemsExposed,
} from '../src/index'

interface FileItem extends GhostTreeVirtualItem {
  readonly bytes: number
  readonly children?: never
}

interface FolderItem extends GhostTreeVirtualItem {
  readonly owner: string
  readonly children: readonly FileItem[]
}

const folders: readonly FolderItem[] = [
  {
    value: 'src',
    label: 'src',
    owner: 'web',
    children: [{ value: 'src/main.ts', label: 'main.ts', bytes: 120 }],
  },
]

const list = useTemplateRef<GhostTreeVirtualItemsExposed>('list')
const wasShown = (): boolean => list.value?.scrollToItem('src') ?? false
</script>

<template>
  <GhostTree aria-label="Files">
    <GhostTreeVirtualItems
      ref="list"
      v-slot="{ item, expanded, level }"
      :items="folders"
      :indeterminate="['src']"
      :overscan="8"
    >
      {{ level.toFixed() }} {{ expanded === wasShown() }}
      <template v-if="'bytes' in item">{{ item.bytes.toFixed() }}</template>
      <template v-else>{{ item.owner.toUpperCase() }}</template>
      <!-- @vue-expect-error Files have no such field. -->
      {{ item.supplier }}
      <!-- @vue-expect-error The item can be a folder, which has no size. -->
      {{ item.bytes }}
    </GhostTreeVirtualItems>
    <!-- @vue-expect-error Items need a label. -->
    <GhostTreeVirtualItems :items="[{ value: 'src' }]" />
  </GhostTree>

  <Headless.GhostTree aria-label="Files">
    <Headless.GhostTreeVirtualItems v-slot="{ item }" :items="folders">
      <template v-if="'bytes' in item">{{ item.bytes.toFixed() }}</template>
      <template v-else>{{ item.owner.toUpperCase() }}</template>
      <!-- @vue-expect-error Files have no such field. -->
      {{ item.supplier }}
    </Headless.GhostTreeVirtualItems>
    <!-- @vue-expect-error Items need a label. -->
    <Headless.GhostTreeVirtualItems :items="[{ value: 'src' }]" />
  </Headless.GhostTree>
</template>
