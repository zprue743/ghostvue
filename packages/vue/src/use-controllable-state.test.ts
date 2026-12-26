import { mount } from '@vue/test-utils'
import {
  defineComponent,
  h,
  nextTick,
  ref,
  type Ref,
  type WritableComputedRef,
} from 'vue'
import { describe, expect, expectTypeOf, it, vi } from 'vitest'

import { useControllableState } from './use-controllable-state'

function mountComposable<Value>(setup: () => Value) {
  let result!: Value
  const wrapper = mount(
    defineComponent({
      setup() {
        result = setup()
        return () => h('div')
      },
    }),
  )
  return { result, wrapper }
}

describe('useControllableState', () => {
  it('starts at defaultValue when the prop is undefined', () => {
    const { result, wrapper } = mountComposable(() =>
      useControllableState({
        prop: (): boolean | undefined => undefined,
        defaultValue: false,
      }),
    )

    expect(result.value).toBe(false)
    wrapper.unmount()
  })

  it('updates local state and emits once in uncontrolled mode', () => {
    const onChange = vi.fn()
    const { result, wrapper } = mountComposable(() =>
      useControllableState({
        prop: (): boolean | undefined => undefined,
        defaultValue: false,
        onChange,
      }),
    )

    result.value = true

    expect(result.value).toBe(true)
    expect(onChange).toHaveBeenCalledTimes(1)
    expect(onChange).toHaveBeenCalledWith(true)
    wrapper.unmount()
  })

  it('does not emit when the assigned value is unchanged', () => {
    const onChange = vi.fn()
    const { result, wrapper } = mountComposable(() =>
      useControllableState({
        prop: (): boolean | undefined => undefined,
        defaultValue: false,
        onChange,
      }),
    )

    result.value = false

    expect(onChange).not.toHaveBeenCalled()
    wrapper.unmount()
  })

  it('reads the prop when it is defined', () => {
    const prop = ref(true)
    const { result, wrapper } = mountComposable(() =>
      useControllableState({
        prop: () => prop.value,
        defaultValue: false,
      }),
    )

    expect(result.value).toBe(true)
    wrapper.unmount()
  })

  it('emits without writing local state in controlled mode until the parent updates', async () => {
    const prop = ref(false)
    const onChange = vi.fn((value: boolean) => {
      prop.value = value
    })
    const { result, wrapper } = mountComposable(() =>
      useControllableState({
        prop: () => prop.value,
        defaultValue: false,
        onChange,
      }),
    )

    result.value = true

    expect(onChange).toHaveBeenCalledTimes(1)
    expect(onChange).toHaveBeenCalledWith(true)
    await nextTick()
    expect(result.value).toBe(true)
    wrapper.unmount()
  })

  it('keeps the previous value when a controlled parent ignores the emit', () => {
    const prop = ref(false)
    const onChange = vi.fn()
    const { result, wrapper } = mountComposable(() =>
      useControllableState({
        prop: () => prop.value,
        defaultValue: false,
        onChange,
      }),
    )

    result.value = true

    expect(onChange).toHaveBeenCalledTimes(1)
    expect(result.value).toBe(false)
    wrapper.unmount()
  })

  it('reflects later parent prop updates in controlled mode', async () => {
    const prop = ref(false)
    const { result, wrapper } = mountComposable(() =>
      useControllableState({
        prop: () => prop.value,
        defaultValue: false,
      }),
    )

    prop.value = true
    await nextTick()

    expect(result.value).toBe(true)
    wrapper.unmount()
  })

  it('treats null as a defined controlled value', () => {
    const { result, wrapper } = mountComposable(() =>
      useControllableState({
        prop: () => null,
        defaultValue: 'fallback',
      }),
    )

    expect(result.value).toBeNull()
    wrapper.unmount()
  })

  it('calls onChange synchronously in the setter', () => {
    const seen: boolean[] = []
    const { result, wrapper } = mountComposable(() =>
      useControllableState({
        prop: (): boolean | undefined => undefined,
        defaultValue: false,
        onChange: (value) => {
          seen.push(value)
        },
      }),
    )

    result.value = true
    expect(seen).toEqual([true])
    wrapper.unmount()
  })

  it('does not re-read a later defaultValue change in uncontrolled mode', async () => {
    const defaultValue = ref(false)
    const { result, wrapper } = mountComposable(() =>
      useControllableState({
        prop: (): boolean | undefined => undefined,
        defaultValue: () => defaultValue.value,
      }),
    )

    defaultValue.value = true
    await nextTick()

    expect(result.value).toBe(false)
    wrapper.unmount()
  })

  it('warns once per control-mode switch', async () => {
    const prop = ref<boolean | undefined>(false)
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const { result, wrapper } = mountComposable(() =>
      useControllableState({
        prop: () => prop.value,
        defaultValue: true,
      }),
    )

    expect(result.value).toBe(false)

    prop.value = undefined
    await nextTick()
    expect(warn).toHaveBeenCalledTimes(1)
    expect(warn).toHaveBeenLastCalledWith(
      expect.stringContaining('[ghostvue GHOST001]'),
    )
    expect(warn).toHaveBeenLastCalledWith(
      expect.stringContaining('controlled to uncontrolled'),
    )
    expect(warn).toHaveBeenLastCalledWith(
      expect.stringContaining('docs/warnings.md#ghost001'),
    )
    expect(result.value).toBe(false)

    prop.value = false
    await nextTick()
    expect(warn).toHaveBeenCalledTimes(2)
    expect(warn).toHaveBeenLastCalledWith(
      expect.stringContaining('uncontrolled to controlled'),
    )

    warn.mockRestore()
    wrapper.unmount()
  })

  it('infers a writable computed of the value type', () => {
    const { result, wrapper } = mountComposable(() =>
      useControllableState({
        prop: (): boolean | undefined => undefined,
        defaultValue: false,
      }),
    )

    expectTypeOf(result).toEqualTypeOf<WritableComputedRef<boolean>>()
    wrapper.unmount()
  })

  it('clears controlled state to undefined without warning when allowControlledUndefined is enabled', async () => {
    const prop = ref<string | undefined>('a')
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const onChange = vi.fn((value: string | undefined) => {
      prop.value = value
    })
    const { result, wrapper } = mountComposable(() =>
      useControllableState<string | undefined>({
        prop: () => prop.value,
        defaultValue: 'fallback',
        onChange,
        allowControlledUndefined: true,
      }),
    )

    expect(result.value).toBe('a')

    result.value = undefined
    await nextTick()

    expect(onChange).toHaveBeenCalledTimes(1)
    expect(onChange).toHaveBeenCalledWith(undefined)
    expect(prop.value).toBeUndefined()
    expect(result.value).toBeUndefined()
    expect(warn).not.toHaveBeenCalled()

    result.value = 'b'
    await nextTick()
    expect(result.value).toBe('b')

    prop.value = undefined
    await nextTick()
    expect(result.value).toBeUndefined()
    expect(warn).not.toHaveBeenCalled()

    warn.mockRestore()
    wrapper.unmount()
  })

  describe('a v-model that starts empty', () => {
    function mountBound(
      prop: ReturnType<typeof ref<string | undefined>>,
      options: { echo: boolean },
    ) {
      return mountComposable(() =>
        useControllableState<string | undefined>({
          prop: () => prop.value,
          allowControlledUndefined: true,
          onChange: (value) => {
            if (options.echo) prop.value = value
          },
        }),
      )
    }

    it('does not warn when a v-model parent applies the first uncontrolled write', async () => {
      const prop = ref<string | undefined>()
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
      const { result, wrapper } = mountBound(prop, { echo: true })

      result.value = 'a'
      result.value = 'b'
      await nextTick()
      expect(result.value).toBe('b')

      result.value = 'c'
      await nextTick()
      expect(prop.value).toBe('c')
      expect(warn).not.toHaveBeenCalled()

      warn.mockRestore()
      wrapper.unmount()
    })

    it('still warns when the parent sets a value it was not proposed', async () => {
      const prop = ref<string | undefined>()
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
      const { result, wrapper } = mountBound(prop, { echo: false })

      result.value = 'a'
      await nextTick()
      expect(warn).not.toHaveBeenCalled()

      prop.value = 'b'
      await nextTick()
      expect(result.value).toBe('b')
      expect(warn).toHaveBeenCalledTimes(1)
      expect(warn).toHaveBeenLastCalledWith(
        expect.stringContaining('uncontrolled to controlled'),
      )

      warn.mockRestore()
      wrapper.unmount()
    })

    it('still warns when a value arrives without any prior write', async () => {
      const prop = ref<string | undefined>()
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
      const { wrapper } = mountBound(prop, { echo: true })

      prop.value = 'a'
      await nextTick()
      expect(warn).toHaveBeenCalledTimes(1)

      warn.mockRestore()
      wrapper.unmount()
    })

    function mountList(prop: Ref<readonly string[] | undefined>) {
      const writes: (readonly string[])[] = []
      return {
        writes,
        ...mountComposable(() =>
          useControllableState<readonly string[]>({
            prop: () => prop.value,
            defaultValue: () => [],
            onChange: (value) => {
              writes.push(value)
            },
          }),
        ),
      }
    }

    it.each([
      { applied: ['a', 'b'], how: 'a copy of the written array', warns: 0 },
      { applied: ['b', 'a'], how: 'the items in another order', warns: 1 },
      { applied: ['a'], how: 'fewer items', warns: 1 },
      { applied: ['a', 'b', 'c'], how: 'more items', warns: 1 },
    ])(
      'compares the items when the parent applies $how',
      async ({ applied, warns }) => {
        // A deep ref, so the parent hands back a reactive proxy.
        const prop = ref<string[] | undefined>()
        const warn = vi
          .spyOn(console, 'warn')
          .mockImplementation(() => undefined)
        const { result, writes, wrapper } = mountList(prop)

        result.value = ['a', 'b']
        expect(writes).toEqual([['a', 'b']])
        prop.value = applied
        await nextTick()
        expect(result.value).toEqual(applied)
        expect(warn).toHaveBeenCalledTimes(warns)

        warn.mockRestore()
        wrapper.unmount()
      },
    )

    it('still warns when the applied value goes back to undefined', async () => {
      const prop = ref<string[] | undefined>()
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
      const { result, writes, wrapper } = mountList(prop)

      result.value = ['a']
      prop.value = [...(writes[0] ?? [])]
      await nextTick()
      expect(warn).not.toHaveBeenCalled()

      prop.value = undefined
      await nextTick()
      expect(result.value).toEqual(['a'])
      expect(warn).toHaveBeenCalledTimes(1)
      expect(warn).toHaveBeenLastCalledWith(
        expect.stringContaining('controlled to uncontrolled'),
      )

      warn.mockRestore()
      wrapper.unmount()
    })
  })
})
