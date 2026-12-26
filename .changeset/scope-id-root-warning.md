---
'@ghostvue/vue': patch
---

Stop reporting `GHOST124` during server rendering for the id of a `<style scoped>` block. Vue passes it to a component's root, for example when a scoped component has a `GhostDialog` as its only root.
