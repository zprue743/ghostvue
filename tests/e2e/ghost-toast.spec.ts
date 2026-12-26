import type { Page } from '@playwright/test'

import { waitForExamplePreview } from '../support'
import { expectNoAxeViolations } from '../support/axe'
import { expect, playgroundTest as test } from '../support/playground'

async function openExample(page: Page, playgroundUrl: string, id: string) {
  await page.goto(`${playgroundUrl}/examples.html?id=${encodeURIComponent(id)}`)
  await expect(page.locator('[data-part="viewport"]')).toBeAttached()
}

function toasts(page: Page) {
  return page.locator('[data-ghost-toast]')
}

test.describe('GhostToast @component:GhostToast', () => {
  test('shows a toast from a nested component without moving focus and announces it politely', async ({
    page,
    playgroundUrl,
  }) => {
    await openExample(page, playgroundUrl, 'toast/basic')
    const region = page.getByRole('region', { name: 'Notifications' })
    await expect(region).toHaveAttribute('data-ghost-live', '')
    await expectNoAxeViolations(page)

    const save = page.getByRole('button', { name: 'Save draft' })
    await save.focus()
    await page.keyboard.press('Enter')
    await expect(toasts(page)).toHaveCount(1)
    await expect(save).toBeFocused()
    await expect(region).toContainText('Draft saved')
    await expect(page.locator('[data-part="announcer-polite"]')).toHaveText(
      'Draft saved Your changes are stored in this workspace.',
    )
    await expect(page.locator('[data-part="announcer-assertive"]')).toHaveText(
      '',
    )
    await expectNoAxeViolations(page)
  })

  test('auto-dismisses after eight seconds and pauses while hovered', async ({
    page,
    playgroundUrl,
  }) => {
    await page.clock.install()
    await openExample(page, playgroundUrl, 'toast/basic')
    await page.getByRole('button', { name: 'Save draft' }).click()
    const toast = toasts(page).first()
    await expect(toast).toBeVisible()

    await toast.hover()
    await page.clock.runFor(20_000)
    await expect(toast).toBeVisible()

    await page.mouse.move(0, 0)
    await page.clock.runFor(7_000)
    await expect(toast).toBeVisible()
    await page.clock.runFor(1_100)
    await expect(toasts(page)).toHaveCount(0)
  })

  test('a timed Undo waits for the keyboard and leaves by itself', async ({
    page,
    playgroundUrl,
  }) => {
    await page.clock.install()
    const preview = await waitForExamplePreview(
      page,
      playgroundUrl,
      'toast/timed-action',
    )
    const place = preview.getByText('The message from Billing')
    const archive = preview.getByRole('button', { name: 'Archive message' })
    const undo = page.getByRole('button', { name: 'Undo' })

    await archive.focus()
    await page.keyboard.press('Enter')
    await expect(place).toContainText('archive')
    await page.clock.runFor(6_000)
    await page.keyboard.press('Tab')
    await expect(undo).toBeFocused()
    await expectNoAxeViolations(page)

    // Focus pauses the countdown, so Undo is still there after its 10 seconds.
    await page.clock.runFor(20_000)
    await page.keyboard.press('Enter')
    await expect(place).toContainText('inbox')
    await expect(toasts(page)).toHaveCount(0)
    await expect(archive).toBeFocused()

    // Without hover or focus it leaves after 10 seconds. The other way remains.
    await page.keyboard.press('Enter')
    await page.mouse.move(0, 0)
    await page.clock.runFor(9_000)
    await expect(toasts(page)).toHaveCount(1)
    await page.clock.runFor(1_100)
    await expect(toasts(page)).toHaveCount(0)
    await expect(place).toContainText('archive')
    await page.keyboard.press('Enter')
    await expect(place).toContainText('inbox')
  })

  test('pauses while the page is hidden and resumes when visible', async ({
    page,
    playgroundUrl,
  }) => {
    await page.clock.install()
    await openExample(page, playgroundUrl, 'toast/basic')
    await page.getByRole('button', { name: 'Save draft' }).click()
    await expect(toasts(page)).toHaveCount(1)
    await page.mouse.move(0, 0)

    const setVisibility = (state: 'hidden' | 'visible') =>
      page.evaluate((value) => {
        Object.defineProperty(document, 'visibilityState', {
          configurable: true,
          get: () => value,
        })
        document.dispatchEvent(new Event('visibilitychange'))
      }, state)

    await page.clock.runFor(2_000)
    await setVisibility('hidden')
    await page.clock.runFor(60_000)
    await expect(toasts(page)).toHaveCount(1)

    await setVisibility('visible')
    await page.clock.runFor(5_000)
    await expect(toasts(page)).toHaveCount(1)
    await page.clock.runFor(1_100)
    await expect(toasts(page)).toHaveCount(0)
  })

  test('keeps three visible, tabs through close buttons, and returns focus on Enter, Space, and Escape', async ({
    page,
    playgroundUrl,
  }) => {
    await openExample(page, playgroundUrl, 'toast/queue-overflow')
    const dismissAll = page.getByRole('button', { name: 'Dismiss all' })
    await page.getByRole('button', { name: 'Finish five builds' }).click()
    await expect(toasts(page)).toHaveCount(3)
    await expect(toasts(page).first()).toContainText('Build api finished')
    await expectNoAxeViolations(page)

    // Enter on Close: dismisses, promotes the next build, restores focus.
    await dismissAll.focus()
    await page.keyboard.press('Tab')
    const firstClose = page.getByRole('button', {
      name: 'Dismiss: Build api finished',
    })
    await expect(firstClose).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(
      page.getByRole('button', { name: 'Dismiss: Build docs finished' }),
    ).toBeFocused()
    await page.keyboard.press('Shift+Tab')
    await expect(firstClose).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(toasts(page)).toHaveCount(3)
    await expect(toasts(page).last()).toContainText('Build worker finished')
    await expect(dismissAll).toBeFocused()
    await expect(page.locator('[data-part="announcer-polite"]')).toHaveText(
      'Build worker finished All checks passed.',
    )

    // Space on Close.
    await page.keyboard.press('Tab')
    await page.keyboard.press('Space')
    await expect(toasts(page).last()).toContainText('Build mobile finished')
    await expect(dismissAll).toBeFocused()

    // Escape anywhere in a toast dismisses only that toast.
    await page.keyboard.press('Tab')
    await page.keyboard.press('Escape')
    await expect(toasts(page)).toHaveCount(2)
    await expect(dismissAll).toBeFocused()

    await dismissAll.click()
    await expect(toasts(page)).toHaveCount(0)
  })

  test('stays operable above an open modal dialog: Escape closes only the toast (T5)', async ({
    page,
    playgroundUrl,
  }) => {
    await openExample(page, playgroundUrl, 'toast/persist-error')
    await page.getByRole('button', { name: 'Edit release notes' }).click()
    const dialog = page.getByRole('dialog', { name: 'Release notes' })
    await expect(dialog).toBeVisible()
    const publish = dialog.getByRole('button', { name: 'Publish' })
    // The same button once publishing has failed.
    const retryInDialog = dialog.getByRole('button', { name: 'Retry' })
    await publish.click()

    const region = page.getByRole('region', { name: 'Notifications' })
    await expect(region).toContainText('Publish failed')
    await expect(region).not.toHaveAttribute('inert', /.*/)
    // Urgent: assertive region only.
    await expect(page.locator('[data-part="announcer-assertive"]')).toHaveText(
      'Publish failed The server did not respond. Nothing was published.',
    )
    await expect(page.locator('[data-part="announcer-polite"]')).toHaveText('')
    await expect(retryInDialog).toBeFocused()
    await expectNoAxeViolations(page)

    // Error toasts persist; the user moves into the stack and presses Escape.
    const retry = region.getByRole('button', { name: 'Retry' })
    await retry.focus()
    await expect(retry).toBeFocused()
    await page.keyboard.press('Escape')
    await expect(toasts(page)).toHaveCount(0)
    await expect(dialog).toBeVisible()
    await expect(retryInDialog).toBeFocused()

    // Pressing a toast button is not an outside press for the dialog.
    await retryInDialog.click()
    await expect(region).toContainText('Published')
    await region.getByRole('button', { name: 'Dismiss' }).click()
    await expect(toasts(page)).toHaveCount(0)
    await publish.click()
    await region.getByRole('button', { name: 'Retry' }).click()
    await expect(dialog).toBeVisible()
    await expect(region).not.toContainText('Publish failed')
    await expect(page.locator('[data-part="announcer-polite"]')).toHaveText(
      'Published Release notes are live.',
    )

    // Close on the success toast returns focus into the dialog.
    await publish.focus()
    const close = region.getByRole('button', { name: 'Dismiss' })
    await close.focus()
    await page.keyboard.press('Enter')
    await expect(toasts(page)).toHaveCount(0)
    await expect(publish).toBeFocused()
    await expect(dialog).toBeVisible()
  })
})

