import { shallowReactive, toRaw, watch, type Ref } from 'vue'

/** Unselected labels kept after their options leave the list. */
const RECENT_LABEL_LIMIT = 100

/**
 * Labels of options that left the list, by value, for Select and Combobox.
 *
 * A remote search replaces every option per query, so without a limit each
 * label ever shown would stay in memory. Labels in use (selected, or restored
 * by a form reset) always stay. Of the rest, only the most recent stay: an app
 * can still go back to a value the user just replaced and show its name.
 *
 * The caller adds a label when an option unregisters and deletes it when the
 * option returns. Trimming waits for the end of the update, because a new
 * selection and the removal of its option often arrive together.
 */
export function useRemovedOptionLabels(
  registryVersion: Ref<number>,
  valuesInUse: () => readonly string[],
): Map<string, string> {
  const labels = shallowReactive(new Map<string, string>())
  watch(
    [registryVersion, valuesInUse],
    ([, inUse]) => {
      const raw = toRaw(labels)
      // Map order is age. Labels in use move to the recent end, so trimming
      // from the front cannot reach them, and a deselected one starts recent.
      let excess = raw.size - RECENT_LABEL_LIMIT
      for (const value of new Set(inUse)) {
        const label = raw.get(value)
        if (label !== undefined) {
          raw.delete(value)
          raw.set(value, label)
          excess -= 1
        }
      }
      for (const value of raw.keys()) {
        if (excess <= 0) {
          return
        }
        excess -= 1
        labels.delete(value)
      }
    },
    { flush: 'post' },
  )
  return labels
}
