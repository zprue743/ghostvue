<script setup lang="ts">
/**
 * Test-only fixture for `/control-states.html`: the controls that are clicked
 * and not typed in, once per state, and the progress track. Tests give the
 * controls of `hover` and `focus` that state, so that one picture has them all.
 * Then single disabled items, and disclosure triggers that are buttons.
 * `?theme=`, `?mode=` and `?dir=` set the look of the page.
 */
import {
  GhostAccordion,
  GhostAccordionContent,
  GhostAccordionItem,
  GhostAccordionTrigger,
  GhostButton,
  GhostCheckbox,
  GhostCollapsible,
  GhostCollapsibleContent,
  GhostCollapsibleTrigger,
  GhostProgress,
  GhostRadioGroup,
  GhostRadioGroupItem,
  GhostSegmentedControl,
  GhostSegmentedControlItem,
  GhostSlider,
  GhostToggleGroup,
  GhostToggleGroupItem,
} from '@ghostvue/themes'
import '@ghostvue/themes/recipes/progress-ring.css'

const query = new URLSearchParams(location.search)
const states = ['rest', 'hover', 'focus', 'disabled'] as const
const tones = ['neutral', 'danger', 'success', 'warning'] as const
const hosts = ['button', 'span'] as const
const buttons = (['solid', 'soft', 'outline', 'ghost'] as const).flatMap(
  (variant) =>
    (['accent', 'neutral', 'danger'] as const).map((tone) => ({
      variant,
      tone,
      name: `${variant} ${tone}`,
    })),
)
</script>

