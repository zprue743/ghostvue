<script setup lang="ts">
/*
 * Top-bar ghost beside the "GhostVue" wordmark (#470).
 *
 * VitePress's `themeConfig.logo` renders an `<img>`, which theme tokens cannot
 * reach, so the ghost kept one hard-coded blue whatever theme was picked.
 * Drawing the SVG inline lets its outline and V follow
 * `--ghost-action-primary-bg` like the landing hero mark, and the eyes follow
 * `--ghost-surface-fg`, so both ghosts change together with the theme and
 * appearance.
 *
 * The accent goes through `color`/`currentColor` (see `.ghost-nav-logo` in
 * docs-theme.css) so forced colors swaps in a system colour instead of the
 * token's `ButtonFace`, which would vanish against the canvas.
 *
 * The `logo` class keeps VitePress's `:deep(.logo)` sizing and spacing from
 * VPNavBarTitle and the hover wiggle in docs-theme.css. The ghost stays
 * decorative (it was an `alt=""` image): the wordmark names the link.
 */
</script>

<template>
  <svg
    class="logo ghost-nav-logo"
    width="24"
    height="24"
    viewBox="0 0 64 64"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
    focusable="false"
  >
    <path
      d="M32 8C19.85 8 10 17.85 10 30V54L17.33 47.5L24.67 54L32 47.5L39.33 54L46.67 47.5L54 54V30C54 17.85 44.15 8 32 8Z"
      fill="currentColor"
      fill-opacity="0.18"
      stroke="currentColor"
      stroke-width="3"
      stroke-linejoin="round"
    />
    <path d="M20 24L32 44L44 24H36.5L32 32L27.5 24H20Z" fill="currentColor" />
    <circle cx="24.5" cy="18.5" r="2.2" fill="var(--ghost-surface-fg)" />
    <circle cx="39.5" cy="18.5" r="2.2" fill="var(--ghost-surface-fg)" />
  </svg>
</template>
