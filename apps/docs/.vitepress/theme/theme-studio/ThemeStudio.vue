<script setup lang="ts">
import {
  computed,
  nextTick,
  onBeforeUnmount,
  onMounted,
  ref,
  useTemplateRef,
  watch,
} from 'vue'

import {
  GhostButton,
  GhostDrawer,
  GhostDrawerClose,
  GhostDrawerContent,
  GhostDrawerTitle,
  GhostInlineAlert,
  GhostSegmentedControl,
  GhostSegmentedControlItem,
} from '@ghostvue/themes'
import { useGhostHotkeys } from '@ghostvue/vue'

import type { ContrastProblem } from './contrast-report'
import ContrastButton from './ContrastButton.vue'
import ContrastReport from './ContrastReport.vue'
import { findControl, sectionOf } from './controls'
import OpenedNotice from './files/OpenedNotice.vue'
import { useThemeLink } from './files/use-theme-link'
import {
  THEME_PREVIEW_PATH,
  themePreviewHash,
  themePreviewViews,
  type ThemePreviewView,
} from './preview-theme'
import { settingInput } from './setting-input'
import type { SettingId } from './settings'
import SettingsPanel from './settings-panel/SettingsPanel.vue'
import StudioSelect from './settings-panel/StudioSelect.vue'
import StudioToolbar from './StudioToolbar.vue'
import { startThemeWorker, type ThemeWorker } from './theme-worker'
import { useContrastReport } from './use-contrast-report'
import { usePreviewFrame } from './use-preview-frame'
import { useThemeStudio } from './use-theme-studio'

/*
 * The page: a toolbar, the preview app in a frame, and the settings. These are
 * beside the preview where there is room, and in a drawer below it elsewhere.
 * Everything around the frame keeps the theme of the docs, so a bad color
 * never makes the settings hard to read.
 */

const props = defineProps<{
  /** Whether the docs are in dark mode. The preview starts in the same one. */
  dark: boolean
}>()

let worker: ThemeWorker | undefined

function nextFrame(): Promise<number> {
  return new Promise(requestAnimationFrame)
}

/** The theme gets to the preview in the first or in the second frame. */
async function drawn(): Promise<number> {
  const start = await nextFrame()
  const second = await nextFrame()
  const third = await nextFrame()
  return Math.max(second - start, third - second)
}

const studio = useThemeStudio(
  (settings) => (worker ??= startThemeWorker()).generate(settings),
  drawn,
)
const { state, shown, problems, problemTitle, opened, linkProblem, message } =
  studio
const contrast = useContrastReport(studio)

const mode = ref<'light' | 'dark'>('light')

const frame = useTemplateRef<HTMLIFrameElement>('frame')
const { view, onLoad, show, showPart } = usePreviewFrame(frame, () =>
  shown.value
    ? {
        name: shown.value.settings.name,
        css: shown.value.css,
        mode: mode.value,
      }
    : undefined,
)
const views = themePreviewViews.map(({ id, title }) => ({
  value: id,
  label: title,
}))
const viewTitle = computed(
  () => views.find(({ value }) => value === view.value)?.label,
)

/** Width of the preview, where there is room for more than a phone. */
const size = ref<'desktop' | 'phone'>('desktop')

/** The server does not know the width, so the rest waits for the browser. */
const ready = ref(false)
const wide = ref(true)
/** What is beside the preview, or in the drawer below it. */
const panel = ref<'settings' | 'contrast' | undefined>('settings')
const panelTitle = computed(() =>
  panel.value === 'contrast' ? 'Contrast' : 'Theme settings',
)
const panelOpen = computed({
  get: () => panel.value !== undefined,
  set: (open) => {
    panel.value = open ? 'settings' : undefined
  },
})
const settingsOpen = isPanelOpen('settings')
const contrastOpen = isPanelOpen('contrast')

function isPanelOpen(name: 'settings' | 'contrast') {
  return computed({
    get: () => panel.value === name,
    set: (open) => {
      panel.value = open ? name : undefined
    },
  })
}
let wideQuery: MediaQueryList | undefined

function followWidth(): void {
  wide.value = wideQuery?.matches ?? true
  settingsOpen.value = wide.value
}

