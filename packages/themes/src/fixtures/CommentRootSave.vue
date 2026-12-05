<script setup lang="ts">
// A wrapper whose template keeps a root comment beside its one component.
// Development builds compile this to a dev root fragment, which Vue still
// treats as a single root for scope inheritance.
import { GhostButton } from '../ghost-button'
</script>

<template>
  <!-- Shared save action -->
  <GhostButton class="save">Save</GhostButton>
</template>
