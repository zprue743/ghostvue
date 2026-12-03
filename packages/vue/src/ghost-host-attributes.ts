import type { IntrinsicElementAttributes } from 'vue'

/**
 * Extra attributes every GhostVue component accepts in its public prop type,
 * empty by default. Augment it to admit attributes that your app or a theme
 * package puts on components, such as test ids:
 *
 * ```ts
 * declare module '@ghostvue/vue' {
 *   interface GhostCustomAttributes {
 *     dataTestid?: string
 *   }
 * }
 * ```
 *
 * Keys use the camelized form, because that is how Vue's template type checker
 * (`strictTemplates`) matches a hyphenated attribute such as `data-testid`
 * against a component's props. `@ghostvue/themes` adds its `data-gradient` and
 * `data-material` utilities here. An index signature such as
 * `` [key: `data${string}`]: unknown `` is deliberately not used: it would stop
 * interface-typed props objects (for example a `GhostTagsInputProps` value
 * passed to `h()` or `mount()`) from being assignable to the component.
 */
// eslint-disable-next-line @typescript-eslint/no-empty-object-type -- augmentation target
export interface GhostCustomAttributes {}

type UnionToIntersection<U> = (
  U extends unknown ? (arg: U) => void : never
) extends (arg: infer I) => void
  ? I
  : never

/**
 * Native attributes and listeners a component forwards to its host element,
 * plus {@link GhostCustomAttributes}.
 *
 * Headless components intersect this with their declared props behind a
 * `@vue-ignore` comment in `defineProps`, so the attributes are part of the
 * public prop type (and `strictTemplates` accepts them) while Vue still treats
 * them as fallthrough attributes at runtime. They are never read from `props`.
 *
 * - `Tag` is the element that receives the attributes: the default `as` target
 *   for polymorphic components. A union of tags admits the attributes of each,
 *   for components that split attributes across two elements.
 * - `Omitted` removes native listeners whose name collides with an event the
 *   component emits with a different payload, so the emitted type wins.
 *
 * `pnpm manifests` swaps in a cheaper stub of this type with the same type
 * parameters (`HOST_ATTRIBUTES_STUB` in `scripts/lib/component-manifests.js`),
 * so keep the two in step.
 */
export type GhostHostAttributes<
  Tag extends keyof IntrinsicElementAttributes,
  Omitted extends PropertyKey = never,
> = ([Omitted] extends [never]
  ? UnionToIntersection<IntrinsicElementAttributes[Tag]>
  : Omit<UnionToIntersection<IntrinsicElementAttributes[Tag]>, Omitted>) &
  GhostCustomAttributes
