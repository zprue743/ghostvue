import {
  computed,
  shallowRef,
  toValue,
  watch,
  type ComputedRef,
  type MaybeRefOrGetter,
} from 'vue'

import { useConfigField } from './ghost-config-provider'

export type TextDirection = 'ltr' | 'rtl'

function explicitDirection(
  value: string | null | undefined,
): TextDirection | undefined {
  return value === 'ltr' || value === 'rtl' ? value : undefined
}

/**
 * The one direction rule for horizontal arrow keys: an explicit `ltr` / `rtl`
 * wins, otherwise the element's computed CSS `direction`. Reading the computed
 * value (not the `dir` attribute) keeps keys in step with what is rendered for
 * CSS-only RTL, `dir="auto"`, and nested regions.
 *
 * Call it when the key is pressed, not during setup. Without an element, which
 * includes server rendering, it returns `ltr` and touches no globals.
 */
export function resolveTextDirection(
  element: Element | null | undefined,
  explicit?: TextDirection | null,
): TextDirection {
  const requested = explicitDirection(explicit)
  if (requested || !element) {
    return requested ?? 'ltr'
  }
  // An element outside the document (a component test mounted without
  // `attachTo`) has an empty computed style, so only attributes are left.
  return (
    explicitDirection(getComputedStyle(element).direction) ??
    explicitDirection(element.closest('[dir]')?.getAttribute('dir')) ??
    'ltr'
  )
}

export interface UseTextDirectionReturn {
  /**
   * Direction to render from. Until mount it is the `dir` of the nearest
   * `GhostConfigProvider`, or `ltr`, so hydration matches.
   */
  dir: ComputedRef<TextDirection>
  /** Reads the direction now and brings `dir` up to date with it. */
  read: () => TextDirection
}

/**
 * {@link resolveTextDirection} for composites that also render from direction.
 *
 * `dir` is re-read once the root is mounted or replaced, and when a `dir` attribute
 * changes on the root or an ancestor. No event reports a stylesheet, class, or
 * `dir="auto"` text change, so key and pointer handlers call `read()`, which
 * updates `dir` too: what is rendered can lag behind such a change, but never
 * disagrees with the input just handled.
 */
export function useTextDirection(
  root: MaybeRefOrGetter<HTMLElement | null | undefined>,
  explicit?: MaybeRefOrGetter<TextDirection | undefined>,
  /** Another inherited attribute to read at the same times, with one observer. */
  also?: { attribute: string; read: () => void },
): UseTextDirectionReturn {
  const inherited = shallowRef<TextDirection>()
  const configured = useConfigField('dir')
  const dir = computed(
    () =>
      explicitDirection(toValue(explicit)) ??
      inherited.value ??
      explicitDirection(configured.value) ??
      'ltr',
  )

  function read(): TextDirection {
    inherited.value = resolveTextDirection(toValue(root))
    return dir.value
  }

  watch(
    () => toValue(root),
    (element, _previous, onCleanup) => {
      if (!element) {
        return
      }
      const readAll = () => {
        read()
        also?.read()
      }
      readAll()
      if (typeof MutationObserver !== 'function') {
        return
      }
      const observer = new MutationObserver(readAll)
      const observed = new Set<Element>([element.ownerDocument.documentElement])
      for (
        let current: Element | null = element;
        current;
        current = current.parentElement
      ) {
        observed.add(current)
      }
      for (const target of observed) {
        observer.observe(target, {
          attributeFilter: also ? ['dir', also.attribute] : ['dir'],
        })
      }
      onCleanup(() => {
        observer.disconnect()
      })
    },
    { immediate: true, flush: 'post' },
  )

  return { dir, read }
}
