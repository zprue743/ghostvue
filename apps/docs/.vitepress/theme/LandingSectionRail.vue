<script setup lang="ts">
import { computed, ref } from 'vue'
import {
  GhostScrollSpy,
  GhostScrollSpyItem,
  GhostScrollSpyLink,
  GhostScrollSpyList,
} from '@ghostvue/vue'

const emit = defineEmits<{ overview: [] }>()

const sections = [
  { id: 'hero', label: 'Overview' },
  { id: 'layers', label: 'Layers' },
  { id: 'progression', label: 'Escape hatches' },
  { id: 'theming', label: 'Theming' },
  { id: 'components', label: 'Components' },
  { id: 'tooling', label: 'Agents & tooling' },
  { id: 'get-started', label: 'Get started' },
] as const

const activeId = ref<string | undefined>(sections[0].id)
const activeIndex = computed(() =>
  Math.max(
    0,
    sections.findIndex((section) => section.id === activeId.value),
  ),
)
const position = computed(() => String(activeIndex.value + 1).padStart(2, '0'))
const sectionCount = String(sections.length).padStart(2, '0')

function onActivate({ id }: { id: string }): void {
  if (id === sections[0].id) {
    emit('overview')
  }
}
</script>

<template>
  <!--
    Opt out of VitePress fragment handling so ScrollSpy owns target focus.
    An instant jump places the hero in view before its replay can paint.
  -->
  <GhostScrollSpy
    v-model="activeId"
    aria-labelledby="ghost-landing-rail-title"
    class="ghost-landing-rail vp-raw"
    scroll-behavior="instant"
    @activate="onActivate"
  >
    <div class="ghost-landing-rail__header">
      <span id="ghost-landing-rail-title">On this page</span>
      <!-- The current link conveys this position to assistive technology. -->
      <span aria-hidden="true" class="ghost-landing-rail__count">
        <span class="ghost-landing-rail__position">
          <Transition name="ghost-landing-rail-digit">
            <span :key="position">{{ position }}</span>
          </Transition>
        </span>
        <span>/</span>
        <span>{{ sectionCount }}</span>
      </span>
    </div>
    <div
      class="ghost-landing-rail__track"
      :style="{ '--_landing-rail-index': activeIndex }"
    >
      <svg
        class="ghost-landing-rail__ghost"
        viewBox="0 0 64 64"
        width="18"
        height="18"
        aria-hidden="true"
        focusable="false"
      >
        <path
          d="M32 8C19.85 8 10 17.85 10 30V54L17.33 47.5L24.67 54L32 47.5L39.33 54L46.67 47.5L54 54V30C54 17.85 44.15 8 32 8Z"
          fill="currentColor"
        />
        <circle cx="24.5" cy="28" r="3.4" />
        <circle cx="39.5" cy="28" r="3.4" />
      </svg>
      <GhostScrollSpyList>
        <GhostScrollSpyItem v-for="section in sections" :key="section.id">
          <GhostScrollSpyLink
            :target="section.id"
            class="ghost-landing-rail__link"
          >
            {{ section.label }}
          </GhostScrollSpyLink>
        </GhostScrollSpyItem>
      </GhostScrollSpyList>
    </div>
  </GhostScrollSpy>
</template>

<style src="./landing-section-rail.css"></style>
