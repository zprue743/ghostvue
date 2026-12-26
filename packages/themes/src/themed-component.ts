import type { IntrinsicElementAttributes } from 'vue'

import type { GhostAsAttributes } from '@ghostvue/vue'

/** Public prop type of a component instance type or a generic SFC function. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- matches any constructor arity
type PublicProps<C> = C extends abstract new (...args: any) => {
  $props: infer P
}
  ? P
  : // eslint-disable-next-line @typescript-eslint/no-explicit-any -- generic SFCs are typed as functions
    C extends (props: infer P, ...args: any) => unknown
    ? P
    : never

/**
 * Public type of a themed wrapper that forwards its fallthrough attributes to
 * `Inner` (usually the unstyled component it renders). The wrapper's own props
 * come first; every other prop, attribute and listener `Inner` accepts is
 * admitted too, because at runtime it lands on `Inner` through `attrs`. This is
 * what lets `strictTemplates` accept `id`, `aria-label` or `@click` on a themed
 * component.
 *
 * Only the type changes: the runtime value is the `defineComponent` result.
 * The added construct signature comes first so that Vue's template type
 * checker, which resolves the instance type through `new Component(props)`,
 * uses it; the original type stays in the intersection for `h()`,
 * `components: {}` and other places that expect a `DefineComponent`.
 */
export type GhostThemedComponent<
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- any constructor arity
  Wrapper extends abstract new (...args: any) => any,
  Inner,
> = (new (
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- mirrors DefineComponent
  ...args: any[]
) => InstanceType<Wrapper> & {
  $props: Omit<PublicProps<Inner>, keyof InstanceType<Wrapper>['$props']>
}) &
  Wrapper

/**
 * Public type of a themed wrapper around a polymorphic unstyled component that
 * types its `as` target (see `GhostAsAttributes` in `@ghostvue/vue`). The
 * wrapper's own props keep their types, `as` becomes the type parameter
 * `Target`, and the remaining attributes follow the target: an element's
 * attributes, or a component target's props plus `DefaultTag`'s attributes.
 *
 * A generic SFC is typed as a function, so `GhostThemedComponent` would see
 * only its erased signature. The generic construct signature here takes the
 * props as its parameter, which is what lets Vue's template type checker infer
 * `Target` from `:as`, as the hand-written `GhostSelect` cast does.
 * `Intercepted` is passed through to `GhostAsAttributes`: attributes the
 * unstyled component does not forward to a component target.
 */
export type GhostThemedPolymorphicComponent<
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- any constructor arity
  Wrapper extends abstract new (...args: any) => any,
  AsTarget,
  DefaultTag extends AsTarget & keyof IntrinsicElementAttributes,
  Intercepted extends PropertyKey = never,
> = (new <Target extends AsTarget = DefaultTag>(
  props: GhostThemedPolymorphicProps<Wrapper, Target, DefaultTag, Intercepted>,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- mirrors DefineComponent
  ...args: any[]
) => Omit<InstanceType<Wrapper>, '$props'> & {
  $props: GhostThemedPolymorphicProps<Wrapper, Target, DefaultTag, Intercepted>
}) &
  Wrapper

type GhostThemedPolymorphicProps<
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- any constructor arity
  Wrapper extends abstract new (...args: any) => any,
  Target,
  DefaultTag extends keyof IntrinsicElementAttributes,
  Intercepted extends PropertyKey,
> = Omit<InstanceType<Wrapper>['$props'], 'as'> & {
  // An explicit `undefined` takes the default, as in the unstyled components.
  as?: Target | undefined
} & GhostAsAttributes<
    Target,
    DefaultTag,
    'as' | keyof InstanceType<Wrapper>['$props'],
    Intercepted
  >
