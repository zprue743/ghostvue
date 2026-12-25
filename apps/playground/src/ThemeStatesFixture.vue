<script setup lang="ts">
/**
 * Test-only fixture for `/theme-states.html`: themed controls whose hover,
 * press, checked, focus and disabled looks are measured in the browser. The
 * nested dark host checks that the same recipes read the nearest mode.
 */
import {
  GhostBadge,
  GhostButton,
  GhostCombobox,
  GhostComboboxContent,
  GhostComboboxInput,
  GhostComboboxOption,
  GhostComboboxTrigger,
  GhostSelect,
  GhostSelectContent,
  GhostSelectOption,
  GhostSelectTrigger,
  GhostSelectValue,
} from '@ghostvue/themes'

const tones = ['accent', 'neutral', 'danger'] as const
</script>

<template>
  <h1>Theme states fixture</h1>

  <section class="ghost-theme" data-testid="soft" aria-label="Soft treatments">
    <p v-for="tone in tones" :key="tone">
      <GhostButton variant="soft" :tone="tone">{{ tone }} button</GhostButton>
      <GhostBadge variant="soft" :tone="tone">{{ tone }} badge</GhostBadge>
    </p>
  </section>

  <section
    v-for="scope in ['page', 'nested'] as const"
    :key="scope"
    class="ghost-theme"
    :data-testid="scope"
    :data-ghost-mode="scope === 'nested' ? 'dark' : undefined"
    :aria-label="`Choices in the ${scope} scope`"
  >
    <GhostSelect default-value="updated">
      <GhostSelectTrigger :aria-label="`Sort in the ${scope} scope`">
        <GhostSelectValue />
      </GhostSelectTrigger>
      <GhostSelectContent :portal="false">
        <GhostSelectOption value="updated">Last updated</GhostSelectOption>
        <GhostSelectOption value="name">Name</GhostSelectOption>
        <GhostSelectOption value="owner" disabled>Owner</GhostSelectOption>
      </GhostSelectContent>
    </GhostSelect>

    <div
      v-for="disabled in [false, true]"
      :key="String(disabled)"
      class="field"
      :data-testid="`${scope}-combobox-${disabled ? 'disabled' : 'enabled'}`"
    >
      <GhostCombobox :disabled="disabled">
        <GhostComboboxInput
          :aria-label="`${disabled ? 'Locked reviewer' : 'Reviewer'} in the ${scope} scope`"
        />
        <GhostComboboxTrigger
          :aria-label="`Show ${disabled ? 'locked reviewers' : 'reviewers'} in the ${scope} scope`"
        >
          <span aria-hidden="true">▾</span>
        </GhostComboboxTrigger>
        <GhostComboboxContent :portal="false">
          <GhostComboboxOption value="ana" text-value="Ana">
            Ana
          </GhostComboboxOption>
        </GhostComboboxContent>
      </GhostCombobox>
    </div>
  </section>
</template>

<style scoped>
section {
  background: var(--ghost-surface-bg);
  color: var(--ghost-surface-fg);
  padding: 1rem;
}

.field {
  display: flex;
  gap: 0.5rem;
  margin-block-start: 1rem;
  max-inline-size: 20rem;
}
</style>
