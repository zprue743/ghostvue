<script setup lang="ts">
import {
  GhostAccordion,
  GhostAccordionContent,
  GhostAccordionItem,
  GhostAccordionTrigger,
} from '@ghostvue/vue'
</script>

<template>
  <GhostAccordion
    class="accordion"
    type="single"
    collapsible
    :heading-level="2"
    default-value="shipping"
  >
    <GhostAccordionItem value="shipping">
      <GhostAccordionTrigger>Shipping regions</GhostAccordionTrigger>
      <GhostAccordionContent>
        <p>
          Carriers schedule pickup across the west coast hubs every weekday.
        </p>
      </GhostAccordionContent>
    </GhostAccordionItem>
    <GhostAccordionItem value="returns">
      <GhostAccordionTrigger>Returns window</GhostAccordionTrigger>
      <GhostAccordionContent>
        <p>
          Return labels stay valid for thirty days after delivery confirmation.
        </p>
      </GhostAccordionContent>
    </GhostAccordionItem>
    <GhostAccordionItem value="warranty">
      <GhostAccordionTrigger>Warranty terms</GhostAccordionTrigger>
      <GhostAccordionContent>
        <p>
          Hardware coverage includes replacement parts for manufacturing faults.
        </p>
      </GhostAccordionContent>
    </GhostAccordionItem>
  </GhostAccordion>
</template>

<style scoped>
/* Bare state styles keyed on the parts' data hooks; copy and restyle. */
.accordion [data-part='item'] {
  border-block-end: 1px solid var(--ghost-border-default, GrayText);
}

/* The heading resets undo browser and docs prose heading styles. */
.accordion [data-part='header'] {
  margin: 0;
  border: 0;
  padding: 0;
  font-size: 1rem;
}

.accordion [data-part='trigger'] {
  display: flex;
  justify-content: space-between;
  inline-size: 100%;
  padding: 0.5rem 0;
  border: 0;
  background: none;
  color: inherit;
  font: inherit;
  text-align: start;
}

.accordion [data-part='trigger']::after {
  content: '+';
}

.accordion [data-part='trigger'][data-state='open']::after {
  content: '\2212';
}

.accordion [data-part='trigger']:disabled {
  opacity: 0.5;
}
</style>
