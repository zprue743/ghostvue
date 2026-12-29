<script
  setup
  lang="ts"
  generic="
    TItem extends GhostTreeSelectItem,
    Seed extends string | undefined = string | undefined
  "
>
import {
  computed,
  onBeforeUpdate,
  provide,
  shallowReactive,
  shallowRef,
  triggerRef,
  useTemplateRef,
  watch,
} from 'vue'

import { logGhostCode } from './dev-codes'
import { useNativeFormReset } from './form-reset'
import { useConfigMessages } from './ghost-config-provider'
import {
  defaultGhostTreeSelectMessages,
  ghostTreeSelectContextKey,
  type GhostTreeSelectExposed,
  type GhostTreeSelectItem,
  type GhostTreeSelectModelValue,
  type GhostTreeSelectProps,
  type GhostTreeSelectSlots,
} from './ghost-tree-select'
import { warnRenderlessRootAttrs } from './renderless-root-attrs'
import {
  browseTreeSelect,
  indexTreeSelectItems,
  searchTreeSelect,
  walkTreeSelectRows,
} from './tree-select-view'
import type { ComboboxDialogLabel } from './use-combobox-dialog-trigger'
import { useControllableState } from './use-controllable-state'
import { useGhostSelect } from './use-ghost-select'

// Renders its slot and a hidden form input, so attributes have nowhere to go.
defineOptions({ inheritAttrs: false })

if (process.env.NODE_ENV !== 'production') {
  warnRenderlessRootAttrs(
    'GhostTreeSelect',
    'GhostTreeSelectTrigger or GhostTreeSelectContent',
  )
}

// `Seed` is the type of `defaultValue`, as in GhostSelect. `defaultValue` has no
// default entry, because `undefined` is not assignable to a string `Seed`; an
// omitted optional prop is `undefined` at runtime anyway.
const props = withDefaults(defineProps<GhostTreeSelectProps<TItem, Seed>>(), {
  modelValue: undefined,
  open: undefined,
  defaultOpen: false,
  expanded: undefined,
  defaultExpanded: () => [],
  search: undefined,
  defaultSearch: '',
  searchable: true,
  filter: undefined,
  leafOnly: false,
  loading: false,
  placeholder: undefined,
  disabled: false,
  required: false,
  invalid: false,
  name: undefined,
  form: undefined,
  messages: undefined,
})

const emit = defineEmits<{
  /** Once per new choice, and when a form reset restores `defaultValue`. */
  'update:modelValue': [value: GhostTreeSelectModelValue<Seed>]
  'update:open': [open: boolean]
  /** The expanded branches after the user, or opening, changed them. */
  'update:expanded': [expanded: string[]]
  /** Every edit of the search text, and `''` when the field closes. */
  'update:search': [search: string]
  /** The user opened or closed a branch, also during a search. */
  toggle: [payload: { value: string; expanded: boolean }]
}>()

const slots = defineSlots<GhostTreeSelectSlots<TItem>>()
const configMessages = useConfigMessages('treeSelect', () => props.messages)

const allMessages = computed(() => ({
  ...defaultGhostTreeSelectMessages,
  ...configMessages.value,
}))
const formInput = useTemplateRef<HTMLInputElement>('formInput')

const select = useGhostSelect({
  modelValue: () => props.modelValue,
  defaultValue: () => props.defaultValue,
  open: () => props.open,
  defaultOpen: () => props.defaultOpen,
  disabled: () => props.disabled,
  required: () => props.required,
  invalid: () => props.invalid,
  name: () => props.name,
  form: () => props.form,
  messages: () => ({ required: allMessages.value.required }),
  onValueChange: (value) => {
    // Sound: only a form reset writes `undefined`, and it restores
    // `defaultValue`, so with a string `Seed` it writes a string.
    // eslint-disable-next-line @typescript-eslint/no-unnecessary-type-assertion -- ESLint does not resolve the generic type.
    emit('update:modelValue', value as GhostTreeSelectModelValue<Seed>)
  },
  onOpenChange: (open) => {
    emit('update:open', open)
  },
  getFormInput: () => formInput.value,
})
const { selectedValue: value, isOpen, formInputProps } = select

const expanded = useControllableState<readonly string[]>({
  prop: () => props.expanded,
  defaultValue: () => [...props.defaultExpanded],
  onChange: (next) => {
    emit('update:expanded', [...next])
  },
})
const search = useControllableState<string>({
  prop: () => props.search,
  defaultValue: () => props.defaultSearch,
  onChange: (next) => {
    emit('update:search', next)
  },
})

const index = computed(() =>
  indexTreeSelectItems(props.items, (repeated) => {
    if (process.env.NODE_ENV !== 'production') {
      logGhostCode('GHOST196', { value: repeated })
    }
  }),
)

const chosen = computed(() =>
  value.value === undefined ? undefined : index.value.byValue.get(value.value),
)

