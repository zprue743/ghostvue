<script setup lang="ts">
import { computed, ref } from 'vue'

import {
  GhostButton as GhostButtonThemed,
  GhostCheckbox as GhostCheckboxThemed,
  GhostCheckboxGroup as GhostCheckboxGroupThemed,
} from '@ghostvue/themes'
import { GhostButton, GhostCheckbox, GhostCheckboxGroup } from '@ghostvue/vue'

interface Option {
  value: string
  label: string
  disabled?: boolean
}

const initialOptions: Option[] = [
  { value: 'mentions', label: 'Comments and mentions' },
  { value: 'assignments', label: 'Task assignments' },
  { value: 'digest', label: 'Weekly digest' },
  { value: 'security', label: 'Security alerts (locked)', disabled: true },
]

const dynamicOptions = ref<Option[]>(initialOptions.map((o) => ({ ...o })))
const groupModel = ref<string[]>(['mentions', 'security'])
const formSubmitValues = ref<string[]>([])
const lastRemovedFocus = ref(0)

const enabledValues = computed(() =>
  dynamicOptions.value.filter((o) => !o.disabled).map((o) => o.value),
)
const enabledOnCount = computed(
  () => enabledValues.value.filter((v) => groupModel.value.includes(v)).length,
)
const allSelected = computed(
  () =>
    enabledValues.value.length > 0 &&
    enabledOnCount.value === enabledValues.value.length,
)
const someSelected = computed(
  () => enabledOnCount.value > 0 && !allSelected.value,
)

function onSelectAllChange(event: Event): void {
  if (!(event.target instanceof HTMLInputElement)) return
  const checked = event.target.checked
  const enabled = new Set(enabledValues.value)
  groupModel.value = checked
    ? [
        ...groupModel.value,
        ...enabledValues.value.filter((v) => !groupModel.value.includes(v)),
      ]
    : groupModel.value.filter((v) => !enabled.has(v))
}

function submitGroupForm(event: Event): void {
  const form = event.currentTarget as HTMLFormElement
  formSubmitValues.value = new FormData(form)
    .getAll('notifications')
    .filter((v): v is string => typeof v === 'string')
}

function removeOption(value: string): void {
  dynamicOptions.value = dynamicOptions.value.filter((o) => o.value !== value)
  lastRemovedFocus.value += 1
}

function insertBeforeDigest(): void {
  if (dynamicOptions.value.some((o) => o.value === 'product-news')) return
  const next = [...dynamicOptions.value]
  const digestIndex = next.findIndex((o) => o.value === 'digest')
  const entry = { value: 'product-news', label: 'Product news' }
  if (digestIndex === -1) next.push(entry)
  else next.splice(digestIndex, 0, entry)
  dynamicOptions.value = next
}

function reorderOptions(): void {
  const byValue = new Map(dynamicOptions.value.map((o) => [o.value, o]))
  const ordered = ['digest', 'assignments', 'mentions', 'security']
    .map((v) => byValue.get(v))
    .filter((o): o is Option => Boolean(o))
  dynamicOptions.value = ordered
}

function resetOptions(): void {
  dynamicOptions.value = initialOptions.map((o) => ({ ...o }))
  groupModel.value = ['mentions', 'security']
}

// Unnamed group submission fixture
const unnamedModel = ref<string[]>(['plain', 'opted'])
const unnamedEntries = ref<string>('')
function submitUnnamedForm(event: Event): void {
  const form = event.currentTarget as HTMLFormElement
  const entries = [...new FormData(form).entries()]
    .filter((entry): entry is [string, string] => typeof entry[1] === 'string')
    .map(([k, v]) => `${k}=${v}`)
  unnamedEntries.value = JSON.stringify(entries)
}

