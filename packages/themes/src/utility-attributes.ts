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

// Typing GhostVue's utility attributes lets them pass Vue's `strictTemplates`
// check: on plain elements through Vue's `HTMLAttributes`, and on GhostVue
// components through `GhostCustomAttributes`, which uses the camelized names
// the template checker matches component props with. Other `data-*`
// attributes are left to the consumer (see docs/standards/typescript.md).
declare module 'vue' {
  interface HTMLAttributes {
    'data-gradient'?: GhostGradientUtility | OpenString
    'data-material'?: GhostMaterialUtility | OpenString
  }
}

declare module '@ghostvue/vue' {
  interface GhostCustomAttributes {
    dataGradient?: GhostGradientUtility | OpenString
    dataMaterial?: GhostMaterialUtility | OpenString
  }
}
