<script setup lang="ts">
import { ref } from 'vue'

import {
  GhostScrollSpy,
  GhostScrollSpyItem,
  GhostScrollSpyLink,
  GhostScrollSpyList,
} from '@ghostvue/themes'

interface GuideSection {
  id: string
  title: string
  paragraphs: string[]
}

const sections: GuideSection[] = [
  {
    id: 'trip-pack',
    title: 'Pack the essentials',
    paragraphs: [
      'Lay out water, a map, a headlamp, and a warm layer before anything else goes in the bag.',
      'Weigh the pack once it is full. If it is more than a fifth of your weight, take something out.',
    ],
  },
  {
    id: 'trip-route',
    title: 'Choose a route',
    paragraphs: [
      'Pick a loop you can finish with two hours of daylight to spare, and note the points where you can turn back.',
      'Leave the route and your expected return time with someone who is staying home.',
    ],
  },
  {
    id: 'trip-weather',
    title: 'Check the weather',
    paragraphs: [
      'Look at the forecast for the summit, not the trailhead. Wind and cloud change faster up high.',
    ],
  },
]

// The guide scrolls inside its own panel, so the rail tracks this element.
const guide = ref<HTMLElement | null>(null)
</script>

<template>
  <div class="trip-guide-frame">
    <div class="trip-guide">
      <!--
        The hero fills the panel, so the reader starts above every section.
        `before-first="none"` keeps every link inactive until the first section
        reaches the reading line, including in server-rendered markup, instead
        of marking "Pack the essentials" as the current location on the hero.
        `vp-raw` keeps the VitePress router from handling the fragment links.
      -->
      <GhostScrollSpy
        label="Guide sections"
        :container="guide"
        :probe-offset="64"
        before-first="none"
        class="trip-guide__rail vp-raw"
      >
        <GhostScrollSpyList>
          <GhostScrollSpyItem
            v-for="section in sections"
            :key="section.id"
            :target="section.id"
          >
            <GhostScrollSpyLink :target="section.id">
              {{ section.title }}
            </GhostScrollSpyLink>
          </GhostScrollSpyItem>
        </GhostScrollSpyList>
      </GhostScrollSpy>

      <!--
        A scrollable region needs a name and a Tab stop so keyboard users can
        scroll it with the arrow keys.
      -->
      <div
        ref="guide"
        class="trip-guide__scroller"
        role="region"
        aria-label="Plan a day hike"
        tabindex="0"
      >
        <article class="trip-guide__article">
          <header class="trip-guide__hero">
            <p class="trip-guide__eyebrow">Trail guide</p>
            <h2 class="trip-guide__title">Plan a day hike</h2>
            <p class="trip-guide__copy">
              Three checks before you leave the trailhead. Scroll down to start.
            </p>
          </header>
          <!-- tabindex="-1" lets link activation move focus into the section. -->
          <section
            v-for="section in sections"
            :id="section.id"
            :key="section.id"
            tabindex="-1"
            class="trip-guide__section"
          >
            <h3 class="trip-guide__heading">{{ section.title }}</h3>
            <p
              v-for="paragraph in section.paragraphs"
              :key="paragraph"
              class="trip-guide__copy"
            >
              {{ paragraph }}
            </p>
          </section>
        </article>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* The layout below follows the width of this box, not of the window. */
.trip-guide-frame {
  container: trip-guide-frame / inline-size;
}

/* Phones stack the rail above the guide, so every link stays on screen. */
.trip-guide {
  --trip-guide-panel-size: 20rem;
  /* Height inside the panel's padding and border. */
  --trip-guide-inner-size: calc(
    var(--trip-guide-panel-size) - 2 * var(--ghost-space-inset-sm) - 2 *
      var(--ghost-border-hairline-width)
  );

  display: grid;
  gap: var(--ghost-space-stack-md);
}

.trip-guide__rail {
  align-self: start;
}

.trip-guide__scroller {
  box-sizing: border-box;
  block-size: var(--trip-guide-panel-size);
  overflow-y: auto;
  padding: var(--ghost-space-inset-sm);
  border: var(--ghost-border-hairline-width) solid var(--ghost-border-default);
  border-radius: var(--ghost-radius-md);
  /* Land section headings a little below the panel edge after a jump. */
  scroll-padding-block-start: var(--ghost-space-inset-sm);
}

.trip-guide__scroller:focus-visible,
.trip-guide__section:focus-visible {
  outline: var(--ghost-focus-ring-width) solid var(--ghost-focus-ring-color);
  outline-offset: 2px;
}

.trip-guide__article {
  display: grid;
  gap: var(--ghost-space-stack-lg);
}

/* A full-panel hero: the first section starts below the visible area. */
.trip-guide__hero {
  display: grid;
  align-content: center;
  gap: var(--ghost-space-gap-sm);
  min-block-size: var(--trip-guide-inner-size);
  text-align: center;
}

.trip-guide__eyebrow {
  margin: 0;
  color: var(--ghost-text-muted);
  font-size: var(--ghost-type-size-xs);
  font-weight: var(--ghost-type-weight-semibold);
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.trip-guide__title {
  margin: 0;
  color: var(--ghost-text-default);
  font-size: var(--ghost-type-size-xl);
  font-weight: var(--ghost-type-weight-semibold);
  line-height: var(--ghost-type-line-snug);
}

.trip-guide__section {
  display: grid;
  gap: var(--ghost-space-gap-sm);
  border-radius: var(--ghost-radius-sm);
}

/*
 * Give the last section a full panel of height, so a link jump can bring any
 * section to the top of the panel and keep its link active.
 */
.trip-guide__section:last-child {
  min-block-size: var(--trip-guide-inner-size);
  align-content: start;
}

.trip-guide__heading {
  margin: 0;
  color: var(--ghost-text-default);
  font-size: var(--ghost-type-size-md);
  font-weight: var(--ghost-type-weight-semibold);
  line-height: var(--ghost-type-line-snug);
}

.trip-guide__copy {
  margin: 0;
  color: var(--ghost-text-muted);
  font-size: var(--ghost-type-size-sm);
  line-height: var(--ghost-type-line-normal);
}

/* Wider previews put the rail beside the guide, sized to its longest link. */
@container trip-guide-frame (min-width: 34rem) {
  .trip-guide {
    --trip-guide-panel-size: 22rem;

    grid-template-columns: max-content minmax(0, 1fr);
  }
}
</style>
