<script setup lang="ts">
/**
 * Test-only fixture for `/collapsible-opening.html`: open panels of every kind
 * of themed disclosure, and closed ones to open by hand. The buttons at
 * the top hide and show all of them, and add one that is open.
 */
import {
  GhostAccordion,
  GhostAccordionContent,
  GhostAccordionItem,
  GhostAccordionTrigger,
  GhostCollapsible,
  GhostCollapsibleContent,
  GhostCollapsibleTrigger,
  GhostReasoning,
  GhostTree,
  GhostTreeGroup,
  GhostTreeItem,
  GhostTreeTrigger,
} from '@ghostvue/themes'
import { ref } from 'vue'

const hidden = ref(false)
const added = ref(false)
const states = [
  { name: 'Open', open: true },
  { name: 'Closed', open: false },
]
</script>

<template>
  <h1>Collapsible opening fixture</h1>
  <button type="button" @click="hidden = !hidden">Hide or show</button>
  <button type="button" @click="added = true">Add a panel</button>
  <div class="ghost-theme" :hidden="hidden">
    <section v-for="{ name, open } in states" :key="name" :aria-label="name">
      <GhostCollapsible :default-open="open">
        <GhostCollapsibleTrigger>{{ name }} panel</GhostCollapsibleTrigger>
        <GhostCollapsibleContent data-themed>Text</GhostCollapsibleContent>
      </GhostCollapsible>
      <GhostCollapsible :default-open="open">
        <GhostCollapsibleTrigger>{{ name }} list</GhostCollapsibleTrigger>
        <GhostCollapsibleContent as="ul"><li>Text</li></GhostCollapsibleContent>
      </GhostCollapsible>
      <GhostCollapsible :default-open="open">
        <GhostCollapsibleTrigger>{{ name }} lazy</GhostCollapsibleTrigger>
        <GhostCollapsibleContent data-themed lazy>Text</GhostCollapsibleContent>
      </GhostCollapsible>
      <GhostCollapsible v-slot="{ open: shown }" :default-open="open">
        <GhostCollapsibleTrigger>{{ name }} mounted</GhostCollapsibleTrigger>
        <GhostCollapsibleContent v-if="shown" data-themed
          >Text</GhostCollapsibleContent
        >
      </GhostCollapsible>
      <GhostAccordion
        type="single"
        collapsible
        :default-value="open ? 'a' : ''"
      >
        <GhostAccordionItem value="a">
          <GhostAccordionTrigger>{{ name }} item</GhostAccordionTrigger>
          <GhostAccordionContent>Text</GhostAccordionContent>
        </GhostAccordionItem>
      </GhostAccordion>
      <GhostReasoning :default-open="open">
        <template #label>{{ name }} reasoning</template>
        Text
      </GhostReasoning>
      <GhostTree
        :aria-label="`${name} tree`"
        :default-expanded="open ? ['a', 'b'] : []"
      >
        <GhostTreeItem value="a">
          <GhostTreeTrigger>{{ name }} branch</GhostTreeTrigger>
          <GhostTreeGroup>
            <GhostTreeItem value="b">
              <GhostTreeTrigger>{{ name }} inner branch</GhostTreeTrigger>
              <GhostTreeGroup>
                <GhostTreeItem value="c">
                  <GhostTreeTrigger>Leaf</GhostTreeTrigger>
                </GhostTreeItem>
              </GhostTreeGroup>
            </GhostTreeItem>
          </GhostTreeGroup>
        </GhostTreeItem>
      </GhostTree>
    </section>
    <GhostCollapsible v-if="added" default-open>
      <GhostCollapsibleTrigger>Added panel</GhostCollapsibleTrigger>
      <GhostCollapsibleContent data-themed>Text</GhostCollapsibleContent>
    </GhostCollapsible>
  </div>
</template>
