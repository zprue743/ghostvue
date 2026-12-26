import type { VNode } from 'vue'

const cancelledEarly = new WeakSet<Event>()

function noteEarlyCancellation(event: Event): void {
  if (event.defaultPrevented) cancelledEarly.add(event)
}

/**
 * `@vue:mounted` hook of the target of a part that uses
 * {@link watchClickCancellation}. The capture listener runs before the
 * listeners of the target, so a click that is cancelled by then was cancelled
 * by the application, and a router link will not follow it.
 *
 * It is not a `@click.capture` listener: Vue skips the second of its listeners
 * on an element when the event is as old as that listener, which is always the
 * case in an application's tests that hold the clock.
 */
export function watchEarlyCancellation(vnode: VNode): void {
  ;(vnode.el as Node).addEventListener('click', noteEarlyCancellation, true)
}

/**
 * Starts watching whether the consumer cancels `event`. Call it before running
 * the consumer's listeners, and the returned function after them.
 *
 * `RouterLink` and `NuxtLink`, rendered through a part's `as`, cancel the
 * browser's navigation because they navigate themselves. Their listener runs
 * first, so `event.defaultPrevented` is already `true` for a link that was
 * followed. Only a `preventDefault()` after that is the consumer's.
 *
 * Internal helper: not exported from the package entry.
 */
export function watchClickCancellation(
  event: Event,
  as: unknown,
): () => boolean {
  const isFollowedLink =
    typeof as !== 'string' &&
    event.defaultPrevented &&
    !cancelledEarly.has(event) &&
    (event.currentTarget as Element).matches('a[href]')
  if (!isFollowedLink) {
    return () => event.defaultPrevented
  }

  let isCancelled = false
  // The event is cancelled already, so there is nothing to pass on.
  event.preventDefault = () => {
    isCancelled = true
  }
  return () => isCancelled
}
