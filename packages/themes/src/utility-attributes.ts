import type { ThemeName } from './flagship-themes'

/**
 * Built-in values of the `data-gradient` utility attribute (`recipes.css`).
 * Any other string is accepted for gradients a theme adds.
 */
export type GhostGradientUtility = 'accent' | 'aurora' | 'border'

/**
 * Built-in values of the `data-material` utility attribute (`recipes.css`).
 * Any other string is accepted for materials a theme adds.
 */
export type GhostMaterialUtility = 'glass' | 'grain' | 'solid'

// `(string & {})` keeps editor completion for the built-in values while
// accepting theme-defined ones.
type OpenString = string & Record<never, never>

type ElevationLevel = 0 | 1 | 2 | 3 | 4 | 5

/**
 * The attributes the theme stylesheets match, keyed as they are written.
 * `data-gradient`, `data-material` and `data-ghost-theme` stay open because an
 * app can add gradients, materials and palettes. The other sets are closed:
 * the stylesheets match only these values, so any other value is an error.
 */
interface ThemeUtilityAttributes {
  'data-elevation'?: ElevationLevel | `${ElevationLevel}`
  'data-ghost-density'?: 'compact' | 'comfortable' | 'spacious'
  'data-ghost-mode'?: 'light' | 'dark'
  'data-ghost-theme'?: ThemeName | OpenString
  'data-gradient'?: GhostGradientUtility | OpenString
  /**
   * A space-separated list, so it cannot be closed: `spotlight` can stand next
   * to an effect of the app, and `useGhostInteractiveSurface` returns a string.
   */
  'data-interactive'?: 'spotlight' | OpenString
  'data-material'?: GhostMaterialUtility | OpenString
  'data-motion'?:
    | 'standard'
    | 'decelerate'
    | 'accelerate'
    | 'spring-gentle'
    | 'spring-snappy'
    | 'spring-bouncy'
    | 'enter'
}

/** A bound attribute may be `undefined`, which leaves it out. */
type HostUtilityAttributes = {
  [Name in keyof ThemeUtilityAttributes]:
    ThemeUtilityAttributes[Name] | undefined
}

type CamelCase<Name extends string> = Name extends `${infer Head}-${infer Tail}`
  ? `${Head}${Capitalize<CamelCase<Tail>>}`
  : Name

type CamelizedUtilityAttributes = {
  [
    Name in keyof HostUtilityAttributes as CamelCase<Name>
  ]: HostUtilityAttributes[Name]
}

// Typing GhostVue's utility attributes lets them pass Vue's `strictTemplates`
// check: on plain elements through Vue's `HTMLAttributes`, and on GhostVue
// components through `GhostCustomAttributes`, which uses the camelized names
// the template checker matches component props with. Other `data-*`
// attributes are left to the consumer (see docs/standards/typescript.md).
declare module 'vue' {
  // eslint-disable-next-line @typescript-eslint/no-empty-object-type -- An interface is the only way to augment Vue's.
  interface HTMLAttributes extends HostUtilityAttributes {}
}

declare module '@ghostvue/vue' {
  // eslint-disable-next-line @typescript-eslint/no-empty-object-type -- An interface is the only way to augment GhostVue's.
  interface GhostCustomAttributes extends CamelizedUtilityAttributes {}
}
