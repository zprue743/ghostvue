<script setup>
/*
 * 0.4.0 component additions, consumed from the packed tarballs through public
 * imports only. Everything is themed from `@ghostvue/themes` except
 * GhostForm, which is headless and comes from `@ghostvue/vue`. `mount.mjs`
 * drives each section once; its `data-smoke` names are the only contract.
 */
import { computed, ref, shallowReactive } from 'vue'

import { GhostForm } from '@ghostvue/vue'
import {
  CalendarDate,
  GhostChatMessage,
  GhostCheckboxCard,
  GhostCheckboxGroup,
  GhostCodeBlock,
  GhostDatePicker,
  GhostDatePickerContent,
  GhostDatePickerInput,
  GhostDatePickerTrigger,
  GhostField,
  GhostFieldControl,
  GhostFieldError,
  GhostFieldLabel,
  GhostInlineAlert,
  GhostListbox,
  GhostListboxOption,
  GhostProgress,
  GhostRadioCard,
  GhostRadioGroup,
  GhostScrollArea,
  GhostSegmentedControl,
  GhostSegmentedControlItem,
  GhostSelect,
  GhostSelectContent,
  GhostSelectOption,
  GhostSelectTrigger,
  GhostSelectValue,
  GhostStepper,
  GhostTabs,
  GhostTabsContent,
  GhostTabsList,
  GhostTabsTrigger,
  GhostToggleGroup,
  GhostToggleGroupItem,
} from '@ghostvue/themes'

// Listbox: single selection, so arrows move focus and Space selects.
const regions = [
  { value: 'us-east', label: 'US East' },
  { value: 'us-west', label: 'US West' },
  { value: 'eu-central', label: 'EU Central' },
]
const region = ref('us-east')

// Stepper: linear navigation. Account is done and Workspace is current, so
// Invite team is not reachable yet.
const setup = [
  { value: 'account', label: 'Account' },
  { value: 'workspace', label: 'Workspace' },
  { value: 'invite', label: 'Invite team' },
]
const step = ref('workspace')
const steps = computed(() =>
  setup.map((entry) => ({ ...entry, completed: entry.value === 'account' })),
)

// Chat log: follows new messages while stuck to the bottom.
let nextMessage = 1
const messages = ref(
  [
    'Hi! How can I help?',
    'The nightly export is missing.',
    'Checking now.',
  ].map((text) => ({ id: nextMessage++, text })),
)
const following = ref(true)
function addMessage() {
  messages.value.push({
    id: nextMessage,
    text: `Update ${String(nextMessage++)}`,
  })
}

// Code block: the visible `$` prompts are not copied.
const commands = ['pnpm add @ghostvue/vue @ghostvue/themes', 'pnpm dev']
const code = commands.map((command) => `$ ${command}`).join('\n')
const copyText = commands.join('\n')

// Shared `size` on the four controls that gained it in 0.4.0.
const range = ref('week')
const marks = ref(['bold'])
const status = ref('open')

// DatePicker in a GhostForm: a rejected range becomes the check-in field's
// error and blocks submit. The committed stay starts valid and a rejected
// draft never replaces it, so only the picker's own error can stop the
// submit; the schema would pass. CalendarDate has private fields, so the
// values stay shallow.
const today = new CalendarDate(2026, 11, 17)
const maxNights = 14
const stayValues = shallowReactive({
  checkIn: new CalendarDate(2026, 11, 20),
  checkOut: new CalendarDate(2026, 11, 23),
})
const stay = computed({
  get: () =>
    stayValues.checkIn && stayValues.checkOut
      ? { start: stayValues.checkIn, end: stayValues.checkOut }
      : null,
  set: (next) => {
    const picked = next && 'start' in next ? next : null
    stayValues.checkIn = picked?.start ?? null
    stayValues.checkOut = picked?.end ?? null
  },
})
const staySchema = {
  '~standard': {
    version: 1,
    vendor: 'consumer-packed',
    validate(data) {
      return data.checkIn && data.checkOut
        ? { value: { checkIn: data.checkIn, checkOut: data.checkOut } }
        : {
            issues: [
              {
                message: 'Choose check-in and check-out dates',
                path: ['checkIn'],
              },
            ],
          }
    },
  },
}
function validateStay(picked) {
  return picked.end.compare(picked.start) > maxNights
    ? `Stays are limited to ${String(maxNights)} nights`
    : null
}
const booked = ref('')
function onBook({ output }) {
  booked.value = `${output.checkIn.toString()} to ${output.checkOut.toString()}`
}
</script>

