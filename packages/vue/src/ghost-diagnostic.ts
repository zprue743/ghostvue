/** One GhostVue development warning. */
export interface GhostDiagnostic {
  /** Stable code, such as `GHOST001`. Never reused. */
  code: string
  level: 'warn' | 'error'
  /** The text with its values filled in, without the code and the link. */
  message: string
  /** The code's entry on the warnings page. */
  url: string
}

type GhostDiagnosticListener = (diagnostic: GhostDiagnostic) => void

/**
 * One entry per `onGhostDiagnostic` call, in order. An entry is an object of
 * its own, so the same function can be subscribed twice.
 */
export const ghostDiagnosticSubscriptions = new Set<{
  readonly listener: GhostDiagnosticListener
}>()

let isDelivering = false

/**
 * Calls `listener` for each GhostVue development warning from now on. Returns
 * the function that ends the subscription.
 *
 * The console still shows every warning. In production this does nothing.
 */
export function onGhostDiagnostic(
  listener: GhostDiagnosticListener,
): () => void {
  if (process.env.NODE_ENV !== 'production') {
    const subscription = { listener }
    ghostDiagnosticSubscriptions.add(subscription)
    return () => {
      ghostDiagnosticSubscriptions.delete(subscription)
    }
  }
  return () => undefined
}

/**
 * Hands a logged diagnostic to every listener. One that is logged while
 * listeners run is not delivered, so a listener that causes a warning cannot
 * call itself forever.
 */
export function deliverGhostDiagnostic(diagnostic: GhostDiagnostic): void {
  if (isDelivering) return
  isDelivering = true
  // A copy, because a listener added now only gets what follows.
  for (const subscription of [...ghostDiagnosticSubscriptions]) {
    if (!ghostDiagnosticSubscriptions.has(subscription)) continue
    try {
      subscription.listener(diagnostic)
    } catch (error) {
      // In a task of its own the error reaches the page's or the test runner's
      // handler, and the component that logged the warning goes on.
      setTimeout(() => {
        throw error
      })
    }
  }
  isDelivering = false
}
