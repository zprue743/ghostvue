import type { Locator } from '@playwright/test'

/** How many pairs of elements have text that is drawn over each other. */
export function countOverlaps(elements: Locator): Promise<number> {
  return elements.evaluateAll((all) => {
    // The text can be wider than its element.
    const boxes = all.map((element) => {
      const text = document.createRange()
      text.selectNodeContents(element)
      return text.getBoundingClientRect()
    })
    return boxes
      .flatMap((a, index) => boxes.slice(index + 1).map((b) => [a, b] as const))
      .filter(
        ([a, b]) =>
          a.left < b.right - 1 &&
          b.left < a.right - 1 &&
          a.top < b.bottom - 1 &&
          b.top < a.bottom - 1,
      ).length
  })
}
