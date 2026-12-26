<script setup lang="ts">
import { reactive, ref } from 'vue'

import { GhostForm, type StandardSchemaV1 } from '@ghostvue/vue'
import {
  GhostButton,
  GhostField,
  GhostFieldControl,
  GhostFieldError,
  GhostFieldLabel,
  GhostFieldset,
  GhostInput,
} from '@ghostvue/themes'

interface Order {
  billing: { city: string; postcode: string }
}

const schema: StandardSchemaV1<Order> = {
  '~standard': {
    version: 1,
    vendor: 'example',
    validate(raw) {
      const value = raw as Order
      const { city, postcode } = value.billing
      if (!city) {
        return {
          issues: [{ message: 'Enter a city.', path: ['billing', 'city'] }],
        }
      }
      // A rule about both fields belongs to the group.
      if (city === 'Madison' && !postcode.startsWith('537')) {
        return {
          issues: [
            {
              message: 'Check the city and postal code together.',
              path: ['billing'],
            },
          ],
        }
      }
      return { value }
    },
  },
}

const values = reactive<Order>({
  billing: { city: 'Madison', postcode: '60601' },
})
const message = ref('')
</script>

<template>
  <GhostForm
    class="order"
    :values
    :schema
    @submit="message = 'Address saved.'"
    @invalid="message = ''"
  >
    <GhostFieldset name="billing">
      <template #legend>Billing address</template>
      <template #description>Use the address on your invoice.</template>
      <GhostField name="billing.city">
        <GhostFieldLabel>City</GhostFieldLabel>
        <GhostFieldControl v-slot="field">
          <GhostInput
            v-bind="field"
            v-model="values.billing.city"
            name="city"
            autocomplete="billing address-level2"
            block
          />
        </GhostFieldControl>
        <GhostFieldError />
      </GhostField>
      <GhostField name="billing.postcode">
        <GhostFieldLabel>Postal code</GhostFieldLabel>
        <GhostFieldControl v-slot="field">
          <GhostInput
            v-bind="field"
            v-model="values.billing.postcode"
            name="postcode"
            autocomplete="billing postal-code"
            block
          />
        </GhostFieldControl>
        <GhostFieldError />
      </GhostField>
    </GhostFieldset>
    <div class="order__actions">
      <GhostButton type="submit">Save address</GhostButton>
      <p class="order__message" role="status">{{ message }}</p>
    </div>
  </GhostForm>
</template>

<style scoped>
.order {
  display: grid;
  gap: var(--ghost-space-stack-md);
  max-inline-size: 22rem;
  min-inline-size: 0;
}

.order__actions {
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: var(--ghost-space-gap-sm) var(--ghost-space-gap-md);
}

.order__message {
  color: var(--ghost-text-muted);
  font-size: var(--ghost-type-size-sm);
  line-height: var(--ghost-type-line-snug);
  margin: 0;
}
</style>
