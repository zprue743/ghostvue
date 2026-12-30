<script setup lang="ts">
import { computed, ref } from 'vue'

import type { GhostFieldControlSlotProps } from '@ghostvue/themes'

import type { CurveControl } from '../controls'
import { sameValue, type SettingValue } from '../settings'
import NumbersSetting from './NumbersSetting.vue'
import StudioSelect from './StudioSelect.vue'

type Curve = readonly [x1: number, y1: number, x2: number, y2: number]

/* A prepared curve, or the four numbers of one's own. */
const props = defineProps<{
  control: CurveControl
  value: SettingValue
  field: GhostFieldControlSlotProps
  labelId: string
}>()
const emit = defineEmits<{ change: [curve: Curve] }>()

const OWN = 'own'
const prepared: readonly { label: string; curve: Curve }[] = [
  { label: 'Quick, then soft', curve: [0.2, 0, 0, 1] },
  { label: 'Slows down', curve: [0, 0, 0, 1] },
  { label: 'Speeds up', curve: [0.3, 0, 1, 1] },
  { label: 'Even', curve: [0, 0, 1, 1] },
  { label: 'Goes too far and back', curve: [0.34, 1.56, 0.64, 1] },
]
const options = [
  ...prepared.map(({ label }, index) => ({ label, value: String(index) })),
  { label: 'Own curve', value: OWN },
]

const curve = computed(() => props.value as Curve)

/**
 * The curve of the number fields, which stay while it is that of a prepared
 * one. An undo or a reset brings another curve.
 */
const typed = ref<Curve>()

const option = computed({
  get() {
    const index = prepared.findIndex((entry) =>
      sameValue(entry.curve, props.value),
    )
    const own = typed.value && sameValue(typed.value, props.value)
    return own || index === -1 ? OWN : String(index)
  },
  set(next: string) {
    typed.value = next === OWN ? curve.value : undefined
    const picked = prepared[Number(next)]
    if (picked) emit('change', picked.curve)
  },
})

const numbers = computed(() =>
  (['x1', 'y1', 'x2', 'y2'] as const).map((name, index) => {
    const [min, max] = name.startsWith('x') ? [0, 1] : [-1, 2]
    return {
      label: `${name}, ${String(min)} to ${String(max)}`,
      value: curve.value[index],
      min,
      max,
      step: 0.05,
    }
  }),
)

function change(index: number, value: number): void {
  const next = curve.value.map((number, i) =>
    i === index ? value : number,
  ) as unknown as Curve
  typed.value = next
  emit('change', next)
}

/** Time goes to the right and the way that is done goes up. */
const path = computed(() => {
  const [x1, y1, x2, y2] = curve.value
  return `M0 1C${String(x1)} ${String(1 - y1)} ${String(x2)} ${String(1 - y2)} 1 0`
})
</script>

<template>
  <div class="theme-setting__curve">
    <StudioSelect
      v-bind="field"
      v-model="option"
      :aria-labelledby="labelId"
      :options="options"
    />
    <svg viewBox="-0.1 -0.35 1.2 1.7" aria-hidden="true">
      <path d="M0 1H1M0 0H1" />
      <path :d="path" />
    </svg>
  </div>
  <NumbersSetting
    v-if="option === OWN"
    :label="control.label"
    :numbers="numbers"
    :field="field"
    :label-id="labelId"
    @change="change"
  />
</template>
