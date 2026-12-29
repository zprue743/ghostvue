<script setup lang="ts">
import { computed, ref } from 'vue'

import { GhostButton, GhostCard, GhostSlider } from '@ghostvue/themes'

const MIN_PRICE = 40
const MAX_PRICE = 400

const stays = [
  { name: 'Harbor loft', price: 65 },
  { name: 'Garden studio', price: 90 },
  { name: 'Old town flat', price: 120 },
  { name: 'Canal house', price: 155 },
  { name: 'Hillside cabin', price: 180 },
  { name: 'Rooftop suite', price: 240 },
  { name: 'Lakeside villa', price: 320 },
  { name: 'Vineyard estate', price: 395 },
] as const

const price = ref<readonly [number, number]>([80, 240])

const usd = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
})

const priceLabel = computed(
  () =>
    `${usd.format(price.value[0])} – ${usd.format(price.value[1])} per night`,
)
const matches = computed(() =>
  stays.filter(
    (stay) => stay.price >= price.value[0] && stay.price <= price.value[1],
  ),
)
const isFullRange = computed(
  () => price.value[0] === MIN_PRICE && price.value[1] === MAX_PRICE,
)

function showAnyPrice(): void {
  price.value = [MIN_PRICE, MAX_PRICE]
}
</script>

<template>
  <section class="price-filter" aria-labelledby="price-filter-title">
    <GhostCard>
      <template #header>
        <h2 id="price-filter-title" class="price-filter__title">
          Filter stays
        </h2>
      </template>

      <div class="price-filter__row">
        <div class="price-filter__row-head">
          <!--
            Range thumbs take their names from this label plus "minimum" and
            "maximum", and read out their own value through format-value.
          -->
          <span id="price-filter-label" class="price-filter__label">
            Nightly price (USD)
          </span>
          <span class="price-filter__value">{{ priceLabel }}</span>
        </div>
        <!-- The root defaults to 12rem; an inline style object widens it to the card. -->
        <GhostSlider
          v-model="price"
          range
          :min="MIN_PRICE"
          :max="MAX_PRICE"
          :step="10"
          :format-value="(value) => usd.format(value)"
          name="price-min"
          name-max="price-max"
          aria-labelledby="price-filter-label"
          :style="{ inlineSize: '100%' }"
        />
        <div class="price-filter__scale" aria-hidden="true">
          <span>{{ usd.format(MIN_PRICE) }}</span>
          <span>{{ usd.format(MAX_PRICE) }}</span>
        </div>
      </div>

      <template #footer>
        <div class="price-filter__footer">
          <p class="price-filter__count" role="status">
            {{ matches.length }} of {{ stays.length }} stays match
          </p>
          <!-- aria-disabled, not disabled: a disabled button would lose keyboard focus. -->
          <GhostButton
            type="button"
            variant="ghost"
            tone="neutral"
            size="sm"
            :aria-disabled="isFullRange ? 'true' : undefined"
            :data-state="isFullRange ? 'disabled' : undefined"
            @click="showAnyPrice"
          >
            Any price
          </GhostButton>
        </div>
      </template>
    </GhostCard>
  </section>
</template>

<style scoped>
.price-filter {
  max-inline-size: 30rem;
}

.price-filter__title {
  color: var(--ghost-text-default);
  font-size: var(--ghost-type-size-lg);
  font-weight: var(--ghost-type-weight-semibold);
  line-height: var(--ghost-type-line-tight);
  margin: 0;
}

.price-filter__row {
  display: grid;
  gap: var(--ghost-space-gap-sm);
  grid-template-columns: minmax(0, 1fr);
}

.price-filter__row-head,
.price-filter__footer {
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: var(--ghost-space-gap-sm);
  justify-content: space-between;
}

.price-filter__label {
  color: var(--ghost-text-default);
  font-size: var(--ghost-type-size-sm);
  font-weight: var(--ghost-type-weight-medium);
  line-height: var(--ghost-type-line-snug);
}

.price-filter__value {
  color: var(--ghost-text-default);
  font-size: var(--ghost-type-size-sm);
  font-variant-numeric: tabular-nums;
  line-height: var(--ghost-type-line-snug);
}

.price-filter__scale {
  color: var(--ghost-text-muted);
  display: flex;
  font-size: var(--ghost-type-size-xs);
  font-variant-numeric: tabular-nums;
  justify-content: space-between;
  line-height: var(--ghost-type-line-snug);
}

.price-filter__count {
  color: var(--ghost-text-muted);
  font-size: var(--ghost-type-size-sm);
  line-height: var(--ghost-type-line-snug);
  margin: 0;
}
</style>
