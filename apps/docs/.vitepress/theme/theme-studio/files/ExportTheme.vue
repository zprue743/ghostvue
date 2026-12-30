<script setup lang="ts">
import { computed, nextTick, ref } from 'vue'

import {
  GhostButton,
  GhostCodeBlock,
  GhostCopyButton,
  GhostDialog,
  GhostDialogClose,
  GhostDialogContent,
  GhostDialogDescription,
  GhostDialogOverlay,
  GhostDialogTitle,
  GhostDialogTrigger,
  GhostInlineAlert,
  GhostSegmentedControl,
  GhostSegmentedControlItem,
} from '@ghostvue/themes'

import type { ThemeStudio } from '../use-theme-studio'
import { setupSteps, styleFolders, type AppKind } from './app-setup'
import { saveFile } from './save-file'
import { data as version } from './studio-version.data'
import {
  toCssFile,
  toJsonFile,
  toLink,
  toPaletteFile,
  toScript,
} from './theme-file'

/* The theme in the preview, as files for an app. */
const props = defineProps<{ studio: ThemeStudio }>()

const { shown, problemTitle } = props.studio

const name = computed(() => shown.value?.settings.name ?? '')
const theme = computed(
  () => shown.value && { ...shown.value, version: version.label },
)

const app = ref<AppKind>('vite')
const apps = [
  { value: 'vite', label: 'Vite' },
  { value: 'nuxt', label: 'Nuxt' },
] as const
const steps = computed(() =>
  shown.value ? setupSteps(app.value, shown.value.settings) : [],
)

/** What was saved last. It is on screen as well as announced. */
const saved = ref('')

async function save(file: string, type: string, text: string): Promise<void> {
  saveFile(file, type, text)
  // Emptied first, so that a second download is said as well.
  saved.value = ''
  await nextTick()
  saved.value = `${file} is saved to your downloads.`
}

function saveCss(): void {
  if (!theme.value) return
  void save(`${name.value}.css`, 'text/css', toCssFile(theme.value))
}

function savePalette(): void {
  if (!theme.value) return
  void save(`${name.value}.palette.css`, 'text/css', toPaletteFile(theme.value))
}

function saveJson(): void {
  if (!shown.value) return
  const text = toJsonFile(shown.value.settings)
  void save(`${name.value}.theme.json`, 'application/json', text)
}

const script = () =>
  shown.value ? toScript(shown.value.settings, styleFolders[app.value]) : ''
const json = () => (shown.value ? toJsonFile(shown.value.settings) : '')
const link = () =>
  shown.value ? toLink(shown.value.settings, window.location.href) : ''
</script>

<template>
  <GhostDialog @update:open="saved = ''">
    <GhostDialogTrigger :as="GhostButton" size="sm">Export</GhostDialogTrigger>
    <GhostDialogOverlay />
    <GhostDialogContent class="theme-export">
      <GhostDialogTitle>{{
        shown ? `Export ${name}` : 'Export your theme'
      }}</GhostDialogTitle>

      <GhostDialogDescription v-if="!shown">
        There is no theme to export yet. Close this and wait until the preview
        shows it.
      </GhostDialogDescription>
      <div
        v-else
        data-part="body"
        role="region"
        aria-label="Files and steps"
        class="theme-export__body"
      >
        <GhostInlineAlert v-if="problemTitle" tone="warning">
          <template #message>
            One of your settings has a problem, so this is your last working
            theme. The preview shows it too.
          </template>
        </GhostInlineAlert>
        <GhostInlineAlert v-if="version.unreleased">
          <template #message>
            This page has changes that are not released yet. With
            @ghostvue/themes {{ version.released }} from npm, some things can
            look different.
          </template>
        </GhostInlineAlert>

        <div class="theme-export__main">
          <GhostButton @click="saveCss">Download CSS</GhostButton>
          <p>
            One file with the whole theme. Your settings are in it as well, so
            you can open it here again and go on.
          </p>
        </div>

        <section aria-labelledby="theme-export-use">
          <div class="theme-export__heading">
            <h3 id="theme-export-use">Use it in your app</h3>
            <GhostSegmentedControl
              v-model="app"
              size="sm"
              aria-label="Your app"
            >
              <GhostSegmentedControlItem
                v-for="option in apps"
                :key="option.value"
                :value="option.value"
                >{{ option.label }}</GhostSegmentedControlItem
              >
            </GhostSegmentedControl>
          </div>
          <ol class="theme-export__steps">
            <li v-for="step in steps" :key="step.text">
              <p>{{ step.text }}</p>
              <GhostCodeBlock
                v-if="step.code"
                :code="step.code"
                :title="step.file"
              />
            </li>
          </ol>
        </section>

        <section aria-labelledby="theme-export-more">
          <h3 id="theme-export-more">Other formats</h3>
          <ul class="theme-export__formats">
            <li>
              <p>
                <strong>Link</strong>
                Opens a copy of this theme here. The settings are in the link
                itself and are not stored anywhere.
              </p>
              <GhostCopyButton
                :text="link"
                size="sm"
                tone="neutral"
                :messages="{ copied: 'Link copied' }"
                >Copy link</GhostCopyButton
              >
            </li>
            <li>
              <p>
                <strong>Script</strong>
                Makes the same CSS in your build, with
                <a href="/themes/define-theme#generate-a-theme">defineTheme</a>.
                Save it as theme.mjs in the folder of your app.
              </p>
              <GhostCopyButton
                :text="script"
                size="sm"
                tone="neutral"
                :messages="{ copied: 'Script copied' }"
                >Copy script</GhostCopyButton
              >
            </li>
            <li>
              <p>
                <strong>Settings</strong>
                Only the settings, as JSON. You can open them here again.
              </p>
              <span class="theme-export__actions">
                <GhostCopyButton
                  :text="json"
                  size="sm"
                  tone="neutral"
                  :messages="{ copied: 'Settings copied' }"
                  >Copy JSON</GhostCopyButton
                >
                <GhostButton
                  size="sm"
                  variant="outline"
                  tone="neutral"
                  @click="saveJson"
                  >Download JSON</GhostButton
                >
              </span>
            </li>
            <li>
              <p>
                <strong>Smaller CSS</strong>
                For an app with
                <a href="/themes/default#several-palettes">several palettes</a>.
                It needs the shared palette sheet.
              </p>
              <GhostButton
                size="sm"
                variant="outline"
                tone="neutral"
                @click="savePalette"
                >Download smaller CSS</GhostButton
              >
            </li>
          </ul>
        </section>
      </div>

      <div data-part="footer" class="theme-export__footer">
        <p role="status">{{ saved }}</p>
        <GhostDialogClose :as="GhostButton" variant="soft" tone="neutral"
          >Close</GhostDialogClose
        >
      </div>
    </GhostDialogContent>
  </GhostDialog>
</template>

<style src="./theme-files.css"></style>
