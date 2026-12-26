/** @vitest-environment node */

import { createSSRApp } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { expect, it } from 'vitest'

import StickyHeader from '../../examples/scroll-spy/sticky-header.vue'

it('has every link of the table of contents in the server markup', async () => {
  const html = await renderToString(createSSRApp(StickyHeader))
  const links = [...html.matchAll(/<a[^>]* href="#([^"]+)"/g)].map(
    ([, id]) => id,
  )
  const sections = [...html.matchAll(/<section id="([^"]+)"/g)].map(
    ([, id]) => id,
  )
  expect(sections).toHaveLength(5)
  expect(links).toEqual(sections)
})
