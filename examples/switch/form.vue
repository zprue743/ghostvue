<script setup lang="ts">
import { onMounted, ref, useId } from 'vue'

import {
  GhostButton,
  GhostSwitch,
  type GhostSwitchSize,
  type GhostSwitchTone,
} from '@ghostvue/themes'

/*
 * Optional so the sample runs as-is; the docs props playground passes them
 * to try other treatments. The defaults are what this sample renders.
 */
const {
  size = 'md',
  tone = 'accent',
  disabled,
} = defineProps<{
  size?: GhostSwitchSize
  tone?: GhostSwitchTone
  disabled?: boolean
}>()

const digestId = useId()
const storageKey = 'ghostvue-example:daily-digest'
const enabled = ref(true)
const status = ref('')

function describeSaved(value: boolean): string {
  return value ? 'Daily digest saved: On.' : 'Daily digest saved: Off.'
}

onMounted(() => {
  try {
    const saved = localStorage.getItem(storageKey)
    if (saved === 'on' || saved === 'off') {
      enabled.value = saved === 'on'
      status.value = describeSaved(enabled.value)
    }
  } catch {
    status.value = 'Browser storage is unavailable.'
  }
})

function save(event: SubmitEvent): void {
  const form = event.currentTarget
  if (!(form instanceof HTMLFormElement)) return
  // A disabled switch is not submitted, so its missing entry does not mean Off.
  if (disabled) return

  // An unchecked switch contributes no entry to the native form.
  const next = new FormData(form).get('digest') === 'daily'
  try {
    localStorage.setItem(storageKey, next ? 'on' : 'off')
    status.value = describeSaved(next)
  } catch {
    status.value = 'Browser storage is unavailable.'
  }
}
</script>

<template>
  <form @submit.prevent="save">
    <label :for="digestId">Daily digest</label>
    <GhostSwitch
      :id="digestId"
      v-model="enabled"
      name="digest"
      value="daily"
      default-value
      :size
      :tone
      :disabled
    />
    <GhostButton type="submit">Save</GhostButton>
    <GhostButton type="reset" variant="ghost" tone="neutral">Reset</GhostButton>
    <output :for="digestId">{{ status }}</output>
  </form>
</template>
