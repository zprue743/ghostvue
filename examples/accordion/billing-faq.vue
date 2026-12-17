<script setup lang="ts">
import {
  GhostAccordion,
  GhostAccordionContent,
  GhostAccordionItem,
  GhostAccordionTrigger,
} from '@ghostvue/themes'

const questions = [
  {
    value: 'charge-date',
    question: 'When is my card charged?',
    answer:
      'On the first day of each billing period. The receipt goes to the billing contact on the account.',
  },
  {
    value: 'plan-change',
    question: 'Can I change plans mid-cycle?',
    answer:
      'Yes. Upgrades apply at once with a prorated charge; downgrades start with the next billing period.',
  },
  {
    value: 'refunds',
    question: 'How do refunds work?',
    answer:
      'Unused seats are credited to the next invoice. Annual plans are refundable within 14 days of renewal.',
  },
] as const
</script>

<template>
  <div class="billing-faq">
    <span class="billing-faq__title">Billing questions</span>
    <!--
      Single mode with `collapsible`: opening one answer closes the other,
      and the open answer can still be closed again.
    -->
    <GhostAccordion
      type="single"
      collapsible
      :heading-level="2"
      default-value="charge-date"
    >
      <GhostAccordionItem
        v-for="item in questions"
        :key="item.value"
        :value="item.value"
      >
        <GhostAccordionTrigger>
          <span class="billing-faq__question">{{ item.question }}</span>
          <!--
            Decorative: the trigger already exposes the state through
            aria-expanded, so the plus/minus is hidden from assistive
            technology and only mirrors that attribute visually.
            `data-part="expand-indicator"` replaces the themed trigger's
            default chevron, so the row shows one mark.
          -->
          <svg
            class="billing-faq__indicator"
            data-part="expand-indicator"
            viewBox="0 0 16 16"
            width="16"
            height="16"
            aria-hidden="true"
            focusable="false"
          >
            <path d="M3 8h10" />
            <path class="billing-faq__indicator-vertical" d="M8 3v10" />
          </svg>
        </GhostAccordionTrigger>
        <GhostAccordionContent>
          <span class="billing-faq__answer">{{ item.answer }}</span>
        </GhostAccordionContent>
      </GhostAccordionItem>
    </GhostAccordion>
  </div>
</template>

<style scoped>
.billing-faq {
  display: grid;
  gap: var(--ghost-space-stack-sm);
}

.billing-faq__title {
  color: var(--ghost-text-default);
  font-size: var(--ghost-type-size-md);
  font-weight: var(--ghost-type-weight-semibold);
  line-height: var(--ghost-type-line-snug);
}

.billing-faq__question {
  min-inline-size: 0;
}

.billing-faq__indicator {
  fill: none;
  flex: none;
  margin-inline-start: auto;
  stroke: currentColor;
  stroke-linecap: round;
  stroke-width: 1.5;
}

.billing-faq__indicator-vertical {
  transform-origin: center;
  transition: transform var(--ghost-motion-duration-fast) ease-out;
}

/* Expanded collapses the vertical stroke, turning the plus into a minus. */
[aria-expanded='true'] .billing-faq__indicator-vertical {
  transform: scaleY(0);
}

@media (prefers-reduced-motion: reduce) {
  .billing-faq__indicator-vertical {
    transition: none;
  }
}

.billing-faq__answer {
  color: var(--ghost-text-muted);
  font-size: var(--ghost-type-size-sm);
  line-height: var(--ghost-type-line-normal);
}
</style>
