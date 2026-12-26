import type { Locator, Page } from '@playwright/test'

import {
  AxeBuilder,
  expect,
  playgroundTest as test,
  waitForExamplePreview,
} from '../support'

/*
 * The streaming chat trace from the GhostChatMessage specification, run on
 * examples/chat-message/streaming-chat. The example simulates the reply with
 * timers, so the page clock is paused after load and advanced step by step.
 * Rendering, ResizeObserver, and native scrolling still run in real time.
 */

const CHAT_ID = 'chat-message/streaming-chat'

/** Timer schedule in the example (ms). */
const REQUEST_MS = 600
const FIRST_STEP_MS = 900
const STEP_MS = 600
/** Two progress summaries come before the first word. */
const FIRST_CHUNK_MS = FIRST_STEP_MS + STEP_MS * 2
const CHUNK_MS = 120
const ANNOUNCE_MS = 100
const CLEAR_MS = 5000

async function openChat(page: Page, playgroundUrl: string) {
  await page.clock.install()
  const preview = await waitForExamplePreview(page, playgroundUrl, CHAT_ID)
  await page.clock.pauseAt(new Date(Date.now() + 60_000))
  const log = preview.locator('.ghost-scroll-area')
  await expect(log).toHaveAttribute('data-stuck', 'true')
  return {
    preview,
    log,
    composer: preview.getByRole('textbox', { name: 'Message' }),
    status: preview.getByRole('status'),
    articles: preview.getByRole('article'),
    jump: preview.getByRole('button', { name: /^Jump to latest/ }),
  }
}

async function distance(log: Locator): Promise<number> {
  return log.evaluate((el) => el.scrollHeight - el.clientHeight - el.scrollTop)
}

async function scrollTop(log: Locator): Promise<number> {
  return log.evaluate((el) => el.scrollTop)
}

async function atBottom(log: Locator): Promise<void> {
  await expect.poll(() => distance(log)).toBeLessThanOrEqual(2)
}

/** Waits until a native, possibly animated, scroll has stopped moving. */
async function settle(log: Locator): Promise<void> {
  let previous = -1
  await expect
    .poll(async () => {
      const current = await scrollTop(log)
      const stable = current === previous
      previous = current
      return stable
    })
    .toBe(true)
}

async function scanAxe(page: Page, label: string): Promise<void> {
  const results = await new AxeBuilder({ page })
    .include('[data-testid="ghost-example-preview"]')
    .analyze()
  expect(results.violations, label).toEqual([])
}

/** Records every text the status region shows, to prove fresh changes. */
async function recordStatus(status: Locator): Promise<void> {
  await status.evaluate((region) => {
    const seen: string[] = []
    ;(window as unknown as { __statusLog: string[] }).__statusLog = seen
    new MutationObserver(() => {
      seen.push(region.textContent.trim())
    }).observe(region, {
      childList: true,
      characterData: true,
      subtree: true,
    })
  })
}

async function statusLog(page: Page): Promise<string[]> {
  return page.evaluate(
    () => (window as unknown as { __statusLog: string[] }).__statusLog,
  )
}

