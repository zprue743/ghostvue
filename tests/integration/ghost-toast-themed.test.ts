import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'

import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import { defineComponent, h, ref, shallowReactive, type VNodeChild } from 'vue'
import { afterEach, describe, expect, it, vi } from 'vitest'

import {
  GhostToastClose,
  GhostToastProvider,
  GhostToastTitle,
  useGhostToast,
  type GhostToastViewportItemSlotProps,
  type UseGhostToastReturn,
} from '../../packages/vue/src'
import {
  GhostToast,
  type GhostToastExposed,
  type GhostToastTone,
} from '../../packages/themes/src/ghost-toast'
import {
  GhostToastViewport,
  type GhostToastPlacement,
  type GhostToastViewportExposed,
} from '../../packages/themes/src/ghost-toast-viewport'

afterEach(() => {
  vi.useRealTimers()
  document.body.innerHTML = ''
})

// Registered after the cleanup hook so it runs first (hooks run in stack order).
enableAutoUnmount(afterEach)

function stripComments(css: string): string {
  return css.replace(/\/\*[\s\S]*?\*\//g, '')
}

interface HarnessOptions {
  viewportProps?: Record<string, unknown>
  viewportSlots?: Record<string, (props: never) => VNodeChild>
}

function mountThemed(options: HarnessOptions = {}) {
  let captured: UseGhostToastReturn | undefined
  const Capture = defineComponent({
    setup() {
      captured = useGhostToast()
      return () => null
    },
  })
  const viewportRef = ref<GhostToastViewportExposed | null>(null)
  const wrapper = mount(
    defineComponent({
      setup() {
        return () =>
          h(GhostToastProvider, null, () => [
            h(Capture),
            h(
              GhostToastViewport,
              { ref: viewportRef, ...options.viewportProps },
              options.viewportSlots,
            ),
          ])
      },
    }),
    { attachTo: document.body },
  )
  return {
    wrapper,
    viewportRef,
    get api(): UseGhostToastReturn {
      if (!captured) throw new Error('useGhostToast was not captured')
      return captured
    },
  }
}

/** Themed stack whose `toast` slot picks each toast's tone by id. */
function mountToned(toneFor: (id: string) => GhostToastTone | undefined) {
  return mountThemed({
    viewportSlots: {
      toast: ({ toast }: GhostToastViewportItemSlotProps) =>
        h(GhostToast, { toast, tone: toneFor(toast.id) }, () =>
          h(GhostToastTitle, null, () => toast.title),
        ),
    },
  })
}

function region(): HTMLElement {
  const element = document.querySelector<HTMLElement>('[data-part="viewport"]')
  if (!element) throw new Error('viewport not rendered')
  return element
}

function toastRoots(): HTMLElement[] {
  return [...document.querySelectorAll<HTMLElement>('[data-ghost-toast]')]
}

describe('themed GhostToastViewport', () => {
  it('portals a themed, named region and exposes its element', async () => {
    const { viewportRef } = mountThemed({
      viewportProps: { class: 'app-toasts' },
    })
    await flushPromises()

    const host = region()
    expect(host.parentElement).toBe(document.body)
    expect(host.getAttribute('role')).toBe('region')
    expect(host.getAttribute('aria-label')).toBe('Notifications')
    expect(host.hasAttribute('data-ghost-live')).toBe(true)
    expect(host.hasAttribute('data-themed')).toBe(true)
    expect(host.hasAttribute('data-inline')).toBe(false)
    expect(host.classList.contains('ghost-toast-viewport')).toBe(true)
    expect(host.classList.contains('app-toasts')).toBe(true)
    expect(viewportRef.value?.element).toBe(host)
  })

  it('sets data-placement for every corner but the default one', async () => {
    const corners: [GhostToastPlacement | undefined, string | null][] = [
      [undefined, null],
      ['bottom-end', null],
      ['top', 'top'],
      ['bottom-start', 'bottom-start'],
    ]
    for (const [placement, attribute] of corners) {
      const { wrapper } = mountThemed({ viewportProps: { placement } })
      await flushPromises()
      expect(region().getAttribute('data-placement')).toBe(attribute)
      wrapper.unmount()
    }

    // The layout around an in-place viewport places it.
    mountThemed({ viewportProps: { placement: 'top', portal: false } })
    await flushPromises()
    expect(region().hasAttribute('data-placement')).toBe(false)
  })

  it('marks an in-place viewport with data-inline and forwards `as`', async () => {
    const { wrapper } = mountThemed({
      viewportProps: { portal: false, as: 'section' },
    })
    await flushPromises()

    const host = region()
    expect((wrapper.element as Element).contains(host)).toBe(true)
    expect(host.tagName).toBe('SECTION')
    expect(host.hasAttribute('data-inline')).toBe(true)
  })

  it('renders records as themed toasts and maps type error to the danger tone', async () => {
    const { api } = mountThemed()
    await flushPromises()

    api.toast({ id: 'info', title: 'Saved', description: 'Stored.' })
    api.toast({
      id: 'error',
      type: 'error',
      title: 'Sync failed',
      action: { label: 'Retry', onClick: () => undefined },
    })
    await flushPromises()

    const [info, error] = toastRoots()
    expect(info?.hasAttribute('data-themed')).toBe(true)
    expect(info?.hasAttribute('data-tone')).toBe(false)
    expect(info?.hasAttribute('data-variant')).toBe(false)
    expect(info?.querySelector('[data-part="title"]')?.textContent).toBe(
      'Saved',
    )
    expect(info?.querySelector('[data-part="description"]')?.textContent).toBe(
      'Stored.',
    )
    expect(info?.querySelector('[data-part="action"]')).toBeNull()

    expect(error?.getAttribute('data-tone')).toBe('danger')
    expect(error?.getAttribute('data-type')).toBe('error')
    expect(error?.querySelector('[data-part="action"]')?.textContent).toBe(
      'Retry',
    )
  })

  it('keeps headless behavior: the action runs onClick and the icon close dismisses', async () => {
    const onClick = vi.fn()
    const onDismiss = vi.fn()
    const { api } = mountThemed()
    await flushPromises()

    api.toast({
      id: 'job',
      title: 'Export ready',
      action: { label: 'Open', onClick },
      onDismiss,
    })
    await flushPromises()

    const root = toastRoots()[0]
    root?.querySelector<HTMLButtonElement>('[data-part="action"]')?.click()
    expect(onClick).toHaveBeenCalledTimes(1)
    expect(toastRoots()).toHaveLength(1)

    const close = root?.querySelector<HTMLButtonElement>('[data-part="close"]')
    expect(close?.getAttribute('type')).toBe('button')
    expect(close?.getAttribute('aria-label')).toBe('Dismiss')
    expect(close?.querySelector('svg')?.getAttribute('aria-hidden')).toBe(
      'true',
    )
    close?.click()
    await flushPromises()
    expect(toastRoots()).toHaveLength(0)
    expect(onDismiss).toHaveBeenCalledTimes(1)
  })

  it('auto-dismisses informational toasts on the headless timer', async () => {
    vi.useFakeTimers()
    const { api } = mountThemed()
    await flushPromises()

    api.toast({ title: 'Saved' })
    await flushPromises()
    expect(toastRoots()).toHaveLength(1)

    vi.advanceTimersByTime(7_999)
    await flushPromises()
    expect(toastRoots()).toHaveLength(1)
    vi.advanceTimersByTime(1)
    await flushPromises()
    expect(toastRoots()).toHaveLength(0)
  })

  it('patches the same element on update so the enter animation does not replay (T7)', async () => {
    const { api } = mountThemed()
    await flushPromises()

    api.toast({ id: 'sync', type: 'error', title: 'Sync failed' })
    api.toast({ id: 'other', title: 'Other' })
    await flushPromises()
    const [before, other] = toastRoots()
    expect(before?.getAttribute('data-tone')).toBe('danger')

    api.update('sync', { type: 'default', title: 'Sync complete' })
    await flushPromises()
    const [after, otherAfter] = toastRoots()
    expect(after).toBe(before)
    expect(otherAfter).toBe(other)
    expect(after?.hasAttribute('data-tone')).toBe(false)
    expect(after?.querySelector('[data-part="title"]')?.textContent).toBe(
      'Sync complete',
    )

    // A repeated toast() with the same id merges into the same element too.
    api.toast({ id: 'sync', title: 'Sync complete again' })
    await flushPromises()
    expect(toastRoots()[0]).toBe(before)
    expect(toastRoots()).toHaveLength(2)
  })

  it('lets a consumer toast slot render themed toasts with variant and tone', async () => {
    const toastRef = ref<GhostToastExposed | null>(null)
    const { api } = mountThemed({
      viewportSlots: {
        toast: ({ toast }: GhostToastViewportItemSlotProps) =>
          h(
            GhostToast,
            {
              ref: toastRef,
              toast,
              variant: 'solid',
              tone: 'accent',
              class: 'custom-toast',
            },
            () => [
              h(GhostToastTitle, null, () => toast.title),
              h(GhostToastClose, null, () => 'Close'),
            ],
          ),
      },
    })
    await flushPromises()

    api.toast({ id: 'a', type: 'error', title: 'Invited' })
    await flushPromises()

    const root = toastRoots()[0]
    expect(root?.getAttribute('data-variant')).toBe('solid')
    // An explicit tone wins over the type-derived default.
    expect(root?.getAttribute('data-tone')).toBe('accent')
    expect(root?.classList.contains('ghost-toast')).toBe(true)
    expect(root?.classList.contains('custom-toast')).toBe(true)
    expect(toastRef.value?.element).toBe(root)
    expect(root?.querySelector('[data-part="close"]')?.textContent).toBe(
      'Close',
    )
  })

  it.each(['success', 'warning'] as const)(
    'renders an explicit %s tone on default and error records',
    async (tone) => {
      const { api } = mountToned(() => tone)
      await flushPromises()

      api.toast({ id: 'default', title: 'Default' })
      api.toast({ id: 'error', type: 'error', title: 'Error' })
      await flushPromises()

      const [plain, error] = toastRoots()
      expect(plain?.getAttribute('data-tone')).toBe(tone)
      expect(plain?.hasAttribute('data-type')).toBe(false)
      expect(error?.getAttribute('data-tone')).toBe(tone)
      expect(error?.getAttribute('data-type')).toBe('error')
      for (const root of [plain, error]) {
        expect(root?.hasAttribute('role')).toBe(false)
      }
    },
  )

  it('picks the tone from the type without a slot, and lets an explicit tone win', async () => {
    const { api } = mountThemed({ viewportProps: { portal: false } })
    const hooks = () =>
      toastRoots().map((root) => [root.dataset['type'], root.dataset['tone']])
    await flushPromises()
    for (const type of ['success', 'warning', 'error'] as const) {
      api.toast({ id: type, type, title: type })
    }
    await flushPromises()
    expect(hooks()).toEqual([
      ['success', 'success'],
      ['warning', 'warning'],
      ['error', 'danger'],
    ])
    const [root] = toastRoots()
    api.update('success', { type: 'default' })
    await flushPromises()
    expect(toastRoots()[0]).toBe(root)
    expect(hooks()[0]).toEqual([undefined, undefined])
    // A type adds no role, icon or hidden text.
    for (const toast of toastRoots()) {
      expect(toast.hasAttribute('role')).toBe(false)
      expect(toast.querySelectorAll('svg')).toHaveLength(1)
    }
    api.dismissAll()

    const toned = mountToned(() => 'accent')
    await flushPromises()
    toned.api.toast({ type: 'warning', title: 'Warning' })
    await flushPromises()
    expect(hooks()).toEqual([['warning', 'accent']])
  })

  it('omits data-tone for an explicit neutral tone, even on an error record', async () => {
    const { api } = mountToned(() => 'neutral')
    await flushPromises()
    api.toast({ id: 'default', title: 'Default' })
    api.toast({ id: 'error', type: 'error', title: 'Error' })
    await flushPromises()
    for (const root of toastRoots()) {
      expect(root.hasAttribute('data-tone')).toBe(false)
    }
  })

  it.each(['success', 'warning'] as const)(
    'keeps persistence on type, not on the %s tone',
    async (tone) => {
      vi.useFakeTimers()
      const { api } = mountToned(() => tone)
      await flushPromises()

      api.toast({ id: 'default', title: 'Default' })
      api.toast({ id: 'error', type: 'error', title: 'Error' })
      await flushPromises()

      vi.advanceTimersByTime(7_999)
      await flushPromises()
      expect(toastRoots()).toHaveLength(2)
      vi.advanceTimersByTime(1)
      await flushPromises()
      expect(toastRoots().map((root) => root.textContent)).toEqual(['Error'])
      vi.advanceTimersByTime(60_000)
      await flushPromises()
      expect(toastRoots()).toHaveLength(1)
    },
  )

  it.each(['success', 'warning'] as const)(
    'keeps announcement on urgency, not on the %s tone',
    async (tone) => {
      const { api } = mountToned(() => tone)
      await flushPromises()
      const announced = () =>
        ['polite', 'assertive'].map(
          (region) =>
            document.querySelector(`[data-part="announcer-${region}"]`)
              ?.textContent,
        )

      api.toast({ title: 'Saved' })
      await flushPromises()
      // The tone is not part of the announced string.
      expect(announced()).toEqual(['Saved', ''])

      api.toast({ title: 'Connection lost', urgency: 'urgent' })
      await flushPromises()
      expect(announced()[1]).toBe('Connection lost')
      expect(announced()[0]).not.toContain('Connection lost')
    },
  )

  it('patches the same element when the app changes a tone', async () => {
    const tones = shallowReactive(new Map<string, GhostToastTone>())
    const { api } = mountToned((id) => tones.get(id))
    await flushPromises()

    tones.set('backup', 'warning')
    api.toast({ id: 'backup', title: 'Backup running late' })
    api.toast({ id: 'other', title: 'Other' })
    await flushPromises()
    const [backup, other] = toastRoots()
    expect(backup?.getAttribute('data-tone')).toBe('warning')
    // No entry: the default from `type` still applies.
    expect(other?.hasAttribute('data-tone')).toBe(false)

    tones.set('backup', 'success')
    await flushPromises()
    expect(toastRoots()[0]).toBe(backup)
    expect(backup?.getAttribute('data-tone')).toBe('success')
  })

  it('forwards a consumer default slot that replaces the whole stack', async () => {
    const { api } = mountThemed({
      viewportSlots: {
        default: ({
          toasts,
        }: {
          toasts: readonly { id: string; title: string }[]
        }) =>
          h(
            'ul',
            { class: 'custom-stack' },
            toasts.map((toast) => h('li', { key: toast.id }, toast.title)),
          ),
      },
    })
    await flushPromises()

    api.toast({ title: 'One' })
    await flushPromises()
    expect(region().querySelector('.custom-stack')?.textContent).toBe('One')
    expect(toastRoots()).toHaveLength(0)
  })
})

describe('ghost-toast.css', () => {
  it('uses semantic tokens, motion gated on reduced motion, and forced-colors fallbacks', async () => {
    const css = stripComments(
      await readFile(
        resolve(process.cwd(), 'packages/themes/src/ghost-toast.css'),
        'utf8',
      ),
    )
    expect(css).toContain('.ghost-toast-viewport[data-themed]')
    expect(css).toContain('.ghost-toast[data-themed]')
    expect(css).toContain('--ghost-elevation-3-bg')
    expect(css).not.toMatch(/#[0-9a-f]{3,8}\b/i)
    expect(css).not.toMatch(/\b(?:rgb|hsl|oklch)a?\(/i)

    expect(css.match(/@keyframes [\w-]+/g)).toEqual([
      '@keyframes ghost-toast-enter',
      '@keyframes ghost-toast-exit',
    ])
    expect(css).toContain('var(--ghost-motion-enter-duration)')
    expect(css).toContain('var(--ghost-motion-exit-duration)')
    expect(css).toContain('var(--ghost-motion-translate)')

    // Every `animation` declaration sits inside the no-preference query, so
    // prefers-reduced-motion: reduce gets no animation at all.
    const motionQuery = '@media (prefers-reduced-motion: no-preference)'
    const queryStart = css.indexOf(motionQuery)
    expect(queryStart).toBeGreaterThan(-1)
    const animationDeclarations = [...css.matchAll(/\banimation\s*:/g)]
    expect(animationDeclarations.length).toBeGreaterThan(0)
    const forcedColors = css.indexOf('@media (forced-colors: active)')
    for (const match of animationDeclarations) {
      expect(match.index).toBeGreaterThan(queryStart)
      expect(match.index).toBeLessThan(forcedColors)
    }
    expect(css).not.toContain('prefers-reduced-motion: reduce')
    expect(forcedColors).toBeGreaterThan(-1)
    expect(css).toContain('CanvasText')
  })
  it.each(['success', 'warning'] as const)(
    'maps the %s tone to its status tokens and no action-tone token',
    async (tone) => {
      const css = stripComments(
        await readFile(
          resolve(process.cwd(), 'packages/themes/src/ghost-toast.css'),
          'utf8',
        ),
      )
      const rule = new RegExp(
        String.raw`\.ghost-toast\[data-tone='${tone}'\],\s*` +
          String.raw`\.ghost-toast\[data-themed\]\[data-tone='${tone}'\]\s*\)\s*\{([^}]*)\}`,
      ).exec(css)
      if (!rule?.[1]) throw new Error(`Missing ${tone} tone rule`)
      const declarations = Object.fromEntries(
        rule[1]
          .split(';')
          .map((line) => line.trim())
          .filter(Boolean)
          .map((line) => line.split(/:\s*/)),
      ) as Record<string, string>
      const token = (name: string) => `var(--ghost-status-${tone}-${name})`
      // Only private wiring, so forced colors and consumer CSS still win.
      expect(declarations).toEqual({
        // Surface: status fg on status bg with the status border.
        '--_ghost-toast-background': token('bg'),
        '--_ghost-toast-border-color': token('border'),
        '--_ghost-toast-color': token('fg'),
        '--_ghost-toast-description-color': token('fg'),
        // Solid reads these three: the same pair swapped.
        '--_ghost-toast-tone-color': token('fg'),
        '--_ghost-toast-tone-contrast': token('bg'),
        '--_ghost-toast-tone-border': token('fg'),
      })

      const flat = new RegExp(
        String.raw`\[data-tone='${tone}'\][^{]*\[data-variant='solid'\][^{]*\{\s*--_ghost-toast-fill: none;\s*\}`,
      ).exec(css)
      if (!flat) throw new Error(`Missing flat solid ${tone} rule`)

      // Every selector has zero specificity, so source order decides: the
      // tone beats the generic toned tint, solid beats the tone, the flat fill
      // beats the solid gradient, and forced colors beat all of them.
      const order = [
        css.indexOf('.ghost-toast[data-themed][data-tone]\n'),
        rule.index,
        css.indexOf(
          '--_ghost-toast-fill: var(--ghost-gradient-action-neutral)',
        ),
        flat.index,
        css.indexOf('@media (forced-colors: active)'),
      ]
      expect(order).not.toContain(-1)
      expect([...order].sort((a, b) => a - b)).toEqual(order)
    },
  )
})
