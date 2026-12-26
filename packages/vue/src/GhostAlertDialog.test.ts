import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  createSSRApp,
  defineComponent,
  h,
  nextTick,
  ref,
  shallowRef,
} from 'vue'
import { renderToString } from 'vue/server-renderer'

import type { GhostAlertDialogProps } from './ghost-alert-dialog'
import GhostAlertDialog from './GhostAlertDialog.vue'
import GhostDialog from './GhostDialog.vue'
import GhostDialogClose from './GhostDialogClose.vue'
import GhostDialogContent from './GhostDialogContent.vue'
import GhostDialogTitle from './GhostDialogTitle.vue'
import GhostDialogTrigger from './GhostDialogTrigger.vue'
import GhostDrawer from './GhostDrawer.vue'
import GhostDrawerContent from './GhostDrawerContent.vue'
import GhostDrawerTitle from './GhostDrawerTitle.vue'

const texts = {
  title: 'Delete workspace?',
  description: 'This cannot be undone.',
  confirmLabel: 'Delete workspace',
}

const warn = vi.spyOn(console, 'warn')
let mounted: { unmount: () => void }[] = []

beforeEach(() => {
  warn.mockReset()
})

afterEach(() => {
  for (const wrapper of mounted) wrapper.unmount()
  mounted = []
  document.body.innerHTML = ''
})

function track<T extends { unmount: () => void }>(wrapper: T): T {
  mounted.push(wrapper)
  return wrapper
}

/** An action whose promises are settled by hand, in any order. */
function deferredAction() {
  const calls: { resolve: () => void; reject: (error: unknown) => void }[] = []
  const action = vi.fn(
    () =>
      new Promise<void>((resolve, reject) => {
        calls.push({ resolve, reject })
      }),
  )
  return { action, calls }
}

function mountDialog(
  props: Partial<GhostAlertDialogProps> = {},
  options: {
    slots?: Record<string, unknown>
    attrs?: Record<string, unknown>
  } = {},
) {
  const log: string[] = []
  const wrapper = track(
    mount(GhostAlertDialog, {
      attachTo: document.body,
      props: { ...texts, action: () => undefined, ...props },
      attrs: {
        ...options.attrs,
        onCancel: () => log.push('cancel'),
        'onUpdate:open': (open: boolean) => log.push(`open ${String(open)}`),
      },
      slots: {
        trigger: () => h(GhostDialogTrigger, () => 'Open'),
        ...options.slots,
      },
    }),
  )
  return { wrapper, log }
}

function part(name: string): HTMLElement {
  const element = document.querySelector<HTMLElement>(`[data-part="${name}"]`)
  if (!element) throw new Error(`No ${name}`)
  return element
}

const dialog = () => document.querySelector<HTMLElement>('[role="alertdialog"]')
const status = () => dialog()?.querySelector('[role="status"]')?.textContent

async function flush(): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve))
}

async function press(name: string): Promise<void> {
  part(name).click()
  await flush()
}

async function escape(): Promise<void> {
  document.activeElement?.dispatchEvent(
    new KeyboardEvent('keydown', {
      key: 'Escape',
      bubbles: true,
      cancelable: true,
    }),
  )
  await flush()
}

async function openDialog(): Promise<void> {
  part('trigger').focus()
  await press('trigger')
}

