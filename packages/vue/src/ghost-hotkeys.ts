import type { MaybeRefOrGetter } from 'vue'

/** One application shortcut for {@link useGhostHotkeys}. */
export interface GhostHotkey {
  /**
   * One shortcut in `GhostKbd` tokens: `'n'`, `'?'`, `['mod', 'k']`. An array is
   * a combination of modifiers and one other key.
   */
  keys: string | readonly string[]
  /** Runs after the library called `preventDefault()` on the key press. */
  handler: (event: KeyboardEvent) => void
  /**
   * Also answer while focus is in a text field, `<select>` or editable element.
   * @default false
   */
  allowInEditable?: boolean
  /** Skip this shortcut. It does not block another one with the same keys. */
  disabled?: MaybeRefOrGetter<boolean | undefined>
}

/** Options for every shortcut of one {@link useGhostHotkeys} call. */
export interface UseGhostHotkeysOptions {
  /**
   * Answer only while focus is inside this element. While the element does not
   * exist, nothing in the group answers. Follows the DOM, so content that
   * teleports out of the element is not inside it.
   */
  within?: MaybeRefOrGetter<HTMLElement | null | undefined>
  /** Turn off the whole group. */
  disabled?: MaybeRefOrGetter<boolean | undefined>
}
