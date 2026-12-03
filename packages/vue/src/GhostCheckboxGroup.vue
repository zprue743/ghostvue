<script setup lang="ts" generic="TValue extends string">
import {
  computed,
  mergeProps,
  nextTick,
  onBeforeUnmount,
  provide,
  useAttrs,
  useTemplateRef,
  watch,
} from 'vue'

import { logGhostCode } from './dev-codes'
import { useNativeFormReset } from './form-reset'
import {
  ghostCheckboxGroupContextKey,
  type GhostCheckboxGroupEmits,
  type GhostCheckboxGroupExposed,
  type GhostCheckboxGroupInternalContext,
  type GhostCheckboxGroupProps,
  type GhostCheckboxGroupRegisteredMember,
} from './ghost-checkbox-group'
import type { GhostHostAttributes } from './ghost-host-attributes'
import { resolvePopoverHtmlElement } from './ghost-popover'
import { trackReactiveReads } from './track-reactive-reads'
import { useGhostCheckboxGroup } from './use-ghost-checkbox-group'

defineOptions({ inheritAttrs: false })

const props = withDefaults(
  defineProps<
    GhostCheckboxGroupProps<TValue> &
      /* @vue-ignore */ GhostHostAttributes<'fieldset', 'disabled' | 'name'>
  >(),
  {
    modelValue: undefined,
    defaultValue: () => [],
    name: undefined,
    disabled: false,
    invalid: false,
    as: 'fieldset',
  },
)

const emit = defineEmits<GhostCheckboxGroupEmits<TValue>>()

defineSlots<{
  /** Member checkboxes, labels, legend, descriptions, and non-member content. */
  default?(): unknown
}>()

const attrs = useAttrs()
const hostRef = useTemplateRef('host')
const rootElement = computed(() => resolvePopoverHtmlElement(hostRef.value))

if (process.env.NODE_ENV !== 'production') {
  let warnedForm = false
  watch(
    () => attrs['form'],
    (formAttr) => {
      if (!warnedForm && formAttr !== undefined && formAttr !== false) {
        warnedForm = true
        logGhostCode('GHOST015', { target: 'GhostCheckboxGroup' })
      }
    },
    { immediate: true },
  )
}

const group = useGhostCheckboxGroup({
  modelValue: () => props.modelValue,
  defaultValue: () => props.defaultValue,
  name: () => props.name,
  disabled: () => props.disabled,
  invalid: () => props.invalid,
  onValueChange: (next) => {
    emit('update:modelValue', next)
  },
})

useNativeFormReset(() => rootElement.value, group.applyFormReset)

function compareDomOrder(left: HTMLElement, right: HTMLElement): number {
  if (left === right) {
    return 0
  }
  const position = left.compareDocumentPosition(right)
  if (position & Node.DOCUMENT_POSITION_FOLLOWING) {
    return -1
  }
  if (position & Node.DOCUMENT_POSITION_PRECEDING) {
    return 1
  }
  return 0
}

function getOrderedMemberRecords(): GhostCheckboxGroupRegisteredMember[] {
  trackReactiveReads(group.registryVersion)
  const connected: {
    record: GhostCheckboxGroupRegisteredMember
    element: HTMLInputElement
  }[] = []
  for (const record of group._members.values()) {
    const el = record.getElement()
    if (el?.isConnected) {
      connected.push({ record, element: el })
    }
  }
  connected.sort((left, right) => compareDomOrder(left.element, right.element))
  return connected.map((entry) => entry.record)
}

let isGroupUnmounting = false
let pendingFocusRestore: {
  after: HTMLInputElement[]
  before: HTMLInputElement[]
  doc: Document
} | null = null

onBeforeUnmount(() => {
  isGroupUnmounting = true
  pendingFocusRestore = null
})