// Select-all reset regression fixture
const saDefaults = ['mentions', 'assignments'] as const
const saModel = ref<string[]>([...saDefaults])
const saEmitLog = ref<string[][]>([])
const saEnabled = ['mentions', 'assignments', 'digest'] as const
const saAll = computed(() => saEnabled.every((v) => saModel.value.includes(v)))
const saSome = computed(
  () => saEnabled.some((v) => saModel.value.includes(v)) && !saAll.value,
)
function onSaGroupUpdate(next: string[]): void {
  saEmitLog.value = [...saEmitLog.value, next]
  saModel.value = next
}
function onSaParentChange(event: Event): void {
  if (!(event.target instanceof HTMLInputElement)) return
  saModel.value = event.target.checked ? [...saEnabled] : []
}
const saFormValues = ref<string[]>([])
function submitSaForm(event: Event): void {
  const form = event.currentTarget as HTMLFormElement
  saFormValues.value = new FormData(form)
    .getAll('notifications')
    .filter((v): v is string => typeof v === 'string')
}

// Two-form & external form fixtures
const formAModel = ref<string[]>(['mentions'])
const formAResult = ref<string[]>([])
const formBResult = ref<string[]>([])
function submitFormA(event: Event): void {
  const form = event.currentTarget as HTMLFormElement
  formAResult.value = new FormData(form)
    .getAll('notifications')
    .filter((v): v is string => typeof v === 'string')
}
function submitFormB(event: Event): void {
  const form = event.currentTarget as HTMLFormElement
  formBResult.value = new FormData(form)
    .getAll('notifications')
    .filter((v): v is string => typeof v === 'string')
}

const externalGroupModel = ref<string[]>(['mentions'])
const externalFormResult = ref<string[]>([])
function submitExternalTarget(event: Event): void {
  const form = event.currentTarget as HTMLFormElement
  externalFormResult.value = new FormData(form)
    .getAll('ext-notifications')
    .filter((v): v is string => typeof v === 'string')
}

// Sequential click fixture
const seqModel = ref<string[]>([])
const seqFormValues = ref<string[]>([])
function submitSeqForm(event: Event): void {
  const form = event.currentTarget as HTMLFormElement
  seqFormValues.value = new FormData(form)
    .getAll('seq')
    .filter((v): v is string => typeof v === 'string')
}

// State variants for axe (enabled, disabled, invalid, invalid-all-disabled, labelledby)
const themedGroupModel = ref<string[]>(['email'])
</script>