onMounted(() => {
  wideQuery = window.matchMedia('(min-width: 60rem)')
  wideQuery.addEventListener('change', followWidth)
  followWidth()
  mode.value = props.dark ? 'dark' : 'light'
  studio.open()
  ready.value = true
})
// After the saved work, so that an undo brings it back.
useThemeLink(studio.openLink)
watch(
  () => props.dark,
  (dark) => {
    mode.value = dark ? 'dark' : 'light'
  },
)
onBeforeUnmount(() => {
  wideQuery?.removeEventListener('change', followWidth)
  worker?.stop()
})

const root = useTemplateRef<HTMLElement>('root')
const openSections = ref(['brand'])
const query = ref('')

/** Settings that keep the theme from being made. */
const problemIds = computed(() => [
  ...new Set(problems.value.flatMap(({ ids }) => ids)),
])
function modeOfProblem(id: SettingId) {
  return problems.value.find(({ ids }) => ids.includes(id))?.mode
}
/** Problems that no setting can solve have only their text. */
const otherProblems = computed(() =>
  problems.value.filter(({ ids }) => ids.length === 0),
)

/** The setting that gets focus when the drawer opens. */
let target: { id: SettingId; mode?: 'light' | 'dark' | undefined } | undefined

function firstFocus(): HTMLElement | null {
  return target ? settingInput(root.value, target.id, target.mode) : null
}

/** @param inMode - The color to go to, where a setting has two. */
async function goToSetting(
  id: SettingId,
  inMode?: 'light' | 'dark',
): Promise<void> {
  const section = sectionOf(id)
  query.value = ''
  if (section && !openSections.value.includes(section)) {
    openSections.value = [...openSections.value, section]
  }
  target = { id, mode: inMode }
  settingsOpen.value = true
  // The settings appear first, and then the content of the section.
  await nextTick()
  await nextTick()
  const input = firstFocus()
  input?.focus()
  target = undefined

  // A section that is still opening has no room to scroll to the setting.
  await nextFrame()
  const opening = input
    ?.closest('.ghost-accordion-item')
    ?.getAnimations({ subtree: true })
    .map(({ finished }) => finished)
  await Promise.allSettled(opening ?? [])
  input?.scrollIntoView({ block: 'center' })
}

/** Where focus was last. A color picker is not inside its setting. */
let lastSetting: SettingId | undefined

function onFocusIn({ target: element }: FocusEvent): void {
  lastSetting = (element as Element).closest<HTMLElement>('[data-setting]')
    ?.dataset['setting'] as SettingId | undefined
}

// A button to reset, to fix or to dismiss, or an own color, can go while it has
// focus. The page would start again at its top for someone who uses the keyboard.
watch([state, problems, shown, opened, linkProblem], async () => {
  const focused = document.activeElement
  await nextTick()
  if (!focused || focused.isConnected) return
  const next =
    (lastSetting && settingInput(root.value, lastSetting)) ??
    root.value?.querySelector<HTMLElement>('h1')
  next?.focus()
})

function showProblem({ mode: shownMode, preview }: ContrastProblem): void {
  if (!preview) return
  mode.value = shownMode
  showPart(preview)
}

async function skipPreview(): Promise<void> {
  settingsOpen.value = true
  await nextTick()
  root.value
    ?.querySelector<HTMLElement>('.theme-studio__settings-title')
    ?.focus()
}

useGhostHotkeys([
  { keys: ['mod', 'z'], handler: studio.undo },
  { keys: ['mod', 'shift', 'z'], handler: studio.redo },
  { keys: ['mod', 'y'], handler: studio.redo },
])
</script>

