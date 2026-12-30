<script setup lang="ts">
import { nextTick, ref, useTemplateRef } from 'vue'

import {
  GhostButton,
  GhostDialog,
  GhostDialogClose,
  GhostDialogContent,
  GhostDialogDescription,
  GhostDialogOverlay,
  GhostDialogTitle,
  GhostDialogTrigger,
  GhostField,
  GhostFieldError,
  GhostFileUpload,
  GhostFileUploadDropzone,
  GhostFileUploadTrigger,
  GhostTextarea,
} from '@ghostvue/themes'

import type { ThemeStudio } from '../use-theme-studio'
import { LARGEST_THEME } from './read-theme'

/* Takes up a theme again, from a file or from text. */
const props = defineProps<{ studio: ThemeStudio }>()

const open = ref(false)
const text = ref('')
/** Why the last file or text did not open, and which of the two it was. */
const problem = ref<{ from: 'file' | 'text'; message: string }>()
const field = useTemplateRef<HTMLElement>('field')

function start(next: boolean): void {
  if (!next) {
    props.studio.stopOpening()
    return
  }
  text.value = ''
  problem.value = undefined
}

async function read(from: 'file' | 'text', source: string): Promise<void> {
  // Emptied first, so that the same problem twice is said twice.
  problem.value = undefined
  const result = await props.studio.openTheme(source)
  if (result === 'outdated') return
  if (result === 'opened') {
    open.value = false
    return
  }
  problem.value = { from, message: result.problem }
  if (from === 'text') {
    await nextTick()
    field.value?.querySelector('textarea')?.focus()
  }
}

async function refuseFile(message: string): Promise<void> {
  problem.value = undefined
  await nextTick()
  problem.value = { from: 'file', message }
}

async function readFile([file]: readonly File[]): Promise<void> {
  if (!file) return
  if (file.size > LARGEST_THEME) {
    await refuseFile('This is too large for a theme.')
    return
  }
  let source: string
  try {
    source = await file.text()
  } catch {
    await refuseFile('Your browser could not read this file. Choose it again.')
    return
  }
  await read('file', source)
}
</script>

<template>
  <GhostDialog v-model:open="open" @update:open="start">
    <GhostDialogTrigger
      :as="GhostButton"
      variant="outline"
      tone="neutral"
      size="sm"
      >Open</GhostDialogTrigger
    >
    <GhostDialogOverlay />
    <GhostDialogContent class="theme-open">
      <GhostDialogTitle>Open a theme</GhostDialogTitle>
      <GhostDialogDescription>
        It takes the place of your current settings, and you can undo that. Only
        the settings come back, not changes that you made to the CSS by hand.
      </GhostDialogDescription>

      <GhostField
        v-slot="{ control }"
        label="File from Theme Studio"
        :invalid="problem?.from === 'file'"
      >
        <!-- It never keeps a file: each one is read and let go. -->
        <GhostFileUpload
          v-bind="control"
          accept=".css,.json"
          :max-files="1"
          :model-value="[]"
          @update:model-value="readFile"
          @reject="refuseFile('Choose one file that ends with .css or .json.')"
        >
          <GhostFileUploadDropzone>
            <GhostFileUploadTrigger>Choose a file</GhostFileUploadTrigger>
            <span>or drop it here. It stays on your device.</span>
          </GhostFileUploadDropzone>
        </GhostFileUpload>
        <!-- Said at once: focus is not on a field with this description. -->
        <GhostFieldError v-if="problem?.from === 'file'" role="alert">{{
          problem.message
        }}</GhostFieldError>
      </GhostField>

      <form
        ref="field"
        class="theme-open__paste"
        @submit.prevent="read('text', text)"
      >
        <GhostField
          v-slot="{ control }"
          label="CSS, JSON or a link"
          :error="problem?.from === 'text' ? problem.message : ''"
        >
          <GhostTextarea
            v-bind="control"
            v-model="text"
            :rows="4"
            autocapitalize="off"
            autocomplete="off"
            spellcheck="false"
          />
        </GhostField>
        <div class="theme-open__actions">
          <GhostDialogClose :as="GhostButton" variant="soft" tone="neutral"
            >Cancel</GhostDialogClose
          >
          <GhostButton type="submit">Open theme</GhostButton>
        </div>
      </form>
    </GhostDialogContent>
  </GhostDialog>
</template>

<style src="./theme-files.css"></style>
