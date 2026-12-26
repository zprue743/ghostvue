<script setup lang="ts">
import { ref, useTemplateRef } from 'vue'

import {
  GhostTreeSelect,
  GhostTreeSelectContent,
  GhostTreeSelectTrigger,
  GhostTreeSelectValue,
  type GhostTreeSelectItem,
  type GhostTreeSelectPartExposed,
} from '../src/components'

const items: GhostTreeSelectItem[] = []
const value = ref<string>()
const content = useTemplateRef<GhostTreeSelectPartExposed>('content')
</script>

<template>
  <GhostTreeSelect v-model="value" :items="items">
    <GhostTreeSelectTrigger
      size="sm"
      block
      aria-label="Category"
      @click="content?.element?.focus()"
    >
      <GhostTreeSelectValue />
    </GhostTreeSelectTrigger>
    <!-- @vue-expect-error There are three sizes. -->
    <GhostTreeSelectTrigger size="huge" />
    <GhostTreeSelectContent ref="content" placement="top" class="list" />
    <!-- @vue-expect-error An unknown side. -->
    <GhostTreeSelectContent placement="middle" />
  </GhostTreeSelect>
</template>
