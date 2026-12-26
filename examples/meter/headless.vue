<script setup lang="ts">
import { GhostMeter, type GhostMeterContext } from '@ghostvue/vue'

const seats = 47

function seatText({ value, max, level }: GhostMeterContext): string {
  const text = `${String(value)} of ${String(max)} seats taken`
  return level === 'critical' ? `${text}, almost full` : text
}
</script>

<template>
  <div class="seats">
    <p id="meter-headless-seats" class="seats__label">Seats</p>
    <GhostMeter
      :value="seats"
      :max="50"
      :low="35"
      :high="45"
      :optimum="0"
      :value-text="seatText"
      aria-labelledby="meter-headless-seats"
    />
    <p class="seats__text">47 of 50 seats taken, almost full</p>
  </div>
</template>

<style scoped>
.seats {
  display: grid;
  gap: 0.375rem;
  inline-size: min(100%, 24rem);
}

.seats__label,
.seats__text {
  margin: 0;
}

.seats__label {
  font-weight: 600;
}

.ghost-meter {
  background: Canvas;
  block-size: 0.75rem;
  border: 1px solid GrayText;
  border-radius: 999px;
  overflow: hidden;
}

.ghost-meter :deep([data-part='indicator']) {
  background: CanvasText;
  block-size: 100%;
}

/* A pattern, so the level does not depend on color. */
.ghost-meter[data-level='critical'] :deep([data-part='indicator']) {
  background: repeating-linear-gradient(
    45deg,
    CanvasText 0 6px,
    GrayText 6px 9px
  );
}
</style>
