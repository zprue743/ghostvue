<script setup lang="ts">
import { ref, useTemplateRef } from 'vue'

import {
  GhostTreeSelect,
  GhostTreeSelectContent,
  GhostTreeSelectTrigger,
  GhostTreeSelectValue,
  type GhostTreeSelectExposed,
  type GhostTreeSelectItem,
  type GhostTreeSelectItemOf,
  type GhostTreeSelectMessages,
  type GhostTreeSelectPartExposed,
} from '../src'

/** Every level has the same fields. */
interface Category extends GhostTreeSelectItem {
  icon: string
  children?: readonly Category[]
}
/** The levels differ. */
interface Team extends GhostTreeSelectItem {
  lead: string
  children?: never
}
interface Unit extends GhostTreeSelectItem {
  budget: number
  children?: readonly Team[]
}

const categories: Category[] = []
const units: Unit[] = []
const value = ref<string>()
const open = ref(false)
const expanded = ref<readonly string[]>([])
const search = ref('')
const messages: Partial<GhostTreeSelectMessages> = {
  matches: (count) => count.toFixed(),
}
const root = useTemplateRef<GhostTreeSelectExposed>('root')
const trigger = useTemplateRef<GhostTreeSelectPartExposed>('trigger')

const same = (item: GhostTreeSelectItemOf<Category>): Category => item
const describe = (item: Unit | Team): string =>
  'lead' in item ? item.lead : item.budget.toFixed()
function toggle({
  value: branch,
  expanded,
}: {
  value: string
  expanded: boolean
}) {
  return expanded ? branch.trim() : trigger.value?.element?.id
}
</script>

<template>
  <GhostTreeSelect
    ref="root"
    v-model="value"
    v-model:open="open"
    v-model:expanded="expanded"
    v-model:search="search"
    :items="categories"
    :filter="(item, query) => item.icon.includes(query.trim())"
    :messages="messages"
    leaf-only
    loading
    name="category"
    @toggle="toggle"
  >
    <template #default>
      <GhostTreeSelectTrigger
        ref="trigger"
        as="div"
        aria-label="Category"
        @focus="root?.focus({ preventScroll: true })"
      >
        <GhostTreeSelectValue class="text" />
      </GhostTreeSelectTrigger>
      <GhostTreeSelectContent placement="top-start" :offset="4" class="list" />
    </template>
    <template #value="{ item, value: chosen, path }">
      {{ item?.icon ?? chosen.trim() }}
      {{ path.map((entry) => entry.icon).join() }}
    </template>
    <template #item="{ item, level, selected, expanded: isOpen, match }">
      {{ same(item).icon.trim() }} {{ level.toFixed() }}
      {{ [selected, isOpen, match].includes(true) }}
    </template>
  </GhostTreeSelect>

  <GhostTreeSelect :items="units">
    <template #item="{ item }">{{ describe(item) }}</template>
  </GhostTreeSelect>
  <GhostTreeSelect :items="units">
    <template #item="{ item }">
      <!-- @vue-expect-error A team has no budget. -->
      {{ item.budget }}
    </template>
  </GhostTreeSelect>
  <!-- @vue-expect-error An item needs a label. -->
  <GhostTreeSelect :items="[{ value: 'a' }]" />
  <!-- @vue-expect-error One choice only. -->
  <GhostTreeSelect :items="units" :model-value="['a']" />
</template>
