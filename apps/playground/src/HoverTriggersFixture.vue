<script setup lang="ts">
/**
 * Test-only fixture for `/hover-triggers.html`: hover card and tooltip triggers
 * rendered as native links. Each link points back at this page with its own
 * query string, so following one is a real document navigation that the e2e
 * spec can read from the URL.
 */
import {
  GhostHoverCard,
  GhostHoverCardContent,
  GhostHoverCardTrigger,
  GhostLink,
  GhostTooltip,
  GhostTooltipContent,
  GhostTooltipTrigger,
} from '@ghostvue/vue'
</script>

<template>
  <h1>Hover trigger fixture</h1>

  <section aria-label="Hover card links">
    <button type="button">Before hover card link</button>
    <GhostHoverCard :open-delay="100" :close-delay="100">
      <GhostHoverCardTrigger as="a" href="?visited=profile">
        Profile
      </GhostHoverCardTrigger>
      <GhostHoverCardContent
        class="hover-trigger-surface"
        data-testid="card-content"
        placement="right"
        :offset="8"
      >
        Maintains the release tooling.
      </GhostHoverCardContent>
    </GhostHoverCard>

    <GhostHoverCard :open-delay="0">
      <GhostHoverCardTrigger as="a" href="?visited=archive" disabled>
        Archive
      </GhostHoverCardTrigger>
      <GhostHoverCardContent data-testid="disabled-card-content">
        Should stay hidden.
      </GhostHoverCardContent>
    </GhostHoverCard>
  </section>

  <!-- Tapped by the touch tests; a real `openDelay` keeps their timing honest. -->
  <section aria-label="Touch triggers">
    <GhostHoverCard>
      <GhostHoverCardTrigger>Button preview</GhostHoverCardTrigger>
      <GhostHoverCardContent
        class="hover-trigger-surface"
        data-testid="touch-button-content"
        placement="right"
        :offset="8"
      >
        Shown from a button.
      </GhostHoverCardContent>
    </GhostHoverCard>

    <GhostHoverCard>
      <GhostHoverCardTrigger as="a" href="?visited=touch">
        Link preview
      </GhostHoverCardTrigger>
      <GhostHoverCardContent
        class="hover-trigger-surface"
        data-testid="touch-link-content"
        placement="right"
        :offset="8"
      >
        Shown from a link.
      </GhostHoverCardContent>
    </GhostHoverCard>

    <!-- Stays on the page, as a client-side router's link does. -->
    <GhostHoverCard>
      <GhostHoverCardTrigger as="a" href="?visited=route" @click.prevent>
        Route preview
      </GhostHoverCardTrigger>
      <GhostHoverCardContent
        class="hover-trigger-surface"
        data-testid="touch-route-content"
        placement="right"
        :offset="8"
      >
        Shown from a link that keeps the page.
      </GhostHoverCardContent>
    </GhostHoverCard>

    <!-- A component that renders the link, as `RouterLink` does. -->
    <GhostHoverCard>
      <GhostHoverCardTrigger
        :as="GhostLink"
        href="?visited=component"
        @click.prevent
      >
        Component preview
      </GhostHoverCardTrigger>
      <GhostHoverCardContent
        class="hover-trigger-surface"
        data-testid="touch-component-content"
        placement="right"
        :offset="8"
      >
        Shown from a link component.
      </GhostHoverCardContent>
    </GhostHoverCard>

    <!-- A delay shorter than a tap, which would open while the finger is down. -->
    <GhostHoverCard :open-delay="50">
      <GhostHoverCardTrigger as="a" href="?visited=quick" @click.prevent>
        Quick preview
      </GhostHoverCardTrigger>
      <GhostHoverCardContent
        class="hover-trigger-surface"
        data-testid="touch-quick-content"
        placement="right"
        :offset="8"
      >
        Shown almost at once.
      </GhostHoverCardContent>
    </GhostHoverCard>
  </section>

  <section aria-label="Tooltip links">
    <button type="button">Before tooltip link</button>
    <GhostTooltip :delay-duration="100" :close-delay="100">
      <GhostTooltipTrigger as="a" href="?visited=changelog">
        Changelog
      </GhostTooltipTrigger>
      <GhostTooltipContent
        class="hover-trigger-surface"
        data-testid="tooltip-content"
        placement="right"
        :offset="8"
      >
        Updated with every release.
      </GhostTooltipContent>
    </GhostTooltip>

    <GhostTooltip :delay-duration="0">
      <GhostTooltipTrigger as="a" href="?visited=drafts" disabled>
        Drafts
      </GhostTooltipTrigger>
      <GhostTooltipContent data-testid="disabled-tooltip-content">
        Should stay hidden.
      </GhostTooltipContent>
    </GhostTooltip>
  </section>
</template>

<style>
section {
  align-items: center;
  display: flex;
  gap: 0.75rem;
  margin-block: 3rem;
}

.hover-trigger-surface {
  background: #ffffff;
  border: 1px solid #767676;
  color: #111111;
  padding: 0.75rem;
  z-index: 10;
}
</style>