// Labels of values that were chosen here, for when their items go away.
const knownLabels = shallowReactive(new Map<string, string>())
watch(
  [value, index, () => chosen.value?.item.label],
  ([current, next], [, previous]) => {
    if (current === undefined) return
    const node = next.byValue.get(current) ?? previous?.byValue.get(current)
    if (node) knownLabels.set(current, node.item.label)
  },
  { immediate: true },
)
const chosenLabel = computed(() =>
  value.value === undefined
    ? undefined
    : (chosen.value?.item.label ?? knownLabels.get(value.value) ?? value.value),
)

const typedQuery = computed(() => (props.searchable ? search.value.trim() : ''))
// Waits while results load, so that a server search does not first filter, or
// open, items that are about to be replaced.
const query = shallowRef(props.loading ? '' : typedQuery.value)
/** Branches the user opened or closed in the current search view. */
const toggled = shallowReactive(new Map<string, boolean>())
watch([typedQuery, () => props.loading], ([typed, loading]) => {
  if (typed !== query.value && (!loading || typed === '')) {
    query.value = typed
    toggled.clear()
  }
})

const view = computed(() => {
  if (query.value === '') {
    const open = new Set(expanded.value)
    return {
      rows: browseTreeSelect(index.value.roots, (branch) => open.has(branch)),
      matchCount: 0,
    }
  }
  const text = query.value
  // Every indexed item comes from `items` or its descendants.
  // eslint-disable-next-line @typescript-eslint/no-unnecessary-type-assertion -- ESLint does not resolve the generic type.
  const filter = props.filter as GhostTreeSelectProps['filter']
  return searchTreeSelect(
    index.value,
    (item) =>
      filter
        ? filter(item, text)
        : item.label.toLowerCase().includes(text.toLowerCase()),
    toggled,
  )
})

function onToggle(payload: { value: string; expanded: boolean }): void {
  if (query.value !== '') {
    toggled.set(payload.value, payload.expanded)
  }
  emit('toggle', payload)
}

function setExpanded(next: readonly string[]): void {
  // A search has its own open branches and leaves these as they are.
  if (query.value === '') {
    expanded.value = next
  }
}

const openBranches = computed(() => {
  const open: string[] = []
  for (const row of walkTreeSelectRows(view.value.rows)) {
    if (row.expanded) open.push(row.node.item.value)
  }
  return open
})

function activate(target: string): void {
  const node = index.value.byValue.get(target)
  if (!node || node.item.disabled || props.disabled) return
  if (!props.leafOnly || !node.branch) {
    // Choosing the current item again only closes.
    if (target === value.value) select.close()
    else select.select(target)
    return
  }
  const wasOpen = openBranches.value.includes(target)
  setExpanded(
    wasOpen
      ? expanded.value.filter((branch) => branch !== target)
      : [...expanded.value, target],
  )
  onToggle({ value: target, expanded: !wasOpen })
}

watch(
  isOpen,
  (open, wasOpen) => {
    if (open) {
      const hidden: string[] = []
      for (let node = chosen.value?.parent; node; node = node.parent) {
        if (!expanded.value.includes(node.item.value)) {
          hidden.push(node.item.value)
        }
      }
      if (hidden.length > 0) expanded.value = [...expanded.value, ...hidden]
    } else if (wasOpen && search.value !== '') {
      search.value = ''
    }
  },
  { immediate: true },
)

useNativeFormReset(
  () => formInput.value ?? triggerElement.value,
  select.applyFormReset,
)
watch(formInput, select.syncFormValidity, { flush: 'post' })

function onFormInputInvalid(event: Event): void {
  select.handleFormInputInvalid()
  triggerElement.value?.focus()
  event.preventDefault()
}

const triggerElement = shallowRef<HTMLElement | null>(null)

// The parts render these slots, so they must render again with this component.
// They pass the items of this component back to its own slots.
const currentSlots = shallowRef(slots as GhostTreeSelectSlots)
onBeforeUpdate(() => {
  triggerRef(currentSlots)
})

provide(ghostTreeSelectContextKey, {
  isOpen,
  open: select.open,
  close: select.close,
  disabled: select.disabled,
  required: select.required,
  invalid: select.invalid,
  defaultTriggerId: select.triggerId,
  defaultContentId: select.contentId,
  contentId: shallowRef<string | null>(null),
  triggerElement,
  triggerLabel: shallowRef<ComboboxDialogLabel>({}),
  focusContent: shallowRef<(() => void) | null>(null),
  value,
  chosen,
  chosenLabel,
  placeholder: computed(() => props.placeholder),
  messages: allMessages,
  searchable: computed(() => props.searchable),
  search,
  query: computed(() => query.value),
  loading: computed(() => props.loading),
  rows: computed(() => view.value.rows),
  matchCount: computed(() => view.value.matchCount),
  openBranches,
  setExpanded,
  onToggle,
  activate,
  slots: () => currentSlots.value,
})

defineExpose<GhostTreeSelectExposed>({
  focus(options?: FocusOptions) {
    triggerElement.value?.focus(options)
  },
})
</script>

<template>
  <slot />
  <input
    v-if="formInputProps.name !== undefined"
    ref="formInput"
    v-bind="formInputProps"
    @keydown.prevent
    @beforeinput.prevent
    @paste.prevent
    @invalid="onFormInputInvalid"
  />
</template>
