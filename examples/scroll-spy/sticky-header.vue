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
  text: string[]
}

/*
 * What a CMS or a Markdown build gives you: ids, titles and the text. The list
 * of links comes from the same data, so it is in the server's HTML too.
 */
const guide: GuideSection[] = [
  {
    id: 'backup-schedule',
    title: 'Choose a schedule',
    text: [
      'Daily backups suit most projects. Pick hourly ones for a database that people write to all day.',
      'Backups run at a quiet hour in the region of the project. Moving a project moves the hour with it.',
      'A backup that takes longer than its interval skips the next run instead of overlapping it.',
    ],
  },
  {
    id: 'backup-keep',
    title: 'Decide how long to keep them',
    text: ['Thirty days is the default.'],
  },
  {
    id: 'backup-region',
    title: 'Copy to a second region',
    text: ['Turn this on for production.'],
  },
  {
    id: 'backup-restore',
    title: 'Practise a restore',
    text: [
      'Restore into a new project first, never over the one that is running, and compare a few records by hand.',
      'Write down how long it took. That number is the outage you can promise.',
      'Check what a restore leaves out. Secrets, scheduled jobs and files in storage often live outside the database, and each needs its own copy.',
      'Keep the steps where the person on call can read them while the project is down.',
      'Repeat it every quarter, and after each change of the schema.',
    ],
  },
  {
    id: 'backup-alerts',
    title: 'Hear about a failure',
    text: ['Send failed runs to the channel that the on-call engineer reads.'],
  },
]

const outline = guide.map(({ id, title }) => ({ id, title }))

// The guide scrolls in its own panel here. A page that scrolls in the window
// leaves `container` out and sets `scroll-padding-top` on `html`.
const panel = ref<HTMLElement | null>(null)
</script>

<template>
  <div class="guide-frame">
    <div class="guide">
      <!--
        A linked section stops 80px below the top, under the 64px header. The
        reading line is a few pixels lower, so that section is the marked one,
        however short it is.
      -->
      <GhostScrollSpy
        label="On this page"
        :container="panel"
        :probe-offset="88"
        class="vp-raw"
      >
        <GhostScrollSpyList>
          <GhostScrollSpyItem v-for="entry in outline" :key="entry.id">
            <GhostScrollSpyLink :target="entry.id">
              {{ entry.title }}
            </GhostScrollSpyLink>
          </GhostScrollSpyItem>
        </GhostScrollSpyList>
      </GhostScrollSpy>

      <div
        ref="panel"
        class="guide__panel"
        role="region"
        aria-label="Backups"
        tabindex="0"
      >
        <div class="guide__header">Backups</div>
        <section
          v-for="section in guide"
          :id="section.id"
          :key="section.id"
          tabindex="-1"
          class="guide__section"
        >
          <h2>{{ section.title }}</h2>
          <p v-for="line in section.text" :key="line">{{ line }}</p>
        </section>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* The layout below follows the width of this box, not of the window. */
.guide-frame {
  container: guide-frame / inline-size;
}

.guide {
  display: grid;
  gap: var(--ghost-space-stack-md);
}

/*
 * Pixels on purpose, for all three numbers. With rem, a larger browser font
 * size moves the stop below the reading line.
 */
.guide__panel {
  block-size: 20rem;
  border: var(--ghost-border-hairline-width) solid var(--ghost-border-default);
  border-radius: var(--ghost-radius-md);
  color: var(--ghost-text-default);
  overflow-y: auto;
  scroll-padding-top: 80px; /* header 64px, plus space */
}

.guide__header {
  align-items: center;
  background: var(--ghost-surface-bg);
  block-size: 64px;
  border-block-end: var(--ghost-border-hairline-width) solid
    var(--ghost-border-default);
  box-sizing: border-box;
  display: flex;
  font-weight: var(--ghost-type-weight-semibold);
  inset-block-start: 0;
  padding-inline: var(--ghost-space-inset-md);
  position: sticky;
}

.guide__section {
  margin: var(--ghost-space-inset-md);
}

.guide__section h2 {
  font-size: var(--ghost-type-size-md);
  line-height: var(--ghost-type-line-snug);
  margin: 0;
}

.guide__section p {
  color: var(--ghost-text-muted);
  font-size: var(--ghost-type-size-sm);
  line-height: var(--ghost-type-line-normal);
  margin: var(--ghost-space-gap-sm) 0 0;
}

.guide__panel:focus-visible,
.guide__section:focus-visible {
  outline: var(--ghost-focus-ring-width) solid var(--ghost-focus-ring-color);
  outline-offset: 2px;
}

@container guide-frame (min-width: 34rem) {
  .guide {
    grid-template-columns: max-content minmax(0, 1fr);
  }
}
</style>
