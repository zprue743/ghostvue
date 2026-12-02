<script setup lang="ts">
import { GhostStepper } from '@ghostvue/themes'

const steps = [
  { value: 'cart', label: 'Cart', completed: true },
  { value: 'shipping', label: 'Shipping', completed: true },
  { value: 'payment', label: 'Payment' },
  { value: 'confirm', label: 'Confirm' },
]
</script>

<template>
  <header class="checkout">
    <p class="checkout__title">Checkout</p>
    <GhostStepper
      :steps="steps"
      model-value="payment"
      navigation="none"
      size="sm"
      aria-label="Checkout progress"
    />
  </header>
</template>

<style scoped>
.checkout {
  display: grid;
  gap: var(--ghost-space-gap-sm);
  max-inline-size: 36rem;
}

.checkout__title {
  color: var(--ghost-text-default);
  font-size: var(--ghost-type-size-lg);
  font-weight: var(--ghost-type-weight-semibold);
  margin: 0;
}
</style>
