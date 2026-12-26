<script setup lang="ts">
import { GhostBadge, GhostCard, GhostLink } from '@ghostvue/themes'
</script>

<template>
  <GhostCard class="plan" interactive="spotlight">
    <!--
      Only the face tilts. The card is the box the pointer is measured against,
      and a link that moves is harder to press, so both stay still.
    -->
    <div class="plan-face">
      <span class="plan-name">
        Team
        <GhostBadge tone="accent" size="sm">Popular</GhostBadge>
      </span>
      <span class="plan-price">$24 <small>per seat, monthly</small></span>
      <span>Shared projects, roles and a 90-day audit log.</span>
    </div>
    <template #footer>
      <GhostLink href="#choose-team" appearance="button" size="sm">
        Choose Team
      </GhostLink>
    </template>
  </GhostCard>
</template>

<style scoped>
.plan {
  max-inline-size: 20rem;
}

/*
 * The card is only ever `tracking` with a fine pointer and without reduced
 * motion, so none of this needs a media query.
 */
.plan-face {
  display: grid;
  gap: var(--ghost-space-gap-sm);
  transition: transform var(--ghost-motion-duration-fast)
    var(--ghost-motion-easing-standard);
}

.plan[data-interactive-state='tracking'] .plan-face {
  transform: perspective(60rem) rotateY(calc(var(--ghost-pointer-nx) * 4deg))
    rotateX(calc(var(--ghost-pointer-ny) * -4deg));
}

/* A glow under the pointer, cut down to the edge of the card by the mask. */
.plan::after {
  background: radial-gradient(
    10rem circle at var(--ghost-pointer-x) var(--ghost-pointer-y),
    var(--ghost-action-primary-bg),
    transparent
  );
  border-radius: inherit;
  content: '';
  inset: calc(-1 * var(--ghost-border-hairline-width));
  mask:
    linear-gradient(#000 0 0) content-box exclude,
    linear-gradient(#000 0 0);
  opacity: 0;
  padding: 2px;
  pointer-events: none;
  position: absolute;
  transition: opacity var(--ghost-motion-duration-fast)
    var(--ghost-motion-easing-standard);
}

.plan[data-interactive-state='tracking']::after {
  opacity: 1;
}

.plan-name {
  align-items: center;
  display: flex;
  font-weight: var(--ghost-type-weight-semibold);
  gap: var(--ghost-space-gap-sm);
}

.plan-price {
  font-size: var(--ghost-type-size-xl);
}

.plan-price small {
  color: var(--ghost-text-muted);
  font-size: var(--ghost-type-size-sm);
}
</style>
