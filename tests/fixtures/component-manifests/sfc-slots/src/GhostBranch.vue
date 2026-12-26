<script setup lang="ts">
defineProps<{ open: boolean; count: number }>()
</script>

<template>
  <section v-if="open">
    <slot :count="count" :level="count + 1" />
  </section>
  <slot v-else :count="count" />
</template>