test.describe('GhostChatMessage streaming chat', () => {
  test('follows a streamed reply, stops when the reader scrolls up, returns on request, and announces without moving focus', async ({
    page,
    playgroundUrl,
  }) => {
    const { preview, log, composer, status, articles, jump } = await openChat(
      page,
      playgroundUrl,
    )

    // 1. Open: newest message visible, nothing announced, no jump button.
    await atBottom(log)
    await expect(jump).toBeHidden()
    await expect(status).toHaveText('')
    const initialCount = await articles.count()
    // Articles are named by their header; avatars are hidden from AT.
    await expect(
      preview.getByRole('article', { name: /^Assistant/ }).first(),
    ).toBeVisible()
    await expect(log.getByRole('img')).toHaveCount(0)
    await expect(log.getByRole('list')).toHaveCount(1)

    // 2. Send: an empty draft does nothing; Shift+Enter adds a line; Enter
    //    sends and keeps focus in the composer.
    await composer.click()
    await page.keyboard.press('Enter')
    await expect(articles).toHaveCount(initialCount)
    await composer.pressSequentially('Is the export fixed?')
    await page.keyboard.press('Shift+Enter')
    await composer.pressSequentially('It still says pending.')
    await expect(composer).toHaveValue(
      'Is the export fixed?\nIt still says pending.',
    )
    await page.keyboard.press('Enter')
    await expect(articles).toHaveCount(initialCount + 1)
    await expect(composer).toHaveValue('')
    await expect(composer).toBeFocused()
    await expect(composer).toHaveAttribute('readonly', '')
    await expect(articles.last()).toContainText('It still says pending.')
    await expect(articles.last()).toHaveAttribute('data-side', 'end')
    await atBottom(log)
    await page.clock.runFor(ANNOUNCE_MS * 2)
    await expect(status).toHaveText('')

    // 3. Typing: the reply arrives as a typing message, announced once.
    await page.clock.runFor(REQUEST_MS)
    const reply = articles.last()
    await expect(reply).toHaveAttribute('data-status', 'typing')
    await expect(reply).toContainText('Assistant is typing')
    await expect(composer).not.toHaveAttribute('readonly', '')
    await atBottom(log)
    await page.clock.runFor(ANNOUNCE_MS)
    await expect(status).toHaveText('Assistant is replying')

    // 4. Streaming: progress summaries show until the text starts, chunks are
    //    followed, and neither is announced.
    await recordStatus(status)
    const reasoning = reply.getByRole('button', { name: /^Reasoning/ })
    await page.clock.runFor(FIRST_STEP_MS)
    await expect(reasoning).toHaveText('Reasoning in progress')
    await expect(reasoning).toHaveAttribute('aria-expanded', 'true')
    await expect(reply.getByRole('listitem')).toHaveCount(1)
    await page.clock.runFor(STEP_MS * 2)
    await expect(reasoning).toHaveText('Reasoning')
    await expect(reasoning).toHaveAttribute('aria-expanded', 'false')
    await page.clock.runFor(CHUNK_MS * 6)
    await expect(reply).toHaveAttribute('data-status', 'streaming')
    await atBottom(log)
    await page.clock.runFor(CHUNK_MS * 6)
    await atBottom(log)
    expect(await statusLog(page)).toEqual([])

    // 5. Reader scrolls up: following stops, the jump button appears, and
    //    later chunks do not move the view.
    await log.hover()
    await page.mouse.wheel(0, -400)
    await expect(log).toHaveAttribute('data-stuck', 'false')
    await expect(jump).toBeVisible()
    await expect(jump).toHaveText('Jump to latest')
    await settle(log)
    const held = await scrollTop(log)
    await page.clock.runFor(CHUNK_MS * 10)
    await settle(log)
    expect(Math.abs((await scrollTop(log)) - held)).toBeLessThanOrEqual(1)
    expect(await distance(log)).toBeGreaterThan(2)

    // 6. Completion: announced with the start of the text, counted as unread.
    // Advance one chunk at a time so the announcement is read before the
    // region clears itself again.
    for (let chunk = 0; chunk < 120; chunk += 1) {
      if ((await reply.getAttribute('data-status')) === 'complete') break
      await page.clock.runFor(CHUNK_MS)
    }
    await expect(reply).toHaveAttribute('data-status', 'complete')
    await page.clock.runFor(ANNOUNCE_MS)
    await expect(status).toHaveText(
      'Assistant replied: Thanks for the details. I checked…',
    )
    await expect(jump).toHaveText('Jump to latest (1 new)')
    await expect(composer).toBeFocused()

    // 7. Keyboard activation of Jump to latest moves focus to the composer.
    await page.keyboard.press('Shift+Tab')
    await expect(jump).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(composer).toBeFocused()
    await expect(jump).toBeHidden()
    await expect(log).toHaveAttribute('data-stuck', 'true')
    await atBottom(log)

    // 8. A click on Jump to latest returns without moving focus to the composer.
    // Pointer actionability checks wait on animation frames, so let the page
    // clock run again for this last step.
    await page.clock.resume()
    await log.hover()
    await page.mouse.wheel(0, -400)
    await expect(jump).toBeVisible()
    await settle(log)
    await jump.click()
    await expect(log).toHaveAttribute('data-stuck', 'true')
    await expect(composer).not.toBeFocused()
    await atBottom(log)
  })

  test('scrolls a text-only log with the keyboard and re-engages at the end', async ({
    page,
    playgroundUrl,
  }) => {
    const { log, composer, jump } = await openChat(page, playgroundUrl)
    await atBottom(log)
    await composer.click()
    // The root is the tab stop; ArrowUp/Home release and End re-engages.
    await page.keyboard.press('Shift+Tab')
    await expect(log).toBeFocused()
    await expect(log).toHaveAccessibleName('Conversation')
    for (const key of ['ArrowUp', 'Home']) {
      await page.keyboard.press(key)
      await expect(log, key).toHaveAttribute('data-stuck', 'false')
      await expect(jump, key).toBeVisible()
      await settle(log)
      await page.keyboard.press('End')
      await expect(log, key).toHaveAttribute('data-stuck', 'true')
      await expect(log, key).toBeFocused()
      await settle(log)
    }
  })

  test('announces a failed reply once, twice in a row as fresh changes, and clears it', async ({
    page,
    playgroundUrl,
  }) => {
    const { preview, log, composer, status, articles } = await openChat(
      page,
      playgroundUrl,
    )
    await recordStatus(status)
    const drop = preview.getByRole('checkbox', {
      name: 'Simulate a dropped connection on the next reply',
    })

    for (const attempt of [1, 2]) {
      await drop.check()
      await composer.click()
      await composer.pressSequentially(`Attempt ${String(attempt)}`)
      await page.keyboard.press('Enter')
      await page.clock.runFor(REQUEST_MS + ANNOUNCE_MS)
      await page.clock.runFor(FIRST_CHUNK_MS + CHUNK_MS * 14)
      const reply = articles.last()
      await expect(reply).toHaveAttribute('data-status', 'complete')
      await expect(reply.getByText('Reply interrupted')).toBeVisible()
      await page.clock.runFor(ANNOUNCE_MS)
      await expect(status).toHaveText('Reply failed')
      await atBottom(log)
    }

    // Each announcement was a fresh change: cleared, then written.
    const seen = (await statusLog(page)).filter(
      (text, index, all) => index === 0 || text !== all[index - 1],
    )
    expect(seen).toEqual([
      'Assistant is replying',
      '',
      'Reply failed',
      '',
      'Assistant is replying',
      '',
      'Reply failed',
    ])

    await page.clock.runFor(CLEAR_MS)
    await expect(status).toHaveText('')
  })

  // axe waits on timers, so this scan runs on the real clock and catches
  // each state as the simulated reply passes through it.
  test('passes axe with typing, streaming, and failed messages, following on and off', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await waitForExamplePreview(page, playgroundUrl, CHAT_ID)
    const log = preview.locator('.ghost-scroll-area')
    const composer = preview.getByRole('textbox', { name: 'Message' })
    const reply = preview.getByRole('article').last()

    await preview
      .getByRole('checkbox', {
        name: 'Simulate a dropped connection on the next reply',
      })
      .check()
    await composer.fill('Is the export fixed?')
    await composer.press('Enter')
    await expect(reply).toHaveAttribute('data-status', 'typing')
    await scanAxe(page, 'typing message, following')
    await expect(reply).toHaveAttribute('data-status', 'streaming')
    await scanAxe(page, 'streaming message, following')
    await expect(reply.getByText('Reply interrupted')).toBeVisible()
    await scanAxe(page, 'failed message, following')
    await log.hover()
    await page.mouse.wheel(0, -400)
    await expect(log).toHaveAttribute('data-stuck', 'false')
    await expect(
      preview.getByRole('button', { name: /^Jump to latest/ }),
    ).toBeVisible()
    await scanAxe(page, 'failed message, not following')
  })

  test('places end bubbles on the inline end in LTR and RTL', async ({
    page,
    playgroundUrl,
  }) => {
    const { preview } = await openChat(page, playgroundUrl)
    const bubbleX = async (side: 'start' | 'end') => {
      const box = await preview
        .locator(
          `.ghost-chat-message[data-side="${side}"] > [data-part="bubble"]`,
        )
        .first()
        .boundingBox()
      if (!box) throw new Error(`no ${side} bubble`)
      return box.x + box.width / 2
    }
    expect(await bubbleX('end')).toBeGreaterThan(await bubbleX('start'))

    await preview.evaluate((el) => {
      el.setAttribute('dir', 'rtl')
    })
    expect(await bubbleX('end')).toBeLessThan(await bubbleX('start'))
  })
})

