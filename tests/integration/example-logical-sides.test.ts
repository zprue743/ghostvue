/** @vitest-environment node */

import { readFileSync } from 'node:fs'
import { join } from 'node:path'

import { expect, test } from 'vitest'

import { ghostExamples, ghostExampleSourcePath } from '../../examples/registry'

/** `padding: 1px 2px 3px 4px`, where the left and right sides differ. */
const FOUR_SIDES =
  /^\s*(?:padding|margin|inset|border-width):\s*\S+\s+(\S+)\s+\S+\s+(\S+);/

/*
 * The four-value shorthand names left and right, so an uneven one keeps its
 * check mark or indent on the wrong side in a right-to-left page.
 */
test('no example names a left and a right side of different sizes', () => {
  const uneven = ghostExamples.flatMap((example) => {
    const path = ghostExampleSourcePath(example.id)
    return readFileSync(join(process.cwd(), path), 'utf8')
      .split('\n')
      .filter((line) => {
        const sides = FOUR_SIDES.exec(line)
        return sides && sides[1] !== sides[2]
      })
      .map((line) => `${path}: ${line.trim()}`)
  })
  expect(uneven).toEqual([])
})
