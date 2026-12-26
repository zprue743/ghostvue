<script setup lang="ts" generic="TItem extends GhostTransferItem">
import {
  computed,
  nextTick,
  reactive,
  shallowRef,
  useTemplateRef,
  watch,
} from 'vue'

import { logGhostCode } from './dev-codes'
import { useDisabledFieldset } from './disabled-fieldset'
import { useNativeFormReset } from './form-reset'
import type { GhostButtonExposed } from './ghost-button'
import { useConfigMessages } from './ghost-config-provider'
import GhostButton from './GhostButton.vue'
import type { GhostHostAttributes } from './ghost-host-attributes'
import GhostInput from './GhostInput.vue'
import GhostListbox from './GhostListbox.vue'
import type { GhostListboxExposed } from './ghost-listbox'
import GhostListboxOption from './GhostListboxOption.vue'
import {
  defaultGhostTransferMessages,
  type GhostTransferExposed,
  type GhostTransferItem,
  type GhostTransferProps,
  type GhostTransferSide,
  type GhostTransferSlots,
} from './ghost-transfer'
import GhostVisuallyHidden from './GhostVisuallyHidden.vue'
import { isImeComposing } from './is-ime-composing'
import { dedupeValues, sameValues } from './listbox-selection'
import { useControllableState } from './use-controllable-state'
import { useGhostId } from './use-ghost-id'

const props = withDefaults(
  defineProps<
    GhostTransferProps<TItem> & /* @vue-ignore */ GhostHostAttributes<'div'>
  >(),
  {
    modelValue: undefined,
    defaultValue: undefined,
    filterable: false,
    filter: undefined,
    disabled: false,
    invalid: false,
    name: undefined,
    form: undefined,
    messages: undefined,
  },
)
const emit = defineEmits<{ 'update:modelValue': [value: string[]] }>()
defineSlots<GhostTransferSlots<TItem>>()

const SIDES = ['source', 'target'] as const

const root = useTemplateRef<HTMLElement>('root')
const lists: Partial<Record<GhostTransferSide, GhostListboxExposed>> = {}
let addButton: GhostButtonExposed | null = null
function setList(side: GhostTransferSide, list: unknown): void {
  if (list) lists[side] = list as GhostListboxExposed
}
function setButton(from: GhostTransferSide, button: unknown): void {
  if (from === 'source') addButton = button as GhostButtonExposed | null
}
const transferId = useGhostId('ghost-transfer')

// Copied once, so later changes of the array do not move the reset baseline.
const resetValue = dedupeValues(props.defaultValue ?? [])
const model = useControllableState<readonly string[]>({
  prop: () => props.modelValue,
  defaultValue: resetValue,
  onChange: (next) => {
    emit('update:modelValue', [...next])
  },
})

const isInDisabledFieldset = useDisabledFieldset(() => root.value)
const isDisabled = computed(() => props.disabled || isInDisabledFieldset.value)
const configMessages = useConfigMessages('transfer', () => props.messages)
const text = computed(() => ({
  ...defaultGhostTransferMessages,
  ...configMessages.value,
}))
const label = (side: GhostTransferSide) =>
  side === 'source' ? props.sourceLabel : props.targetLabel

const uniqueItems = computed(() => {
  const byValue = new Map<string, TItem>()
  for (const item of props.items) {
    if (!byValue.has(item.value)) byValue.set(item.value, item)
    else if (process.env.NODE_ENV !== 'production')
      logGhostCode('GHOST194', { value: item.value })
  }
  return [...byValue.values()]
})

const assigned = computed(() => new Set(model.value))
const sides = computed<Record<GhostTransferSide, TItem[]>>(() => ({
  source: uniqueItems.value.filter((item) => !assigned.value.has(item.value)),
  target: uniqueItems.value.filter((item) => assigned.value.has(item.value)),
}))

const queries = reactive<Record<GhostTransferSide, string>>({
  source: '',
  target: '',
})
const visible = computed(() => {
  const matches =
    props.filter ??
    ((item: TItem, query: string) =>
      item.label.toLowerCase().includes(query.toLowerCase()))
  const show = (side: GhostTransferSide) => {
    const query = props.filterable ? queries[side] : ''
    return query === ''
      ? sides.value[side]
      : sides.value[side].filter((item) => matches(item, query))
  }
  return { source: show('source'), target: show('target') }
})

/** Values that the next move takes, unless a filter hides them. */
const marks = shallowRef<Record<GhostTransferSide, readonly string[]>>({
  source: [],
  target: [],
})

/** Values per side that people can mark and move. */
const enabled = computed(() => {
  const take = (side: GhostTransferSide) =>
    new Set(
      sides.value[side]
        .filter((item) => !item.disabled)
        .map((item) => item.value),
    )
  return { source: take('source'), target: take('target') }
})

// An item that left its side or became disabled loses its mark. This also
// unmarks what a move took.
watch(enabled, (next) => {
  const keep = (side: GhostTransferSide) =>
    marks.value[side].filter((value) => next[side].has(value))
  marks.value = { source: keep('source'), target: keep('target') }
})

const marked = computed(() => ({
  source: new Set(marks.value.source),
  target: new Set(marks.value.target),
}))
const movable = computed(() => {
  const take = (side: GhostTransferSide) =>
    visible.value[side].filter((item) => marked.value[side].has(item.value))
  return { source: take('source'), target: take('target') }
})

const status = shallowRef('')
/** Replaces the text of the live region, also with the same text again. */
function announce(message: string): void {
  status.value = ''
  void nextTick(() => {
    status.value = message
  })
}

