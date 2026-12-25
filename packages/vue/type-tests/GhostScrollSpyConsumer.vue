<script setup lang="ts">
import { ref, useTemplateRef } from 'vue'

import {
  GhostScrollSpy,
  GhostScrollSpyItem,
  GhostScrollSpyLink,
  GhostScrollSpyList,
  type GhostScrollSpyActivateDetail,
  type GhostScrollSpyExposed,
} from '../src'

/*
 * `v-model` on an empty ref is a supported start: the root proposes the first
 * active section itself, and `undefined` when none is active.
 */
const active = ref<string>()
const spy = useTemplateRef<GhostScrollSpyExposed>('spy')

function handleModel(id: string | undefined): void {
  active.value = id
}

function handleActivate(detail: GhostScrollSpyActivateDetail): void {
  const target: HTMLElement | null = detail.element
  target?.scrollIntoView()
}

function openBilling(): void {
  spy.value?.scrollTo('billing', { focus: true })
}
</script>

<template>
  <GhostScrollSpy
    ref="spy"
    v-model="active"
    label="On this page"
    before-first="none"
    :probe-offset="96"
    @activate="handleActivate"
    @focusin="openBilling"
  >
    <template #default="{ activeId, travelDirection }">
      <p>{{ activeId?.toUpperCase() }} {{ travelDirection }}</p>
      <GhostScrollSpyList>
        <GhostScrollSpyItem target="billing">
          <GhostScrollSpyLink target="billing">Billing</GhostScrollSpyLink>
        </GhostScrollSpyItem>
      </GhostScrollSpyList>
    </template>
  </GhostScrollSpy>

  <GhostScrollSpy :model-value="active" @update:model-value="handleModel" />

  <!-- @vue-expect-error beforeFirst is 'first' or 'none'. -->
  <GhostScrollSpy before-first="last" />

  <!-- @vue-expect-error The active section is an id, not an index. -->
  <GhostScrollSpy :model-value="0" />
</template>
