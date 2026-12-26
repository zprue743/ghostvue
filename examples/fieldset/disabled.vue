<script setup lang="ts">
import { ref } from 'vue'

import {
  GhostCheckbox,
  GhostField,
  GhostFieldControl,
  GhostFieldLabel,
  GhostFieldset,
  GhostInput,
} from '@ghostvue/themes'

const sameAddress = ref(true)
</script>

<template>
  <form class="shipping" @submit.prevent>
    <GhostField>
      <GhostFieldLabel associate="wrap">
        <GhostFieldControl v-slot="field">
          <GhostCheckbox v-bind="field" v-model="sameAddress" name="same" />
        </GhostFieldControl>
        Ship to the billing address
      </GhostFieldLabel>
    </GhostField>
    <GhostFieldset :disabled="sameAddress">
      <template #legend>Shipping address</template>
      <GhostField>
        <GhostFieldLabel>Street</GhostFieldLabel>
        <GhostFieldControl v-slot="field">
          <GhostInput
            v-bind="field"
            name="shipping-street"
            autocomplete="shipping address-line1"
            default-value="200 Lake Ave"
            block
          />
        </GhostFieldControl>
      </GhostField>
      <GhostField>
        <GhostFieldLabel>City</GhostFieldLabel>
        <GhostFieldControl v-slot="field">
          <GhostInput
            v-bind="field"
            name="shipping-city"
            autocomplete="shipping address-level2"
            default-value="Duluth"
            block
          />
        </GhostFieldControl>
      </GhostField>
    </GhostFieldset>
  </form>
</template>

<style scoped>
.shipping {
  display: grid;
  gap: var(--ghost-space-stack-md);
  max-inline-size: 22rem;
  min-inline-size: 0;
}
</style>
