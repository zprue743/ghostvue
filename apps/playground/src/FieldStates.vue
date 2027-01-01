<script setup lang="ts">
/**
 * Test-only fixture for `/field-states.html`: the fields that take text side by
 * side at rest, read-only, disabled and invalid, and the tags input with long
 * lists and a draft. `?theme=`, `?mode=` and `?dir=` set the look of the page.
 */
import { ref } from 'vue'

import {
  CalendarDate,
  GhostButton,
  GhostDatePicker,
  GhostDatePickerInput,
  GhostInput,
  GhostMention,
  GhostMentionInput,
  GhostPromptComposer,
  GhostPromptComposerInput,
  GhostPromptComposerSubmit,
  GhostTagsInput,
  GhostTextarea,
  GhostTimePicker,
  GhostTimePickerInput,
  Time,
} from '@ghostvue/themes'

const query = new URLSearchParams(location.search)
const states = ['rest', 'readonly', 'disabled', 'invalid'] as const
const date = new CalendarDate(2026, 11, 12)
const time = new Time(9, 30)
const many = [
  'accessibility',
  'documentation',
  'regression',
  'performance',
  'needs design',
  'good first issue',
]
const locked = ref(false)
</script>

<template>
  <div
    class="ghost-theme page"
    :data-ghost-theme="query.get('theme') ?? undefined"
    :data-ghost-mode="query.get('mode') === 'dark' ? 'dark' : 'light'"
    :dir="query.get('dir') ?? undefined"
  >
    <h1>Field states</h1>
    <div class="states">
      <section
        v-for="state in states"
        :key="state"
        :data-testid="state"
        :aria-labelledby="`${state}-title`"
      >
        <h2 :id="`${state}-title`">{{ state }}</h2>
        <GhostInput
          block
          data-field="input"
          :aria-label="`Input ${state}`"
          model-value="Mara Lind"
          :readonly="state === 'readonly'"
          :disabled="state === 'disabled'"
          :invalid="state === 'invalid'"
        />
        <GhostTextarea
          data-field="textarea"
          :aria-label="`Textarea ${state}`"
          model-value="Window seat, please."
          :readonly="state === 'readonly'"
          :disabled="state === 'disabled'"
          :invalid="state === 'invalid'"
        />
        <GhostMention default-value="Thanks for the review">
          <GhostMentionInput
            data-field="mention"
            :aria-label="`Mention ${state}`"
            :readonly="state === 'readonly'"
            :disabled="state === 'disabled'"
            :invalid="state === 'invalid'"
          />
        </GhostMention>
        <GhostDatePicker
          :default-value="date"
          :readonly="state === 'readonly'"
          :disabled="state === 'disabled'"
        >
          <GhostDatePickerInput
            data-field="date"
            :aria-label="`Date ${state}`"
            :invalid="state === 'invalid'"
          />
        </GhostDatePicker>
        <GhostTimePicker
          :default-value="time"
          :readonly="state === 'readonly'"
          :disabled="state === 'disabled'"
        >
          <GhostTimePickerInput
            data-field="time"
            :aria-label="`Time ${state}`"
            :invalid="state === 'invalid'"
          />
        </GhostTimePicker>
        <GhostTagsInput
          :aria-label="`Tags ${state}`"
          :class="`tags-${state}`"
          :default-value="['frontend', 'urgent']"
          placeholder="Add a label"
          :readonly="state === 'readonly'"
          :disabled="state === 'disabled'"
          :invalid="state === 'invalid'"
        />
        <GhostPromptComposer
          v-if="state === 'rest' || state === 'disabled'"
          :aria-label="`Composer ${state}`"
          data-field="composer"
        >
          <GhostPromptComposerInput
            :aria-label="`Question ${state}`"
            placeholder="Ask a question"
            :disabled="state === 'disabled'"
          />
          <GhostPromptComposerSubmit>Send</GhostPromptComposerSubmit>
        </GhostPromptComposer>
      </section>

      <section aria-labelledby="tags-title" data-testid="tags">
        <h2 id="tags-title">Tags</h2>
        <GhostTagsInput
          aria-label="Three rows"
          class="tags-rows"
          :default-value="many"
          placeholder="Add a label"
        />
        <GhostTagsInput
          aria-label="Read-only rows"
          class="tags-rows-readonly"
          :default-value="many"
          placeholder="Add a label"
          readonly
        />
        <GhostTagsInput
          aria-label="Read-only without tags"
          class="tags-none-readonly"
          placeholder="Add a label"
          readonly
        />
        <GhostTagsInput
          aria-label="Draft"
          class="tags-draft"
          :default-value="many"
          placeholder="Add a label"
          :readonly="locked"
        />
        <GhostButton size="sm" @click="locked = true"
          >Lock the draft</GhostButton
        >
        <fieldset disabled>
          <GhostTagsInput
            aria-label="In a disabled fieldset"
            class="tags-fieldset"
            :default-value="['frontend']"
            invalid
            placeholder="Add a label"
          />
        </fieldset>
      </section>
    </div>
  </div>
</template>

<style>
body {
  margin: 0;
}

.page {
  background: var(--ghost-surface-bg);
  color: var(--ghost-surface-fg);
  min-block-size: 100vh;
  padding: 1rem;
}

.page h1,
.page h2 {
  font-size: 1rem;
  margin: 0;
}

.states {
  display: grid;
  gap: 1.5rem;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 18rem), 1fr));
}

.states section {
  align-content: start;
  display: grid;
  gap: 0.75rem;
  min-inline-size: 0;
}

.states fieldset {
  border: 0;
  margin: 0;
  min-inline-size: 0;
  padding: 0;
}
</style>
