<script setup lang="ts">
import { withBase } from 'vitepress'
import { onBeforeUnmount, onMounted, ref, useId, useTemplateRef } from 'vue'

/**
 * One screen on the examples index: a live, scaled-down render of the screen
 * above its title, one-line purpose and component list.
 *
 * - The default slot is the screen itself, the same component its page runs.
 *   It is laid out at {@link DESIGN_WIDTH} and scaled to the card, so it keeps
 *   its wide layout (the screens switch layout on container width, not the
 *   viewport's) and reads as a thumbnail of the real page.
 * - The preview is `inert` and `aria-hidden`: it is a picture of the screen,
 *   not a second copy of it. Nothing in it can take focus or a click, and
 *   assistive tech hears only the card's text.
 * - The title is the card's only link. Its hit area is stretched over the
 *   whole card, so a pointer can click anywhere, while keyboard and screen
 *   reader users meet one link named after the screen, described by its
 *   purpose.
 *
 * Theme, appearance and density come from the document, so the index's
 * controls restyle every card at once.
 */
const props = defineProps<{
  /** Screen title; the link text. */
  title: string
  /** Site path of the screen's page, e.g. `/examples/billing`. */
  link: string
  /** One-line purpose shown under the title. */
  purpose: string
  /** Component names the screen renders, in reading order. */
  components: readonly string[]
}>()

/*
 * Width the screen is laid out at before scaling. Wide enough for each
 * screen's desktop layout, close to the 72rem column its own page gives it.
 */
const DESIGN_WIDTH = 1152

const purposeId = useId()
const componentsLabelId = useId()

/*
 * The scale follows the frame's width. Until mount (and in the server render)
 * the stylesheet's fallback scale applies, sized for the narrowest grid
 * column, so the first paint is never wider than its card.
 */
const scale = ref<number | null>(null)
const frame = useTemplateRef<HTMLElement>('frame')
let observer: ResizeObserver | undefined

onMounted(() => {
  const element = frame.value
  if (!element) return
  const measure = () => {
    scale.value = element.clientWidth / DESIGN_WIDTH
  }
  measure()
  if (typeof ResizeObserver === 'undefined') return
  observer = new ResizeObserver(measure)
  observer.observe(element)
})

onBeforeUnmount(() => {
  observer?.disconnect()
})
</script>

<template>
  <article class="ghost-example-card" data-testid="example-card">
    <h2 class="ghost-example-card__title">
      <a
        class="ghost-example-card__link"
        :href="withBase(props.link)"
        :aria-describedby="purposeId"
        >{{ props.title }}</a
      >
    </h2>
    <p :id="purposeId" class="ghost-example-card__purpose">
      {{ props.purpose }}
    </p>
    <div class="ghost-example-card__built-with">
      <span
        :id="componentsLabelId"
        class="ghost-example-page__label ghost-example-card__label"
        >Built with</span
      >
      <ul
        class="ghost-example-card__components"
        :aria-labelledby="componentsLabelId"
      >
        <li v-for="name in props.components" :key="name">{{ name }}</li>
      </ul>
    </div>
    <!--
      First in the visual order, last in the DOM: the text above is what a
      reader navigates, and the preview is hidden from them anyway.
    -->
    <div
      ref="frame"
      class="ghost-example-card__preview"
      data-testid="example-card-preview"
      inert
      aria-hidden="true"
      :style="{
        '--ghost-example-card-design-width': `${DESIGN_WIDTH}px`,
        '--ghost-example-card-scale': scale ?? undefined,
      }"
    >
      <div class="ghost-example-card__screen">
        <slot />
      </div>
    </div>
  </article>
</template>

<style>
/*
 * Docs chrome, like the example page layout: reads semantic `--ghost-*`
 * tokens so it follows the flagship, with fixed rem spacing so the card
 * itself stays put while the reader changes density.
 */
.ghost-example-card {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  min-inline-size: 0;
  padding: 0 0 1rem;
  overflow: hidden;
  color: var(--ghost-surface-fg);
  background: var(--ghost-surface-bg);
  border: 1px solid var(--ghost-border-default);
  border-radius: var(
    --ghost-radius-lg,
    calc(0.5rem * var(--ghost-roundness, 1))
  );
}

.ghost-example-card > :not(.ghost-example-card__preview) {
  margin-inline: 1rem;
}

.ghost-example-card:hover {
  border-color: var(--vp-c-brand-1);
}

/* The link's focus ring is drawn on the whole card it stands for. */
.ghost-example-card:has(.ghost-example-card__link:focus-visible) {
  outline: 2px solid var(--ghost-focus-ring-color);
  outline-offset: 2px;
}

.ghost-example-card__title {
  margin-block: 0.25rem 0;
  font-family: var(--docs-font-display);
  font-size: 1.125rem;
  font-weight: 600;
  line-height: 1.4;
}

.ghost-example-card__link {
  color: inherit;
  text-decoration: none;
}

.ghost-example-card__link:focus-visible {
  outline: none;
}

/* Stretches the link's hit area over the card, preview included. */
.ghost-example-card__link::after {
  content: '';
  position: absolute;
  inset: 0;
  z-index: 1;
}

.ghost-example-card:hover .ghost-example-card__link {
  text-decoration: underline;
  text-decoration-thickness: 1px;
  text-underline-offset: 0.2em;
}

.ghost-example-card__purpose {
  margin-block: 0;
  color: var(--ghost-text-muted);
  font-size: 0.875rem;
  line-height: 1.6;
}

.ghost-example-card__built-with {
  display: grid;
  gap: 0.25rem;
}

.ghost-example-card__components {
  display: flex;
  flex-wrap: wrap;
  gap: 0.125rem 0.75rem;
  margin: 0;
  padding: 0;
  list-style: none;
  font-family: var(--docs-font-mono);
  font-size: 0.75rem;
  line-height: 1.6;
}

.ghost-example-card__preview {
  /* Sized for a narrow grid column until the card measures itself. */
  --ghost-example-card-scale: 0.28;

  position: relative;
  order: -1;
  /* Margins, not padding: the preview spans the card edge to edge. */
  margin-block-end: 0.5rem;
  aspect-ratio: 16 / 10;
  overflow: hidden;
  background: var(--ghost-surface-subtle-bg);
  border-block-end: 1px solid var(--ghost-border-default);
  pointer-events: none;
  user-select: none;
}

/*
 * Out of flow, so the unscaled screen's height cannot stretch the frame; the
 * frame keeps its aspect ratio and clips the screen below the fold.
 */
.ghost-example-card__screen {
  position: absolute;
  inset-block-start: 0;
  inset-inline-start: 0;
  box-sizing: border-box;
  inline-size: var(--ghost-example-card-design-width);
  padding: 2rem;
  transform: scale(var(--ghost-example-card-scale));
  transform-origin: top left;
}

[dir='rtl'] .ghost-example-card__screen {
  transform-origin: top right;
}
</style>
