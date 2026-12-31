<script setup lang="ts">
import { computed, inject, provide, watch, type FunctionalComponent } from 'vue'

import GhostSelect from './GhostSelect.vue'
import GhostSelectContent from './GhostSelectContent.vue'
import GhostSelectOption from './GhostSelectOption.vue'
import GhostSelectTrigger from './GhostSelectTrigger.vue'
import GhostSelectValue from './GhostSelectValue.vue'
import type {
  GhostQueryDeepReadonly,
  GhostQueryDraftRule,
  GhostQueryDraftValue,
  GhostQueryValueControlProps,
} from './ghost-query-builder'
import { queryBuilderDefaultEditor } from './query-builder-default-editor'
import {
  queryBuilderContextKey,
  queryBuilderRuleEditorKey,
  queryNodeDomIds,
  useQueryEditorSeed,
} from './query-builder-context'
import { BUILT_IN_POPUP_OFFSET } from './popup-position'
import {
  isOfferedQueryField,
  isValuelessQueryOperator,
} from '@ghostvue/core/query'

/*
 * One condition of GhostQueryBuilder: a `role="group"` named "Condition N"
 * holding the Field, Operator and Value controls and the Remove button
 * (spec §Semantics and relationships). Private: rules are not public
 * components in the first slice.
 *
 * Controls are named through `aria-labelledby` by visible labels (the
 * `label` part), so names stay correct when consumers restyle or reword
 * them. The maintainer chose visible labels over the spec's original
 * visually hidden default so every control has a visible label, including
 * when an issue adds `aria-describedby`. A shown issue renders
 * next to its control, which gets `aria-invalid` and `aria-describedby`.
 *
 * The Field and Operator popups are portaled to <body>, outside the builder's
 * parts, so they carry the `ghost-query-builder-listbox` class as their
 * styling hook.
 *
 * The headless GhostSelectTrigger sets no recipe class, so the triggers add
 * `ghost-select-trigger` and the Remove button `ghost-button` (neutral, like
 * the group's buttons in QueryBuilderGroup.vue): inside a theme scope they
 * then match the standalone themed controls. They omit `data-themed`, which
 * would theme them on unthemed pages too.
 *
 * The Remove button shows the short `removeRuleLabel` ("Remove") so it does
 * not wrap in narrow rules, and takes its full name ("Remove condition 2:
 * Priority is High") from `removeRule` through `aria-label`. The default name
 * starts with the visible text, so speech-input users can say what they see
 * (WCAG 2.5.3 Label in Name).
 */

const props = defineProps<{
  rule: GhostQueryDeepReadonly<GhostQueryDraftRule>
  /** Nesting level, counting the root as 1. */
  depth: number
  /** 1-based position in the parent group. */
  index: number
}>()

const injected = inject(queryBuilderContextKey)
if (!injected)
  throw new Error('QueryBuilderRule must be used inside GhostQueryBuilder')
const ctx = injected

const ids = computed(() => queryNodeDomIds(ctx.baseId.value, props.rule.id))
const issues = computed(
  () => ctx.shownIssuesByNode.value.get(props.rule.id) ?? {},
)
const info = computed(() =>
  props.rule.field === null
    ? undefined
    : ctx.schema.value.byId.get(props.rule.field),
)
const field = computed(() =>
  props.rule.field === null
    ? undefined
    : ctx.fieldsById.value.get(props.rule.field),
)
/** The field is in the schema and usable, so the rule has editors. */
const usable = computed(() => isOfferedQueryField(info.value))
/** A stored field that is unknown, retired, duplicated or set up incorrectly. */
const unavailable = computed(() => props.rule.field !== null && !usable.value)
const editable = computed(() => !ctx.readonly.value)
const fieldIssue = computed(() => issues.value.field)
const operatorIssue = computed(() => issues.value.operator)
const valueIssue = computed(() => issues.value.value)

const fieldText = computed(() =>
  props.rule.field === null ? '' : (field.value?.label ?? props.rule.field),
)
const operatorText = computed(() =>
  props.rule.operator === null
    ? ''
    : ctx.operatorText(props.rule.operator, field.value?.type),
)
const valueText = computed(() =>
  props.rule.value === undefined
    ? ''
    : ctx.valueText(props.rule.value, field.value),
)
const summary = computed(() => ctx.ruleSummary(props.rule))

/** In read-only mode the condition group itself references its shown issues. */
const readonlyDescribedBy = computed(() => {
  const refs = [
    fieldIssue.value ? ids.value.fieldIssue : '',
    operatorIssue.value ? ids.value.operatorIssue : '',
    valueIssue.value ? ids.value.valueIssue : '',
  ].filter((id) => id !== '')
  return refs.length > 0 ? refs.join(' ') : undefined
})

