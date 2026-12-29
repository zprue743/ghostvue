<script setup lang="ts">
// Narrowed `v-model` payloads under strict templates (the typing amendments of
// the slider, select, combobox, tree, calendar, date picker, toggle group,
// segmented control and accordion specs). Each
// accepted row binds the ref type its payload narrows to. Each
// `@vue-expect-error` row binds a ref the payload cannot fit, so it must keep
// failing.
import { ref, shallowRef } from 'vue'

import {
  GhostAccordion as GhostHeadlessAccordion,
  GhostCalendar as GhostHeadlessCalendar,
  GhostCombobox as GhostHeadlessCombobox,
  GhostDatePicker as GhostHeadlessDatePicker,
  GhostSegmentedControl as GhostHeadlessSegmentedControl,
  GhostSelect as GhostHeadlessSelect,
  GhostSlider as GhostHeadlessSlider,
  GhostToggleGroup as GhostHeadlessToggleGroup,
  GhostTree as GhostHeadlessTree,
  GhostTreeSelect as GhostHeadlessTreeSelect,
  type CalendarDate,
  type GhostAccordionType,
  type GhostAccordionValue,
  type GhostCalendarSelectionMode,
  type GhostCalendarValue,
  type GhostComboboxValue,
  type GhostDatePickerRange,
  type GhostDatePickerValue,
  type GhostSelectModelValue,
  type GhostSliderValue,
  type GhostToggleGroupType,
  type GhostToggleGroupValue,
  type GhostTreeSelectionMode,
  type GhostTreeValue,
} from '@ghostvue/vue'

