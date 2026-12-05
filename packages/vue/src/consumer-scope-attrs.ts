import { getCurrentInstance, type ComponentInternalInstance } from 'vue'

/**
 * Attribute record that carries the `<style scoped>` ids Vue would give this
 * component's root element, keyed by id with an empty value.
 *
 * Content parts, overlays, and the toast viewport render `GhostPortal` as
 * their root, so Vue applies the consumer's scope attribute to nothing: a
 * Teleport has no element, and that stays true with `:portal="false"`. A
 * scoped `.my-class` rule on the part would never match the element that has
 * `my-class`. Binding this record on that element puts the scope attribute
 * beside `class`, wherever the portal places it.
 *
 * Call it in `setup()` and read the getter during render. It mirrors Vue's
 * own root inheritance: the component's own scope id, then each parent's while
 * this component is that parent's single root. That chain is what lets a
 * themed `*Content` wrapper or `GhostDatePickerContent` (which render the
 * part as their root) pass their consumer's id through. `:slotted()` ids and
 * render-function parents (no scope id) contribute nothing, as in Vue.
 *
 * Internal: not exported from the package entry. `@ghostvue/themes` keeps its
 * own copy for themed wrapper roots because it may only import public API.
 */
export function useConsumerScopeAttrs(): () => Record<string, ''> {
  const instance = getCurrentInstance()
  return () => (instance ? collectScopeAttrs(instance) : {})
}

// `vnode.scopeId` and `subTree` are public VNode/instance fields, but Vue does
// not document them as API. `consumer-scope-attrs.test.ts` mounts a compiled
// scoped SFC so a Vue release that stops populating them fails there.
// They are read during render, not cached in setup: on every parent render
// Vue assigns the new `subTree` and this instance's new `vnode` before the
// child renders, so the walk sees the current tree. Nothing here touches the
// DOM, so it runs the same during SSR and keeps hydration markup identical.
function collectScopeAttrs(
  instance: ComponentInternalInstance,
): Record<string, ''> {
  const scopeAttrs: Record<string, ''> = {}
  let current = instance
  for (;;) {
    const scopeId = current.vnode.scopeId
    if (scopeId) {
      scopeAttrs[scopeId] = ''
    }
    const parent = current.parent
    if (parent?.subTree !== current.vnode) {
      return scopeAttrs
    }
    current = parent
  }
}
