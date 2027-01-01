<script setup lang="ts">
import {
  GhostField,
  GhostFieldControl,
  GhostFieldLabel,
  GhostNumberInput,
  GhostSelect,
  GhostSelectContent,
  GhostSelectOption,
  GhostSelectTrigger,
  GhostSelectValue,
  GhostSlider,
  GhostTreeSelect,
  GhostTreeSelectTrigger,
  GhostTreeSelectValue,
} from '@ghostvue/themes'

/*
 * Browser fixture for the form-control width rule: intrinsic by default, fill
 * inside GhostField, `block` forces full width. Each control appears in a flex
 * toolbar, a field and a table cell so one spec can measure all nine cases.
 * Containers have fixed widths so the expected sizes are deterministic.
 */
const statuses = [
  { value: 'open', label: 'Open' },
  { value: 'paid', label: 'Paid' },
] as const
const long = 'Waiting for the customer to approve the changed delivery date'
const longStatuses = [long, 'Sent back to the platform team for another review']
</script>

<template>
  <h1>Form control widths</h1>

  <section aria-labelledby="toolbar-title">
    <h2 id="toolbar-title">Flex toolbar</h2>
    <div class="row">
      <GhostSelect default-value="open">
        <GhostSelectTrigger aria-label="Toolbar status">
          <GhostSelectValue />
        </GhostSelectTrigger>
        <GhostSelectContent>
          <GhostSelectOption
            v-for="option in statuses"
            :key="option.value"
            :value="option.value"
          >
            {{ option.label }}
          </GhostSelectOption>
        </GhostSelectContent>
      </GhostSelect>
      <GhostSlider aria-label="Toolbar volume" :default-value="40" />
      <GhostSlider
        aria-label="Styled volume"
        :default-value="40"
        style="inline-size: 8rem"
      />
      <GhostSlider
        aria-label="Classed volume"
        :default-value="40"
        class="compact"
      />
      <GhostNumberInput aria-label="Toolbar quantity" :default-value="3" />
      <GhostNumberInput
        aria-label="Classed quantity"
        :default-value="3"
        class="sized"
      />
      <GhostNumberInput
        aria-label="Styled quantity"
        :default-value="3"
        style="inline-size: 9rem"
      />
    </div>
  </section>

  <section aria-labelledby="field-title" class="fields">
    <h2 id="field-title">Field</h2>
    <GhostField>
      <GhostFieldLabel>Field status</GhostFieldLabel>
      <GhostFieldControl v-slot="field">
        <GhostSelect default-value="open">
          <GhostSelectTrigger v-bind="field">
            <GhostSelectValue />
          </GhostSelectTrigger>
          <GhostSelectContent>
            <GhostSelectOption
              v-for="option in statuses"
              :key="option.value"
              :value="option.value"
            >
              {{ option.label }}
            </GhostSelectOption>
          </GhostSelectContent>
        </GhostSelect>
      </GhostFieldControl>
    </GhostField>
    <GhostField>
      <!-- A slider names itself from aria-labelledby, not a label's for. -->
      <GhostFieldLabel id="field-volume-label">Field volume</GhostFieldLabel>
      <GhostSlider :default-value="40" aria-labelledby="field-volume-label" />
    </GhostField>
    <GhostField>
      <GhostFieldLabel>Field quantity</GhostFieldLabel>
      <GhostFieldControl v-slot="field">
        <GhostNumberInput :default-value="3" v-bind="field" />
      </GhostFieldControl>
    </GhostField>
  </section>

  <section aria-labelledby="block-title" class="blocks">
    <h2 id="block-title">Block outside a field</h2>
    <GhostSelect default-value="open">
      <GhostSelectTrigger block aria-label="Block status">
        <GhostSelectValue />
      </GhostSelectTrigger>
      <GhostSelectContent>
        <GhostSelectOption
          v-for="option in statuses"
          :key="option.value"
          :value="option.value"
        >
          {{ option.label }}
        </GhostSelectOption>
      </GhostSelectContent>
    </GhostSelect>
    <GhostNumberInput block aria-label="Block quantity" :default-value="3" />
  </section>

  <section aria-labelledby="narrow-title" class="narrow">
    <h2 id="narrow-title">Narrow block</h2>
    <GhostSelect :default-value="long">
      <GhostSelectTrigger aria-label="Narrow status">
        <GhostSelectValue />
      </GhostSelectTrigger>
      <GhostSelectContent>
        <GhostSelectOption :value="long">{{ long }}</GhostSelectOption>
      </GhostSelectContent>
    </GhostSelect>
    <GhostSelect multiple :default-value="longStatuses">
      <GhostSelectTrigger aria-label="Narrow statuses">
        <GhostSelectValue />
      </GhostSelectTrigger>
      <GhostSelectContent>
        <GhostSelectOption
          v-for="status in longStatuses"
          :key="status"
          :value="status"
        >
          {{ status }}
        </GhostSelectOption>
      </GhostSelectContent>
    </GhostSelect>
    <GhostTreeSelect
      :default-value="long"
      :items="[{ value: long, label: long }]"
    >
      <GhostTreeSelectTrigger aria-label="Narrow category">
        <GhostTreeSelectValue />
      </GhostTreeSelectTrigger>
    </GhostTreeSelect>
    <GhostSelect default-value="open">
      <GhostSelectTrigger aria-label="Own width" style="inline-size: 150px">
        <GhostSelectValue />
      </GhostSelectTrigger>
      <GhostSelectContent>
        <GhostSelectOption value="open">Open</GhostSelectOption>
      </GhostSelectContent>
    </GhostSelect>
  </section>

  <table class="lines">
    <caption>
      Table cells
    </caption>
    <thead>
      <tr>
        <th scope="col">Description</th>
        <th scope="col">Status</th>
        <th scope="col">Discount</th>
        <th scope="col">Quantity</th>
        <th scope="col">Hours</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td>Consulting retainer</td>
        <td>
          <GhostSelect default-value="open">
            <GhostSelectTrigger aria-label="Line status">
              <GhostSelectValue />
            </GhostSelectTrigger>
            <GhostSelectContent>
              <GhostSelectOption
                v-for="option in statuses"
                :key="option.value"
                :value="option.value"
              >
                {{ option.label }}
              </GhostSelectOption>
            </GhostSelectContent>
          </GhostSelect>
        </td>
        <td>
          <GhostSlider aria-label="Line discount" :default-value="10" />
        </td>
        <td>
          <GhostNumberInput aria-label="Line quantity" :default-value="3" />
        </td>
        <td>
          <GhostNumberInput aria-label="Line hours" :default-value="12" />
        </td>
      </tr>
    </tbody>
  </table>
</template>

<style>
body {
  margin: 0;
  padding: 1rem;
}

.row {
  align-items: center;
  display: flex;
  /* Wrap instead of shrinking, so measured widths are the controls' own. */
  flex-wrap: wrap;
  gap: 0.5rem;
  inline-size: 60rem;
}

.fields {
  display: grid;
  gap: 1rem;
  inline-size: 24rem;
}

/* A plain block container: only `block` should make a control fill it. */
.blocks {
  inline-size: 24rem;
}

.narrow {
  inline-size: 200px;
}

.lines {
  border-collapse: collapse;
  inline-size: 60rem;
}

.lines td,
.lines th {
  padding: 0.25rem;
  text-align: start;
}

/* Unscoped, so the rule reaches the element that receives `class`. */
.compact {
  inline-size: 7rem;
}

.sized {
  inline-size: 10rem;
}
</style>
