<script setup lang="ts">
// Narrowed `v-model` payloads under strict templates (the typing amendments of
// the slider, select, combobox, tree, calendar and date picker specs). Each
// accepted row binds the ref type its payload narrows to. Each
// `@vue-expect-error` row binds a ref the payload cannot fit, so it must keep
// failing.
import { ref, shallowRef } from 'vue'

import {
  GhostCalendar as GhostHeadlessCalendar,
  GhostCombobox as GhostHeadlessCombobox,
  GhostDatePicker as GhostHeadlessDatePicker,
  GhostSelect as GhostHeadlessSelect,
  GhostSlider as GhostHeadlessSlider,
  GhostTree as GhostHeadlessTree,
  type CalendarDate,
  type GhostCalendarSelectionMode,
  type GhostCalendarValue,
  type GhostComboboxValue,
  type GhostDatePickerRange,
  type GhostDatePickerValue,
  type GhostSelectModelValue,
  type GhostSliderValue,
  type GhostTreeSelectionMode,
  type GhostTreeValue,
} from '@ghostvue/vue'

import {
  GhostCalendar,
  GhostCombobox,
  GhostDatePicker,
  GhostSelect,
  GhostSlider,
  GhostTree,
} from '../src/components'

const volume = ref<number>(40)
const bounds = ref<readonly [number, number]>([20, 80])
const anyShape = ref<GhostSliderValue>(40)
const isRange = ref(false)
// The themed export keeps a construct signature, so `InstanceType` resolves.
const themedSlider = ref<InstanceType<typeof GhostSlider> | null>(null)
themedSlider.value?.focus()

function onVolume(value: number): void {
  volume.value = value
}

function onBounds(value: readonly [number, number]): void {
  bounds.value = value
}

function onAnyShape(value: GhostSliderValue): void {
  anyShape.value = value
}

const region = ref<string>('us-east')
const maybeRegion = ref<string | undefined>('us-east')
const labels = ref<string[]>(['bug'])
const seed = ref<string | undefined>('us-east')

function onRegion(value: string): void {
  region.value = value
}

function onMaybeRegion(value: GhostSelectModelValue): void {
  maybeRegion.value = value
}

const file = ref<string>('docs')
const maybeFile = ref<string | undefined>()
const files = ref<string[]>([])
const anyFile = ref<GhostTreeValue>()
const treeMode = ref<GhostTreeSelectionMode>('single')
const themedTree = ref<InstanceType<typeof GhostTree> | null>(null)
themedTree.value?.focus()

const day = shallowRef<CalendarDate>()
const stay = shallowRef<{ start: CalendarDate; end: CalendarDate }>()
const daysOff = shallowRef<CalendarDate[]>([])
const readonlyDays = shallowRef<readonly CalendarDate[]>([])
const anyDate = shallowRef<GhostCalendarValue>()
const anyDates = shallowRef<GhostCalendarValue | CalendarDate[]>()
const dateMode = ref<GhostCalendarSelectionMode>('single')
const oneOrRange = ref<'single' | 'range'>('single')
const showCount = (dates: readonly CalendarDate[]) => dates.length
const themedCalendar = ref<InstanceType<typeof GhostCalendar> | null>(null)

const due = shallowRef<CalendarDate | null>(null)
const travel = shallowRef<GhostDatePickerRange | null>(null)
const anyPick = shallowRef<GhostDatePickerValue>(null)

const anyChoice = ref<GhostComboboxValue>()
const isMultiple = ref(false)
const themedCombobox = ref<InstanceType<typeof GhostCombobox> | null>(null)
themedCombobox.value?.focus()

function onLabels(value: string[]): void {
  labels.value = value
}

function onAnyChoice(value: GhostComboboxValue): void {
  anyChoice.value = value
}
</script>

