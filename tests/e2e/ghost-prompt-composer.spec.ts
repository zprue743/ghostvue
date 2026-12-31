import type { Locator, Page } from '@playwright/test'

import type { GhostExampleId } from '../../examples/registry'
import {
  AxeBuilder,
  expect,
  playgroundTest as test,
  waitForAnimationsToSettle,
  waitForExamplePreview,
} from '../support'

/* Browser evidence for docs/components/prompt-composer-spec.md. */

const TEXT = 'prompt-composer/text-only' satisfies GhostExampleId
const FILES = 'prompt-composer/attachments' satisfies GhostExampleId
const MODEL = 'prompt-composer/model-picker' satisfies GhostExampleId
const MENTIONS = 'prompt-composer/mentions' satisfies GhostExampleId
const FAILED = 'prompt-composer/failed-draft' satisfies GhostExampleId

const input = (scope: Locator) =>
  scope.getByRole('textbox', { name: 'Message' })
const sendButton = (scope: Locator) =>
  scope.getByRole('button', { name: 'Send', exact: true })
const stopButton = (scope: Locator) =>
  scope.getByRole('button', { name: 'Stop', exact: true })
/** Messages of the person in the text-only example. */
const asked = (scope: Locator) =>
  scope.getByRole('listitem').filter({ hasText: /^You/ })

async function boxOf(target: Locator) {
  const box = await target.boundingBox()
  if (!box) throw new Error('The element has no box')
  return box
}

async function expectNoViolations(page: Page, label: string): Promise<void> {
  await waitForAnimationsToSettle(page, '.ghost-prompt-composer')
  const results = await new AxeBuilder({ page })
    .include('[data-testid="ghost-example-preview"]')
    .analyze()
  expect(results.violations, label).toEqual([])
}

const textFile = (name: string) => ({
  name,
  mimeType: 'text/plain',
  buffer: Buffer.from(name),
})

/** Returns whether the composer took the paste. */
const paste = (field: Locator, names: string[], text: string) =>
  field.evaluate(
    (element, data) => {
      const clipboardData = new DataTransfer()
      if (data.text) clipboardData.setData('text/plain', data.text)
      for (const name of data.names) {
        clipboardData.items.add(new File(['x'], name, { type: 'image/png' }))
      }
      const event = new ClipboardEvent('paste', {
        bubbles: true,
        cancelable: true,
      })
      // Firefox does not take the data from the constructor.
      Object.defineProperty(event, 'clipboardData', { value: clipboardData })
      return !element.dispatchEvent(event)
    },
    { names, text },
  )

