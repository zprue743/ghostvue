import { CalendarDate } from '@internationalized/date'
import { mount } from '@vue/test-utils'
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
  type MockInstance,
} from 'vitest'
import {
  createApp,
  createSSRApp,
  defineComponent,
  effectScope,
  h,
  nextTick,
  ref,
  shallowRef,
  type Component,
} from 'vue'
import { renderToString } from 'vue/server-renderer'

import {
  GhostCalendar,
  GhostCalendarGrid,
  GhostCalendarHeading,
  GhostConfigProvider,
  GhostNumberInput,
  GhostPortal,
  GhostSlider,
  provideGhostConfig,
  useGhostConfig,
  type GhostConfigOptions,
} from './index'
import { useConfigField } from './ghost-config-provider'

/** Prints the options it sees, the way an application component would. */
const Probe = defineComponent({
  props: { name: { type: String, default: 'probe' } },
  setup(props) {
    const config = useGhostConfig()
    return () =>
      h(
        'output',
        { 'data-testid': props.name },
        JSON.stringify(config.value satisfies GhostConfigOptions),
      )
  },
})

function seen(
  wrapper: ReturnType<typeof mount>,
  name = 'probe',
): GhostConfigOptions {
  return JSON.parse(
    wrapper.get(`[data-testid="${name}"]`).text(),
  ) as GhostConfigOptions
}

let warn: MockInstance<typeof console.warn>
beforeEach(() => {
  warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
})
afterEach(() => {
  warn.mockRestore()
  document.body.innerHTML = ''
})

describe('GhostConfigProvider', () => {
  it('renders its slot without an element and reports dropped attributes', () => {
    const wrapper = mount(GhostConfigProvider, {
      props: { locale: 'de-DE' },
      attrs: { class: 'lost' },
      slots: { default: () => h('p', 'Content') },
    })
    expect(wrapper.html()).toBe('<p>Content</p>')
    expect(warn).toHaveBeenCalledTimes(1)
    expect(String(warn.mock.calls[0]?.[0])).toContain('GHOST124')
  })

  it('inherits each field on its own through three nested providers', async () => {
    const inner = ref<string | undefined>('fr-FR')
    const wrapper = mount(
      defineComponent({
        setup: () => () =>
          h(GhostConfigProvider, { locale: 'en-GB', dir: 'rtl' }, () => [
            h(GhostConfigProvider, { portalTo: null }, () => [
              h(GhostConfigProvider, { locale: inner.value }, () =>
                h(Probe, { name: 'third' }),
              ),
              h(Probe, { name: 'second' }),
            ]),
            h(Probe, { name: 'first' }),
          ]),
      }),
    )
    expect(seen(wrapper, 'first')).toEqual({ locale: 'en-GB', dir: 'rtl' })
    expect(seen(wrapper, 'second')).toEqual({
      locale: 'en-GB',
      dir: 'rtl',
      portalTo: null,
    })
    expect(seen(wrapper, 'third')).toEqual({
      locale: 'fr-FR',
      dir: 'rtl',
      portalTo: null,
    })

    inner.value = undefined
    await nextTick()
    expect(seen(wrapper, 'third').locale).toBe('en-GB')
  })

  it('keeps sibling scopes apart', () => {
    const wrapper = mount(
      defineComponent({
        setup: () => () => [
          h(GhostConfigProvider, { locale: 'de-DE' }, () =>
            h(Probe, { name: 'left' }),
          ),
          h(GhostConfigProvider, { locale: 'fr-FR' }, () =>
            h(Probe, { name: 'right' }),
          ),
          h(Probe, { name: 'outside' }),
        ],
      }),
    )
    expect(seen(wrapper, 'left')).toEqual({ locale: 'de-DE' })
    expect(seen(wrapper, 'right')).toEqual({ locale: 'fr-FR' })
    expect(seen(wrapper, 'outside')).toEqual({})
  })
})

describe('provideGhostConfig', () => {
  it('accepts an object, a ref and a getter in setup', async () => {
    const locale = ref('de-DE')
    const options = shallowRef<GhostConfigOptions>({ locale: 'fr-FR' })
    const scope = (provideOptions: () => void, name: string): Component =>
      defineComponent({
        setup() {
          provideOptions()
          return () => h(Probe, { name })
        },
      })
    const Root = defineComponent({
      setup: () => () => [
        h(
          scope(() => {
            provideGhostConfig({ dir: 'rtl' })
          }, 'object'),
        ),
        h(ByRef),
        h(ByGetter),
      ],
    })
    const ByRef = scope(() => {
      provideGhostConfig(options)
    }, 'ref')
    const ByGetter = scope(() => {
      provideGhostConfig(() => ({ locale: locale.value }))
    }, 'getter')
    const wrapper = mount(Root)
    expect(seen(wrapper, 'object')).toEqual({ dir: 'rtl' })
    expect(seen(wrapper, 'ref')).toEqual({ locale: 'fr-FR' })
    expect(seen(wrapper, 'getter')).toEqual({ locale: 'de-DE' })

    locale.value = 'en-GB'
    options.value = { portalTo: null }
    await nextTick()
    expect(seen(wrapper, 'ref')).toEqual({ portalTo: null })
    expect(seen(wrapper, 'getter')).toEqual({ locale: 'en-GB' })
  })

  it('serves a whole application, below which a component still overrides', () => {
    const host = document.createElement('div')
    const app = createApp({
      render: () => [
        h(Probe, { name: 'app' }),
        h(GhostConfigProvider, { locale: 'fr-FR' }, () =>
          h(Probe, { name: 'inner' }),
        ),
      ],
    })
    provideGhostConfig(() => ({ locale: 'de-DE', dir: 'rtl' }), app)
    app.mount(host)
    const text = (name: string) =>
      host.querySelector(`[data-testid="${name}"]`)?.textContent
    expect(text('app')).toBe('{"locale":"de-DE","dir":"rtl"}')
    expect(text('inner')).toBe('{"locale":"fr-FR","dir":"rtl"}')
    app.unmount()
    expect(warn).not.toHaveBeenCalled()
  })
})

