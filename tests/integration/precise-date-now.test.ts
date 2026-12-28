import { mount } from '@vue/test-utils'
import { h } from 'vue'
import { describe, expect, it, vi } from 'vitest'

describe('precise Date.now', () => {
  it('delivers a click made in the same millisecond as the mount', async () => {
    const onClick = vi.fn()
    const mounts = 500
    for (let i = 0; i < mounts; i += 1) {
      const wrapper = mount(() =>
        h('button', { onClickCapture: () => undefined, onClick }),
      )
      wrapper.get('button').element.click()
      wrapper.unmount()
      // Vue keeps the time it read for one tick.
      await Promise.resolve()
    }
    expect(onClick).toHaveBeenCalledTimes(mounts)
  })
})
