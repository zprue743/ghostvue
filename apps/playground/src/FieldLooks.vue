<script setup lang="ts">
/**
 * Test-only fixture for `/field-looks.html`: the number input as one frame in
 * each state and with each kind of sign, and a tag in a tags input beside a
 * GhostTag of the size that belongs to the field. `?theme=`, `?mode=`,
 * `?density=` and `?dir=` set the look of the page.
 */
import { useTemplateRef } from 'vue'

import {
  GhostIcon,
  GhostInput,
  GhostNumberInput,
  GhostTag,
  GhostTagsInput,
} from '@ghostvue/themes'
import {
  GhostNumberInput as GhostUnstyledNumberInput,
  useGhostNumberInput,
} from '@ghostvue/vue'

const query = new URLSearchParams(location.search)
const sizes = ['sm', 'md', 'lg'] as const
const price: Intl.NumberFormatOptions = { style: 'currency', currency: 'USD' }
const density = (['compact', 'comfortable', 'spacious'] as const).find(
  (name) => name === query.get('density'),
)

const element = useTemplateRef<HTMLInputElement>('element')
const formInput = useTemplateRef<HTMLInputElement>('formInput')
const {
  rootProps,
  inputProps,
  hiddenInputProps,
  decrementProps,
  incrementProps,
} = useGhostNumberInput({
  defaultValue: 2,
  decrementLabel: 'Fewer',
  incrementLabel: 'More',
  element,
  formInput,
})
</script>

<template>
  <div
    class="ghost-theme page"
    :data-ghost-theme="query.get('theme') ?? undefined"
    :data-ghost-mode="query.get('mode') === 'dark' ? 'dark' : 'light'"
    :data-ghost-density="density"
    :dir="query.get('dir') ?? undefined"
  >
    <h1>Field looks</h1>

    <section aria-labelledby="numbers-title">
      <h2 id="numbers-title">Number inputs</h2>
      <div class="row">
        <GhostInput aria-label="Name" model-value="Text" class="text" />
        <GhostNumberInput aria-label="Seats" :default-value="12" />
        <GhostNumberInput
          aria-label="Price"
          :default-value="1250"
          locale="en-US"
          :format-options="price"
        />
        <GhostNumberInput aria-label="Empty" placeholder="0" />
      </div>
      <div class="row">
        <GhostNumberInput aria-label="Invalid" :default-value="12" invalid />
        <GhostNumberInput aria-label="Read-only" :default-value="12" readonly />
        <GhostNumberInput aria-label="Disabled" :default-value="12" disabled />
        <fieldset disabled>
          <GhostNumberInput
            aria-label="In a disabled fieldset"
            :default-value="12"
            invalid
          />
        </fieldset>
        <GhostNumberInput
          aria-label="At its limit"
          :default-value="1"
          :min="1"
        />
      </div>
      <div class="row">
        <GhostNumberInput
          v-for="size in sizes"
          :key="size"
          :aria-label="`Size ${size}`"
          :default-value="12"
          :size="size"
        />
      </div>
      <div class="row">
        <GhostNumberInput aria-label="Icons" :default-value="12">
          <template #decrement><GhostIcon path="M5 12h14" /></template>
          <template #increment>
            <GhostIcon :path="['M5 12h14', 'M12 5v14']" />
          </template>
        </GhostNumberInput>
        <GhostNumberInput
          aria-label="One word"
          :default-value="12"
          increment-label="More"
        >
          <template #increment>More</template>
        </GhostNumberInput>
        <GhostUnstyledNumberInput aria-label="Headless" :default-value="12" />
        <span v-bind="rootProps">
          <input ref="element" v-bind="inputProps" aria-label="Own markup" />
          <button v-bind="decrementProps">Fewer</button>
          <button v-bind="incrementProps">More</button>
          <input ref="formInput" v-bind="hiddenInputProps" />
        </span>
      </div>
    </section>

    <section aria-labelledby="tags-title">
      <h2 id="tags-title">Tags</h2>
      <GhostTagsInput
        aria-label="Long label"
        class="tags-long"
        :default-value="[
          'Needs a review from the platform team before the release',
        ]"
        style="inline-size: 180px"
      />
      <div v-for="size in sizes" :key="size" class="row">
        <GhostTagsInput
          :aria-label="`Labels ${size}`"
          :class="`tags-${size}`"
          :default-value="['frontend', 'urgent']"
          :size="size"
        />
        <GhostTag
          :data-testid="`tag-${size}`"
          :size="size === 'sm' ? 'sm' : 'md'"
          removable
        >
          frontend
        </GhostTag>
      </div>
      <div class="row">
        <GhostTagsInput
          aria-label="Labels read-only"
          :default-value="['frontend']"
          readonly
        />
        <GhostTagsInput
          aria-label="Labels disabled"
          :default-value="['frontend']"
          disabled
        />
        <GhostTagsInput
          aria-label="Labels invalid"
          :default-value="['frontend']"
          invalid
        />
        <GhostTagsInput aria-label="Labels slot" :default-value="['frontend']">
          <template #tag="{ value }"><strong>#</strong>{{ value }}</template>
        </GhostTagsInput>
      </div>
    </section>
  </div>
</template>

<style>
body {
  margin: 0;
}

.page {
  background: var(--ghost-surface-bg);
  color: var(--ghost-surface-fg);
  padding: 1rem;
}

.page h1,
.page h2 {
  font-size: 1rem;
  margin: 0 0 0.5rem;
}

.row {
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: 1rem;
  margin-block-end: 1rem;
}

.row fieldset {
  border: 0;
  margin: 0;
  min-inline-size: 0;
  padding: 0;
}

.text {
  inline-size: 8rem;
}
</style>