<template>
  <main
    ref="root"
    class="theme-studio ghost-themed-scope"
    aria-labelledby="theme-studio-title"
    :data-settings="ready && panelOpen ? (wide ? 'side' : 'below') : 'none'"
    @focusin="onFocusIn"
  >
    <header class="theme-studio__toolbar">
      <h1 id="theme-studio-title" tabindex="-1">Theme Studio</h1>
      <StudioToolbar
        v-if="ready"
        v-model:mode="mode"
        v-model:settings-open="settingsOpen"
        :studio="studio"
      >
        <StudioSelect
          v-if="!wide"
          class="theme-studio__view"
          aria-label="Screen in the preview"
          :options="views"
          :model-value="view"
          @update:model-value="show"
        />
        <template #panels>
          <ContrastButton
            v-model:open="contrastOpen"
            :count="contrast.count.value"
          />
        </template>
      </StudioToolbar>
    </header>

    <section
      v-if="ready"
      class="theme-studio__preview"
      aria-label="Preview"
      :data-size="wide ? size : undefined"
    >
      <div v-if="wide" class="theme-studio__views">
        <GhostSegmentedControl
          size="sm"
          aria-label="Screen in the preview"
          :model-value="view"
          @update:model-value="(next) => show(next as ThemePreviewView)"
        >
          <GhostSegmentedControlItem
            v-for="option in views"
            :key="option.value"
            :value="option.value"
            >{{ option.label }}</GhostSegmentedControlItem
          >
        </GhostSegmentedControl>
        <GhostSegmentedControl
          v-model="size"
          size="sm"
          aria-label="Width of the preview"
        >
          <GhostSegmentedControlItem value="desktop"
            >Desktop</GhostSegmentedControlItem
          >
          <GhostSegmentedControlItem value="phone"
            >Phone</GhostSegmentedControlItem
          >
        </GhostSegmentedControl>
      </div>

      <GhostButton
        class="theme-studio__skip"
        variant="outline"
        tone="neutral"
        size="sm"
        @click="skipPreview"
        >Skip the preview and go to the settings</GhostButton
      >
      <iframe
        ref="frame"
        class="theme-studio__frame"
        :src="`${THEME_PREVIEW_PATH}${themePreviewHash('overview')}`"
        :title="`${viewTitle}, a screen in your theme`"
        @load="onLoad"
      ></iframe>

      <div class="theme-studio__notices">
        <OpenedNotice :studio="studio" />
        <GhostInlineAlert v-if="problemTitle" tone="danger" :heading-level="2">
          <template #title>{{ problemTitle }}</template>
          <template v-if="otherProblems.length > 0" #message>
            <p v-for="(problem, index) in otherProblems" :key="index">
              {{ problem.message }}
            </p>
          </template>
          <template v-if="problemIds.length > 0" #actions>
            <GhostButton
              v-for="id in problemIds"
              :key="id"
              variant="outline"
              tone="neutral"
              size="sm"
              @click="goToSetting(id, modeOfProblem(id))"
              >Fix {{ findControl(id)?.label }}</GhostButton
            >
          </template>
        </GhostInlineAlert>
      </div>
    </section>

    <section
      v-if="ready && wide && panelOpen"
      id="theme-settings"
      class="theme-studio__settings"
      aria-labelledby="theme-settings-title"
    >
      <h2
        id="theme-settings-title"
        class="theme-studio__settings-title"
        tabindex="-1"
      >
        {{ panelTitle }}
      </h2>
      <ContrastReport
        v-if="contrastOpen"
        :report="contrast.report.value"
        :outdated="problems.length > 0"
        @show="showProblem"
        @go-to="goToSetting"
      />
      <SettingsPanel
        v-else
        v-model:open="openSections"
        v-model:query="query"
        :studio="studio"
        @mode="(next) => (mode = next)"
      />
    </section>
    <GhostDrawer
      v-if="ready && !wide"
      v-model:open="panelOpen"
      side="bottom"
      :modal="false"
    >
      <!-- The preview stays in use, so a press on it does not close this. -->
      <GhostDrawerContent
        id="theme-settings"
        class="theme-studio__drawer"
        :portal="false"
        :close-on-outside-click="false"
        :initial-focus="firstFocus"
      >
        <div class="theme-studio__drawer-header">
          <GhostDrawerTitle
            as="h2"
            class="theme-studio__settings-title"
            tabindex="-1"
            >{{ panelTitle }}</GhostDrawerTitle
          >
          <GhostDrawerClose
            :as="GhostButton"
            variant="ghost"
            tone="neutral"
            size="sm"
            >Close</GhostDrawerClose
          >
        </div>
        <ContrastReport
          v-if="contrastOpen"
          :report="contrast.report.value"
          :outdated="problems.length > 0"
          @show="showProblem"
          @go-to="goToSetting"
        />
        <SettingsPanel
          v-else
          v-model:open="openSections"
          v-model:query="query"
          :studio="studio"
          @mode="(next) => (mode = next)"
        />
      </GhostDrawerContent>
    </GhostDrawer>

    <p class="theme-studio__message" role="status">
      {{ contrast.message.value }}
    </p>
    <p class="theme-studio__message" role="status">{{ message }}</p>
  </main>
</template>

<style src="./theme-studio.css"></style>
