<script setup lang="ts">
import {
  GhostBadge,
  GhostButton,
  GhostCheckbox,
  GhostField,
  GhostFieldControl,
  GhostFieldLabel,
  GhostInlineAlert,
  GhostInput,
  GhostKbd,
  GhostProgress,
  GhostSegmentedControl,
  GhostSegmentedControlItem,
  GhostSwitch,
} from '@ghostvue/themes'

/*
 * Opening sheet for /themes/default: a spread of themed components on one
 * `.ghost-theme` host pinned to `default`, so the page shows the default
 * theme even while the docs switcher has a flagship selected. Mode is left
 * unset and follows the docs appearance toggle. Content is static so docs
 * visual baselines stay stable.
 *
 * `ghost-example__preview` opts the sheet into the docs demo reset
 * (docs-demo-compat.css) so VitePress prose styles do not leak into the
 * components; the compound rule below sets the inset that the docs frame
 * would otherwise set.
 */
</script>

<template>
  <div
    class="ghost-theme ghost-example__preview theme-sheet"
    data-ghost-theme="default"
    data-testid="theme-sheet"
  >
    <section class="theme-sheet__group" aria-labelledby="theme-sheet-actions">
      <p id="theme-sheet-actions" class="theme-sheet__label">Actions</p>
      <div class="theme-sheet__row">
        <GhostButton>Solid</GhostButton>
        <GhostButton variant="soft">Soft</GhostButton>
        <GhostButton variant="outline">Outline</GhostButton>
        <GhostButton variant="ghost">Ghost</GhostButton>
      </div>
      <div class="theme-sheet__row">
        <GhostButton tone="neutral" size="sm">Neutral</GhostButton>
        <GhostButton tone="danger" variant="soft" size="sm">Danger</GhostButton>
        <GhostButton loading size="sm">Saving</GhostButton>
        <GhostButton disabled size="sm">Disabled</GhostButton>
        <GhostButton
          icon-only
          size="sm"
          variant="outline"
          aria-label="Add item"
        >
          <svg
            data-part="icon"
            aria-hidden="true"
            focusable="false"
            viewBox="0 0 16 16"
          >
            <path d="M8 3v10M3 8h10" fill="none" stroke="currentColor" />
          </svg>
        </GhostButton>
      </div>
    </section>

    <section class="theme-sheet__group" aria-labelledby="theme-sheet-status">
      <p id="theme-sheet-status" class="theme-sheet__label">Status</p>
      <div class="theme-sheet__row">
        <GhostBadge>Draft</GhostBadge>
        <GhostBadge tone="accent">Beta</GhostBadge>
        <GhostBadge tone="accent" variant="solid">New</GhostBadge>
        <GhostBadge tone="danger" variant="outline">Past due</GhostBadge>
      </div>
      <GhostProgress label="Uploading report" size="sm" :value="40" />
      <GhostInlineAlert :heading-level="3" tone="danger" variant="soft">
        <template #title>Could not refresh rows</template>
        <template #message>Your last saved data is still shown.</template>
      </GhostInlineAlert>
    </section>

    <section class="theme-sheet__group" aria-labelledby="theme-sheet-inputs">
      <p id="theme-sheet-inputs" class="theme-sheet__label">Inputs</p>
      <GhostField>
        <GhostFieldLabel>Workspace name</GhostFieldLabel>
        <GhostFieldControl v-slot="field">
          <GhostInput v-bind="field" default-value="Northstar Studio" />
        </GhostFieldControl>
      </GhostField>
      <div class="theme-sheet__row">
        <label class="theme-sheet__option">
          <GhostCheckbox default-value />
          Weekly digest
        </label>
        <label class="theme-sheet__option">
          <GhostSwitch default-value />
          Alerts
        </label>
      </div>
      <GhostSegmentedControl default-value="week" aria-label="Time range">
        <GhostSegmentedControlItem value="day">Day</GhostSegmentedControlItem>
        <GhostSegmentedControlItem value="week">Week</GhostSegmentedControlItem>
        <GhostSegmentedControlItem value="month"
          >Month</GhostSegmentedControlItem
        >
      </GhostSegmentedControl>
      <p class="theme-sheet__hint">
        Save with <GhostKbd :keys="['mod', 's']" platform="pc" /> or press
        <GhostKbd size="sm">Esc</GhostKbd> to cancel.
      </p>
    </section>
  </div>
</template>

<style>
/* Same subtle canvas as docs example frames, so keycaps and soft fills read. */
.theme-sheet.ghost-example__preview {
  padding: 1.25rem;
}

.theme-sheet {
  border: 1px solid var(--vp-c-divider);
  border-radius: 12px;
  display: grid;
  gap: 1.25rem 1.5rem;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 17rem), 1fr));
  margin: 1rem 0 1.5rem;
}

.theme-sheet__group {
  align-content: start;
  display: grid;
  gap: var(--ghost-space-stack-sm);
  min-inline-size: 0;
}

.theme-sheet__label {
  color: var(--ghost-text-muted);
  font-size: var(--ghost-type-size-xs);
  font-weight: var(--ghost-type-weight-semibold);
  letter-spacing: 0.04em;
  line-height: var(--ghost-type-line-tight);
  margin: 0;
  text-transform: uppercase;
}

.theme-sheet__row {
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: var(--ghost-space-gap-xs);
}

.theme-sheet__option {
  align-items: center;
  color: var(--ghost-text-default);
  cursor: pointer;
  display: inline-flex;
  font-size: var(--ghost-type-size-sm);
  gap: var(--ghost-space-gap-xs);
  margin-inline-end: var(--ghost-space-gap-md);
}

.theme-sheet__hint {
  align-items: center;
  color: var(--ghost-text-muted);
  display: flex;
  flex-wrap: wrap;
  font-size: var(--ghost-type-size-sm);
  gap: 0.35em;
  line-height: var(--ghost-type-line-normal);
  margin: 0;
}
</style>