describe('a component that adopts a field', () => {
  it('runs without an application, as composable tests do', () => {
    const field = effectScope().run(() => useConfigField('locale'))
    expect(field?.value).toBeUndefined()
    expect(warn).not.toHaveBeenCalled()
  })

  it('does not render again when a field it does not read changes', async () => {
    const dir = ref<'ltr' | 'rtl'>('ltr')
    const renders = vi.fn()
    const Reader = defineComponent({
      setup() {
        const locale = useConfigField('locale')
        return () => {
          renders()
          return h('p', locale.value)
        }
      },
    })
    mount(
      defineComponent({
        setup() {
          provideGhostConfig(() => ({ locale: 'de-DE', dir: dir.value }))
          return () => h(Reader)
        },
      }),
    )
    dir.value = 'rtl'
    await nextTick()
    expect(renders).toHaveBeenCalledTimes(1)
  })

  it('never emits a model update when the locale changes', async () => {
    const locale = ref('en-US')
    const updates = vi.fn()
    const wrapper = mount(
      defineComponent({
        setup: () => () =>
          h(GhostConfigProvider, { locale: locale.value }, () => [
            h(GhostNumberInput, {
              modelValue: 1234.5,
              'onUpdate:modelValue': updates,
            }),
            h(
              GhostCalendar,
              {
                modelValue: new CalendarDate(2024, 6, 14),
                'onUpdate:modelValue': updates,
                'onUpdate:visibleMonth': updates,
              },
              () => [h(GhostCalendarHeading), h(GhostCalendarGrid)],
            ),
          ]),
      }),
    )
    const input = wrapper.get<HTMLInputElement>('input[inputmode]')
    expect(input.element.value).toBe('1,234.5')
    expect(wrapper.text()).toContain('June 2024')

    locale.value = 'de-DE'
    await nextTick()
    expect(input.element.value).toBe('1.234,5')
    expect(wrapper.text()).toContain('Juni 2024')
    expect(updates).not.toHaveBeenCalled()
  })

  it('moves mounted portal content when the provider target changes', async () => {
    document.body.innerHTML = '<div id="one"></div><div id="two"></div>'
    const portalTo = ref<string | null>('#one')
    const wrapper = mount(
      defineComponent({
        setup: () => () =>
          h('main', [
            h(GhostConfigProvider, { portalTo: portalTo.value }, () =>
              h(GhostPortal, null, () => h('p', { id: 'moved' }, 'Notice')),
            ),
          ]),
      }),
      { attachTo: document.body },
    )
    await nextTick()
    const parent = () => document.getElementById('moved')?.parentElement
    expect(parent()?.id).toBe('one')
    portalTo.value = '#two'
    await nextTick()
    expect(parent()?.id).toBe('two')
    portalTo.value = null
    await nextTick()
    expect(parent()?.tagName).toBe('MAIN')
    wrapper.unmount()
  })
})

describe('direction and hydration', () => {
  it('reads the computed direction again once mounted', async () => {
    const Root = defineComponent({
      setup: () => () =>
        h('main', { dir: 'ltr' }, [
          h(GhostConfigProvider, { dir: 'rtl' }, () =>
            h(GhostSlider, { defaultValue: 25, 'aria-label': 'Volume' }),
          ),
        ]),
    })
    const thumb = (host: ParentNode) =>
      host.querySelector<HTMLElement>('[role="slider"]')?.getAttribute('style')

    const host = document.createElement('div')
    host.innerHTML = await renderToString(createSSRApp(Root))
    document.body.append(host)
    expect(thumb(host)).toContain('translate(50%, -50%)')

    const app = createSSRApp(Root)
    app.mount(host)
    await nextTick()
    // The CSS direction is what the reader sees, so it wins over the provider.
    expect(thumb(host)).toContain('translate(-50%, -50%)')
    expect(warn).not.toHaveBeenCalled()
    app.unmount()
  })

  it('hydrates localized markup without a mismatch', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    const Root = defineComponent({
      setup: () => () =>
        h(GhostConfigProvider, { locale: 'de-DE', dir: 'rtl' }, () => [
          h(GhostNumberInput, { defaultValue: 1234.5 }),
          h(
            GhostCalendar,
            {
              defaultVisibleMonth: new CalendarDate(2024, 6, 1),
              today: new CalendarDate(2024, 6, 3),
            },
            () => [h(GhostCalendarHeading), h(GhostCalendarGrid)],
          ),
        ]),
    })
    const host = document.createElement('div')
    host.innerHTML = await renderToString(createSSRApp(Root))
    document.body.append(host)
    expect(host.textContent).toContain('Juni 2024')
    const heading = host.querySelector('[data-part="heading"]')
    const app = createSSRApp(Root)
    app.mount(host)
    await nextTick()
    expect(host.querySelector('[data-part="heading"]')).toBe(heading)
    expect(host.textContent).toContain('Juni 2024')
    expect(warn).not.toHaveBeenCalled()
    expect(error).not.toHaveBeenCalled()
    app.unmount()
    error.mockRestore()
  })
})