<template>
  <div
    class="ghost-theme page"
    :data-ghost-theme="query.get('theme') ?? undefined"
    :data-ghost-mode="query.get('mode') === 'dark' ? 'dark' : 'light'"
    :dir="query.get('dir') ?? undefined"
  >
    <h1>Control states</h1>
    <div class="states">
      <section
        v-for="state in states"
        :key="state"
        :data-testid="state"
        :aria-labelledby="`${state}-title`"
      >
        <h2 :id="`${state}-title`">{{ state }}</h2>
        <label class="choice">
          <GhostCheckbox
            data-control="checkbox"
            :disabled="state === 'disabled'"
          />
          Send a copy
        </label>
        <GhostRadioGroup
          v-for="invalid in [false, true]"
          :key="String(invalid)"
          default-value="week"
          :aria-label="`${invalid ? 'Invalid' : 'Valid'} period ${state}`"
          :invalid
          :name="`period-${state}-${String(invalid)}`"
          orientation="horizontal"
          :disabled="state === 'disabled'"
        >
          <label v-for="value in ['day', 'week']" :key="value" class="choice">
            <GhostRadioGroupItem
              :data-control="`${invalid ? 'invalid-' : ''}radio-${value}`"
              :value
            />
            {{ value }}
          </label>
        </GhostRadioGroup>
        <GhostSlider
          :aria-label="`Volume ${state}`"
          data-control="slider"
          :default-value="40"
          :disabled="state === 'disabled'"
        />
        <GhostToggleGroup
          :aria-label="`Format ${state}`"
          type="multiple"
          :default-value="['bold']"
        >
          <GhostToggleGroupItem
            v-for="value in ['bold', 'italic']"
            :key="value"
            :data-control="`toggle-${value}`"
            :disabled="state === 'disabled'"
            :value
          >
            <svg aria-hidden="true" height="10" viewBox="0 0 10 10" width="10">
              <circle cx="5" cy="5" fill="currentColor" r="5" />
            </svg>
            {{ value }}
          </GhostToggleGroupItem>
        </GhostToggleGroup>
        <GhostSegmentedControl
          :aria-label="`View ${state}`"
          default-value="list"
          :disabled="state === 'disabled'"
        >
          <GhostSegmentedControlItem
            v-for="value in ['list', 'board']"
            :key="value"
            :data-control="`segment-${value}`"
            :value
          >
            {{ value }}
          </GhostSegmentedControlItem>
        </GhostSegmentedControl>
        <GhostAccordion
          :collapsible="false"
          default-value="shipping"
          :disabled="state === 'disabled'"
        >
          <GhostAccordionItem
            v-for="value in ['shipping', 'returns']"
            :key="value"
            :value
          >
            <GhostAccordionTrigger :data-control="`accordion-${value}`">
              {{ value }}
            </GhostAccordionTrigger>
            <GhostAccordionContent>Within three days.</GhostAccordionContent>
          </GhostAccordionItem>
        </GhostAccordion>
        <GhostCollapsible :disabled="state === 'disabled'">
          <GhostCollapsibleTrigger data-control="collapsible">
            Release notes
          </GhostCollapsibleTrigger>
          <GhostCollapsibleContent>Two fixes.</GhostCollapsibleContent>
        </GhostCollapsible>
        <div class="row">
          <GhostCollapsible :disabled="state === 'disabled'">
            <GhostCollapsibleTrigger
              :as="GhostButton"
              data-control="collapsible-button"
              variant="outline"
            >
              Show details
            </GhostCollapsibleTrigger>
            <GhostCollapsibleContent>Two fixes.</GhostCollapsibleContent>
          </GhostCollapsible>
          <GhostButton
            data-control="button"
            :disabled="state === 'disabled'"
            variant="outline"
          >
            Show details
          </GhostButton>
        </div>
        <div v-if="state !== 'disabled'" class="ghost-prose">
          <p>
            Read the <a data-control="prose-link" href="#rest">upgrade guide</a>
            first.
          </p>
        </div>
      </section>

      <section data-testid="progress" aria-labelledby="progress-title">
        <h2 id="progress-title">Progress</h2>
        <GhostProgress
          v-for="value in [0, 30, 100]"
          :key="value"
          :label="`Bar at ${value}%`"
          :value
        />
        <GhostProgress
          v-for="tone in tones"
          :key="tone"
          :label="`Bar, ${tone}`"
          :tone
          :value="30"
        />
        <GhostProgress label="Small bar" size="sm" :value="30" />
        <GhostProgress label="Large bar" size="lg" :value="30" />
        <GhostProgress label="Active bar" active :value="30" />
        <GhostProgress label="Bar without a value" />
        <div class="row">
          <GhostProgress
            v-for="value in [0, 30, 100]"
            :key="value"
            data-shape="ring"
            :label="`Ring at ${value}%`"
            :value
          />
        </div>
      </section>

      <section data-testid="one-disabled" aria-labelledby="one-disabled-title">
        <h2 id="one-disabled-title">One disabled item</h2>
        <template v-for="as in hosts" :key="as">
          <GhostToggleGroup
            :aria-label="`Format, ${as}`"
            type="multiple"
            :default-value="['bold', 'italic']"
          >
            <GhostToggleGroupItem
              v-for="value in ['bold', 'italic', 'strike', 'code']"
              :key="value"
              :as
              :data-control="`${as}-toggle-${value}`"
              :disabled="value === 'italic' || value === 'strike'"
              :value
            >
              {{ value }}
            </GhostToggleGroupItem>
          </GhostToggleGroup>
          <GhostSegmentedControl
            v-for="chosen in ['list', 'board']"
            :key="chosen"
            :aria-label="`View, ${as}, ${chosen}`"
            :default-value="chosen"
          >
            <GhostSegmentedControlItem
              v-for="value in ['list', 'board']"
              :key="value"
              :as
              :data-control="`${as}-${chosen}-segment-${value}`"
              :disabled="value === 'board'"
              :value
            >
              {{ value }}
            </GhostSegmentedControlItem>
          </GhostSegmentedControl>
        </template>
        <GhostToggleGroup
          aria-label="Format, all disabled"
          disabled
          type="multiple"
        >
          <GhostToggleGroupItem data-control="all-toggle" disabled value="bold">
            bold
          </GhostToggleGroupItem>
        </GhostToggleGroup>
        <GhostSegmentedControl aria-label="View, all disabled" disabled>
          <GhostSegmentedControlItem
            data-control="all-segment"
            disabled
            value="list"
          >
            list
          </GhostSegmentedControlItem>
        </GhostSegmentedControl>
      </section>

      <section data-testid="button-triggers" aria-labelledby="triggers-title">
        <h2 id="triggers-title">Triggers that are buttons</h2>
        <div v-for="{ name, tone, variant } in buttons" :key="name" class="row">
          <GhostCollapsible
            v-for="disabled in [false, true]"
            :key="String(disabled)"
            :disabled
          >
            <GhostCollapsibleTrigger
              :as="GhostButton"
              :data-trigger="name"
              :tone
              :variant
            >
              {{ name }}
            </GhostCollapsibleTrigger>
          </GhostCollapsible>
          <GhostButton
            v-for="disabled in [false, true]"
            :key="String(disabled)"
            :data-button="name"
            :disabled
            :tone
            :variant
          >
            {{ name }}
          </GhostButton>
        </div>
      </section>
    </div>
  </div>
</template>

<style>
body {
  margin: 0;
}

.page {
  background: var(--ghost-surface-bg);
  color: var(--ghost-surface-fg);
  min-block-size: 100vh;
  padding: 1rem;
}

.page h1,
.page h2 {
  font-size: 1rem;
  margin: 0;
}

.states {
  display: grid;
  gap: 1.5rem 3rem;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 18rem), 1fr));
}

.states section:not([hidden]) {
  align-content: start;
  display: grid;
  gap: 0.75rem;
  justify-items: start;
  min-inline-size: 0;
}

.choice {
  align-items: center;
  display: inline-flex;
  gap: 0.5rem;
}

.row {
  align-items: start;
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
}
</style>
