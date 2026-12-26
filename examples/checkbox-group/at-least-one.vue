<script setup lang="ts">
import { computed, ref, useTemplateRef, watchEffect } from 'vue'

import type { GhostCheckboxGroupExposed } from '@ghostvue/vue'
import {
  GhostButton,
  GhostCheckbox,
  GhostCheckboxGroup,
  GhostSwitch,
} from '@ghostvue/themes'

const sundays = ref(false)
const mondayOff = ref(false)

const options = computed(() => [
  ...(sundays.value ? [{ value: 'sun', label: 'Sunday', off: false }] : []),
  { value: 'mon', label: 'Monday', off: mondayOff.value },
  { value: 'wed', label: 'Wednesday', off: false },
  { value: 'fri', label: 'Friday', off: false },
])

const days = ref<string[]>([])
const submitted = ref('')

const group = useTemplateRef<GhostCheckboxGroupExposed>('group')

/*
 * The browser has no rule for a whole group, so the first checkbox carries it.
 * It skips a disabled checkbox, so this is the first one that is on offer.
 */
watchEffect(
  (onCleanup) => {
    const offered = options.value.filter((day) => !day.off)
    const chosen = offered.some((day) => days.value.includes(day.value))
    const box = group.value?.element?.querySelector<HTMLInputElement>(
      `input[value="${offered[0]?.value ?? ''}"]`,
    )
    box?.setCustomValidity(chosen ? '' : 'Choose at least one day.')
    // Another checkbox may become the first. This one must not block the form.
    onCleanup(() => box?.setCustomValidity(''))
  },
  { flush: 'post' },
)

function onSubmit(event: Event): void {
  const form = event.currentTarget as HTMLFormElement
  submitted.value = new FormData(form).getAll('days').map(String).join(', ')
}
</script>

<template>
  <div class="delivery">
    <div class="delivery__settings">
      <label class="delivery__option">
        <GhostSwitch v-model="sundays" />
        Offer Sundays
      </label>
      <label class="delivery__option">
        <GhostSwitch v-model="mondayOff" />
        Monday is a holiday
      </label>
    </div>

    <form class="delivery__form" @submit.prevent="onSubmit">
      <GhostCheckboxGroup ref="group" v-model="days" name="days">
        <legend>Delivery days (choose at least one)</legend>
        <label v-for="day in options" :key="day.value" class="delivery__option">
          <GhostCheckbox :value="day.value" :disabled="day.off" />
          {{ day.label }}
        </label>
      </GhostCheckboxGroup>
      <div class="delivery__actions">
        <GhostButton type="submit">Save days</GhostButton>
        <GhostButton type="reset" variant="ghost" tone="neutral">
          Reset
        </GhostButton>
      </div>
      <p class="delivery__result" role="status">
        {{ submitted ? `Saved: ${submitted}` : 'Nothing saved yet' }}
      </p>
    </form>
  </div>
</template>

<style scoped>
.delivery,
.delivery__form {
  display: grid;
  gap: var(--ghost-space-stack-md);
}

.delivery__settings,
.delivery__actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--ghost-space-gap-md);
}

.delivery__option {
  align-items: center;
  color: var(--ghost-text-default);
  display: inline-flex;
  font-size: var(--ghost-type-size-sm);
  gap: var(--ghost-space-gap-sm);
  line-height: var(--ghost-type-line-snug);
}

.delivery__result {
  color: var(--ghost-text-muted);
  font-size: var(--ghost-type-size-sm);
  margin: 0;
}
</style>
