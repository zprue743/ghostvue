<script setup lang="ts">
import { reactive, ref } from 'vue'

import { GhostForm, type StandardSchemaV1 } from '@ghostvue/vue'
import {
  GhostButton,
  GhostField,
  GhostFieldControl,
  GhostFieldDescription,
  GhostFieldError,
  GhostFieldLabel,
  GhostIcon,
  GhostNumberInput,
} from '@ghostvue/themes'

interface StockOrder {
  crates: number | null
}

const IN_STOCK = 40
const minusIcon = 'M5 12h14'
const plusIcon = ['M5 12h14', 'M12 5v14']

const values = reactive<StockOrder>({ crates: 12 })
const placed = ref('')

function check(crates: number | null): string | undefined {
  if (crates === null) return 'Enter how many crates you need.'
  if (crates < 1) return 'Order at least 1 crate.'
  if (crates > IN_STOCK) {
    return `Only ${String(IN_STOCK)} crates are in stock. Order ${String(IN_STOCK)} or fewer.`
  }
  return undefined
}

const schema: StandardSchemaV1<StockOrder> = {
  '~standard': {
    version: 1,
    vendor: 'example',
    validate(raw) {
      const order = raw as StockOrder
      const message = check(order.crates)
      return message
        ? { issues: [{ message, path: ['crates'] }] }
        : { value: order }
    },
  },
}

function place(): void {
  placed.value = `Ordered ${String(values.crates)} crates.`
}
</script>

<template>
  <GhostForm
    class="order"
    aria-label="Order crates"
    :schema="schema"
    :values="values"
    validate-on="blur"
    @submit="place"
  >
    <GhostField name="crates" required>
      <GhostFieldLabel>Crates</GhostFieldLabel>
      <GhostFieldDescription>
        {{ IN_STOCK }} in stock. Hold a button to change the number faster.
      </GhostFieldDescription>
      <GhostFieldControl v-slot="field">
        <!-- A typed 150 stays, so the error can say what is wrong with it. -->
        <GhostNumberInput
          v-bind="field"
          v-model="values.crates"
          :min="1"
          :max="IN_STOCK"
          out-of-range="keep"
          name="crates"
          decrement-label="One crate less"
          increment-label="One crate more"
          block
        >
          <template #decrement><GhostIcon :path="minusIcon" /></template>
          <template #increment><GhostIcon :path="plusIcon" /></template>
        </GhostNumberInput>
      </GhostFieldControl>
      <GhostFieldError />
    </GhostField>

    <div class="order__actions">
      <p class="order__status" role="status">{{ placed }}</p>
      <GhostButton type="submit">Place order</GhostButton>
    </div>
  </GhostForm>
</template>

<style scoped>
.order {
  display: grid;
  gap: var(--ghost-space-stack-md);
  /* Lets the number input shrink inside a phone-width column. */
  grid-template-columns: minmax(0, 1fr);
  max-inline-size: 24rem;
}

.order__actions {
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: var(--ghost-space-gap-sm);
  justify-content: flex-end;
}

.order__status {
  color: var(--ghost-text-muted);
  flex: 1 1 auto;
  font-size: var(--ghost-type-size-sm);
  margin: 0;
}
</style>
