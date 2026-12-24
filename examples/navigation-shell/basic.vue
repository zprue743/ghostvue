<script setup lang="ts">
import {
  GhostNavigationShell,
  GhostNavigationShellContent,
  GhostNavigationShellPanel,
  GhostNavigationShellTrigger,
} from '@ghostvue/vue'
</script>

<template>
  <GhostNavigationShell breakpoint="900px" class="shell">
    <!-- Written once: a side rail from 900px, a drawer below it. -->
    <GhostNavigationShellPanel label="Docs" class="shell-nav">
      <ul>
        <li><a href="#install" aria-current="page">Install</a></li>
        <li><a href="#guides">Guides</a></li>
        <li><a href="#changelog">Changelog</a></li>
      </ul>
    </GhostNavigationShellPanel>

    <GhostNavigationShellContent class="shell-page">
      <!-- Rendered only below 900px. -->
      <GhostNavigationShellTrigger>Menu</GhostNavigationShellTrigger>
      <p>Resize the window past 900px to switch layouts.</p>
    </GhostNavigationShellContent>
  </GhostNavigationShell>
</template>

<style scoped>
/*
 * Bare styles keyed on the shell's hooks; copy and restyle. The media queries
 * repeat the breakpoint prop, because CSS cannot read it. They also pick the
 * layout on a server-rendered page before the shell mounts.
 */
@media (min-width: 900px) {
  .shell {
    display: grid;
    grid-template-columns: 14rem minmax(0, 1fr);
  }

  .shell .ghost-navigation-shell-trigger {
    display: none;
  }
}

@media (max-width: 899.98px) {
  .shell > .shell-nav {
    display: none;
  }
}

.shell-page {
  padding: 1rem;
}

.ghost-navigation-shell-overlay {
  position: fixed;
  inset: 0;
  z-index: 50;
  background: rgb(0 0 0 / 50%);
}

.ghost-navigation-shell-drawer {
  position: fixed;
  inset-block: 0;
  z-index: 50;
  box-sizing: border-box;
  inline-size: min(20rem, calc(100vw - 3rem));
  padding: 1rem;
  overflow-y: auto;
  background: var(--ghost-elevation-3-bg, Canvas);
  color: var(--ghost-surface-fg, CanvasText);
}

/* A portaled drawer reports its resolved direction, so map it to an edge. */
.ghost-navigation-shell-drawer[data-dir='ltr'] {
  left: 0;
}

.ghost-navigation-shell-drawer[data-dir='rtl'] {
  right: 0;
}
</style>
