/** @vitest-environment node */
import { expect, it } from 'vitest'
import { createSSRApp, defineComponent, h, shallowRef } from 'vue'
import { renderToString } from 'vue/server-renderer'

import { resolveTextDirection, useTextDirection } from './text-direction'

it('resolves ltr on the server without touching the document', async () => {
  // This environment has no DOM globals, so any access throws.
  expect(typeof document).toBe('undefined')
  expect(typeof getComputedStyle).toBe('undefined')
  expect(resolveTextDirection(null)).toBe('ltr')
  expect(resolveTextDirection(undefined, 'rtl')).toBe('rtl')

  const Probe = defineComponent({
    setup() {
      const root = shallowRef<HTMLElement | null>(null)
      const { dir } = useTextDirection(root)
      return () => h('div', { ref: root, 'data-dir': dir.value })
    },
  })
  expect(await renderToString(createSSRApp(Probe))).toBe(
    '<div data-dir="ltr"></div>',
  )
})
