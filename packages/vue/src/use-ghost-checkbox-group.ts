import { computed, nextTick, shallowRef, toValue } from 'vue'

import { logGhostCode } from './dev-codes'
import type {
  GhostCheckboxGroupContext,
  GhostCheckboxGroupRegisteredMember,
  UseGhostCheckboxGroupOptions,
} from './ghost-checkbox-group'
import { useControllableState } from './use-controllable-state'

function arraysEqual<T>(left: readonly T[], right: readonly T[]): boolean {
  if (left.length !== right.length) {
    return false
  }
  for (let index = 0; index < left.length; index += 1) {
    if (left[index] !== right[index]) {
      return false
    }
  }
  return true
}

/**
 * Selection state, member registry, and native form-reset baseline for
 * {@link GhostCheckboxGroup}. Does not install a provide/inject context.
 */
export function useGhostCheckboxGroup<TValue extends string = string>(
  options: UseGhostCheckboxGroupOptions<TValue> = {},
): GhostCheckboxGroupContext<TValue> & {
  /** Internal member map shared with GhostCheckboxGroup for focus/DOM order. */
  readonly _members: Map<symbol, GhostCheckboxGroupRegisteredMember>
  /** Internal member-string bridge for GhostCheckboxGroup context wiring. */
  readonly _setSelectedMember: (value: string, checked: boolean) => void
  /** Internal member-string toggle bridge for GhostCheckboxGroup context wiring. */
  readonly _toggleMember: (value: string) => void
} {
  // Shallow-copied once at setup so later consumer mutations or prop writes
  // cannot alter the initial uncontrolled seed or form-reset baseline.
  const resetBaseline: readonly TValue[] = [
    ...(toValue(options.defaultValue) ?? []),
  ]

  const selectedValues = useControllableState<readonly TValue[]>({
    prop: () => toValue(options.modelValue),
    defaultValue: () => [...resetBaseline],
    onChange: (next) => {
      options.onValueChange?.([...next])
    },
  })

  const name = computed((): string | undefined => toValue(options.name))
  const disabled = computed(() => Boolean(toValue(options.disabled)))
  const invalid = computed(() => Boolean(toValue(options.invalid)))

  const members = new Map<symbol, GhostCheckboxGroupRegisteredMember>()
  const registryVersion = shallowRef(0)

  function warnIfDuplicateValue(id: symbol, value: string): void {
    if (process.env.NODE_ENV === 'production') {
      return
    }
    for (const [otherId, record] of members) {
      if (otherId !== id && record.value === value) {
        logGhostCode('GHOST018', { value })
        return
      }
    }
  }

  function registerMember(
    id: symbol,
    value: string,
    memberDisabled: boolean,
    getElement: () => HTMLInputElement | null,
    restoreDom: () => void,
  ): void {
    warnIfDuplicateValue(id, value)
    members.set(id, {
      value,
      disabled: memberDisabled,
      getElement,
      restoreDom,
    })
    registryVersion.value += 1
  }

  function updateMember(
    id: symbol,
    value: string,
    memberDisabled: boolean,
  ): void {
    const existing = members.get(id)
    if (!existing) {
      return
    }
    if (existing.value !== value) {
      warnIfDuplicateValue(id, value)
    }
    if (existing.value === value && existing.disabled === memberDisabled) {
      return
    }
    existing.value = value
    existing.disabled = memberDisabled
    registryVersion.value += 1
  }

  function unregisterMember(id: symbol): void {
    if (members.delete(id)) {
      registryVersion.value += 1
    }
  }

  function isSelected(value: string): boolean {
    return selectedValues.value.includes(value as TValue)
  }

  function setSelected(value: TValue, checked: boolean): void {
    if (disabled.value) {
      return
    }
    const current = selectedValues.value
    const next: TValue[] = checked
      ? current.includes(value)
        ? [...current]
        : [...current, value]
      : current.filter((entry) => entry !== value)
    selectedValues.value = next
  }

  function toggle(value: TValue): void {
    setSelected(value, !isSelected(value))
  }

  function restoreAllMemberDom(): void {
    for (const record of members.values()) {
      record.restoreDom()
    }
  }

  function applyFormReset(): void {
    if (!arraysEqual(selectedValues.value, resetBaseline)) {
      selectedValues.value = [...resetBaseline]
    }
    const controlled = toValue(options.modelValue) !== undefined
    if (!controlled) {
      restoreAllMemberDom()
      return
    }
    void nextTick(() => {
      restoreAllMemberDom()
    })
  }

  return {
    selectedValues,
    name,
    disabled,
    invalid,
    isSelected,
    setSelected,
    toggle,
    registerMember,
    updateMember,
    unregisterMember,
    restoreAllMemberDom,
    applyFormReset,
    registryVersion,
    _members: members,
    _setSelectedMember: (value, checked) => {
      setSelected(value as TValue, checked)
    },
    _toggleMember: (value) => {
      toggle(value as TValue)
    },
  }
}
