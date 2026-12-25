import {
  computed,
  hasInjectionContext,
  inject,
  provide,
  toValue,
  useAttrs,
  type App,
  type ComputedRef,
  type InjectionKey,
  type MaybeRefOrGetter,
  type Ref,
} from 'vue'

import type { GhostLinkElement } from './ghost-link'
import type { GhostPortalTarget } from './ghost-portal'

/**
 * Turns the `href` of a {@link GhostLink} into the application's router link: the
 * component to render as `as`, and its props. `undefined` keeps the plain
 * anchor. Called during render, so it must be fast and change no state.
 *
 * GhostVue passes every plain same-tab `href`, including addresses of other
 * sites. The application decides which ones its router owns.
 */
export type GhostLinkResolver = (
  href: string,
) => { as: GhostLinkElement; [prop: string]: unknown } | undefined

/**
 * Defaults a {@link GhostConfigProvider} states for the components below it. A
 * component reads a field only when its own prop is not set, and `undefined`
 * means "not set" here too.
 */
export interface GhostConfigOptions {
  /** BCP 47 tag for formatting and parsing dates and numbers. */
  locale?: string | undefined
  /**
   * Writing direction where computed CSS direction is not available: the server
   * render, the first client render, and a surface that teleports out of its
   * place. It does not replace `dir` on the application's own element.
   */
  dir?: 'ltr' | 'rtl' | undefined
  /**
   * Where overlays teleport: a CSS selector, an element, or `null` to render
   * them inline.
   */
  portalTo?: GhostPortalTarget | undefined
  /**
   * Renders plain `GhostLink`s through the application's router. A link with its
   * own `as` keeps it.
   */
  resolveLink?: GhostLinkResolver | undefined
}

/** Props for the {@link GhostConfigProvider} component. */
export type GhostConfigProviderProps = GhostConfigOptions

type ResolvedConfig = Readonly<Ref<Readonly<GhostConfigOptions>>>

const configKey: InjectionKey<ResolvedConfig> = Symbol('ghostConfig')

const noConfig: Readonly<GhostConfigOptions> = {}

function mergeConfig(
  outer: Readonly<GhostConfigOptions>,
  own: Readonly<GhostConfigOptions>,
): GhostConfigOptions {
  return {
    locale: own.locale ?? outer.locale,
    dir: own.dir ?? outer.dir,
    // `null` is a value here: it renders overlays inline.
    portalTo: own.portalTo === undefined ? outer.portalTo : own.portalTo,
    resolveLink: own.resolveLink ?? outer.resolveLink,
  }
}

/**
 * States {@link GhostConfigOptions} for every component below the caller, or for
 * a whole application when `app` is passed. A field left `undefined` keeps the
 * value of the next provider out. Pass a ref or a getter to change it later.
 *
 * @param options - Defaults for the components below.
 * @param app - Application to provide them for, outside a component's `setup`.
 */
export function provideGhostConfig(
  options: MaybeRefOrGetter<GhostConfigOptions>,
  app?: App,
): void {
  if (app) {
    app.provide(
      configKey,
      computed(() => mergeConfig(noConfig, toValue(options))),
    )
    return
  }
  const outer = inject(configKey, undefined)
  provide(
    configKey,
    computed(() => mergeConfig(outer?.value ?? noConfig, toValue(options))),
  )
}

/**
 * Options of the providers around the calling component, already merged. Holds
 * an empty object without a provider.
 */
export function useGhostConfig(): Readonly<Ref<Readonly<GhostConfigOptions>>> {
  return inject(configKey, () => computed(() => noConfig), true)
}

/**
 * One field for a component that adopts it: its own prop, then the nearest
 * provider that sets the field. `undefined` means neither did, and the caller
 * applies its built-in default. Internal.
 *
 * A computed per field, so a change to another field re-renders nothing. The
 * guard is for composables that a test or an effect scope runs without an app.
 */
export function useConfigField<K extends keyof GhostConfigOptions>(
  key: K,
  own?: () => GhostConfigOptions[K],
): ComputedRef<GhostConfigOptions[K]> {
  const config = hasInjectionContext()
    ? inject(configKey, undefined)
    : undefined
  return computed(() => {
    const value = own?.()
    return value === undefined ? config?.value[key] : value
  })
}

/** `locale` for a component whose built-in default is `en-US`. Internal. */
export function useConfigLocale(props: {
  readonly locale?: string | undefined
}): ComputedRef<string> {
  const locale = useConfigField('locale', () => props.locale)
  return computed(() => locale.value ?? 'en-US')
}

/**
 * The `dir` attribute of a surface that teleports out of its place, where it
 * would otherwise take the direction of `<body>`. Empty when the surface stays
 * inline, no provider sets `dir`, or the consumer passes the attribute. Read it
 * during render. Internal.
 */
export function usePortalDirection(props: {
  readonly portal: boolean
  readonly portalTo?: GhostPortalTarget | undefined
}): () => { dir?: 'ltr' | 'rtl' } {
  const attrs = useAttrs()
  const dir = useConfigField('dir')
  const target = useConfigField('portalTo', () => props.portalTo)
  return () =>
    dir.value !== undefined &&
    attrs['dir'] === undefined &&
    props.portal &&
    target.value !== null
      ? { dir: dir.value }
      : {}
}
