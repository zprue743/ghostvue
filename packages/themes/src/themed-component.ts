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