function notifyMemberBeforeUnmount(_id: symbol, input: HTMLInputElement): void {
  if (isGroupUnmounting || !input.isConnected) {
    return
  }
  const doc = input.ownerDocument
  if (doc.activeElement !== input) {
    return
  }
  const ordered = getOrderedMemberRecords()
    .map((record) => record.getElement())
    .filter((el): el is HTMLInputElement => Boolean(el?.isConnected))
  const index = ordered.indexOf(input)
  if (index === -1) {
    return
  }
  const alreadyScheduled = pendingFocusRestore !== null
  pendingFocusRestore = {
    after: ordered.slice(index + 1),
    before: ordered.slice(0, index).reverse(),
    doc,
  }
  if (!alreadyScheduled) {
    // Wait for Vue to finish patching this flush so newly unmounted members
    // are detached and consumer-driven focus changes take precedence.
    void nextTick(() => {
      const pending = pendingFocusRestore
      pendingFocusRestore = null
      if (!pending || isGroupUnmounting) {
        return
      }
      const root = rootElement.value
      if (!root || !root.isConnected || group.disabled.value) {
        return
      }
      if (
        pending.doc.activeElement !== pending.doc.body &&
        pending.doc.activeElement !== null
      ) {
        return
      }
      const isEnabledMemberInput = (el: HTMLInputElement): boolean => {
        if (!el.isConnected || el.disabled || !root.contains(el)) {
          return false
        }
        for (const record of group._members.values()) {
          if (record.getElement() === el) {
            return !record.disabled
          }
        }
        return false
      }
      const target =
        pending.after.find(isEnabledMemberInput) ??
        pending.before.find(isEnabledMemberInput)
      target?.focus()
    })
  }
}

const internalContext: GhostCheckboxGroupInternalContext = {
  selectedValues: group.selectedValues,
  name: group.name,
  disabled: group.disabled,
  invalid: group.invalid,
  isSelected: group.isSelected,
  setSelected: group._setSelectedMember,
  toggle: group._toggleMember,
  registerMember: group.registerMember,
  updateMember: group.updateMember,
  unregisterMember: group.unregisterMember,
  restoreAllMemberDom: group.restoreAllMemberDom,
  applyFormReset: group.applyFormReset,
  registryVersion: group.registryVersion,
  members: group._members,
  notifyMemberBeforeUnmount,
}

provide(ghostCheckboxGroupContextKey, internalContext)

const isFieldset = computed(() => props.as === 'fieldset')

const rootBindings = computed(() => {
  const rest: Record<string, unknown> = {}
  for (const [key, value] of Object.entries(attrs)) {
    // Drop `aria-invalid` (controlled by `invalid`), `required` (no group-level
    // native required), and `form` (unsupported external form association).
    if (key === 'aria-invalid' || key === 'required' || key === 'form') {
      continue
    }
    rest[key] = value
  }

  const dataState = props.invalid
    ? 'invalid'
    : props.disabled
      ? 'disabled'
      : undefined

  const base: Record<string, unknown> = {
    class: 'ghost-checkbox-group',
    'data-part': 'root',
    'data-ghost-checkbox-group': '',
    'data-state': dataState,
    'aria-invalid': props.invalid ? 'true' : undefined,
  }

  if (isFieldset.value) {
    base['disabled'] = props.disabled || undefined
  } else {
    base['role'] = 'group'
  }

  return mergeProps(base, rest)
})

defineExpose<GhostCheckboxGroupExposed>({
  get element() {
    return rootElement.value
  },
  focus(options?: FocusOptions) {
    if (group.disabled.value) {
      return
    }
    const ordered = getOrderedMemberRecords()
    const enabled = ordered.filter((record) => {
      if (record.disabled) {
        return false
      }
      const el = record.getElement()
      return Boolean(el && !el.disabled)
    })
    const target =
      enabled.find((record) => group.isSelected(record.value)) ?? enabled[0]
    target?.getElement()?.focus(options)
  },
  blur() {
    const root = rootElement.value
    if (!root) {
      return
    }
    const active = root.ownerDocument.activeElement
    if (!(active instanceof HTMLElement) || !root.contains(active)) {
      return
    }
    for (const record of group._members.values()) {
      if (record.getElement() === active) {
        active.blur()
        return
      }
    }
  },
})
</script>

<template>
  <component :is="as" ref="host" v-bind="rootBindings">
    <slot />
  </component>
</template>
