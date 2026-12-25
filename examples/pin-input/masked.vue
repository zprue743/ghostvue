<script setup lang="ts">
import { ref } from 'vue'

import {
  GhostField,
  GhostFieldControl,
  GhostFieldDescription,
  GhostFieldLabel,
  GhostPinInput,
} from '@ghostvue/themes'

const pin = ref('')
</script>

<template>
  <GhostField>
    <GhostFieldLabel>Card PIN</GhostFieldLabel>
    <GhostFieldControl v-slot="field">
      <GhostPinInput v-bind="field" v-model="pin" :length="4" mask />
    </GhostFieldControl>
    <GhostFieldDescription>
      Enter the 4-digit PIN of your card.
    </GhostFieldDescription>
  </GhostField>
</template>
