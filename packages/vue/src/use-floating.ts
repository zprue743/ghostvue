import {
  autoUpdate,
  computePosition,
  detectOverflow,
  flip,
  offset,
  shift,
  type FlipOptions,
  type Middleware,
  type OffsetOptions,
  type Placement,
  type ReferenceElement,
  type ShiftOptions,
  type Strategy,
} from '@floating-ui/dom'
import {
  computed,
  onBeforeUnmount,
  onMounted,
  onUnmounted,
  shallowRef,
  toValue,
  watch,
  type ComputedRef,
  type MaybeRefOrGetter,
  type Ref,
} from 'vue'

import { POPUP_EDGE } from './popup-position'

/** Configuration for {@link useFloating}. */
export interface UseFloatingOptions {
  /** Preferred placement relative to the anchor. Default `'bottom'`. */
  placement?: MaybeRefOrGetter<Placement | undefined>
  /** Distance or axis offsets between anchor and floating elements. */
  offset?: MaybeRefOrGetter<OffsetOptions | boolean | undefined>
  /** Flip to an opposite placement when overflowing. Default `true`. */
  flip?: MaybeRefOrGetter<boolean | FlipOptions | undefined>
  /** Shift along the cross axis to stay within view. Default `true`. */
  shift?: MaybeRefOrGetter<boolean | ShiftOptions | undefined>
  /** CSS positioning strategy. Default `'absolute'`. */
  strategy?: MaybeRefOrGetter<Strategy | undefined>
}

/** Reactive positioning state returned by {@link useFloating}. */
export interface UseFloatingReturn {
  /** Computed horizontal coordinate in pixels. */
  x: Readonly<Ref<number>>
  /** Computed vertical coordinate in pixels. */
  y: Readonly<Ref<number>>
  /** Resolved placement after collision middleware such as flip. */
  placement: Readonly<Ref<Placement>>
  /** Active CSS positioning strategy (`'absolute'` or `'fixed'`). */
  strategy: ComputedRef<Strategy>
  /** True after the first `computePosition` resolves; resets on close or target change. */
  isPositioned: Readonly<Ref<boolean>>
  /** Recompute the position on demand when mounted. */
  update: () => Promise<void>
}

/** Options of a popup that a component draws. */
export interface PopupFloatingOptions extends Omit<
  UseFloatingOptions,
  'shift'
> {
  /** `'both'` also moves the popup over its anchor. It has the gap of `true`. */
  shift?: MaybeRefOrGetter<boolean | 'both' | ShiftOptions | undefined>
}

/**
 * Flips a popup that would come closer to the edge than the gap on its own side.
 * At the other two edges `shift` makes the gap. Counted here as well, it would
 * turn `bottom-start` into `bottom-end` for a trigger that touches the edge.
 */
function flipFromEdge(): Middleware {
  return flip(({ placement }) => ({
    padding: /^[tb]/.test(placement)
      ? { top: POPUP_EDGE, bottom: POPUP_EDGE }
      : { left: POPUP_EDGE, right: POPUP_EDGE },
  }))
}

/**
 * Shifts a popup to the gap. One that is too large for it at both ends gets half
 * of the free room at each: with the full gap, `shift` would push its end out.
 */
function shiftFromEdge(crossAxis: boolean): Middleware {
  return {
    name: 'shift',
    async fn(state) {
      const { bottom, left, right, top } = await detectOverflow(state)
      // Overflow is negative where there is room.
      const gap = (start: number, end: number) =>
        Math.max(0, Math.min(POPUP_EDGE, (start + end) / -2))
      const x = gap(left, right)
      const y = gap(top, bottom)
      return shift({
        crossAxis,
        padding: { bottom: y, left: x, right: x, top: y },
      }).fn(state)
    },
  }
}

function buildMiddleware(
  offsetOption: OffsetOptions | boolean | undefined,
  flipOption: boolean | FlipOptions | undefined,
  shiftOption: boolean | 'both' | ShiftOptions | undefined,
  isPopup: boolean,
): Middleware[] {
  const middleware: Middleware[] = []

  // Offset runs before flip and shift so collision checks account for the gap.
  if (offsetOption !== undefined && offsetOption !== false) {
    middleware.push(offset(offsetOption === true ? undefined : offsetOption))
  }

  if (typeof flipOption === 'object') {
    middleware.push(flip(flipOption))
  } else if (flipOption !== false) {
    middleware.push(isPopup ? flipFromEdge() : flip())
  }

  if (typeof shiftOption === 'object') {
    middleware.push(shift(shiftOption))
  } else if (shiftOption !== false) {
    middleware.push(isPopup ? shiftFromEdge(shiftOption === 'both') : shift())
  }

  return middleware
}

/**
 * Reactive floating positioning powered by `@floating-ui/dom`.
 *
 * Computes coordinates and tracks scroll/resize via `autoUpdate` only after
 * mount so SSR setup stays pure. Writes `data-placement` onto `floating` and
 * cleans up `autoUpdate` on unmount or target change.
 */
