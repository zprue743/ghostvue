/** @vitest-environment jsdom */

import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import { afterEach, describe, expect, it, vi } from 'vitest'

import FileUploadPreview from '../../examples/file-upload/preview.vue'
import { stubObjectUrls } from '../support/object-urls'
import { expectSsrHydration } from '../support/ssr-hydration'

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('file-upload/preview example', () => {
  it('holds one object URL for each shown picture and frees it once', async () => {
    const urls = stubObjectUrls()
    const wrapper = mount(FileUploadPreview, { attachTo: document.body })
    await nextTick()
    // The seeded text file gets an icon and no URL.
    expect(wrapper.findAll('img')).toHaveLength(1)
    expect(wrapper.findAll('svg')).toHaveLength(1)
    expect([...urls.held]).toEqual(['blob:stub-1'])

    // The file name stands next to it.
    expect(wrapper.get('img').attributes('alt')).toBe('')

    await wrapper.get('button[aria-label="Remove logo.svg"]').trigger('click')
    expect(urls.held.size).toBe(0)
    expect(urls.revoked).toEqual(['blob:stub-1'])
    wrapper.unmount()
  })

  it('frees the object URLs when the page goes away', async () => {
    const urls = stubObjectUrls()
    const wrapper = mount(FileUploadPreview)
    await nextTick()
    expect(urls.held.size).toBe(1)
    wrapper.unmount()
    expect(urls.held.size).toBe(0)
    expect(urls.revoked).toHaveLength(1)
  })

  it('hydrates without a mismatch', async () => {
    stubObjectUrls()
    await expectSsrHydration(FileUploadPreview, {
      assertServerHtml(html) {
        expect(html).toContain('logo.svg')
        expect(html).not.toContain('blob:')
      },
    })
  })
})