test.describe('GhostPromptComposer', () => {
  test('keeps the headless example operable with a long filename and a busy draft', async ({
    page,
    playgroundUrl,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    const preview = await waitForExamplePreview(
      page,
      playgroundUrl,
      'prompt-composer/headless',
    )
    const field = preview.getByRole('textbox', { name: 'Question' })
    const attach = preview.getByRole('button', { name: 'Attach' })
    const inset = await field.evaluate((el) => {
      const style = getComputedStyle(el)
      return (
        Number.parseFloat(style.paddingLeft) +
        Number.parseFloat(style.borderLeftWidth)
      )
    })
    expect((await boxOf(field)).x + inset).toBeCloseTo(
      (await boxOf(attach)).x,
      0,
    )
    await preview
      .locator('input[type=file]')
      .setInputFiles(
        textFile('checkout-api-request-log-from-the-latest-deployment.txt'),
      )
    await expect(preview.getByRole('button', { name: /^Remove/ })).toBeVisible()
    await field.fill('How many requests?')
    for (const state of ['ready', 'busy']) {
      if (state === 'busy') await field.press('Enter')
      await expect(field).toBeFocused()
      for (const target of [
        field,
        ...(await preview.getByRole('button').all()),
      ]) {
        const box = await boxOf(target)
        expect(box.height).toBeGreaterThanOrEqual(44)
        expect(box.width).toBeGreaterThanOrEqual(44)
      }
      expect(
        await preview.evaluate((el) => el.scrollWidth - el.clientWidth),
      ).toBe(0)
    }
    await expect(preview.getByText(/with 1 file\.$/)).toBeVisible()
    await stopButton(preview).press('Space')
    await expect(field).toBeFocused()
    await expect(stopButton(preview)).toHaveCount(0)
  })

  test('aligns draft and Attach and preserves space for long uploads at phone width', async ({
    page,
    playgroundUrl,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    const preview = await waitForExamplePreview(page, playgroundUrl, FILES)
    const attach = preview.getByRole('button', { name: 'Attach' })
    const form = preview.locator('form')
    const field = input(preview)
    await preview
      .locator('input[type=file]')
      .setInputFiles([
        textFile('traffic.txt'),
        textFile(
          'production-requests-since-the-last-successful-deployment.txt',
        ),
      ])
    const retry = preview.getByRole('button', { name: /^Retry / })
    await expect(retry).toBeVisible()
    for (const dir of ['ltr', 'rtl']) {
      await page.evaluate((direction) => {
        document.documentElement.dir = direction
      }, dir)
      const start = await field.evaluate((el) => {
        const box = el.getBoundingClientRect()
        const style = getComputedStyle(el)
        const inset =
          Number.parseFloat(style.paddingInlineStart) +
          Number.parseFloat(style.borderInlineStartWidth)
        return style.direction === 'rtl' ? box.right - inset : box.left + inset
      })
      const shortName = await boxOf(
        preview.getByText('traffic.txt', { exact: true }),
      )
      const remove = await boxOf(
        preview.getByRole('button', { name: 'Remove traffic.txt' }),
      )
      expect(shortName.y + shortName.height / 2).toBeCloseTo(
        remove.y + remove.height / 2,
        0,
      )
      const box = await boxOf(attach)
      expect(start).toBeCloseTo(dir === 'rtl' ? box.x + box.width : box.x, 0)
      for (const control of [
        attach,
        retry,
        sendButton(preview),
        preview.getByRole('button', { name: 'Remove traffic.txt' }),
      ]) {
        const size = await boxOf(control)
        expect(size.width).toBeGreaterThanOrEqual(44)
        expect(size.height).toBeGreaterThanOrEqual(44)
      }
      expect(
        await retry.evaluate((element) => {
          const range = document.createRange()
          range.selectNodeContents(element)
          return range.getClientRects().length
        }),
      ).toBe(1)
      expect(await form.evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(
        0,
      )
    }
    await retry.press('Enter')
    await expect(sendButton(preview)).toBeEnabled()
  })

  for (const id of [MODEL, 'prompt-composer/assistant'] as const) {
    test(`fits the busy controls at double text size in ${id}`, async ({
      page,
      playgroundUrl,
    }) => {
      await page.setViewportSize({ width: 390, height: 844 })
      const preview = await waitForExamplePreview(page, playgroundUrl, id)
      await page.evaluate(() => {
        document.documentElement.style.fontSize = '200%'
      })
      if (id === MODEL) {
        await preview.getByRole('combobox', { name: 'Model' }).click()
        await page.getByRole('option', { name: 'Quick' }).click()
        await input(preview).fill('Check the release')
      }
      await input(preview).press('Enter')
      const stop = stopButton(preview)
      await expect(stop).toBeVisible()
      const form = preview.locator('form')
      expect(await form.evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(
        0,
      )
      const stopBox = await boxOf(stop)
      const sendBox = await boxOf(sendButton(preview))
      expect(
        stopBox.x + stopBox.width <= sendBox.x ||
          stopBox.y + stopBox.height <= sendBox.y,
      ).toBe(true)
      await stop.press('Space')
      await expect(input(preview)).toBeFocused()
    })
  }

  test('keeps Send anchored beside the model and count when Stop appears', async ({
    page,
    playgroundUrl,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.emulateMedia({ reducedMotion: 'reduce' })
    const preview = await waitForExamplePreview(page, playgroundUrl, MODEL)
    await preview.getByRole('combobox', { name: 'Model' }).click()
    await page.getByRole('option', { name: 'Quick' }).click()
    await input(preview).fill('Check the release')
    const before = await boxOf(sendButton(preview))
    await input(preview).press('Enter')
    await expect(stopButton(preview)).toBeVisible()
    await expect(stopButton(preview)).toHaveCSS('animation-name', 'none')
    await expect(sendButton(preview)).toHaveCSS('transition-duration', '0s')
    await expect(stopButton(preview)).toHaveCSS('transition-duration', '0s')
    const busy = await boxOf(sendButton(preview))
    expect(busy.x).toBeCloseTo(before.x, 0)
    expect(busy.y).toBeCloseTo(before.y, 0)
    await stopButton(preview).press('Space')
    await expect(input(preview)).toBeFocused()
    expect((await boxOf(sendButton(preview))).x).toBeCloseTo(before.x, 0)
  })

  test('reads a tool request and its cited reply without interrupting the next draft @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    await page.setViewportSize({ width: 390, height: 900 })
    const preview = await waitForExamplePreview(
      page,
      playgroundUrl,
      'prompt-composer/assistant',
    )
    await expect(
      preview.getByRole('article', { name: 'You' }).first(),
    ).toBeInViewport({ ratio: 1 })
    const field = input(preview)
    const reply = preview.getByRole('article', { name: 'Tideline' }).last()
    const notice = preview.locator('section > [role="status"]')
    const question = await field.inputValue()
    const before = await boxOf(field)
    await field.press('Enter')
    await expect(
      preview.getByRole('article', { name: 'You' }).last(),
    ).toContainText(question)
    await expect(notice).toHaveText('Tideline is replying')
    await expect(
      reply.getByRole('button', { name: 'Reasoning in progress' }),
    ).toHaveAttribute('aria-expanded', 'true')
    await field.fill('And the previous release?')
    await field.press('Enter')
    await expect(notice).toHaveText('Approval needed to read request metrics')
    expect((await boxOf(field)).y).toBeCloseTo(before.y, 0)
    await expect(
      reply.getByRole('button', { name: 'Reasoning' }),
    ).toHaveAttribute('aria-expanded', 'false')
    await expect(field).toBeFocused()
    await expect(
      reply.getByText('checkout-api · us-east · since 14:08 UTC'),
    ).toBeVisible()
    const trigger = reply.getByRole('button', { name: /^Read request metrics/ })
    await expect(trigger).toHaveAttribute('aria-expanded', 'true')
    await reply
      .getByRole('button', { name: 'Approve Read request metrics' })
      .press('Space')
    await expect(trigger).toBeFocused()
    await expect(trigger).toHaveAttribute('aria-expanded', 'false')
    await expect(reply).toContainText('Six of 12,000')
    await expect(notice).not.toContainText('Six of')
    await expect(notice).toHaveText('Tideline replied')
    await expect(trigger).toBeFocused()
    await expect(field).toHaveValue('And the previous release?')
    expect((await boxOf(field)).y).toBeCloseTo(before.y, 0)
    await expect(
      reply.getByRole('button', { name: 'Reasoning' }),
    ).toHaveAttribute('aria-expanded', 'false')
    const marker = reply.getByRole('link', { name: /^Source 1: Error rates/ })
    await marker.focus()
    await expect(
      page.getByRole('dialog', { name: /Error rates/ }),
    ).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(marker).toBeFocused()
    await expect(marker).toHaveAttribute('aria-expanded', 'false')
    await expect(
      reply.getByRole('link', { name: /^\[1\] Error rates/ }),
    ).toHaveAttribute('href', 'https://tideline.example/checkout-api/traffic')
  })

  test('keeps the direction of a prompt independent of the conversation', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await waitForExamplePreview(
      page,
      playgroundUrl,
      'prompt-composer/assistant',
    )
    const field = input(preview)
    await page.evaluate(() => {
      document.documentElement.dir = 'rtl'
    })
    await expect(field).toHaveCSS('direction', 'ltr')
    await expect(
      preview.getByText('Which release is live in production?'),
    ).toHaveCSS('direction', 'ltr')
    const question = 'هل بدأ النشر؟'
    await field.fill(question)
    await expect(field).toHaveCSS('direction', 'rtl')
    await field.press('Enter')
    await page.evaluate(() => {
      document.documentElement.dir = 'ltr'
    })
    await expect(preview.getByText(question, { exact: true })).toHaveCSS(
      'direction',
      'rtl',
    )
    await expect(field).toBeFocused()
  })

  test('honors a reader moving back before the first frame of a new turn', async ({
    page,
    playgroundUrl,
  }) => {
    await page.setViewportSize({ width: 390, height: 900 })
    const preview = await waitForExamplePreview(
      page,
      playgroundUrl,
      'prompt-composer/assistant',
    )
    const log = preview.getByRole('region', { name: 'Conversation' })
    const source = log.getByRole('link', { name: /^\[1\] Deployment/ })
    // Reproduce a reader moving to an older source in the same turn as
    // the new messages arrive, before the log's first resize notification.
    await source.evaluate((link) => {
      const region = link.closest('[role="region"]')
      const list = link.closest('ol')
      if (!region || !list) throw new Error('Missing conversation')
      const observer = new MutationObserver(() => {
        observer.disconnect()
        queueMicrotask(() => {
          link.focus()
          region.scrollTop = 0
        })
      })
      observer.observe(list, { childList: true })
    })
    await input(preview).press('Enter')
    await expect(source).toBeFocused()
    await expect(
      preview.getByRole('button', { name: 'Jump to latest' }),
    ).toBeVisible()
    await expect(log).toHaveAttribute('data-stuck', 'false')
    expect(await log.evaluate((el) => el.scrollTop)).toBe(0)
  })

  test('keeps the draft still and leaves reading focus alone until Jump to latest', async ({
    page,
    playgroundUrl,
  }) => {
    await page.setViewportSize({ width: 390, height: 900 })
    const preview = await waitForExamplePreview(
      page,
      playgroundUrl,
      'prompt-composer/assistant',
    )
    const field = input(preview)
    const log = preview.getByRole('region', { name: 'Conversation' })
    const source = log.getByRole('link', { name: /^\[1\] Deployment/ })
    const top = (await boxOf(field)).y
    await field.press('Enter')
    await source.focus()
    await log.evaluate((el) => {
      el.scrollTop = 0
    })
    const jump = preview.getByRole('button', { name: 'Jump to latest' })
    await expect(jump).toBeVisible()
    const visibleLog = await boxOf(log)
    expect((await boxOf(jump)).y).toBeGreaterThanOrEqual(
      visibleLog.y + visibleLog.height,
    )
    await expect(field).toHaveAccessibleDescription('Shift+Enter · New line')
    await expect(
      log.getByRole('button', { name: 'Approve Read request metrics' }),
    ).toBeAttached()
    await expect(source).toBeFocused()
    expect((await boxOf(field)).y).toBeCloseTo(top, 0)
    await field.focus()
    await page.keyboard.press('Shift+Tab')
    await expect(jump).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(jump).toBeHidden()
    await expect(field).toBeFocused()
    await expect(log).toHaveAttribute('data-stuck', 'true')
    expect((await boxOf(field)).y).toBeCloseTo(top, 0)
  })

  test('keeps Stop still when a narrow transcript scrolls away from the pending request', async ({
    page,
    playgroundUrl,
  }) => {
    await page.setViewportSize({ width: 320, height: 844 })
    const preview = await waitForExamplePreview(
      page,
      playgroundUrl,
      'prompt-composer/assistant',
    )
    const log = preview.getByRole('region', { name: 'Conversation' })
    const question = log.getByRole('article', { name: 'You' }).last()
    // Focus scrolls the preview page on a short screen. Measure the send
    // transition once the keyboard user is in the composer.
    await input(preview).focus()
    await expect(input(preview)).toBeFocused()
    const send = await boxOf(sendButton(preview))
    expect((await boxOf(question)).y).toBeGreaterThanOrEqual(
      (await boxOf(log)).y,
    )
    await input(preview).press('Enter')
    await expect(
      log.getByRole('button', { name: 'Approve Read request metrics' }),
    ).toBeInViewport()
    expect((await boxOf(question)).y).toBeGreaterThanOrEqual(
      (await boxOf(log)).y,
    )
    expect(await boxOf(sendButton(preview))).toEqual(send)
    const before = await boxOf(stopButton(preview))
    await log.evaluate((el) => {
      el.scrollTop = 0
    })
    const jump = preview.getByRole('button', { name: 'Jump to latest' })
    await expect(jump).toBeVisible()
    expect((await boxOf(stopButton(preview))).y).toBeCloseTo(before.y, 0)
    for (const control of [jump, stopButton(preview), sendButton(preview)]) {
      const { width, height } = await boxOf(control)
      expect(width).toBeGreaterThanOrEqual(44)
      expect(height).toBeGreaterThanOrEqual(44)
    }
    await expect(input(preview)).toBeFocused()
  })

  test('cancels an outstanding approval and rejects the next request independently', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await waitForExamplePreview(
      page,
      playgroundUrl,
      'prompt-composer/assistant',
    )
    const field = input(preview)
    const requests = preview.getByRole('button', {
      name: /^Read request metrics/,
    })
    await field.press('Enter')
    await expect(requests).toHaveAccessibleName(/Needs approval/)
    await expect(
      preview.getByRole('article', { name: 'You' }).last(),
    ).toBeInViewport({ ratio: 1 })
    await field.fill('Check again')
    await field.press('Tab')
    await expect(stopButton(preview)).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(field).toBeFocused()
    await expect(requests).toHaveAccessibleName(/Cancelled/)
    await expect(preview.getByText('Stopped', { exact: true })).toBeVisible()
    await field.press('Enter')
    await preview
      .getByRole('button', { name: 'Reject Read request metrics' })
      .press('Enter')
    await expect(requests.last()).toBeFocused()
    await expect(requests.last()).toHaveAccessibleName(/Rejected/)
    await expect(preview.getByText(/No request data was read/)).toBeVisible()
    await expect(
      preview.getByRole('link', { name: /^Source 1: Error rates/ }),
    ).toHaveCount(0)
    await expectNoViolations(page, 'cancelled and rejected requests')
  })

  test(
    'sends once with a held Enter, keeps the next draft, and hands focus back from Stop',
    { tag: '@cross-browser' },
    async ({ page, playgroundUrl }) => {
      const preview = await waitForExamplePreview(page, playgroundUrl, TEXT)
      const field = input(preview)
      await expect(sendButton(preview)).toHaveAttribute('aria-disabled', 'true')
      await field.focus()
      await page.keyboard.press('Enter')
      await expect(field).toHaveValue('')
      await expect(asked(preview)).toHaveCount(1)

      await page.keyboard.type('Any wind')
      await page.keyboard.press('Shift+Enter')
      await page.keyboard.type('today?')
      await expect(field).toHaveValue('Any wind\ntoday?')
      // The second and third `down` are repeats.
      await page.keyboard.down('Enter')
      await page.keyboard.down('Enter')
      await page.keyboard.down('Enter')
      await page.keyboard.up('Enter')
      await expect(asked(preview)).toHaveCount(2)
      await expect(asked(preview).last()).toContainText('Any wind today?')
      await expect(field).toHaveValue('')
      await expect(field).toBeFocused()

      // The next question, while the reply runs. Enter neither sends nor breaks
      // the line.
      await expect(stopButton(preview)).toBeVisible()
      await page.keyboard.type('And')
      await page.keyboard.press('Shift+Enter')
      await page.keyboard.type('tomorrow?')
      await page.keyboard.press('Enter')
      await expect(field).toHaveValue('And\ntomorrow?')
      await expect(asked(preview)).toHaveCount(2)

      await page.keyboard.press('Tab')
      await expect(stopButton(preview)).toBeFocused()
      await page.keyboard.press('Enter')
      await expect(stopButton(preview)).toHaveCount(0)
      await expect(field).toBeFocused()
      await expect(field).toHaveValue('And\ntomorrow?')

      // Send by key keeps focus on Send.
      await page.keyboard.press('Tab')
      await expect(sendButton(preview)).toBeFocused()
      await page.keyboard.press('Space')
      await expect(asked(preview)).toHaveCount(3)
      await expect(sendButton(preview)).toBeFocused()
      await expect(sendButton(preview)).toHaveAttribute('aria-disabled', 'true')
    },
  )

  test('Enter on Send sends, and Space on Stop stops once', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await waitForExamplePreview(page, playgroundUrl, TEXT)
    const field = input(preview)
    await field.focus()
    await page.keyboard.type('Any wind today?')
    await page.keyboard.press('Tab')
    await expect(sendButton(preview)).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(asked(preview)).toHaveCount(2)
    await expect(asked(preview).last()).toContainText('Any wind today?')

    await stopButton(preview).focus()
    await page.keyboard.press('Space')
    await expect(stopButton(preview)).toHaveCount(0)
    await expect(preview.getByRole('status').first()).toHaveText(
      'Reply stopped',
    )
    await expect(field).toBeFocused()
    await expect(field).toHaveValue('')
    await expect(asked(preview)).toHaveCount(2)

    // A held Enter stops once: its repeats reach the field and send nothing.
    await page.keyboard.type('And tomorrow?')
    await page.keyboard.press('Enter')
    await expect(asked(preview)).toHaveCount(3)
    await page.keyboard.type('Later')
    await stopButton(preview).focus()
    await page.keyboard.down('Enter')
    await expect(field).toBeFocused()
    await page.keyboard.down('Enter')
    await page.keyboard.down('Enter')
    await page.keyboard.up('Enter')
    await expect(field).toHaveValue('Later')
    await expect(asked(preview)).toHaveCount(3)
    await expect(stopButton(preview)).toHaveCount(0)
  })

  test(
    'keeps presses on Send and Stop apart',
    { tag: '@cross-browser' },
    async ({ page, playgroundUrl }) => {
      const preview = await waitForExamplePreview(page, playgroundUrl, TEXT)
      const field = input(preview)
      const send = sendButton(preview)
      const stop = stopButton(preview)

      // A double click sends once and does not stop the reply.
      await field.fill('First')
      const idle = await boxOf(send)
      await send.dblclick()
      await expect(asked(preview)).toHaveCount(2)
      await expect(stop).toBeVisible()
      const busy = await boxOf(send)
      expect(busy.x).toBeCloseTo(idle.x, 0)

      // The reply ends between press and release: nothing is sent or lost.
      await field.fill('Second')
      const box = await boxOf(stop)
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
      await page.mouse.down()
      await expect(stop).toHaveCount(0, { timeout: 10_000 })
      await page.mouse.up()
      await expect(field).toHaveValue('Second')
      await expect(asked(preview)).toHaveCount(2)
      const after = await boxOf(send)
      expect(after.x).toBeCloseTo(idle.x, 0)

      // Stopping with the pointer leaves the keyboard of a phone closed.
      await send.click()
      await stop.click()
      await expect(stop).toHaveCount(0)
      await expect(field).not.toBeFocused()

      // A Space held on Stop while the reply ends does not type.
      await field.fill('Third')
      await field.press('Enter')
      await field.fill('Fourth')
      await field.press('Tab')
      await expect(stop).toBeFocused()
      await page.keyboard.down('Space')
      await expect(stop).toHaveCount(0, { timeout: 10_000 })
      await expect(field).toBeFocused()
      await page.keyboard.down('Space')
      await page.keyboard.up('Space')
      await expect(field).toHaveValue('Fourth')
    },
  )

  /*
   * The simulated reply waits 600 ms, then sends chunks of uneven size and
   * spacing: 'Low', and 90 ms later ' tide is at 14:20 today', and 320 ms
   * later ' and at'. The page clock is stepped, so Stop falls between two.
   */
  test('a stopped reply keeps its text, and its late chunks reach no message', async ({
    page,
    playgroundUrl,
  }) => {
    await page.clock.install()
    const preview = await waitForExamplePreview(page, playgroundUrl, TEXT)
    await page.clock.pauseAt(new Date(Date.now() + 60_000))
    const field = input(preview)
    const reply = preview.getByRole('article', { name: /^Assistant/ }).last()
    // The composer has a status region of its own, for its files.
    const status = preview.getByRole('status').first()
    const articles = preview.getByRole('article')
    const before = await articles.count()
    const bubble = reply.locator('[data-part="bubble"]')

    await field.focus()
    await page.keyboard.type('And today?')
    await page.keyboard.press('Enter')
    await expect(reply).toHaveAttribute('data-status', 'typing')
    await expect(status).toHaveText('Assistant is replying')
    await page.clock.runFor(700)
    await expect(bubble).toHaveText('Low tide is at 14:20 today')
    await expect(reply).toHaveAttribute('data-status', 'streaming')
    // Arriving text leaves focus where the person is.
    await expect(field).toBeFocused()

    await page.keyboard.press('Tab')
    await page.keyboard.press('Enter')
    await expect(reply).toHaveAttribute('data-status', 'complete')
    await expect(reply).toContainText('Stopped')
    await expect(status).toHaveText('Reply stopped')
    await expect(field).toBeFocused()

    // The next reply is on its way when the late chunk of the first comes.
    const stopped = articles.nth(before + 1)
    await page.keyboard.type('And tomorrow?')
    await page.keyboard.press('Enter')
    await expect(articles).toHaveCount(before + 4)
    await page.clock.runFor(500)
    await expect(stopped).toContainText('Low tide is at 14:20 today')
    await expect(stopped).not.toContainText('and at')
    await expect(reply).toHaveAttribute('data-status', 'typing')

    // Stopped before the first word, it leaves no empty message behind.
    await stopButton(preview).focus()
    await page.keyboard.press('Enter')
    await expect(articles).toHaveCount(before + 3)
    await expect(status).toHaveText('Reply stopped')
    await page.clock.runFor(10_000)
    await expect(articles).toHaveCount(before + 3)
    await expect(status).toHaveText('Reply stopped')
    await expect(stopped).not.toContainText('and at')

    // Left alone, a reply arrives in full.
    await field.focus()
    await page.keyboard.type('Again?')
    await page.keyboard.press('Enter')
    for (let step = 0; step < 40; step += 1) await page.clock.runFor(100)
    await expect(reply).toHaveAttribute('data-status', 'complete')
    await expect(bubble).toContainText('so leave the island by 15:15')
    await expect(status).toHaveText('Assistant replied')
    await expect(stopButton(preview)).toHaveCount(0)
  })

  test(
    'attaches files, waits for a retried upload, and sends one draft',
    { tag: '@cross-browser' },
    async ({ page, playgroundUrl }) => {
      const preview = await waitForExamplePreview(page, playgroundUrl, FILES)
      const field = input(preview)
      const items = preview.getByRole('list', { name: 'Attachments' })
      const chooser = page.waitForEvent('filechooser')
      await preview.getByRole('button', { name: 'Attach' }).click()
      await (
        await chooser
      ).setFiles([textFile('tides.txt'), textFile('ferry.txt')])
      await expect(items.getByRole('listitem')).toHaveCount(2)
      await field.fill('Compare these')
      const send = sendButton(preview)
      await expect(send).toHaveAccessibleDescription(
        'Retry or remove the failed file.',
      )
      await field.press('Enter')
      await expect(field).toHaveValue('Compare these')
      const sent = preview.getByRole('list', { name: 'Sent' })
      await expect(sent).toHaveCount(0)

      await preview.getByRole('button', { name: 'Retry ferry.txt' }).click()
      await expect(send).not.toHaveAttribute('aria-disabled', 'true')
      await field.press('Enter')
      // Reachable, but there is nothing left to send.
      await send.click({ force: true })
      await expect(sent.getByRole('listitem')).toHaveCount(1)
      await expect(sent.getByRole('listitem')).toHaveText(
        /Compare these\s*tides\.txt\s*ferry\.txt/,
      )
      await expect(items).toHaveCount(0)
      await expect(field).toHaveValue('')
    },
  )

  test(
    'attaches pasted files, but leaves text and its picture to the browser',
    { tag: '@cross-browser' },
    async ({ page, playgroundUrl }) => {
      const preview = await waitForExamplePreview(page, playgroundUrl, FILES)
      const field = input(preview)
      const items = preview
        .getByRole('list', { name: 'Attachments' })
        .getByRole('listitem')

      expect(await paste(field, ['table.png'], 'Time\tHeight')).toBe(false)
      expect(await paste(field, [], 'hello')).toBe(false)
      await expect(items).toHaveCount(0)
      expect(await paste(field, ['image.png'], '')).toBe(true)
      await expect(items).toHaveCount(1)
      expect(await paste(field, ['harbor.png'], 'harbor.png')).toBe(true)
      await expect(items).toHaveCount(2)
      await expect(field).toHaveValue('')
      await expect(preview.getByText('1 file added.')).toBeAttached()

      // Removing moves on to the next file, then to Attach.
      await preview.getByRole('button', { name: 'Remove image.png' }).focus()
      await page.keyboard.press('Enter')
      await expect(
        preview.getByRole('button', { name: 'Remove harbor.png' }),
      ).toBeFocused()
      await page.keyboard.press('Enter')
      await expect(
        preview.getByRole('button', { name: 'Attach' }),
      ).toBeFocused()
    },
  )

  test(
    'validates the other controls only for a draft that can be sent',
    { tag: '@cross-browser' },
    async ({ page, playgroundUrl }) => {
      const preview = await waitForExamplePreview(page, playgroundUrl, MODEL)
      const field = input(preview)
      const model = preview.getByRole('combobox', { name: 'Model' })
      const status = preview.locator('p[role="status"]')

      // Nothing to send: the missing model is not reported.
      await field.focus()
      await page.keyboard.press('Enter')
      await sendButton(preview).click({ force: true })
      await expect(model).not.toHaveAttribute('aria-invalid', 'true')

      await field.fill('Plan a walk')
      await field.press('Enter')
      await expect(model).toHaveAttribute('aria-invalid', 'true')
      await expect(field).toHaveValue('Plan a walk')
      await expect(status).toHaveText('')

      await model.click()
      await page.getByRole('option', { name: 'Careful' }).click()
      await field.press('Enter')
      await expect(status).toHaveText('Sent to careful: Plan a walk')

      // Busy, then too long.
      await expect(stopButton(preview)).toBeVisible()
      await field.fill('Plan a trip. '.repeat(16))
      await stopButton(preview).click()
      await expect(sendButton(preview)).toHaveAccessibleDescription(
        /Shorten the prompt/,
      )
      await field.press('Enter')
      await expect(status).toHaveText('Sent to careful: Plan a walk')
    },
  )

  test('keeps long text, a restored draft and the token count readable in an RTL composer', async ({
    page,
    playgroundUrl,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    const rtl = () =>
      page.evaluate(() => {
        document.documentElement.dir = 'rtl'
      })
    const failed = await waitForExamplePreview(page, playgroundUrl, FAILED)
    await rtl()
    const field = input(failed)
    await field.press('Enter')
    await expect(field).toHaveValue('Is the harbor open on Sunday?')
    await expect(field).toHaveCSS('direction', 'ltr')
    const long = 'x'.repeat(180)
    await field.fill(long)
    await field.press('Enter')
    await field.fill('ما التالي؟')
    await expect(
      failed.getByRole('button', { name: 'Retry: ' + long }),
    ).toBeVisible()
    await expect(field).toBeFocused()
    await expect(field).toHaveCSS('direction', 'rtl')
    expect(await failed.evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(
      0,
    )

    const picker = await waitForExamplePreview(page, playgroundUrl, MODEL)
    await rtl()
    await input(picker).fill('Next step?')
    await expect(
      picker.getByText('3 of 40 tokens.', { exact: true }),
    ).toHaveCSS('direction', 'ltr')
    await expect(sendButton(picker)).toHaveAccessibleDescription(
      '3 of 40 tokens.',
    )
  })

  test('restores a failed draft, or offers Retry next to a newer one', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await waitForExamplePreview(page, playgroundUrl, FAILED)
    const field = input(preview)
    const log = preview.getByRole('listitem')
    await field.press('Enter')
    await expect(field).toHaveValue('')
    await expect(preview.getByRole('alert')).toContainText('back in the field')
    await expect(field).toHaveValue('Is the harbor open on Sunday?')
    await expect(field).toBeFocused()
    await expect(log).toHaveCount(0)

    await field.press('Enter')
    await field.pressSequentially('Never mind')
    const retry = preview.getByRole('button', { name: /^Retry: Is the harbor/ })
    await retry.click()
    await expect(log).toHaveText(/Is the harbor open on Sunday\?\s*Sent$/)
    await expect(field).toHaveValue('Never mind')
  })

  test(
    'sends a pasted file, a mention, a command and a model once, as one draft',
    { tag: '@cross-browser' },
    async ({ page, playgroundUrl }) => {
      const preview = await waitForExamplePreview(page, playgroundUrl, MENTIONS)
      const field = input(preview)
      const option = (name: string) =>
        page.getByRole('option', { name, selected: true })
      const sent = preview
        .getByRole('list', { name: 'Sent' })
        .getByRole('listitem')

      await preview.getByRole('combobox', { name: 'Model' }).click()
      await page.getByRole('option', { name: 'Careful' }).click()
      await field.focus()
      expect(await paste(field, ['harbor.png'], '')).toBe(true)

      await page.keyboard.type('Compare @ti')
      await expect(option('tide-table')).toBeVisible()
      await page.keyboard.press('ArrowDown')
      await expect(option('timetable')).toBeVisible()
      await page.keyboard.press('Enter')
      await expect(field).toHaveValue('Compare @timetable ')
      await page.keyboard.press('Shift+Enter')
      await page.keyboard.type('/ta')
      await expect(option('table')).toBeVisible()
      await page.keyboard.press('Enter')
      await expect(field).toHaveValue(
        'Compare @timetable \nAnswer as a table. ',
      )
      await expect(field).toBeFocused()
      await expect(sent).toHaveCount(0)

      await page.keyboard.press('Enter')
      await expect(sent).toHaveText([
        /^Compare @timetable\s+Answer as a table\.\s*careful, doc-2, harbor\.png$/,
      ])
      await expect(field).toHaveValue('')
      await expect(field).toBeFocused()
      await expect(
        preview.getByRole('list', { name: 'Attachments' }),
      ).toHaveCount(0)
    },
  )

  test(
    'sends the text as typed while suggestions load, and closes them on a reset',
    { tag: '@cross-browser' },
    async ({ page, playgroundUrl }) => {
      const preview = await waitForExamplePreview(page, playgroundUrl, MENTIONS)
      const field = input(preview)
      const list = page.getByRole('listbox', { name: 'Suggestions' })
      const sent = preview
        .getByRole('list', { name: 'Sent' })
        .getByRole('listitem')

      await field.focus()
      await page.keyboard.type('Ask @ti')
      await expect(list).toContainText('Searching')
      await page.keyboard.press('Enter')
      await expect(sent).toHaveText([/^Ask @ti\s*quick$/])
      await expect(list).toBeHidden()
      await expect(field).toHaveValue('')

      await page.keyboard.type('@fer')
      await expect(
        page.getByRole('option', { name: 'ferry-fares', selected: true }),
      ).toBeVisible()
      await field.evaluate((element) => {
        ;(element as HTMLTextAreaElement).form?.reset()
      })
      await expect(field).toHaveValue('')
      await expect(list).toBeHidden()
      // Nothing is left of the suggestion: Enter neither inserts nor sends it.
      await page.keyboard.press('Enter')
      await expect(field).toHaveValue('')
      await expect(sent).toHaveCount(1)

      await page.keyboard.type('Later /cl')
      await expect(list).toBeHidden()
      await field.fill('')
      await page.keyboard.type('/cl')
      await expect(
        page.getByRole('option', { name: 'clear', selected: true }),
      ).toBeVisible()
      await expectNoViolations(page, 'suggestions')
      await page.keyboard.press('Enter')
      await expect(field).toHaveValue('')
      await expect(sent).toHaveCount(1)
    },
  )

  test('leaves Enter to an input method', async ({ page, playgroundUrl }) => {
    const preview = await waitForExamplePreview(page, playgroundUrl, TEXT)
    const field = input(preview)
    await field.focus()
    const client = await page.context().newCDPSession(page)
    // How the browser reports an Enter that the input method takes. After
    // `compositionend` that is WebKit's order: 229 without `isComposing`.
    const confirm = () =>
      client.send('Input.dispatchKeyEvent', {
        type: 'rawKeyDown',
        key: 'Enter',
        code: 'Enter',
        windowsVirtualKeyCode: 229,
      })
    await client.send('Input.imeSetComposition', {
      text: 'ni',
      selectionStart: 2,
      selectionEnd: 2,
    })
    await confirm()
    await expect(field).toHaveValue('ni')
    await client.send('Input.insertText', { text: 'nine' })
    await confirm()
    await expect(field).toHaveValue('nine')
    await expect(asked(preview)).toHaveCount(1)
    await page.keyboard.press('Enter')
    await expect(asked(preview).last()).toContainText('nine')
  })

  test('has no accessibility violations in any state', async ({
    page,
    playgroundUrl,
  }) => {
    let preview = await waitForExamplePreview(page, playgroundUrl, TEXT)
    await expectNoViolations(page, 'empty')
    await input(preview).fill('Hello')
    await input(preview).press('Enter')
    await expect(stopButton(preview)).toBeVisible()
    await input(preview).fill('Next')
    await expectNoViolations(page, 'busy')

    preview = await waitForExamplePreview(page, playgroundUrl, FILES)
    await preview
      .locator('input[type="file"]')
      .setInputFiles([textFile('a.txt'), textFile('b.txt')])
    await expect(preview.getByText('Upload failed')).toBeVisible()
    await expectNoViolations(page, 'files')
    await preview
      .locator('input[type="file"]')
      .setInputFiles([{ ...textFile('song.mp3'), mimeType: 'audio/mpeg' }])
    await expect(preview.getByText(/^song\.mp3 was not added/)).not.toHaveCount(
      0,
    )
    await expectNoViolations(page, 'rejected')
  })

  test('shows one focus ring and mirrors in right-to-left text', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await waitForExamplePreview(page, playgroundUrl, FILES)
    const field = input(preview)
    await field.focus()
    const outline = (target: Locator) =>
      target.evaluate((element) => getComputedStyle(element).outlineStyle)
    expect(await outline(preview.locator('form'))).toBe('solid')
    expect(await outline(field)).toBe('none')
    await sendButton(preview).focus()
    expect(await outline(preview.locator('form'))).toBe('none')

    await page.evaluate(() => {
      document.documentElement.dir = 'rtl'
    })
    const send = await boxOf(sendButton(preview))
    const attach = await boxOf(preview.getByRole('button', { name: 'Attach' }))
    expect(send.x).toBeLessThan(attach.x)
  })
})