export function useFloating(
  anchor: MaybeRefOrGetter<ReferenceElement | null | undefined>,
  floating: MaybeRefOrGetter<HTMLElement | null | undefined>,
  options?: UseFloatingOptions,
): UseFloatingReturn {
  return usePosition(anchor, floating, options, false)
}

export interface AdditionalFloatingMiddleware {
  /** Called before each measurement of `floating`. */
  create(isCurrent: () => boolean, floating: HTMLElement): Middleware
  /**
   * Called when `element` closes or moves to another anchor, and also, with
   * `isDone` false, before it is measured with new options.
   */
  cleanup(element: HTMLElement, isDone: boolean): void
}

/**
 * Internal: positions a popup that a component draws. Unlike `useFloating`,
 * `true` for `flip` and `shift` keeps it `POPUP_EDGE` away from the edge
 * (docs/standards/public-api.md#convention-popup-edge). `additional` is the
 * component's own collision middleware.
 */
export function usePopupFloating(
  anchor: MaybeRefOrGetter<ReferenceElement | null | undefined>,
  floating: MaybeRefOrGetter<HTMLElement | null | undefined>,
  options: PopupFloatingOptions,
  additional?: AdditionalFloatingMiddleware,
): UseFloatingReturn {
  return usePosition(anchor, floating, options, true, additional)
}

function usePosition(
  anchor: MaybeRefOrGetter<ReferenceElement | null | undefined>,
  floating: MaybeRefOrGetter<HTMLElement | null | undefined>,
  options: PopupFloatingOptions | undefined,
  isPopup: boolean,
  additional?: AdditionalFloatingMiddleware,
): UseFloatingReturn {
  const internalX = shallowRef(0)
  const internalY = shallowRef(0)
  const internalPlacement = shallowRef<Placement>(
    toValue(options?.placement) ?? 'bottom',
  )
  const internalPositioned = shallowRef(false)
  const strategy = computed<Strategy>(
    () => toValue(options?.strategy) ?? 'absolute',
  )

  let latestCallId = 0
  let currentUpdate: (() => Promise<void>) | undefined
  let stopWatch: (() => void) | undefined
  let isUnmounting = false

  onMounted(() => {
    stopWatch = watch(
      () =>
        [
          toValue(anchor),
          toValue(floating),
          toValue(options?.placement),
          toValue(options?.strategy),
          toValue(options?.offset),
          toValue(options?.flip),
          toValue(options?.shift),
        ] as const,
      (
        [
          anchorEl,
          floatingEl,
          placementOption,
          strategyOption,
          offsetOption,
          flipOption,
          shiftOption,
        ],
        _previous,
        onCleanup,
      ) => {
        if (!anchorEl || !floatingEl) {
          internalPlacement.value = placementOption ?? 'bottom'
          internalPositioned.value = false
          return
        }

        let cancelled = false
        const runUpdate = async (): Promise<void> => {
          const callId = ++latestCallId
          const middleware = buildMiddleware(
            offsetOption,
            flipOption,
            shiftOption,
            isPopup,
          )
          if (additional) {
            middleware.push(
              additional.create(
                () => !cancelled && callId === latestCallId,
                floatingEl,
              ),
            )
          }
          const result = await computePosition(anchorEl, floatingEl, {
            placement: placementOption ?? 'bottom',
            strategy: strategyOption ?? 'absolute',
            middleware,
          })
          // Ignore stale async resolutions after unmount or target/option changes.
          if (cancelled || callId !== latestCallId) {
            return
          }
          internalX.value = result.x
          internalY.value = result.y
          internalPlacement.value = result.placement
          floatingEl.setAttribute('data-placement', result.placement)
          internalPositioned.value = true
        }

        currentUpdate = runUpdate
        const stopAutoUpdate = autoUpdate(anchorEl, floatingEl, () => {
          void runUpdate()
        })

        onCleanup(() => {
          cancelled = true
          if (currentUpdate === runUpdate) {
            currentUpdate = undefined
          }
          stopAutoUpdate()
          floatingEl.removeAttribute('data-placement')
          // Reset readiness on close or target swap so reopened/retarged
          // layers hide until new coordinates resolve, without flickering on
          // option-only updates for the same active targets.
          const isDone =
            isUnmounting ||
            toValue(anchor) !== anchorEl ||
            toValue(floating) !== floatingEl
          additional?.cleanup(floatingEl, isDone)
          if (isDone) internalPositioned.value = false
        })
      },
      { immediate: true },
    )
  })

  // Before Vue stops the watcher above, which runs its cleanup.
  onBeforeUnmount(() => {
    isUnmounting = true
  })

  onUnmounted(() => {
    stopWatch?.()
    internalPositioned.value = false
  })

  return {
    x: computed(() => internalX.value),
    y: computed(() => internalY.value),
    placement: computed(() => internalPlacement.value),
    strategy,
    isPositioned: computed(() => internalPositioned.value),
    update: () => (currentUpdate ? currentUpdate() : Promise.resolve()),
  }
}
