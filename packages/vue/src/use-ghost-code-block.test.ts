import { mount } from '@vue/test-utils'
import { defineComponent, h, nextTick, ref } from 'vue'
import { afterEach, describe, expect, it, vi } from 'vitest'

import type { UseGhostCodeBlockReturn } from './ghost-code-block'
import { countCodeLines, useGhostCodeBlock } from './use-ghost-code-block'

describe('countCodeLines', () => {
  it.each([
    ['', 0],
    ['\n', 0],
    ['\r\n', 0],
    ['a', 1],
    ['a\n', 1],
    ['a\r\n', 1],
    ['a\n\nb', 3],
    ['a\r\nb', 2],
    ['a\n\n', 2],
  ])('counts %j as %i lines', (code, count) => {
    expect(countCodeLines(code)).toBe(count)
  })
})

afterEach(() => {
  Reflect.deleteProperty(navigator, 'clipboard')
})

/** Custom markup built only from the composable's refs and prop bags. */
function customHost(code: () => string, foldLines?: number) {
  let api: UseGhostCodeBlockReturn | undefined
  const onUpdateExpanded = vi.fn()
  const onCopySettled = vi.fn()
  const Host = defineComponent({
    setup() {
      api = useGhostCodeBlock({
        code,
        title: 'cli.sh',
        language: 'sh',
        foldLines,
        onUpdateExpanded,
        onCopySettled,
      })
      const block = api
      return () =>
        h('section', { ref: block.rootRef, ...block.rootProps.value }, [
          h('header', block.headerProps.value, [
            h(
              'h3',
              { ref: block.titleRef, ...block.titleProps.value },
              'cli.sh',
            ),
            h(
              'button',
              { ...block.copyButtonProps.value },
              block.messages.value.copy,
            ),
            h('p', block.statusProps.value, [
              h(
                'span',
                { key: block.announcement.value.key },
                block.announcement.value.text,
              ),
            ]),
          ]),
          h('pre', { ref: block.viewportRef, ...block.viewportProps.value }, [
            h('code', { ref: block.codeRef, ...block.codeProps.value }, code()),
          ]),
          block.foldActive.value
            ? h(
                'button',
                { ref: block.foldToggleRef, ...block.foldToggleProps.value },
                block.expanded.value
                  ? block.messages.value.collapse
                  : block.messages.value.expand(block.lineCount.value),
              )
            : null,
        ])
    },
  })
  return {
    Host,
    api: () => {
      if (!api) throw new Error('not set up')
      return api
    },
    onUpdateExpanded,
    onCopySettled,
  }
}

describe('useGhostCodeBlock', () => {
  it('drives custom markup with the same behavior as the component', async () => {
    const writeText = vi.fn<(text: string) => Promise<void>>(() =>
      Promise.resolve(),
    )
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText },
    })
    const code = ref('one\ntwo\nthree\n')
    const host = customHost(() => code.value, 2)
    const wrapper = mount(host.Host, { attachTo: document.body })
    const api = host.api()

    expect(api.lineCount.value).toBe(3)
    expect(api.foldActive.value).toBe(true)
    expect(wrapper.get('section').attributes('data-fold')).toBe('collapsed')
    expect(wrapper.get('code').classes()).toContain('language-sh')

    await wrapper.get('button[data-part="copy"]').trigger('click')
    expect(writeText).toHaveBeenCalledWith('one\ntwo\nthree\n')
    for (let index = 0; index < 5; index += 1) await Promise.resolve()
    await nextTick()
    expect(api.clipboardState.value).toBe('copied')
    expect(wrapper.get('[data-part="status"]').text()).toBe('Copied')
    expect(host.onCopySettled).toHaveBeenCalledWith({
      text: 'one\ntwo\nthree\n',
      ok: true,
    })

    await wrapper.get('[data-part="fold-toggle"]').trigger('click')
    expect(host.onUpdateExpanded).toHaveBeenCalledWith(true)
    expect(api.expanded.value).toBe(true)

    code.value = 'one'
    await nextTick()
    expect(api.foldActive.value).toBe(false)
    expect(wrapper.find('[data-part="fold-toggle"]').exists()).toBe(false)
    wrapper.unmount()
  })

  it('keeps a copy started in the same handler that updated the source', async () => {
    const pending: ((error: unknown) => void)[] = []
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: {
        writeText: () =>
          new Promise<void>((_resolve, reject) => {
            pending.push(reject)
          }),
      },
    })
    const code = ref('first')
    const host = customHost(() => code.value)
    const wrapper = mount(host.Host, { attachTo: document.body })
    const api = host.api()

    // One handler: update the source, then copy before Vue flushes.
    code.value = 'second'
    void api.copy()
    await nextTick()

    pending[0]?.(new Error('denied'))
    for (let index = 0; index < 5; index += 1) await Promise.resolve()
    await nextTick()
    expect(api.clipboardState.value).toBe('failed')
    expect(host.onCopySettled).toHaveBeenCalledWith({
      text: 'second',
      ok: false,
    })
    wrapper.unmount()
  })

  it('clears template refs on unmount', () => {
    const host = customHost(() => 'x')
    const wrapper = mount(host.Host)
    const api = host.api()
    expect(api.rootRef.value).toBeInstanceOf(HTMLElement)
    wrapper.unmount()
    expect(api.rootRef.value).toBeNull()
    expect(api.viewportRef.value).toBeNull()
  })

  it('toggle() does nothing while the fold is inactive', () => {
    const host = customHost(() => 'a\nb', 5)
    const wrapper = mount(host.Host)
    host.api().toggle()
    expect(host.onUpdateExpanded).not.toHaveBeenCalled()
    wrapper.unmount()
  })
})