import {
  GhostAccordion,
  GhostCalendar,
  GhostCombobox,
  GhostDatePicker,
  GhostSegmentedControl,
  GhostSelect,
  GhostSlider,
  GhostToggleGroup,
  GhostTree,
  GhostTreeSelect,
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

const teams = [{ value: 'a', label: 'Team A' }]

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

type Side = 'left' | 'right'
const side = ref<Side>('left')
const maybeSide = ref<Side | undefined>()
const sides = ref<Side[]>([])
const readonlyLabels = ref<readonly string[]>([])
const anyToggle = ref<GhostToggleGroupValue>()
const toggleType = ref<GhostToggleGroupType>('single')
const count = ref<number>(1)
const openLeft = ref(false)
const themedToggleGroup = ref<InstanceType<typeof GhostToggleGroup> | null>(
  null,
)
themedToggleGroup.value?.focus()
const themedSegments = ref<InstanceType<typeof GhostSegmentedControl> | null>(
  null,
)
themedSegments.value?.focus()

const openPanel = ref<string>()
const openPanels = ref<string[]>([])
const anyPanel = ref<GhostAccordionValue>()
const accordionType = ref<GhostAccordionType>('single')
const themedAccordion = ref<InstanceType<typeof GhostAccordion> | null>(null)
themedAccordion.value?.focus()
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

  <!-- Slider: `commit` has the payload of the mode. -->
  <GhostHeadlessSlider @commit="onVolume" />
  <GhostSlider @commit="onVolume" />
  <GhostHeadlessSlider range @commit="onBounds" />
  <GhostSlider range @commit="onBounds" />
  <!-- @vue-expect-error A range slider commits a tuple, not a number. -->
  <GhostHeadlessSlider range @commit="onVolume" />
  <!-- @vue-expect-error A range slider commits a tuple, not a number. -->
  <GhostSlider range @commit="onVolume" />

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

  <!-- Tree select: a string default-value narrows the payload to string. -->
  <GhostHeadlessTreeSelect v-model="region" :items="teams" default-value="a" />
  <GhostTreeSelect v-model="region" :items="teams" default-value="a" />
  <GhostHeadlessTreeSelect
    :items="teams"
    default-value="a"
    @update:model-value="onRegion"
  />
  <GhostTreeSelect
    :items="teams"
    default-value="a"
    @update:model-value="onRegion"
  />

  <!-- Tree select: the wide ref keeps compiling in every row. -->
  <GhostHeadlessTreeSelect v-model="maybeRegion" :items="teams" />
  <GhostTreeSelect v-model="maybeRegion" :items="teams" />
  <GhostHeadlessTreeSelect
    v-model="maybeRegion"
    :items="teams"
    default-value="a"
  />
  <GhostTreeSelect v-model="maybeRegion" :items="teams" default-value="a" />
  <GhostHeadlessTreeSelect
    v-model="maybeRegion"
    :items="teams"
    :default-value="seed"
  />
  <GhostTreeSelect v-model="maybeRegion" :items="teams" :default-value="seed" />
  <GhostHeadlessTreeSelect
    :items="teams"
    default-value="a"
    @update:model-value="onMaybeRegion"
  />
  <GhostTreeSelect
    :items="teams"
    default-value="a"
    @update:model-value="onMaybeRegion"
  />

  <!-- @vue-expect-error With no string reset target, a reset can clear it. -->
  <GhostHeadlessTreeSelect v-model="region" :items="teams" />
  <!-- @vue-expect-error With no string reset target, a reset can clear it. -->
  <GhostTreeSelect v-model="region" :items="teams" />
  <!-- @vue-expect-error A `string | undefined` seed keeps the union. -->
  <GhostHeadlessTreeSelect
    v-model="region"
    :items="teams"
    :default-value="seed"
  />
  <!-- @vue-expect-error A `string | undefined` seed keeps the union. -->
  <GhostTreeSelect v-model="region" :items="teams" :default-value="seed" />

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

  <!-- Toggle group: the payload follows `type` and the bound model. -->
  <GhostHeadlessToggleGroup v-model="maybeRegion" />
  <GhostToggleGroup v-model="maybeRegion" />
  <GhostHeadlessToggleGroup v-model="maybeSide" />
  <GhostToggleGroup v-model="maybeSide" />
  <GhostHeadlessToggleGroup v-model="labels" type="multiple" />
  <GhostToggleGroup v-model="labels" type="multiple" />
  <GhostHeadlessToggleGroup v-model="sides" type="multiple" />
  <GhostToggleGroup v-model="sides" type="multiple" />

  <!-- Toggle group: `default-value` alone does not narrow the payload. -->
  <GhostHeadlessToggleGroup
    default-value="left"
    @update:model-value="openLeft = $event !== 'right'"
  />
  <GhostToggleGroup
    default-value="left"
    @update:model-value="openLeft = $event !== 'right'"
  />

  <!-- Toggle group: the wide ref keeps compiling in every mode, and readonly arrays are accepted. -->
  <GhostHeadlessToggleGroup v-model="anyToggle" />
  <GhostToggleGroup v-model="anyToggle" />
  <GhostHeadlessToggleGroup v-model="anyToggle" type="multiple" />
  <GhostToggleGroup v-model="anyToggle" type="multiple" />
  <GhostHeadlessToggleGroup v-model="anyToggle" :type="toggleType" />
  <GhostToggleGroup v-model="anyToggle" :type="toggleType" />
  <GhostHeadlessToggleGroup :model-value="readonlyLabels" type="multiple" />
  <GhostToggleGroup :model-value="readonlyLabels" type="multiple" />

  <!-- Toggle group: themed props, native attributes and the exposed handle still apply. -->
  <GhostToggleGroup
    ref="themedToggleGroup"
    v-model="maybeSide"
    size="sm"
    class="side"
    aria-label="Side"
    @focusin="side = 'left'"
  />

  <!-- @vue-expect-error Pressing the pressed item clears it. -->
  <GhostHeadlessToggleGroup v-model="side" />
  <!-- @vue-expect-error Pressing the pressed item clears it. -->
  <GhostToggleGroup v-model="side" />
  <!-- @vue-expect-error Multiple mode emits an array. -->
  <GhostHeadlessToggleGroup v-model="maybeRegion" type="multiple" />
  <!-- @vue-expect-error Multiple mode emits an array. -->
  <GhostToggleGroup v-model="maybeRegion" type="multiple" />
  <!-- @vue-expect-error Single mode emits one string. -->
  <GhostHeadlessToggleGroup v-model="labels" />
  <!-- @vue-expect-error Single mode emits one string. -->
  <GhostToggleGroup v-model="labels" />
  <!-- @vue-expect-error A type known at runtime keeps the union. -->
  <GhostHeadlessToggleGroup v-model="labels" :type="toggleType" />
  <!-- @vue-expect-error A type known at runtime keeps the union. -->
  <GhostToggleGroup v-model="labels" :type="toggleType" />
  <!-- @vue-expect-error Values are strings. -->
  <GhostHeadlessToggleGroup v-model="count" />
  <!-- @vue-expect-error Values are strings. -->
  <GhostToggleGroup v-model="count" />
  <!-- @vue-expect-error Values are strings. -->
  <GhostHeadlessToggleGroup v-model="count" type="multiple" />
  <!-- @vue-expect-error Values are strings. -->
  <GhostToggleGroup v-model="count" type="multiple" />
  <!-- @vue-expect-error Values are strings. -->
  <GhostHeadlessToggleGroup v-model="count" :type="toggleType" />
  <!-- @vue-expect-error Values are strings. -->
  <GhostToggleGroup v-model="count" :type="toggleType" />

  <!-- Segmented control: the payload follows the bound model and `deselectable`. -->
  <GhostHeadlessSegmentedControl v-model="region" />
  <GhostSegmentedControl v-model="region" />
  <GhostHeadlessSegmentedControl v-model="side" />
  <GhostSegmentedControl v-model="side" />
  <GhostHeadlessSegmentedControl v-model="maybeRegion" />
  <GhostSegmentedControl v-model="maybeRegion" />
  <GhostHeadlessSegmentedControl v-model="maybeSide" />
  <GhostSegmentedControl v-model="maybeSide" />
  <GhostHeadlessSegmentedControl v-model="maybeRegion" deselectable />
  <GhostSegmentedControl v-model="maybeRegion" deselectable />
  <GhostHeadlessSegmentedControl v-model="maybeSide" deselectable />
  <GhostSegmentedControl v-model="maybeSide" deselectable />
  <GhostHeadlessSegmentedControl
    v-model="maybeSide"
    :deselectable="isMultiple"
  />
  <GhostSegmentedControl v-model="maybeSide" :deselectable="isMultiple" />
  <GhostHeadlessSegmentedControl
    default-value="day"
    @update:model-value="onRegion"
  />
  <GhostSegmentedControl default-value="day" @update:model-value="onRegion" />
  <GhostHeadlessSegmentedControl
    default-value="day"
    @update:model-value="openLeft = $event !== 'week'"
  />
  <GhostSegmentedControl
    default-value="day"
    @update:model-value="openLeft = $event !== 'week'"
  />

  <!-- Segmented control: themed props, native attributes and the exposed handle still apply. -->
  <GhostSegmentedControl
    ref="themedSegments"
    v-model="side"
    size="sm"
    class="side"
    aria-label="Side"
    @focusin="side = 'left'"
  />

  <!-- @vue-expect-error Deselecting emits `undefined`. -->
  <GhostHeadlessSegmentedControl v-model="region" deselectable />
  <!-- @vue-expect-error Deselecting emits `undefined`. -->
  <GhostSegmentedControl v-model="region" deselectable />
  <!-- @vue-expect-error Deselecting emits `undefined`. -->
  <GhostHeadlessSegmentedControl v-model="side" deselectable />
  <!-- @vue-expect-error Deselecting emits `undefined`. -->
  <GhostSegmentedControl v-model="side" deselectable />
  <!-- @vue-expect-error A bound `boolean` can deselect. -->
  <GhostHeadlessSegmentedControl v-model="side" :deselectable="isMultiple" />
  <!-- @vue-expect-error A bound `boolean` can deselect. -->
  <GhostSegmentedControl v-model="side" :deselectable="isMultiple" />
  <!-- @vue-expect-error Values are strings. -->
  <GhostHeadlessSegmentedControl v-model="count" />
  <!-- @vue-expect-error Values are strings. -->
  <GhostSegmentedControl v-model="count" />
  <!-- @vue-expect-error Values are strings. -->
  <GhostHeadlessSegmentedControl v-model="count" deselectable />
  <!-- @vue-expect-error Values are strings. -->
  <GhostSegmentedControl v-model="count" deselectable />

  <!-- Accordion: the payload follows `type`. -->
  <GhostHeadlessAccordion v-model="openPanel" />
  <GhostAccordion v-model="openPanel" />
  <GhostHeadlessAccordion v-model="openPanel" type="single" collapsible />
  <GhostAccordion v-model="openPanel" type="single" collapsible />
  <GhostHeadlessAccordion v-model="openPanels" type="multiple" />
  <GhostAccordion v-model="openPanels" type="multiple" />
  <GhostHeadlessAccordion v-model="anyPanel" :type="accordionType" />
  <GhostAccordion v-model="anyPanel" :type="accordionType" />

  <!-- Accordion: the wide ref keeps compiling in every mode. -->
  <GhostHeadlessAccordion v-model="anyPanel" />
  <GhostAccordion v-model="anyPanel" />
  <GhostHeadlessAccordion v-model="anyPanel" type="multiple" />
  <GhostAccordion v-model="anyPanel" type="multiple" />

  <!-- Accordion: native attributes and the exposed handle still apply. -->
  <GhostAccordion
    ref="themedAccordion"
    v-model="openPanel"
    class="faq"
    @focusin="openPanel = undefined"
  />

  <!-- @vue-expect-error With `collapsible` it can emit `undefined`. -->
  <GhostHeadlessAccordion v-model="region" />
  <!-- @vue-expect-error With `collapsible` it can emit `undefined`. -->
  <GhostAccordion v-model="region" />
  <!-- @vue-expect-error A single accordion emits one string. -->
  <GhostHeadlessAccordion v-model="openPanels" />
  <!-- @vue-expect-error A single accordion emits one string. -->
  <GhostAccordion v-model="openPanels" />
  <!-- @vue-expect-error A multiple accordion emits an array. -->
  <GhostHeadlessAccordion v-model="openPanel" type="multiple" />
  <!-- @vue-expect-error A multiple accordion emits an array. -->
  <GhostAccordion v-model="openPanel" type="multiple" />
  <!-- @vue-expect-error A type known at runtime keeps the union. -->
  <GhostHeadlessAccordion v-model="openPanels" :type="accordionType" />
  <!-- @vue-expect-error A type known at runtime keeps the union. -->
  <GhostAccordion v-model="openPanels" :type="accordionType" />
</template>
