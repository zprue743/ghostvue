<script setup lang="ts">
import { computed, ref, useId } from 'vue'

import {
  GhostButton,
  GhostField,
  GhostFieldControl,
  GhostFieldError,
  GhostFieldLabel,
  GhostInput,
  GhostRadioGroup,
  GhostRadioGroupItem,
} from '@ghostvue/themes'

const props = withDefaults(
  defineProps<{
    id?: string | undefined
    legend?: string | undefined
    labelledBy?: string | undefined
    describedBy?: string | undefined
    hintId?: string | undefined
    errorId?: string | undefined
    cityId?: string | undefined
    initialGroupError?: boolean
  }>(),
  {
    legend: 'Billing address',
    id: undefined,
    labelledBy: undefined,
    describedBy: undefined,
    hintId: undefined,
    errorId: undefined,
    cityId: undefined,
  },
)
const instanceId = useId()
const base = computed(() => props.id ?? instanceId)
const hint = computed(() => props.hintId ?? `${base.value}-hint`)
const error = computed(() => props.errorId ?? `${base.value}-error`)
const disabled = ref(false)
const groupError = ref(props.initialGroupError)
const cityError = ref(false)
const submitted = ref<string>()
const description = computed(() => {
  const ids = (props.describedBy ?? '')
    .split(/\s+/)
    .filter((id) => id && (groupError.value || id !== error.value))
  return [
    ...new Set([
      ...ids,
      hint.value,
      ...(groupError.value ? [error.value] : []),
    ]),
  ].join(' ')
})

const savedCadence = ref('')
function saveCadence(event: SubmitEvent) {
  if (!(event.currentTarget instanceof HTMLFormElement)) return
  const cadence = new FormData(event.currentTarget).get('cadence')
  if (typeof cadence === 'string') savedCadence.value = cadence
}

function save(event: SubmitEvent) {
  if (!(event.currentTarget instanceof HTMLFormElement)) return
  const entries = Array.from(
    new FormData(event.currentTarget),
    ([name, value]) =>
      `${name}=${typeof value === 'string' ? value : value.name}`,
  )
  submitted.value = entries.join(', ') || 'No address fields submitted.'
}
</script>

<template>
  <div class="address-recipe">
    <form @submit.prevent="save">
      <fieldset
        :id="base"
        :disabled="disabled"
        :aria-labelledby="labelledBy"
        :aria-describedby="description"
        :aria-invalid="groupError || undefined"
      >
        <legend>{{ legend }}</legend>
        <p :id="hint">Use the address on your invoice.</p>
        <p v-if="groupError" :id="error">Check the street and city together.</p>
        <GhostField>
          <GhostFieldLabel>Street address</GhostFieldLabel>
          <p :id="`${base}-street-hint`">Include your apartment number.</p>
          <GhostFieldControl v-slot="field">
            <GhostInput
              v-bind="field"
              :aria-describedby="`${base}-street-hint`"
              name="street"
              autocomplete="billing address-line1"
              default-value="14 Oak St"
            />
          </GhostFieldControl>
        </GhostField>
        <GhostField :id="cityId ?? `${base}-city`" :invalid="cityError">
          <GhostFieldLabel>City</GhostFieldLabel>
          <p :id="`${base}-city-hint`">Use the postal city name.</p>
          <GhostFieldControl v-slot="field">
            <GhostInput
              v-bind="field"
              :aria-describedby="
                cityError
                  ? `${base}-city-hint ${base}-city-error`
                  : `${base}-city-hint`
              "
              name="city"
              autocomplete="billing address-level2"
              default-value="Madison"
            />
          </GhostFieldControl>
          <GhostFieldError v-if="cityError" :id="`${base}-city-error`"
            >Check the city on your invoice.</GhostFieldError
          >
        </GhostField>
      </fieldset>
      <GhostButton type="submit">Save address</GhostButton>
      <output aria-label="Submitted entries">{{ submitted }}</output>
    </form>
    <details>
      <summary>Example settings</summary>
      <label
        ><input v-model="disabled" type="checkbox" /> Disable address
        fields</label
      >
      <label
        ><input v-model="groupError" type="checkbox" /> Show group error</label
      >
      <label
        ><input v-model="cityError" type="checkbox" /> Show city error</label
      >
    </details>
    <details>
      <summary>Group a single radio question</summary>
      <form @submit.prevent="saveCadence">
        <GhostRadioGroup as="fieldset" name="cadence" default-value="annual">
          <legend>Billing cadence</legend>
          <label><GhostRadioGroupItem value="monthly" /> Monthly</label>
          <label><GhostRadioGroupItem value="annual" /> Annual</label>
        </GhostRadioGroup>
        <GhostButton type="submit">Save cadence</GhostButton>
        <output aria-label="Submitted cadence">{{ savedCadence }}</output>
      </form>
    </details>
  </div>
</template>

<style scoped>
.address-recipe {
  max-inline-size: 34rem;
  min-inline-size: 0;
  overflow-wrap: anywhere;
}
form,
fieldset {
  display: grid;
  gap: var(--ghost-space-gap-sm);
}
form {
  justify-items: start;
}
fieldset {
  box-sizing: border-box;
  grid-template-columns: minmax(0, 1fr);
  inline-size: 100%;
  margin-inline: 0;
  min-inline-size: 0;
  border: var(--ghost-border-hairline-width) solid var(--ghost-border-default);
  border-radius: var(--ghost-radius-md);
  padding: var(--ghost-space-inset-md);
}
legend {
  max-inline-size: 100%;
  font-weight: var(--ghost-type-weight-semibold);
}
p {
  font-size: var(--ghost-type-size-sm);
  margin: 0;
}
details {
  margin-block-start: var(--ghost-space-gap-sm);
}
details[open] label {
  display: flex;
  align-items: baseline;
  gap: var(--ghost-space-gap-xs);
}
</style>
