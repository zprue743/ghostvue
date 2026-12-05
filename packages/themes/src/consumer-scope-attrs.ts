import { getCurrentInstance, type ComponentInternalInstance } from 'vue'

/**
 * Attribute record that carries the `<style scoped>` ids Vue would give this
 * component's root element, keyed by id with an empty value.
 *
 * Themed wrappers render a `.ghost-themed-scope` node that activates the
 * recipe and forward `class` to the headless root inside it. Vue gives the
 * consumer's scope attribute only to that outer node, so a scoped `.my-class`
 * rule would never match the element that has `my-class`. Spreading this
 * record beside `attrs` puts the scope attribute on the same element as
 * `class`. The outer node keeps its own copy, so rules that already matched it
 * still do.
 *
 * Call it in `setup()` and read the getter during render. It mirrors Vue's own
 * root inheritance: the component's own scope id, then each parent's while this
 * component is that parent's single root. `:slotted()` ids and render-function
 * parents (no scope id) contribute nothing, as in Vue.
 *
 * Intentional duplicate of `packages/vue/src/consumer-scope-attrs.ts`, which
 * covers portaled content parts: that helper is internal to `@ghostvue/vue`,
 * and this package may import only its public API. Keep the two in step.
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
// child renders, so the walk sees the current tree.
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