/** Moves values out of `side`, and announces only what the parent accepted. */
async function move(
  side: GhostTransferSide,
  values = movable.value[side].map((item) => item.value),
): Promise<void> {
  if (isDisabled.value || values.length === 0) return
  const moving = new Set(values)
  const current = dedupeValues(model.value)
  model.value =
    side === 'source'
      ? [...current, ...values]
      : current.filter((value) => !moving.has(value))
  await nextTick()
  const count = values.filter(
    (value) => assigned.value.has(value) === (side === 'source'),
  ).length
  if (count > 0)
    announce(
      (side === 'source' ? text.value.added : text.value.removed)(
        count,
        props.targetLabel,
      ),
    )
}

function handleListKeydown(event: KeyboardEvent, side: GhostTransferSide) {
  if (event.key !== 'Enter' || event.defaultPrevented || isImeComposing(event))
    return
  event.preventDefault()
  if (event.repeat) return
  const focused = (event.target as Element)
    .closest('[role="option"]')
    ?.getAttribute('data-value')
  if (movable.value[side].length > 0) void move(side)
  else if (focused && enabled.value[side].has(focused))
    void move(side, [focused])
}

function setQuery(side: GhostTransferSide, query: string): void {
  queries[side] = query
  announce(text.value.filterResults(visible.value[side].length))
}

function handleFilterKeydown(event: KeyboardEvent, side: GhostTransferSide) {
  if (isImeComposing(event)) return
  if (event.key === 'Enter') event.preventDefault()
  else if (event.key === 'Escape' && queries[side] !== '') {
    event.preventDefault()
    setQuery(side, '')
  }
}

useNativeFormReset(
  // The button knows its form also when `form` names one elsewhere.
  () => addButton?.element ?? null,
  () => {
    marks.value = { source: [], target: [] }
    Object.assign(queries, { source: '', target: '' })
    if (!sameValues(model.value, resetValue)) model.value = resetValue
  },
)

defineExpose<GhostTransferExposed>({
  get element() {
    return root.value
  },
  focus(options) {
    lists[sides.value.source.length > 0 ? 'source' : 'target']?.focus(options)
  },
})
</script>

<template>
  <div
    ref="root"
    class="ghost-transfer"
    role="group"
    data-part="root"
    :data-disabled="isDisabled ? '' : undefined"
    :data-invalid="invalid ? '' : undefined"
  >
    <template v-for="side in SIDES" :key="side">
      <div v-if="side === 'target'" data-part="actions">
        <!--
          aria-disabled keeps focus on a button whose own move used up the marks.
          Themes size the nested controls with the root's data-size.
        -->
        <GhostButton
          v-for="from in SIDES"
          :key="from"
          :ref="(button) => setButton(from, button)"
          :data-part="from === 'source' ? 'add' : 'remove'"
          data-variant="outline"
          data-tone="neutral"
          :data-size="$attrs['data-size']"
          :form="form"
          :disabled="isDisabled"
          :aria-disabled="movable[from].length === 0 ? 'true' : undefined"
          @click="move(from)"
        >
          {{
            (from === 'source' ? text.add : text.remove)(movable[from].length)
          }}
        </GhostButton>
      </div>
      <div :data-part="side">
        <span :id="`${transferId}-${side}`" data-part="heading">{{
          label(side)
        }}</span>
        <span data-part="count">{{
          text.count(marks[side].length, sides[side].length)
        }}</span>
        <!-- An empty form attribute keeps the filter out of the owning form. -->
        <GhostInput
          v-if="filterable"
          data-part="filter"
          type="search"
          autocomplete="off"
          form=""
          :data-size="$attrs['data-size']"
          :aria-label="text.filterLabel(label(side))"
          :placeholder="text.filterLabel(label(side))"
          :disabled="isDisabled"
          :model-value="queries[side]"
          @update:model-value="setQuery(side, $event)"
          @keydown="handleFilterKeydown($event, side)"
        />
        <div data-part="list">
          <GhostListbox
            :ref="(list) => setList(side, list)"
            multiple
            :aria-labelledby="`${transferId}-${side}`"
            :aria-describedby="
              visible[side].length === 0
                ? `${transferId}-${side}-empty`
                : undefined
            "
            :aria-invalid="side === 'target' && invalid ? 'true' : undefined"
            :disabled="isDisabled"
            :model-value="marks[side]"
            @update:model-value="marks = { ...marks, [side]: $event }"
            @keydown="handleListKeydown($event, side)"
          >
            <GhostListboxOption
              v-for="item in visible[side]"
              :key="item.value"
              :value="item.value"
              :text-value="item.label"
              :disabled="item.disabled ?? false"
            >
              <span data-part="item"
                ><slot
                  name="item"
                  :item="item"
                  :side="side"
                  :marked="marked[side].has(item.value)"
                  >{{ item.label }}</slot
                ></span
              >
            </GhostListboxOption>
          </GhostListbox>
          <span
            v-if="visible[side].length === 0"
            :id="`${transferId}-${side}-empty`"
            data-part="empty"
            >{{ sides[side].length === 0 ? text.empty : text.noMatches }}</span
          >
        </div>
      </div>
    </template>
    <GhostVisuallyHidden role="status">{{ status }}</GhostVisuallyHidden>
    <template v-if="name">
      <input
        v-for="value in new Set(model)"
        :key="value"
        type="hidden"
        :name="name"
        :form="form"
        :value="value"
        :disabled="isDisabled"
      />
    </template>
  </div>
</template>
