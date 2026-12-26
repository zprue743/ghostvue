const cancelledEarly = new WeakSet<Event>()

/**
 * Capture listener of a part that uses {@link watchClickCancellation}. It runs
 * before the listeners of the `as` target, so a click that is cancelled by now
 * was cancelled by the application, and a router link will not follow it.
 */
export function noteEarlyCancellation(event: Event): void {
  if (event.defaultPrevented) cancelledEarly.add(event)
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