test.describe('GhostChatMessage themed recipe', () => {
  test('colors bubbles per side, outlines them in forced colors, and stops the dots under reduced motion', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await waitForExamplePreview(
      page,
      playgroundUrl,
      'chat-message/typing',
    )
    const startBubble = preview.locator(
      '.ghost-chat-message[data-side="start"] > [data-part="bubble"]',
    )
    const endBubble = preview.locator(
      '.ghost-chat-message[data-side="end"] > [data-part="bubble"]',
    )
    const tokens = await preview.evaluate((el) => {
      const probe = document.createElement('span')
      el.append(probe)
      const read = (name: string, property: 'color' | 'backgroundColor') => {
        probe.style.setProperty(
          property === 'color' ? 'color' : 'background-color',
          `var(${name})`,
        )
        return getComputedStyle(probe)[property]
      }
      const result = {
        startBg: read('--ghost-surface-muted-bg', 'backgroundColor'),
        endBg: read('--ghost-action-primary-bg', 'backgroundColor'),
        endFg: read('--ghost-action-primary-fg', 'color'),
      }
      probe.remove()
      return result
    })
    await expect(startBubble).toHaveCSS('background-color', tokens.startBg)
    await expect(endBubble).toHaveCSS('background-color', tokens.endBg)
    await expect(endBubble).toHaveCSS('color', tokens.endFg)
    await expect(endBubble).toHaveCSS('border-top-color', 'rgba(0, 0, 0, 0)')

    const dot = startBubble.locator('[data-part="typing-dot"]').first()
    await expect(dot).toHaveAttribute('aria-hidden', 'true')
    await expect(dot).not.toHaveCSS('animation-name', 'none')
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await expect(dot).toHaveCSS('animation-name', 'none')

    await page.emulateMedia({ forcedColors: 'active' })
    await expect(endBubble).not.toHaveCSS(
      'border-top-color',
      'rgba(0, 0, 0, 0)',
    )
  })

  for (const id of ['chat-message/sides', 'chat-message/typing'] as const) {
    test(`${id} passes axe and names each article by its header`, async ({
      page,
      playgroundUrl,
    }) => {
      const preview = await waitForExamplePreview(page, playgroundUrl, id)
      const articles = preview.getByRole('article')
      const count = await articles.count()
      expect(count).toBeGreaterThan(1)
      for (let index = 0; index < count; index += 1) {
        const article = articles.nth(index)
        const header = article.locator(':scope > [data-part="header"]')
        await expect(article).toHaveAttribute(
          'aria-labelledby',
          (await header.getAttribute('id')) ?? '',
        )
      }
      await expect(preview.getByText(/is typing$/)).toHaveCount(
        id === 'chat-message/typing' ? 1 : 0,
      )
      await scanAxe(page, id)
    })
  }
})