/** Operators offered for the rule's field, plus a stored incompatible one so it stays visible. */
const operators = computed<readonly string[]>(() => {
  const offered = usable.value ? (info.value?.operators ?? []) : []
  const current = props.rule.operator
  return current === null || offered.includes(current)
    ? offered
    : [current, ...offered]
})

const takesValue = computed(
  () =>
    usable.value &&
    props.rule.operator !== null &&
    !isValuelessQueryOperator(props.rule.operator),
)

/*
 * Editors remount when the field changes or the draft is replaced (restore,
 * reset, clear), so no editor keeps text the draft no longer reflects. An
 * operator change keeps the editor mounted (spec §Draft).
 */
const editorKey = computed(
  () => `${props.rule.field ?? ''}\u0000${String(ctx.generation.value)}`,
)

const controlProps = computed<GhostQueryValueControlProps>(() => ({
  id: ids.value.value,
  'aria-labelledby': ids.value.valueLabel,
  ...(valueIssue.value
    ? {
        'aria-describedby': ids.value.valueIssue,
        'aria-invalid': 'true' as const,
      }
    : {}),
  disabled: ctx.disabled.value,
  readonly: ctx.readonly.value,
}))

provide(queryBuilderRuleEditorKey, {
  rule: computed(() => props.rule),
  field,
  controlProps,
  ids,
})

function setValue(value: GhostQueryDraftValue | undefined): void {
  ctx.setValue(props.rule.id, value)
}

function setPending(message: string | null): void {
  ctx.setPending(props.rule.id, message)
}

/*
 * Only a mounted editor can hold uncommitted text. Read-only rendering or a
 * field that becomes unavailable unmounts the editor, and a custom one may
 * not clear its message on the way out, so the rule does.
 */
watch(
  () => editable.value && takesValue.value,
  (hasEditor) => {
    if (!hasEditor) setPending(null)
  },
)

/*
 * The `value` slot is the root's slot, rendered here per rule. Its bindings
 * are typed per field on the public slot type; at runtime they are the same
 * object for every field type.
 */
const slotProps = computed(() => {
  const current = field.value
  if (!current || props.rule.field === null || props.rule.operator === null)
    return undefined
  return {
    fieldId: props.rule.field,
    fieldType: current.type,
    field: current,
    rule: props.rule,
    operator: props.rule.operator,
    value: props.rule.value,
    setValue,
    setPending,
    controlProps: controlProps.value,
    DefaultEditor: queryBuilderDefaultEditor,
  }
})

const ValueSlotOutlet: FunctionalComponent = () => {
  const bindings = slotProps.value
  return bindings ? ctx.valueSlot()?.(bindings) : undefined
}

/*
 * The Field and Operator selects are seeded rather than controlled (see
 * useQueryEditorSeed): a new condition has no field, and a GhostSelect bound
 * to `undefined` mounts uncontrolled, so binding `rule.field` would log
 * GHOST001 when the draft gets a field from anywhere but this select. A pick is proposed so it does not remount the
 * select (focus stays on its trigger); a change made elsewhere, such as a
 * field change resetting the operator, remounts it with the new seed.
 */
const fieldSeed = useQueryEditorSeed(() => props.rule.field ?? undefined)
const operatorSeed = useQueryEditorSeed(() => props.rule.operator ?? undefined)

function onField(value: string | undefined): void {
  if (value === undefined) return
  fieldSeed.propose(value)
  ctx.setField(props.rule.id, value)
}

function onOperator(value: string | undefined): void {
  if (value === undefined) return
  operatorSeed.propose(value)
  ctx.setOperator(props.rule.id, value)
}
</script>

