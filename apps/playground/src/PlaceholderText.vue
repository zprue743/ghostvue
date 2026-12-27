<script setup lang="ts">
import {
  GhostColorPicker,
  GhostColorPickerTrigger,
  GhostCombobox,
  GhostComboboxInput,
  GhostDatePicker,
  GhostDatePickerInput,
  GhostEditable,
  GhostInput,
  GhostNumberInput,
  GhostPasswordInput,
  GhostSelect,
  GhostSelectTrigger,
  GhostSelectValue,
  GhostTagsInput,
  GhostTextarea,
  GhostTimePicker,
  GhostTimePickerInput,
  GhostTreeSelect,
  GhostTreeSelectTrigger,
  GhostTreeSelectValue,
} from '@ghostvue/themes'

/*
 * Browser fixture for the hint of an empty field: one form with every themed
 * control that shows one, in each shipped palette and mode, so one spec can
 * compare their colors with each other and with the fill behind them.
 */
const palettes = ['default', 'calm', 'vibrant', 'mono'] as const
const modes = ['light', 'dark'] as const
</script>

<template>
  <h1>Placeholder text</h1>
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
          placeholder="Mara Lind"
        />
        <GhostInput
          aria-label="Email"
          aria-invalid="true"
          data-control="invalid-input"
          placeholder="mara@example.com"
        />
        <GhostTextarea
          aria-label="Notes"
          data-control="textarea"
          placeholder="Window seat, please."
        />
        <GhostPasswordInput aria-label="Password" placeholder="12 characters" />
        <GhostNumberInput aria-label="Guests" placeholder="2" />
        <GhostTagsInput
          aria-label="Labels"
          class="tags-input"
          placeholder="Add a label"
        />
        <GhostCombobox>
          <GhostComboboxInput
            aria-label="City"
            data-control="combobox"
            placeholder="Search cities"
          />
        </GhostCombobox>
        <GhostDatePicker>
          <GhostDatePickerInput
            aria-label="Date"
            data-control="date-picker"
            placeholder="YYYY-MM-DD"
          />
        </GhostDatePicker>
        <GhostTimePicker>
          <GhostTimePickerInput
            aria-label="Time"
            data-control="time-picker"
            placeholder="09:30"
          />
        </GhostTimePicker>
        <!-- The palette is modal, so only its field stands here. -->
        <input
          aria-label="Command"
          class="ghost-command-palette-input"
          data-control="command-palette"
          placeholder="Search commands"
        />
        <GhostSelect placeholder="Choose a contact">
          <GhostSelectTrigger aria-label="Contact" data-control="select">
            <GhostSelectValue />
          </GhostSelectTrigger>
        </GhostSelect>
        <GhostTreeSelect :items="[]" placeholder="Choose a category">
          <GhostTreeSelectTrigger
            aria-label="Category"
            data-control="tree-select"
          >
            <GhostTreeSelectValue />
          </GhostTreeSelectTrigger>
        </GhostTreeSelect>
        <GhostColorPicker>
          <GhostColorPickerTrigger
            aria-label="Accent"
            data-control="color-picker"
          />
        </GhostColorPicker>
        <GhostEditable label="Title" placeholder="Untitled" class="editable" />
        <GhostSelect default-value="Mail" placeholder="Choose a contact">
          <GhostSelectTrigger aria-label="Reply" data-control="chosen-select">
            <GhostSelectValue />
          </GhostSelectTrigger>
        </GhostSelect>
        <GhostTreeSelect
          default-value="docs"
          :items="[{ value: 'docs', label: 'Docs' }]"
          placeholder="Choose a category"
        >
          <GhostTreeSelectTrigger
            aria-label="Folder"
            data-control="chosen-tree-select"
          >
            <GhostTreeSelectValue />
          </GhostTreeSelectTrigger>
        </GhostTreeSelect>
        <GhostColorPicker default-value="#be123c">
          <GhostColorPickerTrigger
            aria-label="Highlight"
            data-control="chosen-color-picker"
          />
        </GhostColorPicker>
        <GhostEditable
          default-value="Release notes"
          label="Heading"
          placeholder="Untitled"
          class="chosen-editable"
        />
        <GhostEditable
          default-editing
          label="Subtitle"
          placeholder="No subtitle"
          class="editing"
        />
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
</style>
