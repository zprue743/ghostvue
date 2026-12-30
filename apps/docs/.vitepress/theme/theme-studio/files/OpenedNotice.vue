<script setup lang="ts">
import { computed } from 'vue'

import { GhostButton, GhostInlineAlert } from '@ghostvue/themes'

import type { ThemeStudio } from '../use-theme-studio'
import { data as version } from './studio-version.data'

/*
 * What someone should know about the theme that they opened: that a link took
 * the place of their work, and what is not as it was in the file. The page
 * announces the opening itself.
 */
const props = defineProps<{ studio: ThemeStudio }>()

const { opened, linkProblem } = props.studio

/** Names of unknown settings come from outside, and can be long or many. */
const NAMES = 8
const NAME_LENGTH = 40

const leftOut = computed(() => {
  const names = opened.value?.leftOut ?? []
  const shown = names
    .slice(0, NAMES)
    .map((name) =>
      name.length > NAME_LENGTH ? `${name.slice(0, NAME_LENGTH)}…` : name,
    )
  const more = names.length - shown.length
  return [...shown, ...(more > 0 ? [`${String(more)} more`] : [])].join(', ')
})
const otherVersion = computed(() => {
  const made = opened.value?.version
  return made === version.label ? undefined : made
})
const replacedByLink = computed(
  () => opened.value?.fromLink === true && opened.value.replaced,
)
const visible = computed(
  () =>
    linkProblem.value !== '' ||
    (opened.value !== undefined &&
      (replacedByLink.value ||
        leftOut.value !== '' ||
        otherVersion.value !== undefined)),
)
</script>

<template>
  <GhostInlineAlert
    v-if="visible"
    :tone="linkProblem ? 'danger' : leftOut ? 'warning' : 'neutral'"
    :heading-level="2"
  >
    <template #title>{{
      linkProblem ? 'The link did not open' : `${opened?.settings.name} is open`
    }}</template>
    <template #message>
      <p v-if="linkProblem">
        {{ linkProblem }} Your own settings are unchanged. To try again, open
        the link again.
      </p>
      <template v-else>
        <p v-if="replacedByLink">Undo brings back your own settings.</p>
        <p v-if="leftOut">
          Left out, because Theme Studio does not know them or their value is
          wrong: {{ leftOut }}.
        </p>
        <p v-if="otherVersion">
          The file was made with @ghostvue/themes {{ otherVersion }}. A new
          export uses {{ version.label }}, so some things can look different.
        </p>
      </template>
    </template>
    <template #actions>
      <GhostButton
        variant="outline"
        tone="neutral"
        size="sm"
        @click="studio.dismissOpened"
        >Dismiss</GhostButton
      >
    </template>
  </GhostInlineAlert>
</template>
