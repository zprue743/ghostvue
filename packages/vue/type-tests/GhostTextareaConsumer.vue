<script setup lang="ts">
import { useTemplateRef } from 'vue'

import { GhostTextarea, type GhostTextareaExposed } from '../src'

import { markUsed } from './mark-used'

const field = useTemplateRef<GhostTextareaExposed>('field')

function handleInput(event: Event) {
  markUsed((event.target as HTMLTextAreaElement).value)
}

function focusField() {
  field.value?.focus({ preventScroll: true })
}

function handleKeydown(event: KeyboardEvent) {
  markUsed(event.repeat)
}

markUsed(focusField)
</script>

<template>
  <GhostTextarea
    id="bio"
    ref="field"
    class="profile-bio"
    name="bio"
    form="profile-form"
    :rows="4"
    :maxlength="400"
    placeholder="About you"
    aria-describedby="bio-hint"
    data-size="lg"
    @input="handleInput"
  />
  <form id="composer-form">
    <GhostTextarea
      submit-on-enter
      enterkeyhint="send"
      aria-label="Message"
      @keydown.enter="handleKeydown"
    />
  </form>
</template>
