/** @vitest-environment jsdom */

import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import { afterEach, describe, expect, it, vi } from 'vitest'

import FileUploadPreview from '../../examples/file-upload/preview.vue'
import { expectSsrHydration } from '../support/ssr-hydration'

afterEach(() => {
  vi.unstubAllGlobals()
})

/** jsdom has no object URLs. Tracks the ones that are still held. */
function trackObjectUrls(): { held: Set<string>; revoked: string[] } {
  const held = new Set<string>()
  const revoked: string[] = []
  let count = 0
  vi.stubGlobal(
    'URL',
    class extends URL {
      static override createObjectURL(): string {
        const url = `blob:preview-${String(++count)}`
        held.add(url)
        return url
      }
      static override revokeObjectURL(url: string): void {
        held.delete(url)
        revoked.push(url)
      }
    },
  )
  return { held, revoked }
}

describe('file-upload/preview example', () => {
  it('holds one object URL for each shown picture and frees it once', async () => {
    const urls = trackObjectUrls()
    const wrapper = mount(FileUploadPreview, { attachTo: document.body })
    await nextTick()
    // The seeded text file gets an icon and no URL.
    expect(wrapper.findAll('img')).toHaveLength(1)
    expect(wrapper.findAll('svg')).toHaveLength(1)
    expect([...urls.held]).toEqual(['blob:preview-1'])

    // The file name stands next to it.
    expect(wrapper.get('img').attributes('alt')).toBe('')

    await wrapper.get('button[aria-label="Remove logo.svg"]').trigger('click')
    expect(urls.held.size).toBe(0)
    expect(urls.revoked).toEqual(['blob:preview-1'])
    wrapper.unmount()
  })

  it('frees the object URLs when the page goes away', async () => {
    const urls = trackObjectUrls()
    const wrapper = mount(FileUploadPreview)
    await nextTick()
    expect(urls.held.size).toBe(1)
    wrapper.unmount()
    expect(urls.held.size).toBe(0)
    expect(urls.revoked).toHaveLength(1)
  })

  it('hydrates without a mismatch', async () => {
    trackObjectUrls()
    await expectSsrHydration(FileUploadPreview, {
      assertServerHtml(html) {
        expect(html).toContain('logo.svg')
        expect(html).not.toContain('blob:')
      },
    })
  })
})