<template>
  <!-- Slider: the payload follows `range`. -->
  <GhostHeadlessSlider v-model="volume" aria-label="Volume" />
  <GhostSlider v-model="volume" aria-label="Volume" />
  <GhostHeadlessSlider v-model="bounds" range aria-label="Bounds" />
  <GhostSlider v-model="bounds" range aria-label="Bounds" />
  <GhostHeadlessSlider v-model="anyShape" :range="isRange" />
  <GhostSlider v-model="anyShape" :range="isRange" />
  <GhostHeadlessSlider @update:model-value="onVolume" />
  <GhostSlider @update:model-value="onVolume" />
  <GhostHeadlessSlider range @update:model-value="onBounds" />
  <GhostSlider range @update:model-value="onBounds" />

  <!-- Slider: the wide ref and a wide handler keep compiling in every mode. -->
  <GhostHeadlessSlider v-model="anyShape" />
  <GhostSlider v-model="anyShape" />
  <GhostHeadlessSlider v-model="anyShape" range />
  <GhostSlider v-model="anyShape" range />
  <GhostHeadlessSlider :range="isRange" @update:model-value="onAnyShape" />
  <GhostSlider :range="isRange" @update:model-value="onAnyShape" />

  <!-- Slider: themed props, native attributes and listeners still apply. -->
  <GhostSlider
    id="volume"
    ref="themedSlider"
    v-model="volume"
    size="sm"
    tone="danger"
    class="mixer"
    @focusin="onAnyShape(volume)"
  />

  <!-- @vue-expect-error A range slider emits a tuple, not a number. -->
  <GhostHeadlessSlider v-model="volume" range />
  <!-- @vue-expect-error A range slider emits a tuple, not a number. -->
  <GhostSlider v-model="volume" range />
  <!-- @vue-expect-error A bound `boolean` range keeps the union. -->
  <GhostHeadlessSlider v-model="volume" :range="isRange" />
  <!-- @vue-expect-error A bound `boolean` range keeps the union. -->
  <GhostSlider v-model="volume" :range="isRange" />

  <!-- Select: a string default-value narrows the scalar payload to string. -->
  <GhostHeadlessSelect v-model="region" default-value="us-east" />
  <GhostSelect v-model="region" default-value="us-east" />
  <GhostHeadlessSelect default-value="us-east" @update:model-value="onRegion" />
  <GhostSelect default-value="us-east" @update:model-value="onRegion" />

  <!-- Select: the wide ref keeps compiling in every row. -->
  <GhostHeadlessSelect v-model="maybeRegion" />
  <GhostSelect v-model="maybeRegion" />
  <GhostHeadlessSelect v-model="maybeRegion" default-value="us-east" />
  <GhostSelect v-model="maybeRegion" default-value="us-east" />
  <GhostHeadlessSelect v-model="maybeRegion" :default-value="seed" />
  <GhostSelect v-model="maybeRegion" :default-value="seed" />
  <GhostHeadlessSelect
    default-value="us-east"
    @update:model-value="onMaybeRegion"
  />
  <GhostSelect default-value="us-east" @update:model-value="onMaybeRegion" />

  <!-- Select: multiple mode is unchanged. -->
  <GhostHeadlessSelect v-model="labels" multiple />
  <GhostSelect v-model="labels" multiple />

  <!-- @vue-expect-error With no string reset target, a reset can clear it. -->
  <GhostHeadlessSelect v-model="region" />
  <!-- @vue-expect-error With no string reset target, a reset can clear it. -->
  <GhostSelect v-model="region" />
  <!-- @vue-expect-error A `string | undefined` seed keeps the union. -->
  <GhostHeadlessSelect v-model="region" :default-value="seed" />
  <!-- @vue-expect-error A `string | undefined` seed keeps the union. -->
  <GhostSelect v-model="region" :default-value="seed" />

  <!-- Tree: the payload follows `selection-mode` and `allow-deselect`. -->
  <GhostHeadlessTree v-model="file" />
  <GhostTree v-model="file" />
  <GhostHeadlessTree v-model="maybeFile" allow-deselect />
  <GhostTree v-model="maybeFile" allow-deselect />
  <GhostHeadlessTree v-model="files" selection-mode="multiple" />
  <GhostTree v-model="files" selection-mode="multiple" />
  <GhostHeadlessTree v-model="anyFile" :selection-mode="treeMode" />
  <GhostTree v-model="anyFile" :selection-mode="treeMode" />

  <!-- Tree: the wide ref keeps compiling in every row. -->
  <GhostHeadlessTree v-model="anyFile" />
  <GhostTree v-model="anyFile" />
  <GhostHeadlessTree
    v-model="anyFile"
    selection-mode="multiple"
    allow-deselect
  />
  <GhostTree v-model="anyFile" selection-mode="multiple" allow-deselect />

  <!-- Tree: native attributes and listeners still apply. -->
  <GhostTree
    id="files"
    ref="themedTree"
    v-model="file"
    class="files"
    aria-label="Files"
    @focusin="file = 'src'"
    @select="file = $event.value"
  />

  <!-- @vue-expect-error Deselecting emits `undefined`. -->
  <GhostHeadlessTree v-model="file" allow-deselect />
  <!-- @vue-expect-error Deselecting emits `undefined`. -->
  <GhostTree v-model="file" allow-deselect />
  <!-- @vue-expect-error A multiple tree emits an array. -->
  <GhostHeadlessTree v-model="file" selection-mode="multiple" />
  <!-- @vue-expect-error A multiple tree emits an array. -->
  <GhostTree v-model="file" selection-mode="multiple" />
  <!-- @vue-expect-error A single tree emits one string. -->
  <GhostHeadlessTree v-model="files" />
  <!-- @vue-expect-error A single tree emits one string. -->
  <GhostTree v-model="files" />
  <!-- @vue-expect-error A mode known at runtime keeps the union. -->
  <GhostHeadlessTree v-model="files" :selection-mode="treeMode" />
  <!-- @vue-expect-error A mode known at runtime keeps the union. -->
  <GhostTree v-model="files" :selection-mode="treeMode" />

  <!-- Calendar: the payload follows `selection-mode`. -->
  <GhostHeadlessCalendar v-model="day" />
  <GhostCalendar v-model="day" />
  <GhostHeadlessCalendar v-model="stay" selection-mode="range" />
  <GhostCalendar v-model="stay" selection-mode="range" />
  <GhostHeadlessCalendar v-model="daysOff" selection-mode="multiple" />
  <GhostCalendar v-model="daysOff" selection-mode="multiple" />
  <GhostHeadlessCalendar v-model="readonlyDays" selection-mode="multiple" />
  <GhostCalendar v-model="readonlyDays" selection-mode="multiple" />
  <GhostHeadlessCalendar v-model="anyDates" :selection-mode="dateMode" />
  <GhostCalendar v-model="anyDates" :selection-mode="dateMode" />
  <GhostHeadlessCalendar v-model="anyDate" :selection-mode="oneOrRange" />
  <GhostCalendar v-model="anyDate" :selection-mode="oneOrRange" />

  <!-- Calendar: the slot reports an array for several dates only. -->
  <GhostHeadlessCalendar v-slot="{ modelValue }" selection-mode="multiple">
    {{ showCount(modelValue) }}
  </GhostHeadlessCalendar>
  <GhostCalendar v-slot="{ modelValue }" selection-mode="multiple">
    {{ showCount(modelValue) }}
  </GhostCalendar>
  <GhostHeadlessCalendar v-slot="{ modelValue }" selection-mode="range">
    <!-- @vue-expect-error A range calendar never reports an array. -->
    {{ showCount(modelValue) }}
  </GhostHeadlessCalendar>
  <GhostCalendar v-slot="{ modelValue }" selection-mode="range">
    <!-- @vue-expect-error A range calendar never reports an array. -->
    {{ showCount(modelValue) }}
  </GhostCalendar>

  <!-- Calendar: the wide ref keeps compiling in every row. -->
  <GhostHeadlessCalendar v-model="anyDate" />
  <GhostCalendar v-model="anyDate" />
  <GhostHeadlessCalendar v-model="anyDate" selection-mode="range" />
  <GhostCalendar v-model="anyDate" selection-mode="range" />

  <!-- Calendar: the class and passed-through props still apply. -->
  <GhostCalendar
    ref="themedCalendar"
    v-model="day"
    class="due"
    :is-date-disabled="(date) => date.day === 1"
  />

  <!-- @vue-expect-error A range calendar emits a range. -->
  <GhostHeadlessCalendar v-model="day" selection-mode="range" />
  <!-- @vue-expect-error A range calendar emits a range. -->
  <GhostCalendar v-model="day" selection-mode="range" />
  <!-- @vue-expect-error A calendar for several dates emits an array. -->
  <GhostHeadlessCalendar v-model="day" selection-mode="multiple" />
  <!-- @vue-expect-error A calendar for several dates emits an array. -->
  <GhostCalendar v-model="day" selection-mode="multiple" />
  <!-- @vue-expect-error A single calendar emits one date. -->
  <GhostHeadlessCalendar v-model="daysOff" />
  <!-- @vue-expect-error A single calendar emits one date. -->
  <GhostCalendar v-model="daysOff" />
  <!-- @vue-expect-error A single calendar emits one date. -->
  <GhostHeadlessCalendar v-model="stay" />
  <!-- @vue-expect-error A single calendar emits one date. -->
  <GhostCalendar v-model="stay" />
  <!-- @vue-expect-error A mode known at runtime keeps the union. -->
  <GhostHeadlessCalendar v-model="day" :selection-mode="dateMode" />
  <!-- @vue-expect-error A mode known at runtime keeps the union. -->
  <GhostCalendar v-model="day" :selection-mode="dateMode" />

  <!-- Date picker: the payload follows `selection-mode`. -->
  <GhostHeadlessDatePicker v-model="due" />
  <GhostDatePicker v-model="due" />
  <!-- Date picker: `commit` takes what the mode emits. -->
  <GhostDatePicker v-slot="{ commit }" v-model="due">
    <button type="button" @click="commit(null)">Clear</button>
  </GhostDatePicker>
  <GhostDatePicker v-slot="{ commit }" v-model="travel" selection-mode="range">
    <button type="button" @click="commit(travel)">Same trip</button>
    <!-- @vue-expect-error A range picker commits a range. -->
    <button type="button" @click="commit(due)">One day</button>
  </GhostDatePicker>
  <GhostHeadlessDatePicker v-model="travel" selection-mode="range" />
  <GhostDatePicker v-model="travel" selection-mode="range" />
  <GhostHeadlessDatePicker v-model="anyPick" :selection-mode="oneOrRange" />
  <GhostDatePicker v-model="anyPick" :selection-mode="oneOrRange" />
  <GhostHeadlessDatePicker v-model="anyPick" />
  <GhostDatePicker v-model="anyPick" />
  <GhostHeadlessDatePicker v-model="anyPick" selection-mode="range" />
  <GhostDatePicker v-model="anyPick" selection-mode="range" />

  <!-- @vue-expect-error A range picker emits a range. -->
  <GhostHeadlessDatePicker v-model="due" selection-mode="range" />
  <!-- @vue-expect-error A range picker emits a range. -->
  <GhostDatePicker v-model="due" selection-mode="range" />
  <!-- @vue-expect-error A single picker emits one date. -->
  <GhostHeadlessDatePicker v-model="travel" />
  <!-- @vue-expect-error A single picker emits one date. -->
  <GhostDatePicker v-model="travel" />
  <!-- @vue-expect-error A mode known at runtime keeps the union. -->
  <GhostHeadlessDatePicker v-model="due" :selection-mode="dateMode" />
  <!-- @vue-expect-error A mode known at runtime keeps the union. -->
  <GhostDatePicker v-model="due" :selection-mode="dateMode" />

  <!-- Combobox: the payload follows `multiple`. -->
  <GhostHeadlessCombobox v-model="maybeRegion" />
  <GhostCombobox v-model="maybeRegion" />
  <GhostHeadlessCombobox v-model="labels" multiple />
  <GhostCombobox v-model="labels" multiple />
  <GhostHeadlessCombobox v-model="anyChoice" :multiple="isMultiple" />
  <GhostCombobox v-model="anyChoice" :multiple="isMultiple" />
  <GhostHeadlessCombobox @update:model-value="onMaybeRegion" />
  <GhostCombobox @update:model-value="onMaybeRegion" />
  <GhostHeadlessCombobox multiple @update:model-value="onLabels" />
  <GhostCombobox multiple @update:model-value="onLabels" />

  <!-- Combobox: the wide ref and a wide handler keep compiling in every mode. -->
  <GhostHeadlessCombobox v-model="anyChoice" />
  <GhostCombobox v-model="anyChoice" />
  <GhostHeadlessCombobox v-model="anyChoice" multiple />
  <GhostCombobox v-model="anyChoice" multiple />
  <GhostHeadlessCombobox multiple @update:model-value="onAnyChoice" />
  <GhostCombobox multiple @update:model-value="onAnyChoice" />

  <!-- Combobox: the other models, listeners and the exposed handle still apply. -->
  <GhostCombobox
    ref="themedCombobox"
    v-model="labels"
    v-model:search="region"
    v-model:open="isMultiple"
    multiple
    name="labels"
    @search="onRegion($event.query)"
  />

  <!-- @vue-expect-error A form reset or a deselect can clear it. -->
  <GhostHeadlessCombobox v-model="region" />
  <!-- @vue-expect-error A form reset or a deselect can clear it. -->
  <GhostCombobox v-model="region" />
  <!-- @vue-expect-error `allow-deselect` can clear it whatever the default. -->
  <GhostHeadlessCombobox v-model="region" default-value="us-east" />
  <!-- @vue-expect-error `allow-deselect` can clear it whatever the default. -->
  <GhostCombobox v-model="region" default-value="us-east" />
  <!-- @vue-expect-error A multiple combobox emits an array. -->
  <GhostHeadlessCombobox v-model="maybeRegion" multiple />
  <!-- @vue-expect-error A multiple combobox emits an array. -->
  <GhostCombobox v-model="maybeRegion" multiple />
  <!-- @vue-expect-error Without `multiple` it emits a string. -->
  <GhostHeadlessCombobox v-model="labels" />
  <!-- @vue-expect-error Without `multiple` it emits a string. -->
  <GhostCombobox v-model="labels" />
  <!-- @vue-expect-error A bound `boolean` keeps the union. -->
  <GhostHeadlessCombobox v-model="labels" :multiple="isMultiple" />
  <!-- @vue-expect-error A bound `boolean` keeps the union. -->
  <GhostCombobox v-model="labels" :multiple="isMultiple" />
</template>
