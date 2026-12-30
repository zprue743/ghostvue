<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, useTemplateRef } from 'vue'

import {
  GhostAccordion,
  GhostAccordionContent,
  GhostAccordionItem,
  GhostAccordionTrigger,
  GhostBadge,
  GhostField,
  GhostFieldDescription,
  GhostFieldLabel,
  GhostInput,
} from '@ghostvue/themes'

import {
  searchControls,
  type ControlSection,
  type StudioControl,
} from '../controls'
import type { ThemeColors } from '../generate-theme'
import { movedColor } from '../moved-color'
import {
  readSetting,
  startingPoints,
  type SettingId,
  type StartId,
} from '../settings'
import type { ThemeStudio } from '../use-theme-studio'
import SettingRow from './SettingRow.vue'
import StudioSelect from './StudioSelect.vue'

/* The settings, in sections that can be searched. */
const props = defineProps<{ studio: ThemeStudio }>()
const emit = defineEmits<{
  /** An exact color for this mode is being changed. */
  mode: [mode: 'light' | 'dark']
}>()

const { state, shown, problems, changed } = props.studio

const startOptions = (Object.keys(startingPoints) as StartId[]).map((id) => ({
  value: id,
  label: startingPoints[id].label,
}))
const start = computed({
  get: () => state.value.start,
  set: (id) => {
    props.studio.startFrom(id)
  },
})

/** Known only while the theme in the preview is made from the current color. */
function movedOf(control: StudioControl): ThemeColors[string] {
  if (control.kind !== 'seed' || !shown.value) return undefined
  const { settings, colors } = shown.value
  const isShown =
    readSetting(settings, control.id) ===
    readSetting(state.value.settings, control.id)
  return isShown ? movedColor(control, settings, colors) : undefined
}

const query = defineModel<string>('query', { required: true })
const searching = computed(() => query.value.trim() !== '')
const levels = computed(() => searchControls(query.value))
const sections = computed(() => levels.value.flatMap((level) => level.sections))
const found = computed(() =>
  sections.value.reduce(
    (sum, section) =>
      sum + idsOf(section).length + (section.fixed?.length ?? 0),
    0,
  ),
)

/** Open sections. A search opens all that it finds, and leaves these alone. */
const open = defineModel<string[]>('open', { required: true })
const openNow = computed({
  get: () =>
    searching.value ? sections.value.map(({ id }) => id) : open.value,
  set: (ids: string[]) => {
    if (!searching.value) open.value = ids
  },
})

function idsOf({ groups }: ControlSection): SettingId[] {
  return groups.flatMap(({ controls }) => controls.map(({ id }) => id))
}

function changesIn(section: ControlSection): number {
  return idsOf(section).filter((id) => changed.value.has(id)).length
}

function changeExactColor(
  id: SettingId,
  mode: 'light' | 'dark',
  color: string,
): void {
  emit('mode', mode)
  props.studio.setExactColor(id, mode, color)
}

function problemOf(id: SettingId): string | undefined {
  return problems.value.find(({ ids }) => ids.includes(id))?.message
}

const panel = useTemplateRef<HTMLElement>('panel')

/** Below this width in rem, words in options side by side would break. */
const ROOM_FOR_OPTIONS = 21
const narrow = ref(false)
let sizes: ResizeObserver | undefined

onMounted(() => {
  const root = document.documentElement
  sizes = new ResizeObserver(([entry]) => {
    if (!entry) return
    const rem = Number.parseFloat(getComputedStyle(root).fontSize)
    narrow.value = entry.contentRect.width < ROOM_FOR_OPTIONS * rem
  })
  if (panel.value) sizes.observe(panel.value)
})
onBeforeUnmount(() => {
  sizes?.disconnect()
})
</script>

<template>
  <div ref="panel" class="theme-studio-panel">
    <GhostField v-slot="{ control: field, labelId }">
      <GhostFieldLabel as="span">Start from</GhostFieldLabel>
      <StudioSelect
        v-bind="field"
        v-model="start"
        :aria-labelledby="labelId"
        :options="startOptions"
      />
      <GhostFieldDescription>
        Settings that differ from the current starting point stay as they are.
      </GhostFieldDescription>
    </GhostField>

    <GhostInput
      v-model="query"
      type="search"
      size="sm"
      block
      aria-label="Search settings"
      placeholder="Search settings"
    />
    <p v-if="searching" class="theme-studio-panel__found" role="status">
      {{
        found === 1
          ? '1 setting found'
          : `${found === 0 ? 'No' : String(found)} settings found`
      }}
    </p>

    <div
      v-for="level in levels"
      :key="level.id"
      class="theme-studio-panel__level"
    >
      <template v-if="level.title">
        <h3>{{ level.title }}</h3>
        <p v-if="level.help" class="theme-studio-panel__help">
          {{ level.help }}
        </p>
      </template>
      <GhostAccordion
        v-model="openNow"
        type="multiple"
        :heading-level="level.title ? 4 : 3"
      >
        <GhostAccordionItem
          v-for="section in level.sections"
          :key="section.id"
          :value="section.id"
        >
          <GhostAccordionTrigger>
            {{ section.title }}
            <GhostBadge
              v-if="changesIn(section) > 0"
              size="sm"
              tone="accent"
              variant="soft"
              >{{ changesIn(section) }} changed</GhostBadge
            >
          </GhostAccordionTrigger>
          <GhostAccordionContent lazy>
            <div class="theme-studio-panel__section">
              <p v-if="section.help" class="theme-studio-panel__help">
                {{ section.help }}
              </p>
              <div
                v-for="(group, index) in section.groups"
                :key="group.title ?? index"
                class="theme-studio-panel__group"
              >
                <component
                  :is="level.title ? 'h5' : 'h4'"
                  v-if="group.title"
                  class="theme-studio-panel__group-title"
                  >{{ group.title }}</component
                >
                <SettingRow
                  v-for="control in group.controls"
                  :key="control.id"
                  :control="control"
                  :value="readSetting(state.settings, control.id)"
                  :changed="changed.has(control.id)"
                  :problem="problemOf(control.id)"
                  :colors="shown?.colors ?? {}"
                  :moved="movedOf(control)"
                  :narrow="narrow"
                  @change="(value) => studio.set(control.id, value)"
                  @reset="studio.reset(control.id)"
                  @exact-color="
                    (mode, color) => changeExactColor(control.id, mode, color)
                  "
                />
              </div>
              <dl
                v-if="section.fixed?.length"
                class="theme-studio-panel__fixed"
              >
                <div v-for="entry in section.fixed" :key="entry.title">
                  <dt>{{ entry.title }}</dt>
                  <dd>
                    {{ entry.reason }}
                    <code v-for="token in entry.tokens" :key="token">{{
                      token
                    }}</code>
                  </dd>
                </div>
              </dl>
            </div>
          </GhostAccordionContent>
        </GhostAccordionItem>
      </GhostAccordion>
    </div>
  </div>
</template>
