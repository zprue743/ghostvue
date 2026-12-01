<script setup lang="ts">
import {
  GhostScrollSpy,
  GhostScrollSpyItem,
  GhostScrollSpyLink,
  GhostScrollSpyList,
  type GhostScrollSpyActivateDetail,
} from '@ghostvue/vue'

import { onBeforeUnmount, onMounted, ref } from 'vue'

import {
  evenMarkerPositions,
  landingSectionNumber,
  landingSections,
  resolveLandingMarkerPositions,
  type LandingSectionId,
} from './landing-motion'

const activeId = defineModel<LandingSectionId>({ default: 'hero' })
const emit = defineEmits<{ overview: [hero: HTMLElement] }>()

function updateActiveId(id: string | undefined): void {
  const section = landingSections.find((candidate) => candidate.id === id)
  if (section) activeId.value = section.id
}

/*
 * The rail is drawn on the same scale as the browser scrollbar: the ghost
 * and the fill ride the page's overall scroll progress, and each marker sits
 * where its section's fragment target falls in the scroll range. Until the
 * client measures (and on the server), markers are evenly spaced.
 */
const markerPositions = ref(evenMarkerPositions(landingSections.length))
let resizeObserver: ResizeObserver | undefined
let frame = 0

function measureMarkers(): void {
  frame = 0
  const root = document.documentElement
  const targets = landingSections.map(({ id }) => {
    const section = document.getElementById(id)
    if (!section) return 0
    const margin = Number.parseFloat(
      getComputedStyle(section).scrollMarginBlockStart,
    )
    return (
      section.getBoundingClientRect().top +
      window.scrollY -
      (Number.isFinite(margin) ? margin : 0)
    )
  })
  markerPositions.value = resolveLandingMarkerPositions(
    targets,
    root.scrollHeight - root.clientHeight,
  )
}

function scheduleMeasure(): void {
  if (!frame) frame = requestAnimationFrame(measureMarkers)
}

onMounted(() => {
  measureMarkers()
  window.addEventListener('resize', scheduleMeasure, { passive: true })
  // Lazy demos and web fonts change section heights after mount.
  if (typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver(scheduleMeasure)
    resizeObserver.observe(document.body)
  }
})

onBeforeUnmount(() => {
  window.removeEventListener('resize', scheduleMeasure)
  resizeObserver?.disconnect()
  if (frame) cancelAnimationFrame(frame)
})

function onActivate({ id, element }: GhostScrollSpyActivateDetail): void {
  if (id === landingSections[0].id && element) emit('overview', element)
}
</script>

<template>
  <!--
    Opt out of VitePress's fragment handler so ScrollSpy can scroll smoothly,
    move focus, and switch to instant navigation for reduced motion.
  -->
  <GhostScrollSpy
    :model-value="activeId"
    class="ghost-landing-rail vp-raw"
    label="On this page"
    @activate="onActivate"
    @update:model-value="updateActiveId"
  >
    <template #default="{ activeId: currentId }">
      <span class="ghost-landing-rail__thread" aria-hidden="true">
        <span class="ghost-landing-rail__fill"></span>
        <span class="ghost-landing-rail__traveller">
          <span class="ghost-landing-rail__lean">
            <span :key="currentId" class="ghost-landing-rail__arrival">
              <svg
                class="ghost-landing-rail__ghost"
                viewBox="0 0 64 64"
                width="22"
                height="22"
                focusable="false"
              >
                <path
                  class="ghost-landing-rail__ghost-body"
                  d="M32 8C19.85 8 10 17.85 10 30V54L17.33 47.5L24.67 54L32 47.5L39.33 54L46.67 47.5L54 54V30C54 17.85 44.15 8 32 8Z"
                />
                <g class="ghost-landing-rail__ghost-eyes">
                  <circle cx="24.5" cy="27" r="3.4" />
                  <circle cx="39.5" cy="27" r="3.4" />
                </g>
              </svg>
            </span>
          </span>
        </span>
      </span>
      <GhostScrollSpyList class="ghost-landing-rail__list">
        <GhostScrollSpyItem
          v-for="(section, index) in landingSections"
          :key="section.id"
          class="ghost-landing-rail__item"
          :style="{ '--_rail-at': markerPositions[index] }"
        >
          <GhostScrollSpyLink
            :target="section.id"
            class="ghost-landing-rail__link"
          >
            <span class="ghost-landing-rail__label">
              <span class="ghost-landing-rail__number" aria-hidden="true">{{
                landingSectionNumber(index)
              }}</span>
              {{ section.label }}
            </span>
            <span class="ghost-landing-rail__marker" aria-hidden="true"></span>
          </GhostScrollSpyLink>
        </GhostScrollSpyItem>
      </GhostScrollSpyList>
    </template>
  </GhostScrollSpy>
</template>

<style src="./landing-section-rail.css"></style>
