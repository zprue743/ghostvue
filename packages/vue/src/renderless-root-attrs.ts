import { onBeforeUpdate, useAttrs } from 'vue'

import { logGhostCode } from './dev-codes'

/**
 * Reports attributes passed to a compound root that renders no element.
 *
 * Such a root renders only its slot (plus, for some, hidden form or live-region
 * nodes), so Vue has nowhere to put `class`, `style` or other fallthrough
 * attributes. The caller sets `inheritAttrs: false` so Vue's generic fragment
 * warning is replaced by this one, which names where the attributes belong.
 *
 * Callers must invoke this during `setup` inside
 * `process.env.NODE_ENV !== 'production'`, like `logGhostCode`, so consumer
 * bundlers strip the call, this module and the message strings from production
 * builds.
 *
 * `report` receives the comma-separated attribute names and logs the coded
 * warning. It runs at most once per instance, so re-renders do not repeat it.
 * A change to attrs re-renders the component, so attributes added after mount
 * are caught in `onBeforeUpdate`; the setup check also covers server rendering,
 * where no update hook runs.
 */
export function watchRenderlessRootAttrs(
  report: (attributes: string) => void,
): void {
  const attrs = useAttrs()
  let warned = false
  const check = () => {
    if (warned) return
    // Not something the consumer passed: server rendering hands the id of a
    // parent's `<style scoped>` to the child root as an attribute.
    const names = Object.keys(attrs).filter(
      (name) => !name.startsWith('data-v-'),
    )
    if (names.length === 0) return
    warned = true
    report(names.join(', '))
  }
  check()
  onBeforeUpdate(check)
}

/**
 * Logs GHOST124 for a renderless root. `component` is the root's public name
 * and `parts` says where to put the attributes instead, as a phrase that fits
 * "Put class, style, and other attributes on {parts}".
 */
export function warnRenderlessRootAttrs(
  component: string,
  parts: string,
): void {
  watchRenderlessRootAttrs((attributes) => {
    logGhostCode('GHOST124', { component, attributes, parts })
  })
}
