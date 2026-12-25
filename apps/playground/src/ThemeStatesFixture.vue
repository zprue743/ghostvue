<script setup lang="ts">
/**
 * Test-only fixture for `/theme-states.html`: themed controls whose hover,
 * press, checked, focus, placeholder and disabled looks are measured in the browser. The
 * nested dark host checks that the same recipes read the nearest mode.
 */
import {
  GhostBadge,
  GhostButton,
  GhostCheckbox,
  GhostCombobox,
  GhostComboboxContent,
  GhostComboboxInput,
  GhostComboboxOption,
  GhostComboboxTrigger,
  GhostInput,
  GhostListbox,
  GhostListboxOption,
  GhostSelect,
  GhostSelectContent,
  GhostSelectOption,
  GhostSelectTrigger,
  GhostSelectValue,
  GhostTagsInput,
  GhostTextarea,
} from '@ghostvue/themes'

const sizes = ['sm', 'md', 'lg'] as const
const marks = ['empty', 'mixed', 'checked'] as const
const tones = ['accent', 'neutral', 'danger'] as const
</script>

<template>
  <h1>Theme states fixture</h1>

  <section
    class="ghost-theme"
    data-testid="treatments"
    aria-label="Button and badge treatments"
  >
    <p v-for="tone in tones" :key="tone">
      <GhostButton variant="soft" :tone="tone">{{ tone }} button</GhostButton>
      <GhostBadge variant="soft" :tone="tone">{{ tone }} badge</GhostBadge>
      <GhostButton
        v-for="variant in ['outline', 'ghost'] as const"
        :key="variant"
        :variant="variant"
        :tone="tone"
        >{{ tone }} {{ variant }}</GhostButton
      >
    </p>
  </section>

  <section class="ghost-theme" data-testid="checkboxes" aria-label="Checkboxes">
    <p v-for="size in sizes" :key="size">
      <GhostCheckbox
        v-for="mark in marks"
        :key="mark"
        :default-value="mark === 'checked'"
        :indeterminate="mark === 'mixed'"
        :size="size"
        :aria-label="`${size} ${mark}`"
      />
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
      <GhostCombobox default-value="ana" :disabled="disabled">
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
          <GhostComboboxOption value="ben" text-value="Ben">
            Ben
          </GhostComboboxOption>
        </GhostComboboxContent>
      </GhostCombobox>
    </div>
  </section>

  <section
    v-for="scope in ['page', 'nested'] as const"
    :key="scope"
    class="ghost-theme"
    :data-testid="`${scope}-lists`"
    :data-ghost-mode="scope === 'nested' ? 'dark' : undefined"
    :aria-label="`Lists and entries in the ${scope} scope`"
  >
    <GhostListbox
      default-value="inbox"
      :aria-label="`Folder in the ${scope} scope`"
    >
      <GhostListboxOption value="inbox">Inbox</GhostListboxOption>
      <GhostListboxOption value="drafts">Drafts</GhostListboxOption>
      <GhostListboxOption value="spam" disabled>Spam</GhostListboxOption>
    </GhostListbox>
    <GhostListbox
      multiple
      :default-value="['red', 'green']"
      :aria-label="`Labels in the ${scope} scope`"
    >
      <GhostListboxOption value="red">Red</GhostListboxOption>
      <GhostListboxOption value="green">Green</GhostListboxOption>
      <GhostListboxOption value="blue">Blue</GhostListboxOption>
    </GhostListbox>

    <GhostInput
      :aria-label="`Name in the ${scope} scope`"
      placeholder="Ada Lovelace"
    />
    <GhostTextarea
      :aria-label="`Notes in the ${scope} scope`"
      placeholder="What changed?"
    />
    <GhostTagsInput
      :aria-label="`Tags in the ${scope} scope`"
      placeholder="Add a tag"
    />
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
