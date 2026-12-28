<template>
  <!-- An app's own button with a class of its own, for the shell fixture. -->
  <button type="button" class="fixture-button"><slot /></button>
</template>

<style scoped>
.fixture-button {
  border: 2px solid currentcolor;
  border-radius: 2px;
  padding: 4px 12px;
}
</style>
