<script setup lang="ts">
import { ref, shallowRef } from 'vue'

import * as themed from '@ghostvue/themes'
import * as headless from '@ghostvue/vue'

/*
 * Browser fixture for a select list longer than the room beside its trigger
 * (tests/e2e/select-overflow.spec.ts), and for its first opening with `lazy`
 * options (tests/e2e/select-first-opening.spec.ts). The query places the
 * trigger and picks the variant, so each test loads exactly the case it
 * measures:
 *
 * - `top`: distance from the top of the page to the trigger, in pixels.
 * - `width`: trigger width in pixels; its content width when absent.
 * - `count`, `selected`: number of options and the selected ones; an empty
 *   `selected` chooses nothing.
 * - `multiple`, `open`, `headless`: present to turn the variant on.
 * - `nested`: the options scroll in the app's own box inside the list.
 * - `placement`: passed to the content; its own default when absent.
 * - `lazy`: creates the options on the first opening. `getLabel` then names
 *   the choice "Option 40"; an option names it by its number, "40".
 *
 * The select is a required field of a form. Reset goes back to option 7, or to
 * nothing when the page starts with nothing chosen.
 *
 * Options match typeahead by number, because Space in a query selects.
 * The page is taller than any test window, so a page scroll would show.
 */
const query = new URLSearchParams(location.search)
const top = Number(query.get('top') ?? 60)
const width = query.get('width')
const count = Number(query.get('count') ?? 50)
// `selected=` chooses nothing.
const selected = (query.get('selected') ?? '40').split(',').filter(Boolean)
const multiple = query.has('multiple')
const isHeadless = query.has('headless')
const isNested = query.has('nested')
const placement = query.get('placement') as headless.GhostSelectPlacement | null

const parts = isHeadless ? headless : themed
const value = shallowRef<string | string[] | undefined>(
  multiple ? selected : selected[0],
)
const resetTo = multiple ? ['7'] : value.value && '7'
const saved = ref('')

function save(event: Event): void {
  const form = event.currentTarget as HTMLFormElement
  saved.value = new FormData(form).getAll('option').map(String).join(', ')
}
const contentProps = placement ? { placement } : {}
</script>

<template>
  <form
    class="select-overflow"
    :style="{ paddingBlockStart: `${top}px` }"
    @submit.prevent="save"
  >
    <component
      :is="parts.GhostSelect"
      v-model="value"
      name="option"
      required
      :default-value="resetTo"
      :multiple="multiple"
      :get-label="
        query.has('lazy') ? (id: string) => `Option ${id}` : undefined
      "
      :default-open="query.has('open')"
    >
      <component
        :is="parts.GhostSelectTrigger"
        aria-label="Option"
        data-testid="overflow-trigger"
        :style="width ? { inlineSize: `${width}px` } : undefined"
      >
        <component :is="parts.GhostSelectValue" />
      </component>
      <component
        :is="parts.GhostSelectContent"
        v-bind="contentProps"
        :lazy="query.has('lazy')"
        data-testid="overflow-content"
        :class="{ 'app-list': isHeadless && !isNested }"
      >
        <div :class="isNested ? 'app-scroller' : 'no-box'" role="presentation">
          <component
            :is="parts.GhostSelectOption"
            v-for="index in count"
            :key="index"
            :value="String(index)"
            :text-value="String(index)"
          >
            Option {{ index }}
          </component>
        </div>
      </component>
    </component>
    <button type="submit">Save</button>
    <button type="reset">Reset</button>
    <output>{{ saved }}</output>
  </form>
</template>

<style>
.select-overflow {
  block-size: 3000px;
  box-sizing: border-box;
  padding-inline: 300px;
}

/* An app that sizes the list from the public properties, without a theme. */
.app-list {
  background: Canvas;
  box-sizing: border-box;
  inline-size: var(--ghost-select-trigger-width);
  max-block-size: min(20rem, var(--ghost-select-available-height));
  overflow: auto;
}

.no-box {
  display: contents;
}

.app-scroller {
  background: Canvas;
  max-block-size: var(--ghost-select-available-height);
  overflow: auto;
}
</style>
