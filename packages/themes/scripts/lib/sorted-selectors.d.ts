interface PostcssNode {
  type: string
  name?: string
  selector?: string
  parent?: PostcssNode | undefined
  nodes?: PostcssNode[] | undefined
}
/** The part of a PostCSS root that the plugin uses. */
export interface PostcssRoot {
  walk(callback: (node: PostcssNode) => void): unknown
}

export function sortedSelectors(list: string, hasNested?: boolean): string[]
export function sortStylesheet(css: string): string
export const sortedSelectorsPlugin: {
  postcssPlugin: string
  Once(root: PostcssRoot): void
}