<template>
  <section
    aria-labelledby="checkbox-group-heading"
    data-testid="checkbox-group-section"
  >
    <h2 id="checkbox-group-heading">GhostCheckboxGroup</h2>

    <form
      class="cg-form"
      data-testid="cg-main-form"
      @submit.prevent="submitGroupForm"
    >
      <GhostCheckboxGroup
        v-model="groupModel"
        name="notifications"
        data-testid="cg-main-group"
      >
        <legend>Project notifications</legend>
        <label class="cg-option">
          <GhostCheckbox
            :model-value="allSelected"
            :indeterminate="someSelected"
            data-testid="cg-select-all"
            @change="onSelectAllChange"
          />
          All enabled notifications
        </label>
        <label
          v-for="option in dynamicOptions"
          :key="option.value"
          class="cg-option"
        >
          <GhostCheckbox
            :value="option.value"
            :disabled="Boolean(option.disabled)"
            :data-testid="`cg-opt-${option.value}`"
          />
          {{ option.label }}
        </label>
      </GhostCheckboxGroup>

      <div class="cg-controls">
        <GhostButton type="submit" data-testid="cg-submit">
          Submit notifications
        </GhostButton>
        <GhostButton
          type="button"
          data-testid="cg-remove-assignments"
          @click="removeOption('assignments')"
        >
          Remove assignments
        </GhostButton>
        <GhostButton
          type="button"
          data-testid="cg-remove-digest"
          @click="removeOption('digest')"
        >
          Remove digest
        </GhostButton>
        <GhostButton
          type="button"
          data-testid="cg-insert-product"
          @click="insertBeforeDigest"
        >
          Insert product news
        </GhostButton>
        <GhostButton
          type="button"
          data-testid="cg-reorder"
          @click="reorderOptions"
        >
          Reorder options
        </GhostButton>
        <GhostButton
          type="button"
          data-testid="cg-reset-options"
          @click="resetOptions"
        >
          Restore options
        </GhostButton>
      </div>

      <p data-testid="cg-model-readout">
        Model: {{ JSON.stringify(groupModel) }}
      </p>
      <p data-testid="cg-submit-readout">
        Submitted: {{ JSON.stringify(formSubmitValues) }}
      </p>
    </form>

    <!-- Unnamed group submission -->
    <form
      class="cg-form"
      data-testid="cg-unnamed-form"
      @submit.prevent="submitUnnamedForm"
    >
      <GhostCheckboxGroup v-model="unnamedModel">
        <legend>Unnamed group</legend>
        <label class="cg-option">
          <GhostCheckbox value="plain" data-testid="cg-unnamed-plain" />
          Unnamed option
        </label>
        <label class="cg-option">
          <GhostCheckbox
            value="digest"
            name="digest-opt-in"
            data-testid="cg-unnamed-digest"
          />
          Named digest opt-in
        </label>
        <label class="cg-option">
          <GhostCheckbox
            value="opted"
            name="opted-in"
            data-testid="cg-unnamed-opted"
          />
          Named opted in
        </label>
      </GhostCheckboxGroup>
      <GhostButton type="submit" data-testid="cg-unnamed-submit">
        Submit unnamed
      </GhostButton>
      <p data-testid="cg-unnamed-readout">{{ unnamedEntries }}</p>
    </form>

    <!-- Select-all reset regression -->
    <form
      class="cg-form"
      data-testid="cg-sa-reset-form"
      @submit.prevent="submitSaForm"
    >
      <GhostCheckboxGroup
        :model-value="saModel"
        :default-value="saDefaults"
        name="notifications"
        @update:model-value="onSaGroupUpdate"
      >
        <legend>Resettable preferences</legend>
        <label class="cg-option">
          <GhostCheckbox
            :model-value="saAll"
            :indeterminate="saSome"
            data-testid="cg-sa-reset-parent"
            @change="onSaParentChange"
          />
          Select all resettable
        </label>
        <label class="cg-option">
          <GhostCheckbox value="mentions" data-testid="cg-sa-mentions" />
          Mentions
        </label>
        <label class="cg-option">
          <GhostCheckbox value="assignments" data-testid="cg-sa-assignments" />
          Assignments
        </label>
        <label class="cg-option">
          <GhostCheckbox value="digest" data-testid="cg-sa-digest" />
          Digest
        </label>
      </GhostCheckboxGroup>
      <div class="cg-controls">
        <GhostButton type="reset" data-testid="cg-sa-reset-btn">
          Reset preferences
        </GhostButton>
        <GhostButton type="submit" data-testid="cg-sa-submit-btn">
          Submit resettable
        </GhostButton>
      </div>
      <p data-testid="cg-sa-emits">{{ JSON.stringify(saEmitLog) }}</p>
      <p data-testid="cg-sa-submitted">{{ JSON.stringify(saFormValues) }}</p>
    </form>

    <!-- Two-form ownership fixture -->
    <div class="cg-two-forms">
      <form
        id="cg-form-a"
        data-testid="cg-form-a"
        @submit.prevent="submitFormA"
      >
        <GhostCheckboxGroup
          name="notifications"
          :default-value="['mentions']"
          @update:model-value="formAModel = $event"
        >
          <legend>Form A group</legend>
          <label class="cg-option">
            <GhostCheckbox value="mentions" data-testid="cg-form-a-mentions" />
            Mentions (A)
          </label>
          <label class="cg-option">
            <GhostCheckbox
              value="digest"
              form="cg-form-b"
              data-testid="cg-form-a-digest"
            />
            Digest (with ignored form="B")
          </label>
        </GhostCheckboxGroup>
        <GhostButton type="submit" data-testid="cg-form-a-submit">
          Submit A
        </GhostButton>
        <GhostButton type="reset" data-testid="cg-form-a-reset">
          Reset A
        </GhostButton>
        <p data-testid="cg-form-a-model">{{ JSON.stringify(formAModel) }}</p>
        <p data-testid="cg-form-a-result">{{ JSON.stringify(formAResult) }}</p>
      </form>

      <form
        id="cg-form-b"
        data-testid="cg-form-b"
        @submit.prevent="submitFormB"
      >
        <GhostButton type="submit" data-testid="cg-form-b-submit">
          Submit B
        </GhostButton>
        <GhostButton type="reset" data-testid="cg-form-b-reset">
          Reset B
        </GhostButton>
        <p data-testid="cg-form-b-result">{{ JSON.stringify(formBResult) }}</p>
      </form>
    </div>

    <!-- External form owner (unsupported) outside any form -->
    <form
      id="cg-external-prefs"
      data-testid="cg-external-prefs"
      @submit.prevent="submitExternalTarget"
    >
      <GhostButton type="submit" data-testid="cg-external-submit">
        Submit external form
      </GhostButton>
      <GhostButton type="reset" data-testid="cg-external-reset">
        Reset external form
      </GhostButton>
      <p data-testid="cg-external-result">
        {{ JSON.stringify(externalFormResult) }}
      </p>
    </form>
    <GhostCheckboxGroup
      v-model="externalGroupModel"
      name="ext-notifications"
      form="cg-external-prefs"
      data-testid="cg-external-group"
    >
      <legend>Outside form with ignored form attribute</legend>
      <label class="cg-option">
        <GhostCheckbox value="mentions" />
        External mentions
      </label>
      <label class="cg-option">
        <GhostCheckbox value="digest" data-testid="cg-external-digest" />
        External digest
      </label>
    </GhostCheckboxGroup>
    <p data-testid="cg-external-model">
      {{ JSON.stringify(externalGroupModel) }}
    </p>

    <!-- Sequential controlled clicks -->
    <form data-testid="cg-seq-form" @submit.prevent="submitSeqForm">
      <GhostCheckboxGroup v-model="seqModel" name="seq">
        <legend>Sequential controlled clicks</legend>
        <label class="cg-option">
          <GhostCheckbox value="a" data-testid="cg-seq-a" />
          Choice A
        </label>
        <label class="cg-option">
          <GhostCheckbox value="b" data-testid="cg-seq-b" />
          Choice B
        </label>
      </GhostCheckboxGroup>
      <GhostButton type="submit" data-testid="cg-seq-submit">
        Submit sequential
      </GhostButton>
      <p data-testid="cg-seq-readout">{{ JSON.stringify(seqModel) }}</p>
      <p data-testid="cg-seq-submitted">{{ JSON.stringify(seqFormValues) }}</p>
    </form>

    <!-- Themed states for axe coverage: enabled, disabled, invalid, invalid + all disabled, aria-labelledby -->
    <div class="ghost-theme cg-themed-states" data-testid="cg-themed-states">
      <GhostCheckboxGroupThemed
        v-model="themedGroupModel"
        name="themed-enabled"
      >
        <legend>Themed enabled</legend>
        <label class="cg-option">
          <GhostCheckboxThemed value="email" />
          Email
        </label>
        <label class="cg-option">
          <GhostCheckboxThemed value="sms" />
          SMS
        </label>
      </GhostCheckboxGroupThemed>

      <GhostCheckboxGroupThemed
        disabled
        :default-value="['a']"
        name="themed-disabled"
      >
        <legend>Themed disabled</legend>
        <label class="cg-option">
          <GhostCheckboxThemed value="a" />
          Disabled A
        </label>
      </GhostCheckboxGroupThemed>

      <GhostCheckboxGroupThemed
        invalid
        as="div"
        aria-labelledby="cg-invalid-label"
        aria-describedby="cg-invalid-error"
      >
        <span id="cg-invalid-label">Themed invalid group</span>
        <label class="cg-option">
          <GhostCheckboxThemed value="a" disabled />
          Locked option in invalid group
        </label>
        <p id="cg-invalid-error">At least one option is required.</p>
      </GhostCheckboxGroupThemed>
    </div>

    <div class="cg-controls">
      <GhostButtonThemed type="button"
        >Themed reference button</GhostButtonThemed
      >
    </div>
  </section>
</template>

<style scoped>
.cg-form,
.cg-two-forms,
.cg-themed-states {
  display: grid;
  gap: 0.75rem;
  margin-block-start: 1rem;
}

.cg-option {
  align-items: center;
  display: inline-flex;
  gap: 0.5rem;
}

.cg-controls {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}
</style>
