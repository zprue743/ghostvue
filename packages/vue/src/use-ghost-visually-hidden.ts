import {
  computed,
  ref,
  toValue,
  type ComputedRef,
  type CSSProperties,
} from 'vue'

import type { UseGhostVisuallyHiddenOptions } from './ghost-visually-hidden'

/**
 * Clip technique: 1px not 0 so some engines keep the node in the accessibility
 * tree. No font/spacing declarations (WCAG 1.4.4 / 1.4.12).
 *
 * The pure annotation lets consumer bundlers drop this module-level
 * `Object.freeze` call when nothing imports the style, so single-component
 * imports that never hide content do not carry it (GHO-56).
 */
export const visuallyHiddenStyle = /* @__PURE__ */ Object.freeze({
  position: 'absolute',
  width: '1px',
  height: '1px',
  margin: '-1px',
  padding: '0',
  border: '0',
  overflow: 'hidden',
  // eslint-disable-next-line @typescript-eslint/no-deprecated -- legacy fallback for engines without `clip-path`; keep the standard visually-hidden pair.
  clip: 'rect(0 0 0 0)',
  clipPath: 'inset(50%)',
  whiteSpace: 'nowrap',
} satisfies CSSProperties)

export interface GhostVisuallyHiddenRootProps {
  class: 'ghost-visually-hidden'
  style: CSSProperties | undefined
  'data-part': 'root'
  'data-state': 'hidden' | undefined
  onFocusin: () => void
  onFocusout: () => void
}

/** Clip hiding, `data-part` / `data-state`, and focus-driven reveal. */
export function useGhostVisuallyHidden(
  options: UseGhostVisuallyHiddenOptions = {},
): {
  /** Whether focus makes the content visible. */
  isRevealed: ComputedRef<boolean>
  /** Attributes and listeners for the root element. */
  rootProps: ComputedRef<GhostVisuallyHiddenRootProps>
} {
  // Bubbling stand-in for `:focus-within`. Always track so toggling `focusable`
  // while focused cannot go stale.
  const hasFocusWithin = ref(false)

  const isRevealed = computed(
    () => Boolean(toValue(options.focusable)) && hasFocusWithin.value,
  )

  const rootProps = computed((): GhostVisuallyHiddenRootProps => ({
    class: 'ghost-visually-hidden',
    style: isRevealed.value ? undefined : visuallyHiddenStyle,
    'data-part': 'root',
    'data-state': isRevealed.value ? undefined : 'hidden',
    onFocusin: () => {
      hasFocusWithin.value = true
    },
    onFocusout: () => {
      hasFocusWithin.value = false
    },
  }))

  return { isRevealed, rootProps }
}
