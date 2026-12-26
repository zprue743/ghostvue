<script setup lang="ts">
import { ref } from 'vue'

import {
  GhostField,
  GhostFieldControl,
  GhostFieldLabel,
  GhostInputGroup,
  GhostInputGroupText,
} from '@ghostvue/vue'

const weight = ref('12.5')
</script>

<template>
  <GhostField class="parcel">
    <GhostFieldLabel>Parcel weight</GhostFieldLabel>
    <GhostFieldControl v-slot="field">
      <GhostInputGroup v-slot="control" v-bind="field" class="parcel__group">
        <input
          :id="control.id"
          v-model="weight"
          :aria-describedby="control['aria-describedby']"
          :aria-invalid="control['aria-invalid']"
          :disabled="control.disabled"
          :required="control.required"
          class="parcel__input"
          inputmode="decimal"
          name="weightKg"
          type="text"
        />
        <GhostInputGroupText class="parcel__unit">kg</GhostInputGroupText>
      </GhostInputGroup>
    </GhostFieldControl>
  </GhostField>
</template>

<style scoped>
.parcel {
  color: CanvasText;
  display: grid;
  gap: 0.375rem;
  grid-template-columns: minmax(0, 1fr);
  max-inline-size: 16rem;
}

.parcel__group {
  align-items: center;
  background: Canvas;
  border: 1px solid GrayText;
  border-radius: 0.25rem;
  cursor: text;
  display: flex;
}

.parcel__group:has(.parcel__input:focus-visible) {
  outline: 2px solid Highlight;
  outline-offset: 2px;
}

.parcel__input {
  background: transparent;
  border: 0;
  color: inherit;
  flex: 1;
  font: inherit;
  min-inline-size: 50%;
  outline: none;
  padding: 0.5rem 0.75rem;
}

.parcel__unit {
  padding-inline-end: 0.75rem;
}
</style>