describe('GhostAlertDialog', () => {
  it('is an alert dialog named by the title and described by the description', async () => {
    mountDialog({}, { attrs: { id: 'mine', class: 'my-dialog' } })
    expect(dialog()).toBeNull()
    await openDialog()
    const surface = dialog()
    expect(surface?.id).toBe('mine')
    expect(surface?.className).toBe(
      'ghost-dialog-content my-dialog ghost-alert-dialog-content',
    )
    expect(surface?.getAttribute('aria-modal')).toBe('true')
    expect(surface?.getAttribute('aria-labelledby')).toBe(part('title').id)
    expect(surface?.getAttribute('aria-describedby')).toBe(
      part('description').id,
    )
    expect(part('title').textContent).toBe('Delete workspace?')
    expect(part('description').textContent).toBe('This cannot be undone.')
    expect(part('overlay').className).toBe(
      'ghost-dialog-overlay ghost-alert-dialog-overlay',
    )
    // Rendered empty from the start, so text that arrives is announced.
    expect(part('error').getAttribute('role')).toBe('alert')
    expect(part('error').childNodes).toHaveLength(0)
    expect(document.querySelector('[data-part="body"]')).toBeNull()
    expect(
      [...part('actions').children].map((button) => button.textContent),
    ).toEqual(['Cancel', 'Delete workspace'])
    expect(warn).not.toHaveBeenCalled()
  })

  it('starts focus on Cancel, also with a control in the slot', async () => {
    mountDialog({}, { slots: { default: () => h('input') } })
    await openDialog()
    expect(document.activeElement).toBe(part('cancel'))
  })

  it('lets [data-autofocus] in the slot win over Cancel, unless it is disabled', async () => {
    const disabled = ref(false)
    mountDialog(
      {},
      {
        slots: {
          default: () => [
            h('a', { href: '#more' }, 'More'),
            h('input', { 'data-autofocus': '', disabled: disabled.value }),
          ],
        },
      },
    )
    await openDialog()
    expect(document.activeElement).toBe(document.querySelector('input'))
    await press('cancel')
    disabled.value = true
    await openDialog()
    expect(document.activeElement).toBe(part('cancel'))
  })

  it('emits cancel, then update:open, once for Cancel, Escape and a close control', async () => {
    const { log } = mountDialog(
      {},
      {
        slots: {
          default: () => h(GhostDialogClose, { id: 'x' }, () => 'Close'),
        },
      },
    )
    const ways = [() => press('cancel'), escape, () => press('close')]
    for (const way of ways) {
      log.length = 0
      await openDialog()
      expect(log).toEqual(['open true'])
      await way()
      expect(log).toEqual(['open true', 'cancel', 'open false'])
      expect(dialog()).toBeNull()
      expect(document.activeElement).toBe(part('trigger'))
    }
  })

  it('does nothing when the backdrop is pressed', async () => {
    const { log } = mountDialog()
    await openDialog()
    part('overlay').dispatchEvent(
      new MouseEvent('pointerdown', { bubbles: true }),
    )
    await flush()
    expect(dialog()).not.toBeNull()
    expect(log).toEqual(['open true'])
  })

  it('runs a synchronous action once and closes without a pending state', async () => {
    const action = vi.fn(() => 'ignored')
    const { log } = mountDialog({ action })
    await openDialog()
    part('confirm').click()
    part('confirm').click()
    await nextTick()
    expect(dialog()?.hasAttribute('data-pending')).toBeFalsy()
    await flush()
    expect(action).toHaveBeenCalledTimes(1)
    expect(action).toHaveBeenCalledWith()
    expect(dialog()).toBeNull()
    expect(log).toEqual(['open true', 'open false'])
  })

  it('blocks everything but the app while the action runs', async () => {
    const { action, calls } = deferredAction()
    const { log } = mountDialog(
      { action },
      {
        slots: {
          default: ({ pending }: { pending: boolean }) => [
            h('output', String(pending)),
            h(GhostDialogClose, () => 'Close'),
          ],
        },
      },
    )
    await openDialog()
    expect(document.querySelector('output')?.textContent).toBe('false')
    await press('confirm')
    expect(dialog()?.getAttribute('data-pending')).toBe('')
    expect(status()).toBe('Working')
    expect(document.querySelector('output')?.textContent).toBe('true')
    for (const name of ['cancel', 'confirm']) {
      expect(part(name).getAttribute('aria-disabled')).toBe('true')
      expect(part(name).hasAttribute('disabled')).toBe(false)
    }
    expect(part('confirm').textContent).toBe('Delete workspace')
    expect(part('confirm').getAttribute('data-state')).toBe('loading')
    expect(document.activeElement).toBe(part('confirm'))

    await press('confirm')
    await press('cancel')
    await press('close')
    await escape()
    expect(action).toHaveBeenCalledTimes(1)
    expect(log).toEqual(['open true'])

    calls[0]?.resolve()
    await flush()
    expect(dialog()).toBeNull()
    expect(log).toEqual(['open true', 'open false'])
    expect(document.activeElement).toBe(part('trigger'))
  })

  it('accepts any thenable', async () => {
    const { log } = mountDialog({
      action: () => ({
        then(resolve: () => void) {
          setTimeout(resolve, 5)
        },
      }),
    })
    await openDialog()
    part('confirm').click()
    await nextTick()
    expect(dialog()?.getAttribute('data-pending')).toBe('')
    await vi.waitFor(() => {
      expect(log).toEqual(['open true', 'open false'])
    })
  })

  it('stays open after a failure, announces an equal second one, and retries', async () => {
    const { action, calls } = deferredAction()
    mountDialog({ action })
    await openDialog()
    const seen: string[] = []
    const observer = new MutationObserver(() => {
      seen.push(part('error').textContent)
    })
    observer.observe(part('error'), { childList: true, characterData: true })

    for (const attempt of [0, 1]) {
      await press('confirm')
      expect(part('error').textContent).toBe('')
      calls[attempt]?.reject(new Error('offline'))
      await flush()
      expect(part('error').textContent).toBe('That did not work. Try again.')
      expect(dialog()?.hasAttribute('data-pending')).toBe(false)
      expect(status()).toBe('')
      expect(part('confirm').getAttribute('aria-disabled')).toBeNull()
      expect(document.activeElement).toBe(part('confirm'))
    }
    expect(seen).toEqual([
      'That did not work. Try again.',
      '',
      'That did not work. Try again.',
    ])
    expect(warn).toHaveBeenCalledTimes(2)
    expect(warn.mock.calls[0]?.[0]).toContain('GHOST215')
    expect(warn.mock.calls[0]?.[0]).toContain('Error: offline')

    await press('confirm')
    calls[2]?.resolve()
    await flush()
    expect(dialog()).toBeNull()
    observer.disconnect()
  })

  it('announces two equal failures of a synchronous action too', async () => {
    warn.mockImplementation(() => undefined)
    mountDialog({
      action: () => {
        throw new Error('no')
      },
    })
    await openDialog()
    await press('confirm')
    const first = part('error').firstChild
    expect(first?.textContent).toBe('That did not work. Try again.')
    await press('confirm')
    expect(part('error').textContent).toBe('That did not work. Try again.')
    expect(part('error').firstChild).not.toBe(first)
  })

  it('passes the error once to the function form of failed', async () => {
    warn.mockImplementation(() => undefined)
    const failed = vi.fn((error: unknown) => `Reason: ${String(error)}`)
    mountDialog({
      messages: { cancel: 'Keep', pending: 'Deleting', failed },
      action: () => Promise.reject(new Error('quota')),
    })
    await openDialog()
    expect(part('cancel').textContent).toBe('Keep')
    await press('confirm')
    expect(part('error').textContent).toBe('Reason: Error: quota')
    expect(failed).toHaveBeenCalledTimes(1)
  })

  it('opens without the last error', async () => {
    warn.mockImplementation(() => undefined)
    mountDialog({ action: () => Promise.reject(new Error('no')) })
    await openDialog()
    await press('confirm')
    expect(part('error').textContent).not.toBe('')
    await press('cancel')
    await openDialog()
    expect(part('error').textContent).toBe('')
  })

  it.each(['resolve', 'reject'] as const)(
    'ignores a late %s after the app closed and reopened the dialog',
    async (outcome) => {
      warn.mockImplementation(() => undefined)
      const { action, calls } = deferredAction()
      const { wrapper, log } = mountDialog({ action, open: true })
      await flush()
      await press('confirm')
      await wrapper.setProps({ open: false })
      expect(dialog()).toBeNull()
      expect(log).toEqual([])
      await wrapper.setProps({ open: true })
      await flush()
      expect(dialog()?.hasAttribute('data-pending')).toBe(false)

      calls[0]?.[outcome](new Error('late'))
      await flush()
      expect(log).toEqual([])
      expect(dialog()).not.toBeNull()
      expect(part('error').textContent).toBe('')

      // The new opening has its own confirmation, whatever the first one did.
      await press('confirm')
      expect(action).toHaveBeenCalledTimes(2)
      calls[1]?.resolve()
      await flush()
      expect(log).toEqual(['open false'])
    },
  )

  it('goes back to its open state when a controlled parent keeps it open', async () => {
    const { action, calls } = deferredAction()
    const { log } = mountDialog({ action, open: true })
    await flush()
    await press('confirm')
    calls[0]?.resolve()
    await flush()
    expect(log).toEqual(['open false'])
    expect(dialog()?.hasAttribute('data-pending')).toBe(false)
    expect(part('confirm').getAttribute('aria-disabled')).toBeNull()
    await press('confirm')
    expect(action).toHaveBeenCalledTimes(2)
    calls[1]?.resolve()
    await flush()
    await press('cancel')
    expect(log).toEqual(['open false', 'open false', 'cancel', 'open false'])
    expect(dialog()).not.toBeNull()
  })

  it('blocks confirming while confirmDisabled, and keeps the button focusable', async () => {
    const action = vi.fn()
    const { wrapper } = mountDialog({ action, confirmDisabled: true })
    await openDialog()
    expect(part('confirm').getAttribute('aria-disabled')).toBe('true')
    expect(part('confirm').hasAttribute('disabled')).toBe(false)
    expect(part('cancel').getAttribute('aria-disabled')).toBeNull()
    await press('confirm')
    expect(action).not.toHaveBeenCalled()
    await wrapper.setProps({ confirmDisabled: false })
    expect(part('confirm').getAttribute('aria-disabled')).toBeNull()
    await press('confirm')
    expect(action).toHaveBeenCalledTimes(1)
  })

  it('closes after the action removed the opener, and asks returnFocus then', async () => {
    const rows = ref(['a', 'b'])
    const seen: number[] = []
    const App = defineComponent({
      setup() {
        const open = shallowRef(false)
        return () => [
          h('h2', { id: 'heading', tabindex: -1 }, 'Rows'),
          rows.value.map((row) =>
            h(
              'button',
              { key: row, id: row, onClick: () => (open.value = true) },
              row,
            ),
          ),
          h(GhostAlertDialog, {
            ...texts,
            open: open.value,
            'onUpdate:open': (next: boolean) => {
              open.value = next
            },
            action: async () => {
              await Promise.resolve()
              rows.value = ['b']
            },
            returnFocus: () => {
              seen.push(document.querySelectorAll('button#a').length)
              return rows.value.includes('a')
                ? null
                : document.querySelector<HTMLElement>('#heading')
            },
          }),
        ]
      },
    })
    track(mount(App, { attachTo: document.body }))
    const opener = document.querySelector<HTMLElement>('#a')
    opener?.focus()
    opener?.click()
    await flush()
    await press('cancel')
    expect(document.activeElement).toBe(opener)
    opener?.click()
    await flush()
    await press('confirm')
    expect(seen).toEqual([1, 0])
    expect(document.activeElement?.id).toBe('heading')
  })

  it('moves focus and emits nothing when the action unmounts the dialog', async () => {
    const present = ref(true)
    const log: string[] = []
    const App = defineComponent({
      setup() {
        return () => [
          h('h2', { id: 'heading', tabindex: -1 }, 'Rows'),
          present.value
            ? h('div', [
                h(
                  GhostAlertDialog,
                  {
                    ...texts,
                    action: async () => {
                      await Promise.resolve()
                      present.value = false
                    },
                    returnFocus: () =>
                      present.value
                        ? null
                        : document.querySelector<HTMLElement>('#heading'),
                    onCancel: () => log.push('cancel'),
                    'onUpdate:open': (open: boolean) =>
                      log.push(`open ${String(open)}`),
                  },
                  {
                    trigger: () => h(GhostDialogTrigger, () => 'Delete'),
                  },
                ),
              ])
            : null,
        ]
      },
    })
    track(mount(App, { attachTo: document.body }))
    await openDialog()
    await press('confirm')
    expect(dialog()).toBeNull()
    expect(log).toEqual(['open true'])
    expect(document.activeElement?.id).toBe('heading')
    expect(document.querySelector('[inert]')).toBeNull()
  })

  it.each([
    ['dialog', GhostDialog, GhostDialogContent, GhostDialogTitle],
    ['drawer', GhostDrawer, GhostDrawerContent, GhostDrawerTitle],
  ] as const)(
    'closes alone when it is nested in a %s',
    async (_name, Root, Content, Title) => {
      const outerOpen: boolean[] = []
      track(
        mount(
          defineComponent({
            setup: () => () =>
              h(
                Root,
                {
                  defaultOpen: true,
                  'onUpdate:open': (open: boolean) => outerOpen.push(open),
                },
                () =>
                  h(Content, { id: 'outer' }, () => [
                    h(Title, () => 'Outer'),
                    h(
                      GhostAlertDialog,
                      { ...texts, action: () => undefined },
                      {
                        trigger: () =>
                          h(GhostDialogTrigger, { id: 'opener' }, () => 'Open'),
                      },
                    ),
                  ]),
              ),
          }),
          { attachTo: document.body },
        ),
      )
      await flush()
      const opener = document.querySelector<HTMLElement>('#opener')
      opener?.focus()
      opener?.click()
      await flush()
      expect(document.activeElement).toBe(part('cancel'))
      await escape()
      expect(dialog()).toBeNull()
      expect(document.activeElement).toBe(opener)
      expect(document.querySelector('#outer')).not.toBeNull()
      expect(outerOpen).toEqual([])
    },
  )

  it('renders on the server without running the action', async () => {
    const action = vi.fn()
    const context: { teleports?: Record<string, string> } = {}
    const html = await renderToString(
      createSSRApp({
        render: () =>
          h(
            GhostAlertDialog,
            { ...texts, action, defaultOpen: true },
            { trigger: () => h(GhostDialogTrigger, () => 'Open') },
          ),
      }),
      context,
    )
    expect(html).toContain('aria-haspopup="dialog"')
    expect(html + JSON.stringify(context.teleports ?? {})).toContain(
      'Delete workspace?',
    )
    expect(action).not.toHaveBeenCalled()
  })
})
