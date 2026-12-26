/** @vitest-environment node */

import { readdirSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'

import { describe, expect, it } from 'vitest'
import { parse } from 'vue/compiler-sfc'

/*
 * Every string a component supplies must be replaceable, through `messages` or
 * an older single prop (docs/standards/public-api.md#convention-messages). This
 * finds text written straight into a template. The fallback of a `<slot>` is
 * fine, because the consumer's slot replaces it. Strings built in script are
 * not covered.
 */

const directory = resolve('packages/vue/src')

const spoken =
  /^(?:alt|placeholder|title|aria-(?:description|label|placeholder|roledescription|valuetext))$/

interface TemplateNode {
  type: number
  tag?: string
  content?: unknown
  props?: { type: number; name: string; value?: { content: string } }[]
  children?: unknown[]
}

const ELEMENT = 1
const TEXT = 2
const ATTRIBUTE = 6

function literals(source: string): string[] {
  const found: string[] = []
  const visit = (node: TemplateNode): void => {
    if (node.type === TEXT && /\p{L}{2}/u.test(String(node.content))) {
      found.push(String(node.content).trim())
    }
    if (node.type === ELEMENT) {
      if (node.tag === 'slot') return
      for (const prop of node.props ?? []) {
        if (
          prop.type === ATTRIBUTE &&
          spoken.test(prop.name) &&
          prop.value?.content
        ) {
          found.push(`${prop.name}="${prop.value.content}"`)
        }
      }
    }
    for (const child of node.children ?? []) visit(child as TemplateNode)
  }
  const ast = parse(source, { sourceMap: false }).descriptor.template?.ast
  if (ast) visit(ast)
  return found
}

describe('built-in strings', () => {
  it('finds text and spoken attributes, but not a slot fallback', () => {
    expect(
      literals(
        '<template><p aria-label="Close panel">Loading {{ x }}<slot>Next</slot><b title>·</b></p></template>',
      ),
    ).toEqual(['aria-label="Close panel"', 'Loading'])
  })

  it('has no fixed text in a component template', () => {
    const files = readdirSync(directory).filter((file) => file.endsWith('.vue'))
    expect(files.length).toBeGreaterThan(100)
    const fixed = files.flatMap((file) =>
      literals(readFileSync(resolve(directory, file), 'utf8')).map(
        (text) => `${file}: ${text}`,
      ),
    )
    expect(fixed).toEqual([])
  })
})
