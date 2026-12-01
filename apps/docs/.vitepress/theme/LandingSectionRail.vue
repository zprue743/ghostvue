<script setup lang="ts">
import {
  GhostScrollSpy,
  GhostScrollSpyItem,
  GhostScrollSpyLink,
  GhostScrollSpyList,
  type GhostScrollSpyActivateDetail,
} from '@ghostvue/vue'

import {
  landingSectionNumber,
  landingSections,
  type LandingSectionId,
} from './landing-motion'

const activeId = defineModel<LandingSectionId>({ default: 'hero' })
const emit = defineEmits<{ overview: [hero: HTMLElement] }>()

function updateActiveId(id: string | undefined): void {
  const section = landingSections.find((candidate) => candidate.id === id)
  if (section) activeId.value = section.id
}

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