test.describe('themed GhostToast @component:GhostToast', () => {
  test('renders the themed corner stack without moving focus and keeps headless keyboard behavior', async ({
    page,
    playgroundUrl,
  }) => {
    await openExample(page, playgroundUrl, 'toast/themed')
    const region = page.getByRole('region', { name: 'Notifications' })
    const polite = page.locator('[data-part="announcer-polite"]')
    await expect(region).toHaveAttribute('data-themed', '')
    await expect(region).toHaveCSS('position', 'fixed')
    await expectNoAxeViolations(page)

    // Ordinary success: one informational toast, announced politely.
    const save = page.getByRole('button', { name: 'Save draft' })
    const sync = page.getByRole('button', { name: 'Sync files' })
    await save.focus()
    await page.keyboard.press('Enter')
    await expect(toasts(page)).toHaveCount(1)
    await expect(region).toContainText('Draft saved')
    await expect(polite).toHaveText(
      'Draft saved Your changes are stored in this workspace.',
    )
    await expect(save).toBeFocused()

    // Persistent error: danger tone, polite (not urgent) announcement.
    await sync.focus()
    await page.keyboard.press('Space')
    await expect(toasts(page)).toHaveCount(2)
    await expect(sync).toBeFocused()
    await expect(toasts(page).last()).toHaveAttribute('data-tone', 'danger')
    await expect(polite).toHaveText(
      'Sync failed Three files could not be uploaded.',
    )
    await expect(page.locator('[data-part="announcer-assertive"]')).toHaveText(
      '',
    )
    // axe samples rendered colors, so measure text contrast only after both
    // entrance fades reach full opacity.
    await expect(toasts(page).first()).toHaveCSS('opacity', '1')
    await expect(toasts(page).last()).toHaveCSS('opacity', '1')
    await expectNoAxeViolations(page)

    // Tab order: the page controls, then the stack, oldest toast first.
    await page.keyboard.press('Tab')
    const firstClose = toasts(page)
      .first()
      .getByRole('button', { name: 'Dismiss' })
    await expect(firstClose).toBeFocused()
    await page.keyboard.press('Tab')
    const retry = region.getByRole('button', { name: 'Retry' })
    await expect(retry).toBeFocused()

    // Retry by keyboard updates the same toast: no new toast, focus stays on
    // Retry, and announceUpdate reads the new text.
    const errorToast = toasts(page).last()
    await page.keyboard.press('Enter')
    await expect(toasts(page)).toHaveCount(2)
    await expect(errorToast).toContainText('Still failing')
    await expect(errorToast).toContainText('Attempt 2 failed.')
    await expect(polite).toHaveText(
      'Still failing Attempt 2 failed. Check your connection and try again.',
    )
    await expect(retry).toBeFocused()
    await page.keyboard.press('Space')
    await expect(errorToast).toContainText('Attempt 3 failed.')
    await expect(toasts(page)).toHaveCount(2)

    // Sync files while the retry toast is visible resets it in place and
    // announces the reverted failure text instead of patching it silently.
    await sync.click()
    await expect(toasts(page)).toHaveCount(2)
    await expect(errorToast).toContainText('Sync failed')
    await expect(polite).toHaveText(
      'Sync failed Three files could not be uploaded.',
    )
    await retry.focus()

    // Escape dismisses only the focused toast and returns focus.
    await page.keyboard.press('Escape')
    await expect(toasts(page)).toHaveCount(1)
    await expect(sync).toBeFocused()

    // Enter on the icon close dismisses through the store.
    await page.keyboard.press('Tab')
    await expect(firstClose).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(toasts(page)).toHaveCount(0)
    await expect(sync).toBeFocused()

    // A new sync starts counting again from the first attempt.
    await sync.click()
    await region.getByRole('button', { name: 'Retry' }).click()
    await expect(toasts(page).first()).toContainText('Attempt 2 failed.')
  })

  /* The stack is a size container, so its toasts add nothing to its width. */
  test('keeps its toasts visible when an app gives the stack an automatic width', async ({
    page,
    playgroundUrl,
  }) => {
    await openExample(page, playgroundUrl, 'toast/themed')
    await page.getByRole('button', { name: 'Save draft' }).click()
    const toast = toasts(page).first()
    await expect(toast).toBeVisible()
    const width = () => toast.evaluate((el) => el.clientWidth)
    const normal = await width()

    for (const value of ['auto', 'fit-content']) {
      await page.addStyleTag({
        content: `.ghost-toast-viewport { inline-size: ${value} !important; }`,
      })
      expect(await width(), value).toBe(normal)
    }
  })

  test('plays the enter animation once and not again on an in-place update (T7)', async ({
    page,
    playgroundUrl,
  }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await openExample(page, playgroundUrl, 'toast/themed')
    await page.getByRole('button', { name: 'Sync files' }).click()
    const toast = toasts(page).first()
    await expect(toast).toHaveCSS('animation-name', 'ghost-toast-enter')

    // Remember the element and its animation, then let the animation finish.
    await toast.evaluate(async (element) => {
      const [animation] = element.getAnimations()
      if (!animation) throw new Error('no enter animation')
      await animation.finished
      Object.assign(window, { __toastEl: element, __toastAnim: animation })
    })

    await toast.getByRole('button', { name: 'Retry' }).click()
    await expect(toast).toContainText('Attempt 2 failed.')
    await expect(toast).toHaveAttribute('data-tone', 'danger')

    const replay = await toast.evaluate((element) => {
      const state = window as unknown as {
        __toastEl?: Element
        __toastAnim?: Animation
      }
      const running = element
        .getAnimations()
        .filter((animation) => animation.playState === 'running')
      return {
        sameElement: state.__toastEl === element,
        sameAnimation: element.getAnimations()[0] === state.__toastAnim,
        running: running.length,
      }
    })
    expect(replay).toEqual({
      sameElement: true,
      sameAnimation: true,
      running: 0,
    })
  })

  test('has no animation under prefers-reduced-motion', async ({
    page,
    playgroundUrl,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await openExample(page, playgroundUrl, 'toast/themed')
    await page.getByRole('button', { name: 'Save draft' }).click()
    const toast = toasts(page).first()
    await expect(toast).toBeVisible()
    await expect(toast).toHaveCSS('animation-name', 'none')
    expect(
      await toast.evaluate((element) => element.getAnimations().length),
    ).toBe(0)
  })
})

test.describe('GhostToast status tones @component:GhostToast', () => {
  const themes = ['default', 'calm', 'vibrant', 'mono'] as const
  const modes = ['light', 'dark'] as const

  async function openStatusTones(
    page: Page,
    playgroundUrl: string,
    host: { theme?: (typeof themes)[number]; mode?: (typeof modes)[number] },
  ) {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    const preview = await waitForExamplePreview(
      page,
      playgroundUrl,
      'toast/status-tones',
      host,
    )
    await page.addStyleTag({
      content: '.ghost-toast, .ghost-toast * { transition: none !important; }',
    })
    return preview
  }

  test('the tone follows the type, stays visual only, and passes axe', async ({
    page,
    playgroundUrl,
  }) => {
    await page.clock.install()
    const preview = await openStatusTones(page, playgroundUrl, {})
    const region = preview.getByRole('region', {
      name: 'Workspace notifications',
    })
    const polite = page.locator('[data-part="announcer-polite"]')
    const saved = toasts(page).filter({ hasText: 'Changes saved' })
    const storage = toasts(page).filter({ hasText: 'Storage almost full' })

    await preview.getByRole('button', { name: 'Save changes' }).click()
    await expect(saved).toHaveAttribute('data-tone', 'success')
    await expect(polite).toHaveText(
      'Changes saved Everyone in the workspace sees the new version.',
    )
    const upload = preview.getByRole('button', { name: 'Upload video' })
    await upload.click()
    await expect(storage).toHaveAttribute('data-tone', 'warning')
    await expect(polite).toHaveText(
      'Storage almost full The video uploaded, but only 200 MB is left.',
    )
    await expect(page.locator('[data-part="announcer-assertive"]')).toHaveText(
      '',
    )
    await expect(region).toBeVisible()
    await expectNoAxeViolations(page)

    // The action, not the tone, keeps the warning on screen.
    await page.mouse.move(0, 0)
    await page.clock.runFor(20_000)
    await expect(saved).toHaveCount(0)
    await expect(storage).toBeVisible()

    await storage.getByRole('button', { name: 'Free up space' }).focus()
    await page.keyboard.press('Enter')
    await expect(toasts(page)).toHaveCount(0)
    await expect(upload).toBeFocused()

    // The id is free again, and a new save gets its tone.
    await preview.getByRole('button', { name: 'Save changes' }).click()
    await expect(saved).toHaveAttribute('data-tone', 'success')
  })

  for (const mode of modes) {
    test(`tones and variants look the same in every styled scope in ${mode}`, async ({
      page,
      playgroundUrl,
    }) => {
      const preview = await openStatusTones(page, playgroundUrl, { mode })
      await preview.getByRole('button', { name: 'Upload video' }).click()
      const looks = await toasts(page)
        .first()
        .evaluate((root) => {
          const look = (scope: string, tone: string, variant: string) => {
            const host = document.createElement('div')
            const viewport = document.createElement('div')
            const sample = root.cloneNode(true) as HTMLElement
            if (scope) {
              // Headless parts under a theme class carry no `data-themed`.
              host.className = scope
              viewport.className = 'ghost-toast-viewport'
              viewport.dataset['inline'] = ''
              delete sample.dataset['themed']
            }
            delete sample.dataset['tone']
            if (tone) sample.dataset['tone'] = tone
            if (variant) sample.dataset['variant'] = variant
            viewport.append(sample)
            host.append(viewport)
            document.body.append(host)
            const style = getComputedStyle(sample)
            const description = sample.querySelector(
              '[data-part="description"]',
            )
            if (!description) throw new Error('Expected a description')
            const result = [
              style.backgroundColor,
              style.backgroundImage,
              style.borderTopColor,
              style.color,
              getComputedStyle(description).color,
            ]
            host.remove()
            return result
          }
          return ['', 'accent', 'danger', 'success', 'warning'].flatMap(
            (tone) =>
              ['', 'solid'].map((variant) => ({
                name: `${tone || 'neutral'} ${variant || 'surface'}`,
                themed: look('', tone, variant),
                theme: look('ghost-theme', tone, variant),
                scope: look('ghost-themed-scope', tone, variant),
              })),
          )
        })
      expect(looks).toHaveLength(10)
      for (const { name, themed, theme, scope } of looks) {
        expect.soft(theme, `${name} in .ghost-theme`).toEqual(themed)
        expect.soft(scope, `${name} in .ghost-themed-scope`).toEqual(themed)
      }
      // The default theme has an action gradient, so this compares real ones.
      const accent = looks.find(({ name }) => name === 'accent solid')
      expect(accent?.themed[1]).toContain('gradient')
    })
  }

  // An inline stack takes its width from the window by default, so a padded
  // container on a phone used to cut off the close button.
  for (const [id, trigger] of [
    ['toast/status-tones', 'Upload video'],
    ['toast-viewport/inline-section', 'Invite member'],
  ] as const) {
    test(`${id} keeps the inline stack inside a narrow container`, async ({
      page,
      playgroundUrl,
    }) => {
      await page.setViewportSize({ width: 390, height: 800 })
      const preview = await waitForExamplePreview(page, playgroundUrl, id)
      await preview.getByRole('button', { name: trigger }).click()
      await expect(toasts(page)).toHaveCount(1)
      const overflow = await toasts(page)
        .first()
        .evaluate((root) => {
          const container = root.closest(
            '[data-part="viewport"]',
          )?.parentElement
          if (!container) throw new Error('Expected an inline viewport')
          return (
            root.getBoundingClientRect().right -
            container.getBoundingClientRect().right
          )
        })
      expect(overflow).toBeLessThanOrEqual(0.5)
    })
  }

  for (const theme of themes) {
    for (const mode of modes) {
      test(`success and warning toasts meet contrast in ${theme} ${mode}`, async ({
        page,
        playgroundUrl,
      }) => {
        const preview = await openStatusTones(page, playgroundUrl, {
          theme,
          mode,
        })
        await preview.getByRole('button', { name: 'Upload video' }).click()
        const toast = toasts(page).first()
        const action = toast.getByRole('button', { name: 'Free up space' })
        await expect(toast).toHaveAttribute('data-tone', 'warning')
        // Tab first, so the focused action matches :focus-visible.
        await page.keyboard.press('Tab')
        await action.focus()
        await expect(action).toHaveCSS('outline-style', 'solid')
        await page.mouse.move(0, 0)

        for (const tone of ['success', 'warning'] as const) {
          for (const variant of ['surface', 'solid'] as const) {
            // This toast has every part, so drive the recipe hooks on it.
            const ratios = await toast.evaluate(
              (root, hooks) => {
                root.setAttribute('data-tone', hooks.tone)
                if (hooks.variant === 'surface')
                  root.removeAttribute('data-variant')
                else root.setAttribute('data-variant', hooks.variant)

                const context = document
                  .createElement('canvas')
                  .getContext('2d')
                if (!context)
                  throw new Error('Canvas is required to resolve CSS colors')
                const paint = (value: string) => {
                  context.fillStyle = value
                  context.fillRect(0, 0, 1, 1)
                  return context.getImageData(0, 0, 1, 1).data
                }
                const color = (value: string) => {
                  context.clearRect(0, 0, 1, 1)
                  return paint(value)
                }
                const luminance = (rgba: Uint8ClampedArray) => {
                  const linear = (channel = 0) => {
                    const value = channel / 255
                    return value <= 0.04045
                      ? value / 12.92
                      : ((value + 0.055) / 1.055) ** 2.4
                  }
                  return (
                    0.2126 * linear(rgba[0]) +
                    0.7152 * linear(rgba[1]) +
                    0.0722 * linear(rgba[2])
                  )
                }
                const part = (name: string) => {
                  const element = root.querySelector(`[data-part="${name}"]`)
                  if (!element) throw new Error(`Expected a toast ${name}`)
                  return getComputedStyle(element)
                }
                const style = getComputedStyle(root)
                const fill = luminance(color(style.backgroundColor))
                const ratio = (value: string) => {
                  const foreground = luminance(color(value))
                  return (
                    (Math.max(foreground, fill) + 0.05) /
                    (Math.min(foreground, fill) + 0.05)
                  )
                }
                const button = part('action')
                // The halo is the first color of the focus box-shadow.
                const halo = /^(?:[a-z]+\([^()]*\)|#\w+)/.exec(
                  button.boxShadow,
                )?.[0]
                if (!halo) throw new Error('Expected a focus halo')
                return {
                  image: style.backgroundImage,
                  fillAlpha: color(style.backgroundColor)[3],
                  title: ratio(part('title').color),
                  description: ratio(part('description').color),
                  action: ratio(button.color),
                  close: ratio(part('close').color),
                  border: ratio(button.borderTopColor),
                  borderAlpha: color(button.borderTopColor)[3],
                  outline: ratio(button.outlineColor),
                  halo: ratio(halo),
                }
              },
              { tone, variant },
            )
            const label = `${theme} ${mode} ${tone} ${variant}`
            test.info().annotations.push({
              type: label,
              description: JSON.stringify(ratios),
            })
            expect.soft(ratios.image, `${label} gradient`).toBe('none')
            expect.soft(ratios.fillAlpha, `${label} fill opacity`).toBe(255)
            for (const text of [
              'title',
              'description',
              'action',
              'close',
            ] as const) {
              expect
                .soft(ratios[text], `${label} ${text}`)
                .toBeGreaterThanOrEqual(4.5)
            }
            expect.soft(ratios.borderAlpha, `${label} border opacity`).toBe(255)
            expect
              .soft(ratios.border, `${label} action border`)
              .toBeGreaterThanOrEqual(3)
            // The two-color indicator: the outline carries focus on surface,
            // the halo carries it on the solid fill.
            expect
              .soft(
                variant === 'surface' ? ratios.outline : ratios.halo,
                `${label} focus indicator`,
              )
              .toBeGreaterThanOrEqual(3)
          }
        }
      })
    }
  }

  for (const mode of modes) {
    test(`tones stay distinct from neutral and danger in mono ${mode}`, async ({
      page,
      playgroundUrl,
    }) => {
      const preview = await openStatusTones(page, playgroundUrl, {
        theme: 'mono',
        mode,
      })
      await preview.getByRole('button', { name: 'Upload video' }).click()
      // Mono has a grey accent, so only the status tokens tell these apart.
      const resolved = await toasts(page)
        .first()
        .evaluate((root) =>
          ['neutral', 'success', 'warning', 'danger'].map((tone) => {
            const sample = root.cloneNode(true) as HTMLElement
            if (tone === 'neutral') sample.removeAttribute('data-tone')
            else sample.setAttribute('data-tone', tone)
            root.after(sample)
            const { backgroundColor, color } = getComputedStyle(sample)
            const colors = { tone, fill: backgroundColor, text: color }
            sample.remove()
            return colors
          }),
        )
      expect(new Set(resolved.map(({ fill }) => fill)).size).toBe(4)
      // Danger keeps the surface text color of neutral on its soft tint, so
      // the four tones have three text colors.
      const [neutral, success, warning, danger] = resolved.map(
        ({ text }) => text,
      )
      expect(danger).toBe(neutral)
      expect(new Set([neutral, success, warning]).size).toBe(3)
    })
  }

  test('renders system colors with no gradient under forced colors', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await openStatusTones(page, playgroundUrl, {})
    await page.emulateMedia({ forcedColors: 'active', reducedMotion: 'reduce' })
    await preview.getByRole('button', { name: 'Upload video' }).click()
    const toast = toasts(page).first()
    await expect(toast).toBeVisible()
    for (const tone of ['success', 'warning'] as const) {
      for (const variant of ['surface', 'solid'] as const) {
        const colors = await toast.evaluate(
          (root, hooks) => {
            root.setAttribute('data-tone', hooks.tone)
            if (hooks.variant === 'surface')
              root.removeAttribute('data-variant')
            else root.setAttribute('data-variant', hooks.variant)
            const probe = document.createElement('div')
            probe.style.cssText = 'background-color: Canvas; color: CanvasText'
            document.body.append(probe)
            const system = getComputedStyle(probe)
            const style = getComputedStyle(root)
            const description = root.querySelector('[data-part="description"]')
            if (!description) throw new Error('Expected a description')
            const result = {
              actual: [
                style.backgroundColor,
                style.color,
                style.borderTopColor,
                getComputedStyle(description).color,
                style.backgroundImage,
              ],
              expected: [
                system.backgroundColor,
                system.color,
                system.color,
                system.color,
                'none',
              ],
            }
            probe.remove()
            return result
          },
          { tone, variant },
        )
        expect(colors.actual, `${tone} ${variant}`).toEqual(colors.expected)
      }
    }
  })
})