test.describe('GhostChatMessage headless example', () => {
  test('styles both sides and a typing reply without a recipe, and passes axe', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await waitForExamplePreview(
      page,
      playgroundUrl,
      'chat-message/headless',
    )
    const articles = preview.getByRole('article')
    await expect(articles).toHaveCount(3)
    for (const article of await articles.all()) {
      const header = article.locator(':scope > [data-part="header"]')
      await expect(article).toHaveAttribute(
        'aria-labelledby',
        (await header.getAttribute('id')) ?? '',
      )
    }
    await expect(
      preview.getByRole('article', { name: /^You/ }).getByText('Read'),
    ).toBeVisible()
    await expect(preview.getByText('Maya Okafor is typing')).toHaveCount(1)
    await expect(
      preview.locator('.ghost-chat-message[data-status="typing"]'),
    ).toHaveCount(1)

    // The consumer stylesheet, not a recipe, puts end bubbles on the inline end.
    const bubbleX = async (side: 'start' | 'end') => {
      const box = await preview
        .locator(
          `.ghost-chat-message[data-side="${side}"] > [data-part="bubble"]`,
        )
        .first()
        .boundingBox()
      if (!box) throw new Error(`no ${side} bubble`)
      return box.x + box.width / 2
    }
    expect(await bubbleX('end')).toBeGreaterThan(await bubbleX('start'))

    await scanAxe(page, 'chat-message/headless')
  })
})
