import { createVNode, resolveDynamicComponent, useAttrs, type VNode } from 'vue'

import { useConsumerScopeAttrs } from './consumer-scope-attrs'

/**
 * The wrapper node a themed component renders around its headless root. Each
 * shape is one row of the "Styling themed components from your app" table in
 * `docs/themes/default.md`, and `themed-scope-wrapper.test.ts` checks that the
 * table lists every wrapper under its shape.
 *
 * - `contents`: `span`, laid out as `display: contents` by `base.css`, for
 *   roots that sit inline or in a flex or grid parent.
 * - `table`: block `div` around a `<table>`, which may not have a `span`
 *   parent in valid HTML.
 * - `code-block`: block `div` around the root `<div>` of a code block, a diff
 *   or a tool call.
 */
export type ThemedScopeShape = 'contents' | 'table' | 'code-block'

const shapeTags: Record<ThemedScopeShape, 'span' | 'div'> = {
  contents: 'span',
  table: 'div',
  'code-block': 'div',
}

/** Extra attributes for the wrapper node itself, beside its scope class. */
interface ThemedScopeWrapperOptions {
  /** Class placed before `ghost-themed-scope` on the wrapper node. */
  readonly class?: string
  /** Data attributes the recipe reads on the wrapper node. */
  readonly [dataAttribute: `data-${string}`]: string | undefined
}

/**
 * Renders a themed wrapper root: the `.ghost-themed-scope` node that activates
 * the recipe, with `inner` as its only child.
 *
 * Every wrapper root shares two rules, kept here so a wrapper cannot skip
 * them: the component's fallthrough `attrs` go to `inner`, not to the scope
 * node, and so does the consumer's `<style scoped>` id (see
 * {@link useConsumerScopeAttrs}), so a scoped rule on `class` matches. The
 * component must still declare `inheritAttrs: false`, or Vue would also put
 * `attrs` on the scope node; `themed-scope-wrapper.test.ts` checks that.
 *
 * Call it in `setup()`, like the composables it uses, and call the returned
 * function in the render function. `innerProps` are spread after `attrs` and
 * the scope attributes, so a wrapper's own props and `ref` win over a
 * fallthrough attribute with the same name, as they did when each wrapper
 * built the node inline.
 *
 * Internal to `@ghostvue/themes`: not exported, because the wrapper structure
 * is not a consumer customization API.
 */
export function useThemedScopeWrapper(
  shape: ThemedScopeShape,
  options: ThemedScopeWrapperOptions = {},
): (
  inner: unknown,
  innerProps: Record<string, unknown>,
  children?: unknown,
) => VNode {
  const attrs = useAttrs()
  const scopeAttrs = useConsumerScopeAttrs()
  const { class: wrapperClass, ...wrapperData } = options
  // Built once: the wrapper node's own attributes never depend on props.
  // `class` comes first so the rendered attribute order matches the markup
  // the wrappers produced before this helper existed (SSR snapshots).
  const wrapperProps = {
    class: wrapperClass
      ? `${wrapperClass} ghost-themed-scope`
      : 'ghost-themed-scope',
    ...wrapperData,
  }
  const tag = shapeTags[shape]

  return (inner, innerProps, children) =>
    createVNode(tag, wrapperProps, [
      // `resolveDynamicComponent` returns a component object unchanged. It
      // types `inner` as `unknown`, so the headless SFCs and generic
      // components pass without `h`'s overloads, as `ghost-select.ts` does.
      // `children` is a slots object or undefined, which `h` would hand to
      // `createVNode` unchanged too.
      createVNode(
        resolveDynamicComponent(inner),
        { ...attrs, ...scopeAttrs(), ...innerProps },
        children,
      ),
    ])
}
