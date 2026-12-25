import {
  computed,
  onBeforeUnmount,
  shallowRef,
  watch,
  type CSSProperties,
} from 'vue'

/** Movement that turns a press into a swipe, in CSS pixels. */
const START_DISTANCE = 8
/** Distance from the press at which a release dismisses. */
const DISMISS_DISTANCE = 48
/** A click this soon after a swipe comes from the same press. */
const CLICK_WINDOW = 500

interface ToastSwipeOptions {
  enabled: () => boolean
  host: () => HTMLElement | null
  setPaused: (paused: boolean) => void
  dismiss: () => void
}

/**
 * Horizontal swipe of one toast with touch or a pen (toast spec, "Swipe to
 * dismiss"). Listens on the window only from a press to its end, and adds
 * nothing to the root while it is off.
 */
export function useToastSwipe(options: ToastSwipeOptions) {
  /** Signed distance from the press, or `null` when nothing is swiped. */
  const offset = shallowRef<number | null>(null)
  let start: PointerEvent | undefined
  let swipedAt = -CLICK_WINDOW

  function end(): void {
    start = undefined
    window.removeEventListener('pointermove', handleMove)
    window.removeEventListener('pointerup', handleUp)
    window.removeEventListener('pointercancel', handleCancel)
    window.removeEventListener('pointerdown', handleOtherDown, true)
    if (offset.value === null) return
    offset.value = null
    options.setPaused(false)
  }

  function handleMove(event: PointerEvent): void {
    if (event.pointerId !== start?.pointerId) return
    const x = event.clientX - start.clientX
    if (offset.value === null) {
      const y = Math.abs(event.clientY - start.clientY)
      if (Math.max(Math.abs(x), y) < START_DISTANCE) return
      if (y >= Math.abs(x)) {
        end()
        return
      }
      options.setPaused(true)
      // A pen is not captured by itself, and a pressed button can be replaced.
      options.host()?.setPointerCapture(event.pointerId)
    }
    offset.value = x
  }

  function handleUp(event: PointerEvent): void {
    if (event.pointerId !== start?.pointerId) return
    const distance = offset.value
    if (distance !== null) swipedAt = event.timeStamp
    end()
    if (distance !== null && Math.abs(distance) >= DISMISS_DISTANCE) {
      options.dismiss()
    }
  }

  function handleCancel(event: PointerEvent): void {
    if (event.pointerId === start?.pointerId) end()
  }

  function handleOtherDown(event: PointerEvent): void {
    if (start && event.pointerId !== start.pointerId) {
      swipedAt = event.timeStamp
      end()
    }
  }

  function handleDown(event: PointerEvent): void {
    if (start || !event.isPrimary) return
    // The click of a new press counts, however soon it comes.
    swipedAt = -CLICK_WINDOW
    if (
      event.defaultPrevented ||
      event.pointerType === 'mouse' ||
      event.button !== 0 ||
      (event.target instanceof Element &&
        event.target.closest(
          'input, textarea, select, [contenteditable]:not([contenteditable="false"])',
        ))
    ) {
      return
    }
    start = event
    window.addEventListener('pointermove', handleMove)
    window.addEventListener('pointerup', handleUp)
    window.addEventListener('pointercancel', handleCancel)
    window.addEventListener('pointerdown', handleOtherDown, true)
  }

  /** Browsers can still report a short swipe as a click on what was pressed. */
  function handleClick(event: MouseEvent): void {
    // A click from the keyboard has no detail and no press behind it.
    if (event.detail > 0 && event.timeStamp - swipedAt < CLICK_WINDOW) {
      event.preventDefault()
      event.stopPropagation()
    }
  }

  watch(options.enabled, (enabled) => {
    if (!enabled) end()
  })
  onBeforeUnmount(end)

  return computed(() => {
    if (!options.enabled()) return {}
    const style: CSSProperties = { touchAction: 'pan-y pinch-zoom' }
    if (offset.value !== null) {
      style['--ghost-toast-swipe-x'] = `${String(offset.value)}px`
    }
    return {
      style,
      'data-swiping': offset.value === null ? undefined : '',
      onPointerdown: handleDown,
      onClickCapture: handleClick,
    }
  })
}
