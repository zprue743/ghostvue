<script setup lang="ts">
import {
  GhostCombobox,
  GhostComboboxInput,
  GhostComboboxTrigger,
  GhostDatePicker,
  GhostDatePickerInput,
  GhostDatePickerTrigger,
  GhostInput,
  GhostInputGroup,
  GhostInputGroupText,
  GhostNumberInput,
  GhostPasswordInput,
  GhostPinInput,
  GhostPromptComposer,
  GhostPromptComposerInput,
  GhostPromptComposerSubmit,
  GhostSelect,
  GhostSelectTrigger,
  GhostSelectValue,
  GhostTagsInput,
  GhostTextarea,
  GhostTimePicker,
  GhostTimePickerInput,
  GhostTimePickerTrigger,
} from '@ghostvue/themes'

/*
 * Browser fixture for `control.border`: one form with every text field and
 * its trigger, in each shipped palette and mode, so one spec can compare
 * their resting borders with the token and with the page behind them.
 */
const palettes = ['default', 'calm', 'vibrant', 'mono'] as const
const modes = ['light', 'dark'] as const
</script>

<template>
  <h1>Control borders</h1>
  <div class="grid">
    <template v-for="palette in palettes" :key="palette">
      <section
        v-for="mode in modes"
        :key="mode"
        class="ghost-theme form"
        :data-ghost-theme="palette"
        :data-ghost-mode="mode"
        :data-testid="`${palette}-${mode}`"
        :aria-label="`${palette} ${mode}`"
      >
        <h2>{{ palette }}, {{ mode }}</h2>
        <GhostInput
          aria-label="Name"
          data-control="input"
          model-value="Mara Lind"
        />
        <GhostInputGroup data-control="input-group">
          <GhostInputGroupText>https://</GhostInputGroupText>
          <GhostInput aria-label="Site" model-value="example.com" />
        </GhostInputGroup>
        <GhostPasswordInput aria-label="Password" default-value="secret" />
        <GhostSelect default-value="Mail">
          <GhostSelectTrigger aria-label="Contact" data-control="select">
            <GhostSelectValue />
          </GhostSelectTrigger>
        </GhostSelect>
        <GhostCombobox>
          <div class="pair">
            <GhostComboboxInput
              aria-label="City"
              data-control="combobox"
              placeholder="City"
            />
            <GhostComboboxTrigger
              aria-label="Show cities"
              data-control="combobox-trigger"
            >
              <span aria-hidden="true">▾</span>
            </GhostComboboxTrigger>
          </div>
        </GhostCombobox>
        <GhostNumberInput
          aria-label="Guests"
          class="number-input"
          :default-value="2"
        />
        <GhostDatePicker>
          <div class="pair">
            <GhostDatePickerInput
              aria-label="Date"
              placeholder="Date"
              data-control="date-picker"
            />
            <GhostDatePickerTrigger
              aria-label="Open calendar"
              data-control="date-picker-trigger"
            />
          </div>
        </GhostDatePicker>
        <GhostTimePicker>
          <div class="pair">
            <GhostTimePickerInput
              aria-label="Time"
              data-control="time-picker"
              placeholder="Time"
            />
            <GhostTimePickerTrigger
              aria-label="Show times"
              data-control="time-picker-trigger"
            />
          </div>
        </GhostTimePicker>
        <GhostTagsInput
          aria-label="Labels"
          class="tags-input"
          :default-value="['urgent']"
        />
        <GhostPinInput
          aria-label="Code"
          class="pin-input"
          default-value="123"
        />
        <GhostTextarea
          aria-label="Notes"
          data-control="textarea"
          model-value="Window seat, please."
        />
        <GhostPromptComposer aria-label="Question" data-control="composer">
          <GhostPromptComposerInput
            aria-label="Question"
            placeholder="Ask a question"
          />
          <GhostPromptComposerSubmit>Send</GhostPromptComposerSubmit>
        </GhostPromptComposer>
      </section>
    </template>
  </div>
</template>

<style scoped>
.grid {
  display: grid;
  gap: 1rem;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 19rem), 1fr));
}

.form {
  align-content: start;
  background: var(--ghost-surface-bg);
  color: var(--ghost-surface-fg);
  display: grid;
  gap: 0.75rem;
  padding: 1rem;
}

.form h2 {
  font-size: 1rem;
  margin: 0;
}

.pair {
  display: flex;
  gap: 0.25rem;
}
</style>
