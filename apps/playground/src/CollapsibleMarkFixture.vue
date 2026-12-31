<script setup lang="ts">
/**
 * Test-only fixture for `/collapsible-mark.html`: every kind of trigger that
 * has the default mark, and every kind that must not get one.
 */
import {
  GhostAccordion,
  GhostAccordionContent,
  GhostAccordionItem,
  GhostAccordionTrigger,
  GhostButton,
  GhostCard,
  GhostCollapsible,
  GhostCollapsibleContent,
  GhostCollapsibleTrigger,
  GhostLink,
  GhostReasoning,
  GhostToolCall,
} from '@ghostvue/themes'
import {
  GhostCollapsible as HeadlessCollapsible,
  GhostCollapsibleContent as HeadlessCollapsibleContent,
  GhostCollapsibleTrigger as HeadlessCollapsibleTrigger,
} from '@ghostvue/vue'
</script>

<template>
  <h1>Collapsible mark fixture</h1>
  <div class="ghost-theme">
    <section aria-label="Default">
      <GhostCollapsible>
        <GhostCollapsibleTrigger class="ghost-mine">
          Details
        </GhostCollapsibleTrigger>
        <GhostCollapsibleContent>Text</GhostCollapsibleContent>
      </GhostCollapsible>
    </section>
    <section aria-label="Own mark">
      <GhostCollapsible>
        <GhostCollapsibleTrigger>
          Details
          <span data-part="expand-indicator" aria-hidden="true">+</span>
        </GhostCollapsibleTrigger>
        <GhostCollapsibleContent>Text</GhostCollapsibleContent>
      </GhostCollapsible>
    </section>
    <section aria-label="Button">
      <GhostCollapsible>
        <GhostCollapsibleTrigger :as="GhostButton">
          Details
        </GhostCollapsibleTrigger>
        <GhostCollapsibleContent>Text</GhostCollapsibleContent>
      </GhostCollapsible>
    </section>
    <section aria-label="Link">
      <GhostCollapsible>
        <GhostCollapsibleTrigger :as="GhostLink" href="#details">
          Details
        </GhostCollapsibleTrigger>
        <GhostCollapsibleContent>Text</GhostCollapsibleContent>
      </GhostCollapsible>
    </section>
    <section aria-label="Plain">
      <GhostCollapsible>
        <GhostCollapsibleTrigger>Details</GhostCollapsibleTrigger>
        <GhostCollapsibleContent variant="plain">Text</GhostCollapsibleContent>
      </GhostCollapsible>
    </section>
    <section aria-label="Apart">
      <GhostCollapsible>
        <GhostCollapsibleTrigger>Details</GhostCollapsibleTrigger>
        <p>Something between</p>
        <GhostCollapsibleContent>Text</GhostCollapsibleContent>
      </GhostCollapsible>
    </section>
    <section aria-label="Disabled">
      <GhostCollapsible disabled>
        <GhostCollapsibleTrigger>Details</GhostCollapsibleTrigger>
        <GhostCollapsibleContent>Text</GhostCollapsibleContent>
      </GhostCollapsible>
    </section>
    <section aria-label="Headless">
      <HeadlessCollapsible>
        <HeadlessCollapsibleTrigger>Details</HeadlessCollapsibleTrigger>
        <HeadlessCollapsibleContent>Text</HeadlessCollapsibleContent>
      </HeadlessCollapsible>
    </section>
    <section aria-label="Accordion">
      <GhostAccordion type="single" collapsible>
        <GhostAccordionItem value="a">
          <GhostAccordionTrigger>Details</GhostAccordionTrigger>
          <GhostAccordionContent>Text</GhostAccordionContent>
        </GhostAccordionItem>
      </GhostAccordion>
    </section>
    <section aria-label="Reasoning">
      <GhostReasoning>Text</GhostReasoning>
    </section>
    <section aria-label="Tool call">
      <GhostToolCall call-id="a" name="search" status="complete" :input="{}" />
    </section>
    <section aria-label="Card link">
      <GhostCard as="a" href="#report">
        <template #header>Q3 report</template>
        Revenue by region
      </GhostCard>
    </section>
  </div>
  <!-- Without a theme host and `data-themed`, the wrapper has no look at all. -->
  <section aria-label="No theme">
    <GhostCollapsible>
      <GhostCollapsibleTrigger class="own-sign"
        >Details</GhostCollapsibleTrigger
      >
      <GhostCollapsibleContent>Text</GhostCollapsibleContent>
    </GhostCollapsible>
  </section>
</template>

<style scoped>
.own-sign::after {
  content: '+';
}
</style>
