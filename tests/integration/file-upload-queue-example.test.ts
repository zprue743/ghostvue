/** @vitest-environment jsdom */

import { enableAutoUnmount, mount, type VueWrapper } from '@vue/test-utils'
import { GhostFileUpload } from '@ghostvue/themes'
import { nextTick } from 'vue'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import FileUploadQueue from '../../examples/file-upload/upload-queue.vue'
import { expectSsrHydration } from '../support/ssr-hydration'

/** The stand-in request reports every 200 ms and answers after ten reports. */
const REPORT = 200
const ANSWER = 10 * REPORT

enableAutoUnmount(afterEach)

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.useRealTimers()
})

function mountQueue() {
  const wrapper = mount(FileUploadQueue, { attachTo: document.body })
  const item = (name: string) => {
    const found = wrapper
      .findAll('li')
      .find((candidate) => candidate.text().includes(name))
    if (!found) throw new Error(`No item for ${name}`)
    return found
  }
  return {
    wrapper,
    item,
    press: (label: string) =>
      wrapper.get(`button[aria-label="${label}"]`).trigger('click'),
    status: (name: string) => item(name).get('.upload-queue__status').text(),
    summary: () => wrapper.get('.upload-queue__summary').text(),
  }
}

/** Replaces the list, as choosing and removing files does. */
async function setFiles(
  wrapper: VueWrapper,
  change: (files: File[]) => File[],
): Promise<void> {
  const upload = wrapper.getComponent(GhostFileUpload)
  const files = upload.props('modelValue') as File[]
  await upload.setValue(change(files))
  await nextTick()
}

const addFiles = (wrapper: VueWrapper, ...names: string[]): Promise<void> =>
  setFiles(wrapper, (files) => [
    ...files,
    ...names.map((name) => new File([name], name)),
  ])

async function wait(milliseconds: number): Promise<void> {
  await vi.advanceTimersByTimeAsync(milliseconds)
  await nextTick()
}

describe('file-upload/upload-queue example', () => {
  it('cancels one file, fails another and retries only that one', async () => {
    const { wrapper, press, status, summary } = mountQueue()
    expect(summary()).toBe('1 of 3 files uploaded. Failed: report.pdf.')

    await addFiles(wrapper, 'a.txt', 'b.txt')
    await wait(4 * REPORT)
    expect(status('a.txt')).toBe('Uploading, 40%')
    await press('Cancel a.txt')
    expect(status('a.txt')).toBe('Canceled')
    expect(status('b.txt')).toBe('Uploading, 40%')

    const onLine = vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false)
    await wait(6 * REPORT)
    expect(status('b.txt')).toBe('Failed. Check your connection.')
    expect(summary()).toBe('1 of 5 files uploaded. Failed: report.pdf, b.txt.')
    onLine.mockReturnValue(true)

    await press('Retry b.txt')
    expect(status('b.txt')).toBe('Uploading, 0%')
    await wait(ANSWER)
    expect(status('b.txt')).toBe('Uploaded')
    expect(status('logo.svg')).toBe('Uploaded')
    expect(status('report.pdf')).toBe('Failed. Check your connection.')
    expect(status('a.txt')).toBe('Canceled')
    expect(status('photo.png')).toBe('Canceled')
    expect(summary()).toBe('2 of 5 files uploaded. Failed: report.pdf.')
  })

  it('ignores the answer to an older try of the same file', async () => {
    const { press, status } = mountQueue()
    await press('Retry report.pdf')
    await wait(8 * REPORT)
    // Between two reports, so that the tries never report at the same moment.
    await wait(REPORT / 2)
    await press('Cancel report.pdf')
    await press('Retry report.pdf')

    // The first try reports 90%, and later its answer.
    await wait(REPORT / 2)
    expect(status('report.pdf')).toBe('Uploading, 0%')
    await wait(REPORT)
    expect(status('report.pdf')).toBe('Uploading, 10%')
    await wait(9 * REPORT)
    expect(status('report.pdf')).toBe('Uploaded')
  })

  it('ignores the answer for a removed file and leaves the others alone', async () => {
    const { wrapper, press, status, summary } = mountQueue()
    await press('Retry report.pdf')
    await wait(5 * REPORT)
    await press('Retry photo.png')
    await press('Remove report.pdf')
    expect(summary()).toBe('1 of 2 files uploaded.')

    await wait(5 * REPORT)
    expect(status('photo.png')).toBe('Uploading, 50%')
    expect(summary()).toBe('1 of 2 files uploaded.')
    expect(wrapper.findAll('li')).toHaveLength(2)
  })

  it('uploads two files at a time and starts the next one', async () => {
    const { wrapper, press, status } = mountQueue()
    await addFiles(wrapper, 'a.txt', 'b.txt', 'c.txt', 'd.txt')
    expect(['a.txt', 'b.txt', 'c.txt', 'd.txt'].map(status)).toEqual([
      'Uploading, 0%',
      'Uploading, 0%',
      'Waiting',
      'Waiting',
    ])

    await press('Cancel c.txt')
    expect(status('d.txt')).toBe('Waiting')
    await press('Cancel a.txt')
    expect(status('d.txt')).toBe('Uploading, 0%')
    expect(status('c.txt')).toBe('Canceled')

    await press('Retry c.txt')
    expect(status('c.txt')).toBe('Waiting')
    await setFiles(wrapper, (files) =>
      files.filter(({ name }) => name !== 'b.txt'),
    )
    expect(status('c.txt')).toBe('Uploading, 0%')
  })

  it('keeps the focus on the button, and moves it to Remove when the file is done', async () => {
    const { item, press } = mountQueue()
    const button = item('report.pdf').get<HTMLElement>('button').element
    const remove = item('report.pdf').get('[data-part="item-remove"]').element
    button.focus()
    await press('Retry report.pdf')
    expect(document.activeElement).toBe(button)
    expect(button.getAttribute('aria-label')).toBe('Cancel report.pdf')

    await wait(ANSWER)
    expect(document.activeElement).toBe(remove)
  })

  it('leaves the focus elsewhere alone when a file is done', async () => {
    const { wrapper, press, status } = mountQueue()
    await press('Retry report.pdf')
    const trigger = wrapper.get<HTMLElement>('[data-part="trigger"]').element
    trigger.focus()
    await wait(ANSWER)
    expect(status('report.pdf')).toBe('Uploaded')
    expect(document.activeElement).toBe(trigger)
  })

  it('stops with the page', async () => {
    const abort = vi.spyOn(AbortController.prototype, 'abort')
    const { wrapper, press } = mountQueue()
    await press('Retry report.pdf')
    wrapper.unmount()
    expect(abort).toHaveBeenCalledOnce()
    await wait(ANSWER)
  })

  it('hydrates without a mismatch', async () => {
    vi.useRealTimers()
    await expectSsrHydration(FileUploadQueue, {
      assertServerHtml(html) {
        expect(html).toContain('1 of 3 files uploaded.')
      },
    })
  })
})