<template>
  <section data-smoke="listbox-host">
    <GhostListbox v-model="region" aria-label="Deploy region">
      <GhostListboxOption
        v-for="item in regions"
        :key="item.value"
        :value="item.value"
        >{{ item.label }}</GhostListboxOption
      >
    </GhostListbox>
    <output data-smoke="listbox-value">{{ region }}</output>
  </section>

  <section data-smoke="stepper-host">
    <GhostStepper v-model="step" :steps="steps" aria-label="Setup steps" />
    <output data-smoke="stepper-value">{{ step }}</output>
  </section>

  <form data-smoke="choice-form" @submit.prevent>
    <GhostRadioGroup name="room" default-value="ocean">
      <legend>Room</legend>
      <GhostRadioCard value="garden" data-smoke="room-garden"
        >Garden room<template #description
          >Queen bed, sleeps 2</template
        ></GhostRadioCard
      >
      <GhostRadioCard value="ocean">Ocean suite</GhostRadioCard>
      <GhostRadioCard value="loft" disabled data-smoke="room-loft"
        >Loft</GhostRadioCard
      >
    </GhostRadioGroup>
    <GhostCheckboxGroup name="extras" :default-value="['breakfast']">
      <legend>Extras</legend>
      <GhostCheckboxCard value="breakfast">Breakfast</GhostCheckboxCard>
      <GhostCheckboxCard value="parking" data-smoke="extra-parking"
        >Parking</GhostCheckboxCard
      >
    </GhostCheckboxGroup>
  </form>

  <section data-smoke="chat-host">
    <GhostScrollArea
      v-model:stuck="following"
      stick-to-bottom
      label="Conversation"
      data-smoke="chat-log"
    >
      <ol role="list">
        <li v-for="entry in messages" :key="entry.id">
          <GhostChatMessage :side="entry.id % 2 ? 'start' : 'end'">{{
            entry.text
          }}</GhostChatMessage>
        </li>
      </ol>
    </GhostScrollArea>
    <output data-smoke="chat-following">{{ following }}</output>
    <button type="button" data-smoke="chat-add" @click="addMessage">
      Add message
    </button>
    <button type="button" data-smoke="chat-jump" @click="following = true">
      Jump to latest
    </button>
  </section>

  <GhostCodeBlock
    :code="code"
    :copy-text="copyText"
    title="Terminal"
    language="sh"
    data-smoke="code-block"
  />

  <article class="ghost-prose" data-smoke="prose">
    <h2>Release notes</h2>
    <p>Export invoices with <code>ledger export</code>.</p>
    <ul>
      <li>Bulk export</li>
      <li>Payment retries</li>
    </ul>
  </article>

  <section data-smoke="sizes">
    <GhostSegmentedControl
      v-model="range"
      size="sm"
      aria-label="Report range"
      data-smoke="size-segmented"
    >
      <GhostSegmentedControlItem value="day">Day</GhostSegmentedControlItem>
      <GhostSegmentedControlItem value="week">Week</GhostSegmentedControlItem>
    </GhostSegmentedControl>
    <GhostToggleGroup
      v-model="marks"
      type="multiple"
      size="sm"
      aria-label="Formatting"
      data-smoke="size-toggle-group"
    >
      <GhostToggleGroupItem value="bold">Bold</GhostToggleGroupItem>
      <GhostToggleGroupItem value="italic">Italic</GhostToggleGroupItem>
    </GhostToggleGroup>
    <GhostTabs default-value="all">
      <GhostTabsList
        size="sm"
        aria-label="Invoice status"
        data-smoke="size-tabs-list"
      >
        <GhostTabsTrigger value="all">All</GhostTabsTrigger>
        <GhostTabsTrigger value="open">Open</GhostTabsTrigger>
      </GhostTabsList>
      <GhostTabsContent value="all">All invoices</GhostTabsContent>
      <GhostTabsContent value="open">Open invoices</GhostTabsContent>
    </GhostTabs>
    <GhostSelect v-model="status">
      <GhostSelectTrigger
        size="sm"
        aria-label="Status"
        data-smoke="size-select-trigger"
      >
        <GhostSelectValue />
      </GhostSelectTrigger>
      <GhostSelectContent>
        <GhostSelectOption value="open">Open</GhostSelectOption>
        <GhostSelectOption value="paid">Paid</GhostSelectOption>
      </GhostSelectContent>
    </GhostSelect>
  </section>

  <section data-smoke="tones">
    <GhostInlineAlert tone="success" data-smoke="alert-success">
      <template #title>All systems operational</template>
    </GhostInlineAlert>
    <GhostInlineAlert tone="warning" data-smoke="alert-warning">
      <template #title>Exports are delayed</template>
    </GhostInlineAlert>
    <GhostProgress
      label="Nightly backup"
      tone="success"
      :value="72"
      value-text="72%, on track"
      data-smoke="progress-success"
    />
    <GhostProgress
      label="Syncing files"
      tone="warning"
      :value="40"
      value-text="40%, behind schedule"
      data-smoke="progress-warning"
    />
  </section>

  <GhostForm
    :schema="staySchema"
    :values="stayValues"
    data-smoke="stay-form"
    @submit="onBook"
  >
    <GhostDatePicker
      v-model="stay"
      selection-mode="range"
      :today="today"
      :min-value="today"
      :validate-range="validateStay"
    >
      <GhostField name="checkIn">
        <GhostFieldLabel>Check-in</GhostFieldLabel>
        <GhostFieldControl v-slot="field">
          <GhostDatePickerInput
            v-bind="field"
            part="start"
            data-smoke="stay-start"
          />
        </GhostFieldControl>
        <GhostFieldError data-smoke="stay-start-error" />
      </GhostField>
      <GhostField name="checkOut">
        <GhostFieldLabel>Check-out</GhostFieldLabel>
        <GhostFieldControl v-slot="field">
          <GhostDatePickerInput
            v-bind="field"
            part="end"
            data-smoke="stay-end"
          />
        </GhostFieldControl>
        <GhostDatePickerTrigger aria-label="Choose stay dates" />
        <GhostFieldError data-smoke="stay-end-error" />
      </GhostField>
      <GhostDatePickerContent />
    </GhostDatePicker>
    <button type="submit" data-smoke="stay-submit">Book</button>
    <output data-smoke="stay-committed"
      >{{ stayValues.checkIn?.toString() }} to
      {{ stayValues.checkOut?.toString() }}</output
    >
    <output data-smoke="stay-booked">{{ booked }}</output>
  </GhostForm>
</template>
