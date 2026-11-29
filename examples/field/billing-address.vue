<script setup lang="ts">
import { computed, ref, useId } from 'vue'

import {
  GhostButton,
  GhostCard,
  GhostCheckbox,
  GhostField,
  GhostFieldControl,
  GhostFieldDescription,
  GhostFieldError,
  GhostFieldLabel,
  GhostInput,
} from '@ghostvue/themes'

/*
 * Native fieldset recipe (docs/components/fieldset-spec.md). The fieldset and
 * its first legend supply the group name, disabled inheritance and submission
 * rules; each GhostField still labels and describes only its own input.
 *
 * Every prop is optional and only configures this example: a nonempty `id`
 * becomes the fieldset ID and the base of its message IDs, `describedby`
 * lists caller-owned descriptions that come before the hint, and the rest seed
 * the preview toggles.
 */
const props = withDefaults(
  defineProps<{
    id?: string
    legend?: string
    describedby?: string
    disabled?: boolean
    groupError?: boolean
    cityError?: boolean
  }>(),
  { id: '', legend: 'Billing address', describedby: '' },
)

// Allocate once per instance even when the caller overrides the base.
const generatedId = useId()
const base = computed(() => (props.id === '' ? generatedId : props.id))
const hintId = computed(() => `${base.value}-hint`)
const errorId = computed(() => `${base.value}-error`)

const sectionDisabled = ref(props.disabled)
const showGroupError = ref(props.groupError)
const showCityError = ref(props.cityError)

/*
 * One reading-order list: caller IDs, then the hint, then the group error
 * while it exists. Empty tokens and duplicates are dropped, and the attribute
 * is omitted when nothing remains.
 */
const describedBy = computed(() => {
  const tokens = [
    ...props.describedby.split(/\s+/),
    hintId.value,
    ...(showGroupError.value ? [errorId.value] : []),
  ].filter(Boolean)
  return [...new Set(tokens)].join(' ') || undefined
})

const submitted = ref<string[] | null>(null)

function save(event: SubmitEvent): void {
  const form = event.currentTarget
  if (!(form instanceof HTMLFormElement)) return
  // Disabled descendants of the fieldset are not successful controls.
  submitted.value = [...new FormData(form)].map(
    ([name, value]) =>
      `${name}=${typeof value === 'string' ? value : value.name}`,
  )
}

const status = computed(() => {
  if (submitted.value === null) return 'Not submitted yet.'
  if (submitted.value.length === 0) return 'Submitted no entries.'
  return `Submitted ${submitted.value.join(', ')}.`
})
</script>

<template>
  <GhostCard class="billing-demo">
    <div class="billing-demo__states">
      <span class="billing-demo__states-title">Preview states</span>
      <label class="billing-demo__toggle">
        <GhostCheckbox v-model="sectionDisabled" />
        Disable section
      </label>
      <label class="billing-demo__toggle">
        <GhostCheckbox v-model="showGroupError" />
        Group error
      </label>
      <label class="billing-demo__toggle">
        <GhostCheckbox v-model="showCityError" />
        City error
      </label>
    </div>

    <form class="billing-demo__form" novalidate @submit.prevent="save">
      <fieldset
        :id="base"
        class="billing"
        :disabled="sectionDisabled"
        :aria-describedby="describedBy"
        :aria-invalid="showGroupError ? true : undefined"
      >
        <legend class="billing__legend">{{ legend }}</legend>
        <p :id="hintId" class="billing__message">
          Use the address on your invoice.
        </p>
        <p
          v-if="showGroupError"
          :id="errorId"
          class="billing__message billing__message--error"
        >
          Check the street and city together.
        </p>

        <div class="billing__fields">
          <GhostField>
            <GhostFieldLabel>Street address</GhostFieldLabel>
            <GhostFieldDescription>
              Include your apartment number.
            </GhostFieldDescription>
            <GhostFieldControl v-slot="field">
              <GhostInput
                v-bind="field"
                name="street"
                autocomplete="billing address-line1"
                default-value="14 Oak St"
                block
              />
            </GhostFieldControl>
          </GhostField>

          <GhostField :invalid="showCityError">
            <GhostFieldLabel>City</GhostFieldLabel>
            <GhostFieldDescription
              >Use the postal city name.</GhostFieldDescription
            >
            <GhostFieldControl v-slot="field">
              <GhostInput
                v-bind="field"
                name="city"
                autocomplete="billing address-level2"
                default-value="Madison"
                block
              />
            </GhostFieldControl>
            <GhostFieldError v-if="showCityError">
              Enter the city that matches this street.
            </GhostFieldError>
          </GhostField>
        </div>
      </fieldset>

      <div class="billing-demo__actions">
        <GhostButton type="submit">Save address</GhostButton>
        <p class="billing-demo__status" role="status">{{ status }}</p>
      </div>
    </form>
  </GhostCard>
</template>

<style scoped>
.billing-demo {
  max-inline-size: 32rem;
}

.billing-demo__states {
  align-items: center;
  border-block-end: var(--ghost-border-hairline-width) solid
    var(--ghost-border-default);
  display: flex;
  flex-wrap: wrap;
  gap: var(--ghost-space-gap-xs) var(--ghost-space-gap-md);
  margin-block-end: var(--ghost-space-stack-md);
  padding-block-end: var(--ghost-space-stack-sm);
}

.billing-demo__states-title {
  color: var(--ghost-text-muted);
  font-size: var(--ghost-type-size-xs);
  font-weight: var(--ghost-type-weight-medium);
  inline-size: 100%;
}

.billing-demo__toggle {
  align-items: center;
  color: var(--ghost-text-default);
  cursor: pointer;
  display: inline-flex;
  font-size: var(--ghost-type-size-sm);
  gap: var(--ghost-space-gap-xs);
}

.billing-demo__form {
  display: grid;
  gap: var(--ghost-space-stack-md);
}

/* Reset the UA fieldset box; the card already frames the section. */
.billing {
  border: none;
  display: grid;
  gap: var(--ghost-space-stack-sm);
  margin: 0;
  min-inline-size: 0;
  overflow-wrap: anywhere;
  padding: 0;
}

.billing__legend {
  color: var(--ghost-text-default);
  font-size: var(--ghost-type-size-md);
  font-weight: var(--ghost-type-weight-semibold);
  line-height: var(--ghost-type-line-snug);
  padding: 0;
}

.billing__message {
  color: var(--ghost-text-muted);
  font-size: var(--ghost-type-size-sm);
  line-height: var(--ghost-type-line-snug);
  margin: 0;
}

.billing__message--error {
  color: var(--ghost-text-danger);
}

/* One column at every width so long translations wrap instead of clipping. */
.billing__fields {
  display: grid;
  gap: var(--ghost-space-stack-md);
  grid-template-columns: minmax(0, 1fr);
}

.billing-demo__actions {
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: var(--ghost-space-gap-sm) var(--ghost-space-gap-md);
}

.billing-demo__status {
  color: var(--ghost-text-muted);
  font-size: var(--ghost-type-size-sm);
  margin: 0;
  overflow-wrap: anywhere;
}
</style>
