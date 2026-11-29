import { toValue, type MaybeRefOrGetter } from 'vue'

/**
 * Subscribes the running reactive effect (a `computed`, watcher, or render) to
 * each source without using its value.
 *
 * Use it when an effect must re-run on a change it cannot observe directly.
 * The usual case is a registry version counter: registries keep their items in
 * collections the effect reads through `toRaw` or the DOM, so the counter is
 * the only reactive signal that an item registered, unregistered, or
 * relabelled. Calling this at the top of the effect states that dependency
 * explicitly. Outside an effect it is a plain read with no side effect.
 */
export function trackReactiveReads(
  ...sources: readonly MaybeRefOrGetter<unknown>[]
): void {
  for (const source of sources) {
    toValue(source)
  }
}
