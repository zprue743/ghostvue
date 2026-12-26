<script setup lang="ts">
/**
 * Test-only fixture for `/collapsible-focus.html`: panels that close from a
 * button inside them, so the e2e spec can follow the focus in a real browser.
 * The registered examples close from their trigger only.
 */
import { ref } from 'vue'

import {
  GhostAccordion,
  GhostAccordionContent,
  GhostAccordionItem,
  GhostAccordionTrigger,
  GhostCollapsible,
  GhostCollapsibleContent,
  GhostCollapsibleTrigger,
} from '@ghostvue/vue'

const surfaces = [
  { name: 'Headless', attrs: {} },
  { name: 'Themed', attrs: { 'data-themed': '' } },
]

const open = ref<Record<string, boolean>>({ Headless: true, Themed: true })
const single = ref<string | undefined>('a')
const multiple = ref(['a', 'b'])
</script>

<template>
  <h1>Collapsible focus fixture</h1>
  <div v-for="{ name, attrs } in surfaces" :key="name">
    <section :aria-label="`${name} toggle`">
      <GhostCollapsible v-slot="{ toggle }" default-open>
        <GhostCollapsibleTrigger v-bind="attrs">
          Details
        </GhostCollapsibleTrigger>
        <GhostCollapsibleContent v-bind="attrs">
          <button type="button" @click="toggle">Show less</button>
        </GhostCollapsibleContent>
      </GhostCollapsible>
    </section>

    <section :aria-label="`${name} controlled`">
      <GhostCollapsible v-model:open="open[name]">
        <GhostCollapsibleTrigger v-bind="attrs">
          Details
        </GhostCollapsibleTrigger>
        <GhostCollapsibleContent v-bind="attrs">
          <button v-if="open[name]" type="button" @click="open[name] = false">
            Show less
          </button>
        </GhostCollapsibleContent>
      </GhostCollapsible>
    </section>
  </div>

  <section aria-label="Single accordion">
    <GhostAccordion v-model="single" type="single" collapsible>
      <GhostAccordionItem value="a">
        <GhostAccordionTrigger data-themed>First</GhostAccordionTrigger>
        <GhostAccordionContent data-themed>
          <button type="button" @click="single = 'b'">Next section</button>
        </GhostAccordionContent>
      </GhostAccordionItem>
      <GhostAccordionItem value="b">
        <GhostAccordionTrigger data-themed>Second</GhostAccordionTrigger>
        <GhostAccordionContent data-themed>Second text</GhostAccordionContent>
      </GhostAccordionItem>
    </GhostAccordion>
  </section>

  <section aria-label="Multiple accordion">
    <GhostAccordion v-model="multiple" type="multiple">
      <GhostAccordionItem value="a">
        <GhostAccordionTrigger>First</GhostAccordionTrigger>
        <GhostAccordionContent>
          <button type="button" @click="multiple = ['b']">Done</button>
        </GhostAccordionContent>
      </GhostAccordionItem>
      <GhostAccordionItem value="b">
        <GhostAccordionTrigger>Second</GhostAccordionTrigger>
        <GhostAccordionContent>Second text</GhostAccordionContent>
      </GhostAccordionItem>
    </GhostAccordion>
  </section>
</template>
