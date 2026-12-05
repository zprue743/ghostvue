<script setup lang="ts">
// Scoped consumer of a wrapper with a root comment. A scoped `.save` rule
// written here should reach the themed button's inner element, as it would
// reach an element root of `CommentRootSave`.
import CommentRootSave from './CommentRootSave.vue'
</script>

<template>
  <div class="layout">
    <CommentRootSave />
  </div>
</template>

<style scoped>
.save {
  gap: 0;
}
</style>
