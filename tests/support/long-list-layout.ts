import { vi } from 'vitest'

/*
 * Lists with a row window mount every row without a layout, as in jsdom, which
 * takes up to 30 seconds for an example with thousands of rows.
 */
const longLists: readonly string[] = [
  'combobox/long-list',
  'data-grid/long-list',
  'tree/long-list',
]

/**
 * Gives every element a size while a long list example is mounted, so it mounts
 * only its first rows, as in a browser. The result takes the size away again.
 */
export function giveLongListALayout(example: string): () => void {
  if (!longLists.includes(example)) return () => undefined
  const spies = [
    vi.spyOn(Element.prototype, 'clientHeight', 'get').mockReturnValue(320),
    vi.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(640),
  ]
  return () => {
    for (const spy of spies) spy.mockRestore()
  }
}
