import type * as Headless from '@ghostvue/vue'
import type * as Themed from '../src/components'

/*
 * A themed wrapper that repeats a headless prop accepts every value the
 * headless prop accepts, including an explicit `undefined`. Only an app with
 * `exactOptionalPropertyTypes` sees the difference between a missing prop and
 * an undefined one, for example `v-model` on an empty ref, so nothing else
 * reports a wrapper that forgets it.
 */

type PropsOf<Component> = Component extends abstract new (
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- matches any constructor arity
  ...args: any
) => { $props: infer Props }
  ? Props
  : // eslint-disable-next-line @typescript-eslint/no-explicit-any -- generic SFCs are typed as functions
    Component extends (props: infer Props, ...args: any) => unknown
    ? Props
    : never

type SharedNames = Extract<
  keyof typeof Headless & keyof typeof Themed,
  `Ghost${string}`
>

/** Property names without a `Record<string, unknown>` fallthrough signature. */
type NamedKeys<Props> = keyof {
  [Name in keyof Props as string extends Name ? never : Name]: true
}

/** Declared props only: listeners, ARIA and data attributes fall through. */
type SharedProps<HeadlessProps, ThemedProps> = Exclude<
  Extract<
    NamedKeys<HeadlessProps> &
      NamedKeys<ThemedProps> &
      keyof HeadlessProps &
      keyof ThemedProps,
    string
  >,
  // `size` replaces the native attribute with the theme's named sizes.
  `on${string}` | `aria-${string}` | `data${string}` | 'size'
>

type NarrowedProps<HeadlessProps, ThemedProps> = {
  [Name in SharedProps<HeadlessProps, ThemedProps>]: Pick<
    HeadlessProps,
    Name
  > extends Pick<ThemedProps, Name>
    ? never
    : Name
}[SharedProps<HeadlessProps, ThemedProps>]

type Narrowed = {
  [Name in SharedNames]: `${Name}.${NarrowedProps<
    PropsOf<(typeof Headless)[Name]>,
    PropsOf<(typeof Themed)[Name]>
  >}`
}[SharedNames]

/** If this fails, hover `Narrowed` for the component and prop names. */
export const narrowedProps: [Narrowed] extends [never] ? true : Narrowed = true
