import {
  computed,
  getCurrentInstance,
  inject,
  onMounted,
  onUnmounted,
  provide,
  toValue,
  watch,
  type InjectionKey,
  type MaybeRefOrGetter,
  type WatchSource,
} from 'vue'

/** Element or nullable target accepted by {@link useInertOthers}. */
export type InertOthersTarget = HTMLElement | null | undefined

/** Single element, ref/getter, or list of elements/refs kept interactive. */
export type InertOthersElements =
  | MaybeRefOrGetter<
      InertOthersTarget | readonly MaybeRefOrGetter<InertOthersTarget>[]
    >
  | readonly MaybeRefOrGetter<InertOthersTarget>[]

/**
 * Per-element count of active `useInertOthers` activations that added `inert`.
 * Elements that already carried `inert` before any activation are absent from
 * this map so cleanup never removes consumer-owned `inert` attributes.
 */
const inertCounts = new WeakMap<Element, number>()

interface InertActivation {
  readonly id: symbol
  /** Activations of the overlays this one is nested in, across portals. */
  readonly ancestorIds: readonly symbol[]
  kept: readonly HTMLElement[]
  /** Elements to make inert unless an activation above keeps something in them. */
  targets: Set<Element>
  /** The targets this activation makes inert now. */
  readonly acquired: Set<Element>
}

/**
 * Active modals, topmost last, in the order `trappedStack` in
 * `use-focus-scope.ts` keeps focus traps. Only the top one may take focus, so
 * it must never be inert. An activation keeps its place until it ends, also
 * when its elements move in the DOM.
 */
const activations: InertActivation[] = []

const inertAncestorsKey: InjectionKey<readonly symbol[]> = Symbol(
  'ghost-inert-others-ancestors',
)

function acquireInert(activation: InertActivation, target: Element): void {
  const count = inertCounts.get(target) ?? 0
  // Never adopt or later remove an `inert` attribute that was already on
  // the element before the first `useInertOthers` activation.
  if (count === 0 && target.hasAttribute('inert')) {
    activation.targets.delete(target)
    return
  }
  target.setAttribute('inert', '')
  inertCounts.set(target, count + 1)
  activation.acquired.add(target)
}

function releaseInert(activation: InertActivation, target: Element): void {
  activation.acquired.delete(target)
  const count = inertCounts.get(target) ?? 0
  if (count <= 1) {
    inertCounts.delete(target)
    target.removeAttribute('inert')
  } else {
    inertCounts.set(target, count - 1)
  }
}

/**
 * Applies every activation, topmost first.
 *
 * Modals that open in one update are all in the DOM before any of them
 * activates, so each would find the others and make them inert, and nothing on
 * the page could be used. The one below gives way instead, until the one above
 * it ends.
 */
function updateInert(): void {
  const keptAbove: HTMLElement[] = []
  for (const activation of [...activations].reverse()) {
    const { targets, acquired } = activation
    const isKeptAbove = (target: Element): boolean =>
      keptAbove.some((element) => target.contains(element))
    for (const target of [...acquired]) {
      if (!targets.has(target) || isKeptAbove(target)) {
        releaseInert(activation, target)
      }
    }
    for (const target of [...targets]) {
      if (!acquired.has(target) && !isKeptAbove(target)) {
        acquireInert(activation, target)
      }
    }
    keptAbove.push(...activation.kept)
  }
}

/** Vue activates a nested modal before the one around it, which goes below. */
function addActivation(activation: InertActivation): void {
  const nested = activations.findIndex((other) =>
    other.ancestorIds.includes(activation.id),
  )
  activations.splice(nested >= 0 ? nested : activations.length, 0, activation)
}

function removeActivation(activation: InertActivation): void {
  activations.splice(activations.indexOf(activation), 1)
  for (const target of [...activation.acquired]) {
    releaseInert(activation, target)
  }
  updateInert()
}

function isElementArray(
  value: InertOthersTarget | readonly MaybeRefOrGetter<InertOthersTarget>[],
): value is readonly MaybeRefOrGetter<InertOthersTarget>[] {
  return Array.isArray(value)
}

function resolveElements(elements: InertOthersElements): HTMLElement[] {
  const outer = toValue(elements)
  if (!outer) {
    return []
  }
  if (isElementArray(outer)) {
    const resolved: HTMLElement[] = []
    for (const item of outer) {
      const element = toValue(item)
      if (element) {
        resolved.push(element)
      }
    }
    return resolved
  }
  return [outer]
}

