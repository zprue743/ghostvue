<script setup lang="ts">
import {
  GhostButton,
  GhostCheckbox,
  GhostSwitch,
  GhostTabs,
  GhostTabsContent,
  GhostTabsList,
  GhostTabsTrigger,
} from '@ghostvue/vue'
import { computed, h, ref, type FunctionalComponent } from 'vue'

import {
  landingConsumerCss,
  type LandingConsumerId,
} from './landing-consumer-css'

/*
 * Headless side of the landing page's themed and headless comparison. It
 * renders the `@ghostvue/vue` primitives inline rather than through the
 * `<id>/basic` examples, because those examples carry their own scoped CSS:
 * here the consumer snippet from `landing-consumer-css` must be the only
 * styling, so what the reader sees printed beside the preview is the whole
 * story. Content mirrors each themed example so the two sides compare the
 * same component.
 */
const { id } = defineProps<{ id: LandingConsumerId }>()

/*
 * The snippet is nested under this preview's root (CSS nesting), so it styles
 * only these primitives and never the themed side or the rest of the page.
 * `innerHTML` keeps the server-rendered text unescaped: interpolated text
 * inside `<style>` would arrive as `&#39;` entities, which CSS does not
 * decode, and the preview would hydrate unstyled.
 */
const scopedCss = computed(
  () => `[data-landing-consumer-preview] {\n${landingConsumerCss[id]}\n}`,
)

const ConsumerStyle: FunctionalComponent<{ css: string }> = (props) =>
  h('style', { 'data-landing-consumer-css': '', innerHTML: props.css })

const unchecked = ref(false)
const checked = ref(true)
const mixed = ref(false)
// Mixed until the first click, the way a select-all leaves it once resolved.
const isMixed = ref(true)
</script>

<template>
  <div class="ghost-landing__consumer" :data-landing-consumer-preview="id">
    <ConsumerStyle :css="scopedCss" />

    <GhostTabs v-if="id === 'tabs'" default-value="overview">
      <!-- GhostTabs renders no element; this block stacks list and panel. -->
      <div class="ghost-landing__consumer-stack">
        <GhostTabsList class="my-tabs" aria-label="Project">
          <GhostTabsTrigger value="overview">Overview</GhostTabsTrigger>
          <GhostTabsTrigger value="members">Members</GhostTabsTrigger>
          <GhostTabsTrigger value="audit">Audit log</GhostTabsTrigger>
        </GhostTabsList>
        <GhostTabsContent value="overview">
          Workspace summary and usage snapshots.
        </GhostTabsContent>
        <GhostTabsContent value="members">
          Invite collaborators and manage roles.
        </GhostTabsContent>
        <GhostTabsContent value="audit">
          Review sign-in events from the past 30 days.
        </GhostTabsContent>
      </div>
    </GhostTabs>

    <div v-else-if="id === 'switch'" class="ghost-landing__consumer-settings">
      <label for="landing-consumer-dark-mode">Dark mode</label>
      <GhostSwitch id="landing-consumer-dark-mode" class="my-switch" />
      <label for="landing-consumer-alerts">Danger alerts</label>
      <GhostSwitch
        id="landing-consumer-alerts"
        class="my-switch"
        default-value
      />
    </div>

    <div v-else-if="id === 'checkbox'" class="ghost-landing__consumer-stack">
      <label class="ghost-landing__consumer-option">
        <GhostCheckbox v-model="unchecked" class="my-checkbox" />
        Unchecked
      </label>
      <label class="ghost-landing__consumer-option">
        <GhostCheckbox v-model="checked" class="my-checkbox" />
        Checked
      </label>
      <label class="ghost-landing__consumer-option">
        <GhostCheckbox
          v-model="mixed"
          class="my-checkbox"
          :indeterminate="isMixed"
          @update:model-value="isMixed = false"
        />
        Mixed
      </label>
    </div>

    <div v-else class="ghost-landing__consumer-row">
      <GhostButton class="my-button">Delete</GhostButton>
      <GhostButton class="my-button" disabled>Archive</GhostButton>
    </div>
  </div>
</template>
