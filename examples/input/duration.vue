<script setup lang="ts">
import { computed, nextTick, ref } from 'vue'

import {
  GhostButton,
  GhostCard,
  GhostField,
  GhostFieldControl,
  GhostFieldDescription,
  GhostFieldError,
  GhostFieldLabel,
  GhostInput,
  GhostProgress,
} from '@ghostvue/themes'

const MIN_SECONDS = 30
const MAX_SECONDS = 30 * 60
// Stand-in for the live canary's elapsed time, fixed so the sample is stable.
const ELAPSED_SECONDS = 130

type ParsedDuration = { seconds: number } | { error: string }

/*
 * Parse `mm:ss` into whole seconds. Minutes take one or two digits so `5:00`
 * is accepted; seconds always take two, so `5:0` is a typo rather than a
 * guess. Each failure returns the message the field shows.
 */
function parseDuration(text: string): ParsedDuration {
  const match = /^(\d{1,2}):(\d{2})$/.exec(text.trim())
  if (!match) return { error: 'Enter minutes and seconds, like 05:00.' }
  const minutes = Number(match[1])
  const seconds = Number(match[2])
  if (seconds > 59) return { error: 'Seconds must be from 00 to 59.' }
  const total = minutes * 60 + seconds
  if (total < MIN_SECONDS || total > MAX_SECONDS)
    return { error: 'Enter a bake time from 00:30 to 30:00.' }
  return { seconds: total }
}

/** Format whole seconds as zero-padded `mm:ss` for the field and the bar. */
function formatDuration(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
}

/*
 * Screen readers read `02:10` digit by digit or as a clock time, so the bar's
 * accessible value text spells the units out.
 */
function speakDuration(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60
  const parts: string[] = []
  if (minutes > 0) parts.push(`${String(minutes)} min`)
  if (seconds > 0 || minutes === 0) parts.push(`${String(seconds)} s`)
  return parts.join(' ')
}

// The saved value is seconds; the field holds the text the reader typed.
const bakeSeconds = ref(5 * 60)
const draft = ref(formatDuration(bakeSeconds.value))
// Errors wait for the first Save so a half-typed value is not flagged.
const attempted = ref(false)
const status = ref('')

const parsed = computed(() => parseDuration(draft.value))
const error = computed(() =>
  attempted.value && 'error' in parsed.value ? parsed.value.error : '',
)

// A shorter bake than the time already elapsed reads as complete.
const elapsed = computed(() => Math.min(ELAPSED_SECONDS, bakeSeconds.value))
const progressText = computed(
  () =>
    `${formatDuration(elapsed.value)} of ${formatDuration(bakeSeconds.value)}`,
)
const progressValueText = computed(
  () =>
    `${speakDuration(elapsed.value)} of ${speakDuration(bakeSeconds.value)}`,
)

async function save(event: SubmitEvent): Promise<void> {
  // Read the form now: `currentTarget` is cleared once the handler returns.
  const form = event.currentTarget
  attempted.value = true
  const result = parsed.value
  if ('error' in result) {
    status.value = ''
    // `aria-invalid` lands on the next render, so wait before looking for it.
    await nextTick()
    if (form instanceof HTMLFormElement)
      form.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()
    return
  }
  bakeSeconds.value = result.seconds
  // Normalize `5:00` to `05:00` so the field matches what was stored.
  draft.value = formatDuration(result.seconds)
  attempted.value = false
  status.value = `Saved ${String(result.seconds)} seconds.`
}

function clearStatus(): void {
  status.value = ''
}
</script>

<template>
  <form
    class="canary-bake"
    novalidate
    @submit.prevent="save"
    @input="clearStatus"
  >
    <GhostCard as="section" aria-labelledby="canary-bake-title">
      <template #header>
        <div class="canary-bake__header">
          <h2 id="canary-bake-title" class="canary-bake__title">
            checkout-api canary
          </h2>
          <p class="canary-bake__lead">
            Tideline promotes the canary to production after it bakes without
            errors.
          </p>
        </div>
      </template>

      <div class="canary-bake__body">
        <GhostField :invalid="error !== ''">
          <GhostFieldLabel>Canary bake time</GhostFieldLabel>
          <GhostFieldDescription>
            Minutes and seconds (mm:ss), from 00:30 to 30:00.
          </GhostFieldDescription>
          <GhostFieldControl v-slot="field">
            <!--
              Plain text, not inputmode="numeric": many phone number pads
              have no colon key.
            -->
            <span class="canary-bake__control">
              <GhostInput
                v-bind="field"
                v-model="draft"
                name="bakeTime"
                autocomplete="off"
                spellcheck="false"
                maxlength="5"
                block
              />
            </span>
          </GhostFieldControl>
          <GhostFieldError v-if="error">{{ error }}</GhostFieldError>
        </GhostField>

        <div class="canary-bake__progress">
          <div class="canary-bake__row">
            <span class="canary-bake__label">Baking in us-east</span>
            <span class="canary-bake__value">{{ progressText }}</span>
          </div>
          <GhostProgress
            label="Canary bake"
            :value="elapsed"
            :max="bakeSeconds"
            :value-text="progressValueText"
          />
        </div>
      </div>

      <template #footer>
        <div class="canary-bake__actions">
          <GhostButton type="submit">Save bake time</GhostButton>
          <p class="canary-bake__status" role="status">{{ status }}</p>
        </div>
      </template>
    </GhostCard>
  </form>
</template>

<style scoped>
.canary-bake {
  max-inline-size: 28rem;
  min-inline-size: 0;
}

.canary-bake__header,
.canary-bake__progress {
  display: grid;
  gap: var(--ghost-space-gap-xs);
}

.canary-bake__title {
  color: var(--ghost-text-default);
  font-size: var(--ghost-type-size-lg);
  font-weight: var(--ghost-type-weight-semibold);
  line-height: var(--ghost-type-line-tight);
  margin: 0;
}

.canary-bake__lead,
.canary-bake__status {
  color: var(--ghost-text-muted);
  font-size: var(--ghost-type-size-sm);
  line-height: var(--ghost-type-line-snug);
  margin: 0;
}

.canary-bake__body {
  display: grid;
  gap: var(--ghost-space-stack-md);
}

/*
 * Room for `mm:ss` without stretching the field across the card. The themed
 * input forwards classes to its inner element, outside this component's
 * scope, so a wrapper sets the width.
 */
.canary-bake__control {
  display: block;
  inline-size: 8rem;
  max-inline-size: 100%;
}

.canary-bake__row {
  align-items: baseline;
  display: flex;
  flex-wrap: wrap;
  gap: var(--ghost-space-gap-sm);
  justify-content: space-between;
}

.canary-bake__label {
  color: var(--ghost-text-default);
  font-size: var(--ghost-type-size-sm);
  font-weight: var(--ghost-type-weight-medium);
  line-height: var(--ghost-type-line-snug);
}

.canary-bake__value {
  color: var(--ghost-text-muted);
  font-size: var(--ghost-type-size-xs);
  font-variant-numeric: tabular-nums;
}

.canary-bake__actions {
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: var(--ghost-space-gap-sm) var(--ghost-space-gap-md);
}
</style>