test.describe('toast/themed stack', { tag: ['@visual'] }, () => {
  test.use({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1 })

  test('toast/themed stack matches snapshots in light and dark', async ({
    page,
    playgroundUrl,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    // Informational toasts would auto-dismiss mid-run without a frozen clock.
    await page.clock.install()
    for (const mode of ['light', 'dark'] as const) {
      await waitForExamplePreview(page, playgroundUrl, 'toast/themed', {
        mode,
      })
      await page.evaluate(() => document.fonts.ready)
      await page.getByRole('button', { name: 'Save draft' }).click()
      await page.getByRole('button', { name: 'Sync files' }).click()
      const region = page.getByRole('region', { name: 'Notifications' })
      await expect(toasts(page)).toHaveCount(2)
      await page.mouse.move(0, 0)
      await expect(region).toHaveScreenshot(`toast-themed-stack-${mode}.png`)
    }
  })
  test('toast/status-tones stack matches snapshots in light and dark', async ({
    page,
    playgroundUrl,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.clock.install()
    for (const mode of ['light', 'dark'] as const) {
      await waitForExamplePreview(page, playgroundUrl, 'toast/status-tones', {
        mode,
      })
      await page.evaluate(() => document.fonts.ready)
      await page.getByRole('button', { name: 'Save changes' }).click()
      await page.getByRole('button', { name: 'Upload video' }).click()
      const region = page.getByRole('region', {
        name: 'Workspace notifications',
      })
      await expect(toasts(page)).toHaveCount(2)
      await page.mouse.move(0, 0)
      await expect(region).toHaveScreenshot(
        `toast-status-tones-stack-${mode}.png`,
      )
    }
  })
})
