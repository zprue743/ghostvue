import type { Component, IntrinsicElementAttributes } from 'vue'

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
 * `pnpm manifests` swaps in a stub of this type with the same type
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

/** Prop type of a component used as an `as` target, or `never` when unknown. */
type GhostAsTargetProps<Target> =
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- any constructor arity
  Target extends abstract new (...args: any) => { $props: infer Props }
    ? Props
    : // Functional components and generic SFCs, which vue-tsc types as functions.
      // eslint-disable-next-line @typescript-eslint/no-explicit-any -- any context arity
      Target extends (props: infer Props, ...args: any) => unknown
      ? Props
      : never

/**
 * `Omit` for the props of a component target. A generic SFC (most GhostVue
 * parts) has an index signature in its props when `strictTemplates` is off.
 * `Omit` would collapse such props to that signature and lose every named one,
 * required props included, so this keeps the named props and drops the
 * signature.
 */
type GhostNamedProps<Props, Omitted extends PropertyKey = never> = {
  [
    Key in keyof Props as string extends Key
      ? never
      : number extends Key
        ? never
        : Key extends Omitted
          ? never
          : Key
  ]: Props[Key]
}

/**
 * Attributes a polymorphic component admits for the `as` target `Target`,
 * where `Declared` lists the component's own prop names (they always win).
 *
 * - An element tag admits that element's attributes, as
 *   {@link GhostHostAttributes} does for a fixed tag.
 * - A component admits the component's props, required ones included, so
 *   `:as="RouterLink"` checks `to`. Attributes of `DefaultTag` that the target
 *   does not declare are admitted as well, because the target usually renders
 *   that element and receives them as fallthrough attributes (`aria-label`,
 *   `@click`).
 * - Anything else (a custom element name, a component typed only as
 *   `Component`) admits the attributes of `DefaultTag`.
 *
 * `Intercepted` lists attributes the component consumes instead of passing
 * them to a component target (`GhostLink` keeps `href` for native anchors
 * only). For a component target they are typed `?: never`, so the type does
 * not promise the target a value it never receives, even when the target
 * declares that prop.
 *
 * The tuple checks keep the type non-distributive, so a union target such as
 * the unresolved constraint is not split into a union of attribute types.
 *
 * Use it with a type parameter on the SFC (`generic="T extends ..."`) behind
 * `@vue-ignore`; see `docs/standards/typescript.md#polymorphic-as`.
 */
export type GhostAsAttributes<
  Target,
  DefaultTag extends keyof IntrinsicElementAttributes,
  Declared extends PropertyKey = never,
  Intercepted extends PropertyKey = never,
> =
  // Always true for a concrete target. While `Target` is still a type
  // parameter (inside the generic SFC), TypeScript takes the union of both
  // branches as the constraint, and the `object` branch leaves it with no
  // known keys. Without it, the constraint contributes an index signature
  // and every attribute of every tag, so the SFC's own props stop resolving
  // (TS4111/TS2590).
  [Target] extends [unknown]
    ? [Target] extends [keyof IntrinsicElementAttributes]
      ? GhostHostAttributes<Target, Declared>
      : // No specific target: `as` omitted (the type parameter falls back to
        // its whole constraint), or a value typed only as `Component`.
        [Component] extends [Target]
        ? GhostHostAttributes<DefaultTag, Declared>
        : [GhostAsTargetProps<Target>] extends [never]
          ? GhostHostAttributes<DefaultTag, Declared>
          : GhostNamedProps<
              GhostAsTargetProps<Target>,
              Declared | Intercepted
            > &
              GhostHostAttributes<
                DefaultTag,
                | Declared
                | Intercepted
                | keyof GhostNamedProps<GhostAsTargetProps<Target>>
              > &
              Partial<Record<Exclude<Intercepted, Declared>, never>>
    : object
