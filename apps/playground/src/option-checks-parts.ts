import * as themed from '@ghostvue/themes'
import * as headless from '@ghostvue/vue'

/** The parts of one kind of list, for the fixture in OptionChecks.vue. */
export function optionChecksParts(kind: string | null, isHeadless: boolean) {
  // Both packages have the same parts.
  const parts = (isHeadless ? headless : themed) as typeof themed
  if (kind === 'listbox') {
    return {
      group: parts.GhostListboxGroup,
      label: parts.GhostListboxLabel,
      option: parts.GhostListboxOption,
    }
  }
  if (kind === 'combobox') {
    return {
      group: parts.GhostComboboxGroup,
      label: parts.GhostComboboxLabel,
      option: parts.GhostComboboxOption,
    }
  }
  return {
    group: parts.GhostSelectGroup,
    label: parts.GhostSelectLabel,
    option: parts.GhostSelectOption,
  }
}

export type OptionChecksParts = ReturnType<typeof optionChecksParts>

export function optionChecksRoots(isHeadless: boolean) {
  return (isHeadless ? headless : themed) as typeof themed
}
