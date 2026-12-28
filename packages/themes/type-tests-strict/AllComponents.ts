// Groups 1 and 4 for every exported component, so a new component that does
// not admit its host element's attributes fails `pnpm types:strict-templates
// --check`. The `.vue` fixtures beside this file show the same rules in
// templates; this file covers the whole public API without listing it.
import type * as Headless from '@ghostvue/vue'

import type * as Themed from '../src/index'

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- any arity
type PublicProps<C> = C extends abstract new (...args: any) => {
  $props: infer P
}
  ? P
  : // eslint-disable-next-line @typescript-eslint/no-explicit-any -- generic SFCs are functions
    C extends (props: infer P, ...args: any) => { __ctx?: unknown }
    ? P
    : never

/**
 * Components that render no element of their own (providers and roots that
 * render only their slot, portals, the parts of long lists, and the text of
 * a line). Vue has nowhere to
 * put fallthrough attributes, so their public type does not admit them.
 * GhostCodeLines renders lines without a root for attributes and turns them off
 * itself.
 */
type Renderless =
  | 'GhostCalendar'
  | 'GhostCodeLines'
  | 'GhostCollapsible'
  | 'GhostColorPicker'
  | 'GhostCombobox'
  | 'GhostComboboxVirtualOptions'
  | 'GhostCommandPalette'
  | 'GhostConfigProvider'
  | 'GhostContextMenu'
  | 'GhostDataTable'
  | 'GhostDatePicker'
  | 'GhostDatePickerCalendar'
  | 'GhostDateTimePicker'
  | 'GhostDialog'
  | 'GhostDiffWords'
  | 'GhostDrawer'
  | 'GhostDropdownMenu'
  | 'GhostFieldControl'
  | 'GhostHoverCard'
  | 'GhostMention'
  | 'GhostMenubarMenu'
  | 'GhostPopover'
  | 'GhostPortal'
  | 'GhostPresence'
  | 'GhostSelect'
  | 'GhostSubmenu'
  | 'GhostTabs'
  | 'GhostTimePicker'
  | 'GhostToastProvider'
  | 'GhostTooltip'
  | 'GhostTooltipProvider'
  | 'GhostTreeSelect'
  | 'GhostTreeVirtualItems'

/** Native attributes, a listener and a utility attribute from each group. */
type Required =
  | 'id'
  | 'aria-label'
  | 'onClick'
  | 'dataElevation'
  | 'dataGhostDensity'
  | 'dataGhostMode'
  | 'dataGhostTheme'
  | 'dataGradient'
  | 'dataInteractive'
  | 'dataMaterial'
  | 'dataMotion'

type ComponentNames<M> = {
  [K in keyof M]: K extends `Ghost${string}`
    ? [PublicProps<M[K]>] extends [never]
      ? never
      : K
    : never
}[keyof M]

type MissingHostAttributes<M> = {
  [K in Exclude<ComponentNames<M>, Renderless>]: [
    Exclude<Required, keyof PublicProps<M[K]>>,
  ] extends [never]
    ? never
    : K
}[Exclude<ComponentNames<M>, Renderless>]

/** Fails with the offending component names when the union is not empty. */
type ExpectNone<T extends never> = T

export type HeadlessMissing = ExpectNone<MissingHostAttributes<typeof Headless>>
export type ThemedMissing = ExpectNone<MissingHostAttributes<typeof Themed>>
// Guard against the name filter silently matching nothing, including the
// generic components, whose public type is a function rather than a class.
export type HeadlessFilter = ExpectNone<
  Exclude<
    'GhostButton' | 'GhostTableCell' | 'GhostDataGrid',
    ComponentNames<typeof Headless>
  >
>
export type ThemedFilter = ExpectNone<
  Exclude<'GhostButton' | 'GhostStepper', ComponentNames<typeof Themed>>
>

/*
 * `InstanceType<typeof Component>` needs a construct signature. Themed wrappers
 * keep one when the headless component becomes generic, and the Changesets
 * promise that. The parts below have none: the theme exports the headless
 * component itself, or a generic wrapper that never had one. Add a name only
 * with a Changeset that says what to use instead.
 */
type WithoutInstanceType =
  | 'GhostComboboxOption'
  | 'GhostComboboxVirtualOptions'
  | 'GhostCommandPaletteInput'
  | 'GhostCommandPaletteItem'
  | 'GhostCommandPaletteTrigger'
  | 'GhostDataTableViewport'
  | 'GhostForm'
  | 'GhostSelectOption'
  | 'GhostTreeSelect'
  | 'GhostTreeVirtualItems'

type FunctionTyped<M> = {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- any arity
  [K in ComponentNames<M>]: M[K] extends abstract new (...args: any) => any
    ? never
    : K
}[ComponentNames<M>]

export type ThemedLostInstanceType = ExpectNone<
  Exclude<FunctionTyped<typeof Themed>, WithoutInstanceType>
>