<template>
  <div
    role="group"
    data-part="rule"
    :aria-label="ctx.message('ruleName')(index)"
    :data-depth="depth"
    :data-invalid="fieldIssue || operatorIssue || valueIssue ? '' : undefined"
    :data-retired="unavailable ? '' : undefined"
    :aria-describedby="editable ? undefined : readonlyDescribedBy"
  >
    <template v-if="!editable">
      <span data-part="field">{{ fieldText }}</span>
      <span data-part="operator">{{ operatorText }}</span>
      <span v-if="valueText" data-part="value">{{ valueText }}</span>
      <!-- Read-only still shows the issues (a retired field in a saved filter),
           described by the condition itself since there are no controls. -->
      <p v-if="fieldIssue" :id="ids.fieldIssue" data-part="issue">
        {{ ctx.issueText(fieldIssue) }}
      </p>
      <p v-if="operatorIssue" :id="ids.operatorIssue" data-part="issue">
        {{ ctx.issueText(operatorIssue) }}
      </p>
      <p v-if="valueIssue" :id="ids.valueIssue" data-part="issue">
        {{ ctx.issueText(valueIssue) }}
      </p>
    </template>
    <template v-else>
      <div data-part="field">
        <span :id="ids.fieldLabel" data-part="label">{{
          ctx.message('fieldLabel')
        }}</span>
        <GhostSelect
          :key="`${String(ctx.generation.value)}:${String(fieldSeed.key.value)}`"
          :default-value="fieldSeed.seed.value"
          :disabled="ctx.disabled.value"
          :invalid="!!fieldIssue"
          @update:model-value="onField"
        >
          <GhostSelectTrigger
            :id="ids.field"
            class="ghost-select-trigger"
            :aria-labelledby="ids.fieldLabel"
            :aria-describedby="fieldIssue ? ids.fieldIssue : undefined"
          >
            <GhostSelectValue />
          </GhostSelectTrigger>
          <GhostSelectContent
            placement="bottom-start"
            :offset="BUILT_IN_POPUP_OFFSET"
            class="ghost-query-builder-listbox"
          >
            <!-- A stored unavailable field stays selected but cannot be picked again. -->
            <GhostSelectOption
              v-if="unavailable && rule.field !== null"
              :value="rule.field"
              disabled
            >
              {{ fieldText }}
            </GhostSelectOption>
            <GhostSelectOption
              v-for="offered in ctx.offeredFields.value"
              :key="offered.id"
              :value="offered.id"
            >
              {{ offered.label }}
            </GhostSelectOption>
          </GhostSelectContent>
        </GhostSelect>
        <p v-if="fieldIssue" :id="ids.fieldIssue" data-part="issue">
          {{ ctx.issueText(fieldIssue) }}
        </p>
      </div>
      <!-- No editor exists for an unavailable field: its operator and value show as text. -->
      <template v-if="unavailable">
        <span data-part="operator">{{ operatorText }}</span>
        <span v-if="valueText" data-part="value">{{ valueText }}</span>
      </template>
      <template v-else-if="usable">
        <div data-part="operator">
          <span :id="ids.operatorLabel" data-part="label">{{
            ctx.message('operatorLabel')
          }}</span>
          <GhostSelect
            :key="`${String(ctx.generation.value)}:${String(operatorSeed.key.value)}`"
            :default-value="operatorSeed.seed.value"
            :disabled="ctx.disabled.value"
            :invalid="!!operatorIssue"
            @update:model-value="onOperator"
          >
            <GhostSelectTrigger
              :id="ids.operator"
              class="ghost-select-trigger"
              :aria-labelledby="ids.operatorLabel"
              :aria-describedby="operatorIssue ? ids.operatorIssue : undefined"
            >
              <GhostSelectValue />
            </GhostSelectTrigger>
            <GhostSelectContent
              placement="bottom-start"
              :offset="BUILT_IN_POPUP_OFFSET"
              class="ghost-query-builder-listbox"
            >
              <GhostSelectOption
                v-for="operator in operators"
                :key="operator"
                :value="operator"
                :disabled="!info?.operators.includes(operator)"
              >
                {{ ctx.operatorText(operator, field?.type) }}
              </GhostSelectOption>
            </GhostSelectContent>
          </GhostSelect>
          <p v-if="operatorIssue" :id="ids.operatorIssue" data-part="issue">
            {{ ctx.issueText(operatorIssue) }}
          </p>
        </div>
        <div v-if="takesValue" data-part="value">
          <span :id="ids.valueLabel" data-part="label">{{
            ctx.message('valueLabel')
          }}</span>
          <ValueSlotOutlet v-if="ctx.valueSlot()" :key="editorKey" />
          <component :is="queryBuilderDefaultEditor" v-else :key="editorKey" />
          <p v-if="valueIssue" :id="ids.valueIssue" data-part="issue">
            {{ ctx.issueText(valueIssue) }}
          </p>
        </div>
      </template>
      <div v-if="ctx.itemActions()" :id="ids.actions" data-part="item-actions">
        <component
          :is="ctx.itemActions()"
          :node="rule"
          :name="ctx.message('ruleName')(index)"
          :summary="summary"
        />
      </div>
      <button
        :id="ids.remove"
        type="button"
        class="ghost-button"
        data-part="remove"
        data-tone="neutral"
        :aria-label="ctx.message('removeRule')(index, summary)"
        :disabled="ctx.disabled.value"
        @click="ctx.removeNode(rule.id)"
      >
        {{ ctx.message('removeRuleLabel') }}
      </button>
    </template>
  </div>
</template>
