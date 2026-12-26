<script setup lang="ts">
import { useTemplateRef } from 'vue'

import {
  GhostCitation,
  type GhostCitationExposed,
  type GhostCitationMessages,
  type GhostCitationProps,
  type GhostCitationSource,
} from '../src'

import { markUsed } from './mark-used'

const citation = useTemplateRef<GhostCitationExposed>('citation')

const messages: GhostCitationMessages = {
  label: ({ index, title, host, newTab }) =>
    `${String(index)} ${title ?? host ?? ''} ${newTab ? 'new tab' : ''}`,
}

// @ts-expect-error a citation needs an address
const noAddress: GhostCitationProps = { index: 1 }

function takesSource(source: GhostCitationSource): string {
  return source.host ?? String(source.index)
}

markUsed([citation, noAddress])
</script>

<template>
  <GhostCitation
    id="cite-1"
    ref="citation"
    :index="1"
    href="https://example.org"
    title="Tower facts"
    :messages="messages"
    target="_blank"
    rel="nofollow"
    @click="(event: MouseEvent) => markUsed([event])"
  >
    <template #default="source">{{ takesSource(source) }}</template>
    <template #preview="{ description, ...source }">
      {{ takesSource(source) }} {{ description?.length }}
    </template>
  </GhostCitation>
  <!-- @vue-expect-error index is required -->
  <GhostCitation href="https://example.org" />
</template>
