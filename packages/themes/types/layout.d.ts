/**
 * Opt-in template types for the layout utilities in
 * `@ghostvue/themes/recipes/layout.css`, published as the types-only entry
 * `@ghostvue/themes/layout`. An app that imports the stylesheet references
 * this entry once, for example in `env.d.ts`:
 *
 * ```ts
 * /// <reference types="@ghostvue/themes/layout" />
 * ```
 *
 * It is not loaded by any other `@ghostvue/themes` entry, so apps that do not
 * reference it see no new attribute types, and an app that uses its own
 * `data-layout` values is not told they are wrong. Unlike `data-gradient` and
 * `data-material`, the value sets are closed: the stylesheet matches only
 * these values, so under `strictTemplates` any other value is an error.
 *
 * @packageDocumentation
 */

/** Values of the `data-layout` utility attribute. */
export type GhostLayoutUtility = 'stack' | 'inline' | 'grid' | 'corner'

/**
 * Values of `data-layout-gap`, mapped to `--ghost-space-stack-sm`, `-md` and
 * `-lg`. Without the attribute a layout uses `md`.
 */
export type GhostLayoutGap = 'sm' | 'md' | 'lg'

/**
 * Values of `data-layout-fit`, a switch: write the bare attribute or bind a
 * boolean. The stylesheet treats `false`, which Vue renders as a string, as
 * off.
 */
export type GhostLayoutFit = boolean | '' | 'true' | 'false'

/**
 * Values of `data-layout-corner`, the block side of a `corner` layout: `start`
 * is the top corner and the default, `end` the bottom corner. Both are at the
 * inline end.
 */
export type GhostLayoutCorner = 'start' | 'end'

// Plain elements are checked against Vue's `HTMLAttributes`; GhostVue
// components against `GhostCustomAttributes`, which uses the camelized names
// the template checker matches component props with (see
// docs/standards/typescript.md#data-and-utility-attributes).
declare module 'vue' {
  interface HTMLAttributes {
    'data-layout'?: GhostLayoutUtility
    'data-layout-gap'?: GhostLayoutGap
    'data-layout-fit'?: GhostLayoutFit
    'data-layout-corner'?: GhostLayoutCorner
  }

  // Vue's `CSSProperties` has no custom-property index signature, so a
  // `:style` object needs the key declared. A CSS length, such as `12rem`; the
  // corner inset also takes a percentage of the wrapper, such as `15%`.
  interface CSSProperties {
    '--ghost-layout-min'?: string
    '--ghost-layout-corner-inset'?: string
  }
}

declare module '@ghostvue/vue' {
  interface GhostCustomAttributes {
    dataLayout?: GhostLayoutUtility
    dataLayoutGap?: GhostLayoutGap
    dataLayoutFit?: GhostLayoutFit
    dataLayoutCorner?: GhostLayoutCorner
  }
}
