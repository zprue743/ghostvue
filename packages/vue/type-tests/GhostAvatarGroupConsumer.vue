<script setup lang="ts">
import { useTemplateRef } from 'vue'

import { GhostAvatarGroup, type GhostAvatarGroupExposed } from '../src'

import { markUsed } from './mark-used'

const members = [{ id: 'ada', name: 'Ada', url: '#ada' }]
const group = useTemplateRef<GhostAvatarGroupExposed>('group')

function useUrl(url: string): string {
  return url
}

markUsed(group)
</script>

<template>
  <GhostAvatarGroup
    ref="group"
    :items="members"
    :max="4"
    :total="12"
    :messages="{ overflow: (count) => `${count.toFixed(0)} more` }"
    aria-label="Members"
  >
    <!-- Extra fields keep their type in both slots. -->
    <template #item="{ item, index }">
      <a :href="useUrl(item.url)">{{ index.toFixed(0) }}</a>
    </template>
    <template #overflow="{ hiddenItems, hiddenCount, label }">
      {{ hiddenItems.map((member) => useUrl(member.url)) }}
      {{ hiddenCount.toFixed(0) }} {{ label.trim() }}
    </template>
  </GhostAvatarGroup>

  <!-- @vue-expect-error items is required. -->
  <GhostAvatarGroup />
  <!-- @vue-expect-error an item needs a name. -->
  <GhostAvatarGroup :items="[{ id: 'ada' }]" />
  <GhostAvatarGroup :items="members">
    <template #item="{ item }">
      <!-- @vue-expect-error the item has no such field. -->
      {{ item.missing }}
    </template>
  </GhostAvatarGroup>
</template>
