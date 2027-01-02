export function layerDefault(css: string): string
export function layerBase(css: string): string
export function createRecipeLayers(
  recipes: readonly {
    specifier: string
    includedInDefault: boolean
    partOf?: string
    requires: readonly { specifier: string }[]
  }[],
): (slug: string, css: string) => string