/** Points `activation` at `kept` where those elements are in the DOM now. */
function applyInertOthers(
  activation: InertActivation,
  kept: readonly HTMLElement[],
): void {
  const body = document.body as HTMLBodyElement | null
  if (!body) {
    return
  }

  // Only walk elements currently inside `document.body` so the walk always
  // terminates at `body` without touching `<html>` or `<head>`.
  const validKept = kept.filter(
    (element) => element !== body && body.contains(element),
  )

  // Kept elements and every ancestor up to `body` must stay interactive.
  const keepSet = new Set<Element>()
  for (const element of validKept) {
    let current: HTMLElement | null = element
    while (current && current !== body) {
      keepSet.add(current)
      current = current.parentElement
    }
  }

  // Deduplicate siblings across multiple kept elements so one activation
  // increments each sibling's ref count at most once.
  const targets = new Set<Element>()
  for (const element of validKept) {
    let current: HTMLElement = element
    while (current !== body) {
      const parent: HTMLElement | null = current.parentElement
      if (!parent) {
        break
      }
      for (const sibling of Array.from(parent.children)) {
        if (keepSet.has(sibling)) {
          continue
        }
        if (sibling.hasAttribute('data-ghost-live')) {
          continue
        }
        targets.add(sibling)
      }
      current = parent
    }
  }

  activation.kept = validKept
  activation.targets = targets
  updateInert()
}

/** Options accepted by {@link useInertOthers}. */
export interface UseInertOthersOptions {
  /** Reactive source(s) whose post-flush changes re-check kept element DOM placement. */
  watch?: WatchSource<unknown> | readonly WatchSource<unknown>[]
}

function getAncestorChains(kept: readonly HTMLElement[]): Element[][] {
  const body = document.body as HTMLBodyElement | null
  if (!body) {
    return kept.map(() => [])
  }
  return kept.map((element) => {
    const chain: Element[] = []
    if (element !== body && body.contains(element)) {
      let current: HTMLElement | null = element.parentElement
      while (current && current !== body) {
        chain.push(current)
        current = current.parentElement
      }
      chain.push(body)
    }
    return chain
  })
}

function sameAncestorChains(
  a: readonly (readonly Element[])[],
  b: readonly (readonly Element[])[],
): boolean {
  if (a.length !== b.length) {
    return false
  }
  for (let i = 0; i < a.length; i += 1) {
    const chainA = a[i]
    const chainB = b[i]
    if (!chainA || chainA.length !== chainB?.length) {
      return false
    }
    for (let j = 0; j < chainA.length; j += 1) {
      if (chainA[j] !== chainB[j]) {
        return false
      }
    }
  }
  return true
}

/**
 * Walks from each kept element up to `document.body` and marks every sibling
 * that does not contain a kept element as `inert` while `enabled` is `true`.
 *
 * Skips `[data-ghost-live]` elements, leaves pre-existing `inert` attributes
 * untouched, ref-counts per element across nested activations, never marks a
 * modal above it that opened in the same update, ignores DOM
 * nodes added after activation, refreshes if a kept element moves in the DOM,
 * and defers all DOM access until `onMounted`.
 */
export function useInertOthers(
  elements: InertOthersElements,
  enabled: MaybeRefOrGetter<boolean> = true,
  options?: UseInertOthersOptions,
): void {
  const id = Symbol('ghost-inert-others')
  const instance = getCurrentInstance()
  const ancestorIds = instance ? inject(inertAncestorsKey, []) : []
  if (instance) {
    provide(inertAncestorsKey, [...ancestorIds, id])
  }

  let stopWatch: (() => void) | undefined
  let stopRefreshWatch: (() => void) | undefined

  onMounted(() => {
    const isEnabled = computed(() => toValue(enabled))
    // Preserve array identity when the resolved element list did not change so
    // unrelated reactive reads cannot re-run activation and touch newly added nodes.
    const resolvedElements = computed<HTMLElement[]>((previous) => {
      const next = resolveElements(elements)
      if (
        previous?.length === next.length &&
        previous.every((item, index) => item === next[index])
      ) {
        return previous
      }
      return next
    })

    let activeRefresh: (() => void) | undefined

    stopWatch = watch(
      [isEnabled, resolvedElements],
      ([active, kept], _previous, onCleanup) => {
        if (!active || kept.length === 0) {
          activeRefresh = undefined
          return
        }

        let lastChains = getAncestorChains(kept)
        const activation: InertActivation = {
          id,
          ancestorIds,
          kept: [],
          targets: new Set(),
          acquired: new Set(),
        }
        addActivation(activation)
        applyInertOthers(activation, kept)

        const refresh = (): void => {
          const nextChains = getAncestorChains(kept)
          if (sameAncestorChains(lastChains, nextChains)) {
            return
          }
          lastChains = nextChains
          applyInertOthers(activation, kept)
        }
        activeRefresh = refresh

        let observer: MutationObserver | undefined
        if (typeof MutationObserver !== 'undefined') {
          observer = new MutationObserver(refresh)
          observer.observe(document.body, { childList: true, subtree: true })
        }

        onCleanup(() => {
          if (activeRefresh === refresh) {
            activeRefresh = undefined
          }
          observer?.disconnect()
          removeActivation(activation)
        })
      },
      { immediate: true },
    )

    if (options?.watch) {
      stopRefreshWatch = watch(
        options.watch,
        () => {
          activeRefresh?.()
        },
        { flush: 'post' },
      )
    }
  })

  onUnmounted(() => {
    stopRefreshWatch?.()
    stopWatch?.()
  })
}
