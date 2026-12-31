import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'

import { exampleLoader } from '../../examples/load'

/**
 * A part may list an example that does not name it, when another component of
 * its family renders it. `pnpm manifests` reads only templates, and a template
 * can render the part in one branch and app content in another. So mount each
 * of these examples and look for the part.
 */
const MANIFESTS = join(process.cwd(), 'packages/vue/manifests')

/**
 * The checker itself needs Node, and mounting needs a DOM, so match text. A
 * comment that names the part also counts here, so keep its name out of them.
 */
function namesComponent(id: string, name: string): boolean {
  const file = join(process.cwd(), `examples/${id}.vue`)
  return new RegExp(`\\b${name}\\b`).test(readFileSync(file, 'utf8'))
}

const indirect = readdirSync(MANIFESTS)
  .filter((file) => file.endsWith('.manifest.json'))
  .flatMap((file) => {
    const { name, examples } = JSON.parse(
      readFileSync(join(MANIFESTS, file), 'utf8'),
    ) as { name: string; examples: string[] }
    // An example in the component's own directory counts without naming it.
    const own = file.replace(/^ghost-|\.manifest\.json$/g, '')
    return examples
      .filter((id) => !id.startsWith(`${own}/`) && !namesComponent(id, name))
      .map((id) => ({ id, name }))
  })

describe('examples of parts that their family renders', () => {
  it('finds the parts that rely on this', () => {
    expect(indirect.map(({ name }) => name)).toEqual(
      expect.arrayContaining([
        'GhostCalendarCell',
        'GhostSegmentedControlIndicator',
      ]),
    )
  })

  it.each(indirect)('$id renders $name', async ({ id, name }) => {
    const loader = exampleLoader(id)
    if (!loader) throw new Error(`No example ${id}`)
    const wrapper = mount((await loader()).default, {
      attachTo: document.body,
    })
    await flushPromises()
    expect(wrapper.findAllComponents({ name }).length).toBeGreaterThan(0)
    wrapper.unmount()
  })
})
