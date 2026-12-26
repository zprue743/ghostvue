/**
 * Height and label size of the themed combobox input and trigger, read from
 * `control.size.*`. Omitting it selects `md`, matching a `GhostButton` or
 * `GhostInput` of the same size. The two parts are siblings, so each takes its
 * own `size`. The open list does not change.
 */
export type GhostComboboxSize = 'sm' | 'md' | 'lg'
