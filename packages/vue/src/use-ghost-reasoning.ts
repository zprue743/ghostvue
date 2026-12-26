import { toValue } from 'vue'

import type {
  UseGhostReasoningOptions,
  UseGhostReasoningReturn,
} from './ghost-reasoning'
import { useAutoDisclosure } from './use-auto-disclosure'
import { useGhostId } from './use-ghost-id'

/**
 * Open state for progress summaries: open while they stream in, closed when
 * the work is complete, and left alone once the reader has toggled it. The
 * rules R1 to R5 are in the
 * [specification](https://ghostvue.dev/specs/reasoning#open-policy).
 */
export function useGhostReasoning(
  options: UseGhostReasoningOptions = {},
): UseGhostReasoningReturn {
  const status = () => toValue(options.status) ?? 'complete'

  const { isOpen, chosen, toggle, request, focusInside } = useAutoDisclosure({
    open: options.open,
    initialOpen: () => toValue(options.defaultOpen) ?? status() === 'streaming',
    onOpenChange: options.onOpenChange,
    contentElement: options.contentElement,
    signal: status,
    onSignal(next) {
      if (chosen.value) return
      if (next === 'streaming') {
        request(true)
      } else if (
        (toValue(options.collapseOnComplete) ?? true) &&
        !focusInside()
      ) {
        request(false)
      }
    },
  })

  return {
    isOpen,
    toggle,
    triggerId: useGhostId('ghost-reasoning-trigger'),
    contentId: useGhostId('ghost-reasoning-content'),
  }
}
