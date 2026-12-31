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
    await expect(log).toHaveAccessibleName('Conversation')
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
    // The simulation continues the history instead of jumping to the local clock.
    const dates = await log
      .locator('time')
      .evaluateAll((elements) =>
        elements.map((el) => Date.parse(el.getAttribute('datetime') ?? '')),
      )
    expect(dates).toHaveLength(initialCount + 2)
    for (const [index, stamp] of dates.entries()) {
      expect(stamp).toBe((dates[0] ?? 0) + index * 60_000)
    }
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
    await expect(log).toHaveRole('region')
    await expect(log).toHaveAccessibleName('Conversation')
    await expect(log).not.toHaveAttribute('tabindex')
    await expect(reasoning).toHaveAttribute('aria-expanded', 'true')
    await expect(reply.getByRole('listitem')).toHaveCount(1)
    const caret = () =>
      reply
        .locator('[data-part="bubble"]')
        .evaluate((el) => getComputedStyle(el, '::after').content)
    expect(await caret()).toBe('none')
    await page.clock.runFor(STEP_MS * 2)
    await expect(reasoning).toHaveText('Reasoning')
    await expect(reasoning).toHaveAttribute('aria-expanded', 'false')
    await page.clock.runFor(CHUNK_MS * 6)
    await expect(reply).toHaveAttribute('data-status', 'streaming')
    expect(await caret()).toBe('""')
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
    // The unread count must not cover any part of the earlier reply.
    const bottom = await jump.evaluate(
      (el) => el.getBoundingClientRect().bottom,
    )
    expect(bottom).toBeLessThanOrEqual(
      await log.evaluate((el) => el.getBoundingClientRect().top),
    )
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
  test('aligns avatars with the author while a footer grows in either direction', async ({
    page,
    playgroundUrl,
  }) => {
    await page.setViewportSize({ width: 390, height: 850 })
    for (const id of [
      'chat-message/history',
      'citation/chat-message',
    ] as const) {
      const preview = await waitForExamplePreview(page, playgroundUrl, id)
      const message = preview
        .getByRole('article')
        .filter({ has: page.locator('[data-part="footer"]') })
        .first()
      for (const direction of ['ltr', 'rtl']) {
        await page.evaluate((dir) => {
          document.documentElement.dir = dir
        }, direction)
        const avatar = await message
          .locator('[data-part="avatar"]')
          .boundingBox()
        const header = await message
          .locator('[data-part="header"]')
          .boundingBox()
        if (!avatar || !header) throw new Error('Missing author or avatar')
        expect(avatar.y).toBeCloseTo(header.y, 0)
        expect(avatar.x < header.x).toBe(direction === 'ltr')
      }
    }
  })

  test('uses the reading column for prose and confines overflow to the code viewport', async ({
    page,
    playgroundUrl,
  }) => {
    for (const width of [1280, 390]) {
      await page.setViewportSize({ width, height: 850 })
      const preview = await waitForExamplePreview(
        page,
        playgroundUrl,
        'chat-message/markdown',
      )
      const reply = preview.getByRole('article', { name: 'Assistant' })
      const bubble = reply.locator('[data-part="bubble"]')
      await expect(bubble).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)')
      const region = bubble
        .locator('.ghost-code-block > [data-part="viewport"]')
        .last()
      await expect(region).toBeVisible()
      const article = await reply.boundingBox()
      const code = await region.boundingBox()
      if (!article || !code) throw new Error('Missing reply or code')
      expect(code.width).toBeGreaterThan(article.width - 8)
      if (width === 1280) {
        expect(
          await region.evaluate((el) => el.scrollWidth - el.clientWidth),
        ).toBeLessThanOrEqual(1)
      }
      expect(
        await preview.evaluate((el) => el.scrollWidth - el.clientWidth),
      ).toBeLessThanOrEqual(1)
    }
  })

  test('keeps forced-color outlines around the prompt and out of the reading column', async ({
    page,
    playgroundUrl,
  }) => {
    await page.emulateMedia({ forcedColors: 'active' })
    const preview = await waitForExamplePreview(
      page,
      playgroundUrl,
      'prompt-composer/assistant',
    )
    const prompt = preview.getByRole('article', { name: 'You' })
    const reply = preview.getByRole('article', { name: 'Tideline' })
    await expect(prompt.locator('[data-part="bubble"]')).toHaveCSS(
      'border-top-style',
      'solid',
    )
    await expect(reply.locator('[data-part="bubble"]')).toHaveCSS(
      'border-top-style',
      'none',
    )
  })

  test('gives a structured phone reply the space below its avatar in both directions', async ({
    page,
    playgroundUrl,
  }) => {
    await page.setViewportSize({ width: 390, height: 900 })
    const preview = await waitForExamplePreview(
      page,
      playgroundUrl,
      'prompt-composer/assistant',
    )
    const article = preview.getByRole('article', { name: 'Tideline' })
    for (const direction of ['ltr', 'rtl']) {
      await page.evaluate((dir) => {
        document.documentElement.dir = dir
      }, direction)
      const avatar = await article.locator('[data-part="avatar"]').boundingBox()
      const bubble = await article.locator('[data-part="bubble"]').boundingBox()
      const reply = await article.boundingBox()
      if (!avatar || !bubble || !reply) throw new Error('Missing message part')
      expect(bubble.y).toBeGreaterThanOrEqual(avatar.y + avatar.height)
      expect(bubble.width).toBeCloseTo(reply.width, 0)
    }
  })

  for (const example of [
    'chat-message/typing',
    'chat-message/headless',
  ] as const) {
    test(`${example} reserves one line for typing and keeps dots visible in forced colors`, async ({
      page,
      playgroundUrl,
    }) => {
      const preview = await waitForExamplePreview(page, playgroundUrl, example)
      const bubble = preview.locator(
        '[data-status="typing"] > [data-part="bubble"]',
      )
      const dot = bubble.locator('[data-part="typing-dot"]').first()
      await page.emulateMedia({
        forcedColors: 'active',
        reducedMotion: 'reduce',
      })
      await expect(dot).toHaveCSS('animation-name', 'none')
      const colors = await dot.evaluate((el) => {
        const canvas = document.createElement('span')
        canvas.style.backgroundColor = 'Canvas'
        el.appendChild(canvas)
        const background = getComputedStyle(canvas).backgroundColor
        canvas.remove()
        return { dot: getComputedStyle(el).backgroundColor, background }
      })
      expect(colors.dot).not.toBe(colors.background)
      expect(colors.dot).not.toBe('rgba(0, 0, 0, 0)')
      const heights = await bubble.evaluate((el) => {
        const before = el.getBoundingClientRect().height
        el.textContent = 'First'
        return [before, el.getBoundingClientRect().height]
      })
      expect(heights[0]).toBe(heights[1])
    })
  }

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

/*
 * The caret of a streaming reply. The recipe is measured on a message of the
 * sides example whose status and bubble content the test sets, because the
 * status changes too fast in the streaming example to compare two layouts.
 */
test.describe('GhostChatMessage streaming caret', () => {
  const openMessage = async (
    page: Page,
    playgroundUrl: string,
  ): Promise<Locator> => {
    const preview = await waitForExamplePreview(
      page,
      playgroundUrl,
      'chat-message/sides',
    )
    return preview.getByRole('article').first()
  }

  /** Sets the message up and returns the tags that draw a caret. */
  const caretsOf = (message: Locator, status: string, html: string) =>
    message.evaluate(
      (root, state) => {
        const bubble = root.querySelector('[data-part="bubble"]')
        if (!bubble) throw new Error('no bubble')
        root.setAttribute('data-status', state.status)
        bubble.innerHTML = state.html
        return [bubble, ...bubble.querySelectorAll('*')]
          .filter((el) => {
            const style = getComputedStyle(el, '::after')
            return (
              style.content === '""' &&
              Number.parseFloat(style.borderInlineEndWidth) > 0
            )
          })
          .map((el) => el.id || el.tagName.toLowerCase())
      },
      { status, html },
    )

  test('only a streaming message has a caret, and one rule turns it off', async ({
    page,
    playgroundUrl,
  }) => {
    const message = await openMessage(page, playgroundUrl)
    const prose = '<div class="ghost-prose"><p id="end">Fixed.</p></div>'
    for (const status of ['complete', 'typing']) {
      expect(await caretsOf(message, status, 'Fixed.')).toEqual([])
      expect(await caretsOf(message, status, prose)).toEqual([])
    }
    expect(await caretsOf(message, 'streaming', 'Fixed.')).toEqual(['div'])
    expect(await caretsOf(message, 'streaming', prose)).toEqual(['end'])

    const caret = () =>
      message.locator('[data-part="bubble"]').evaluate((bubble) => {
        const style = getComputedStyle(bubble, '::after')
        return {
          same: style.borderInlineEndColor === getComputedStyle(bubble).color,
          animation: style.animationName,
        }
      })
    await caretsOf(message, 'streaming', 'Fixed.')
    expect(await caret()).toEqual({ same: true, animation: 'none' })
    await page.emulateMedia({ forcedColors: 'active' })
    expect(await caret()).toEqual({ same: true, animation: 'none' })

    // The rule from docs/components/chat-message.md.
    await page.addStyleTag({
      content: `
        .ghost-chat-message[data-status='streaming'] > [data-part='bubble']::after,
        .ghost-chat-message[data-status='streaming']
          > [data-part='bubble']
          > .ghost-prose
          :is(p, li, h1, h2, h3, h4, h5, h6)::after {
          content: none;
        }`,
    })
    expect(await caretsOf(message, 'streaming', 'Fixed.')).toEqual([])
    expect(await caretsOf(message, 'streaming', prose)).toEqual([])
  })

  test('the caret stands at the end of the last prose block', async ({
    page,
    playgroundUrl,
  }) => {
    const message = await openMessage(page, playgroundUrl)
    const prose = (html: string) => `<div class="ghost-prose">${html}</div>`
    for (const [html, expected] of [
      ['<p>One</p><p id="end">Two</p>', ['end']],
      ['<p>One</p><h3 id="end">Two</h3>', ['end']],
      ['<p>One</p><ul><li>a</li><li id="end">b</li></ul>', ['end']],
      ['<ol><li>a</li><li><p>b</p><p id="end">c</p></li></ol>', ['end']],
      [
        '<ul><li>a<ul><li>b</li></ul></li><li>c<ul><li>d</li><li id="end">e</li></ul></li></ul>',
        ['end'],
      ],
      ['<blockquote><p>One</p><p id="end">Two</p></blockquote>', ['end']],
      ['<p>One</p><pre><code>two</code></pre>', []],
      ['<ul><li>a</li><li>b<pre><code>two</code></pre></li></ul>', []],
      ['<p>One</p><table><tbody><tr><td>two</td></tr></tbody></table>', []],
    ] as const) {
      expect(await caretsOf(message, 'streaming', prose(html)), html).toEqual(
        expected,
      )
    }
    // Text or an element after the prose block takes the caret back.
    expect(
      await caretsOf(
        message,
        'streaming',
        `${prose('<p>One</p>')}<em>Two</em>`,
      ),
    ).toEqual(['div'])
    expect(await caretsOf(message, 'streaming', prose(''))).toEqual(['div'])
  })

  test('keeps punctuation at the end of a plain reply in the opposite direction @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const message = await openMessage(page, playgroundUrl)
    for (const [dir, text] of [
      ['rtl', 'The rollout is complete.'],
      ['ltr', 'المهمة جاهزة.'],
    ] as const) {
      await message.evaluate((root, value) => {
        root.setAttribute('dir', value)
      }, dir)
      expect(await caretsOf(message, 'streaming', text)).toEqual(['div'])
      const ending = () =>
        message.locator('[data-part="bubble"]').evaluate((bubble) => {
          const node = bubble.firstChild
          if (!(node instanceof Text)) throw new Error('Missing reply text')
          const range = document.createRange()
          const x = (index: number) => {
            range.setStart(node, index)
            range.setEnd(node, index + 1)
            return range.getBoundingClientRect().x
          }
          return { letter: x(node.length - 2), period: x(node.length - 1) }
        })
      const streaming = await ending()
      // The English reply ends on the right even in an RTL conversation.
      if (dir === 'rtl')
        expect(streaming.period).toBeGreaterThan(streaming.letter)
      else expect(streaming.period).toBeLessThan(streaming.letter)
      expect(await caretsOf(message, 'complete', text)).toEqual([])
      expect(await ending()).toEqual(streaming)
    }
  })

  test('the caret moves no text at any width @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const message = await openMessage(page, playgroundUrl)
    const moved = await message.evaluate((root) => {
      const bubble = root.querySelector<HTMLElement>('[data-part="bubble"]')
      const list = root.closest<HTMLElement>('ol')
      if (!bubble || !list) throw new Error('parts missing')
      const text =
        'The export is fixed. It still says pending because the job runs ' +
        'hourly: https://example.com/exports/2026/03/monthly-report-totals'
      const samples = [
        text,
        `${text} `,
        `${text} <strong>Try again.</strong>`,
        `<div class="ghost-prose"><p>${text}</p></div>`,
        `<div class="ghost-prose"><ul><li>One<ul><li>${text}</li></ul></li></ul></div>`,
      ]
      const layout = () => {
        const range = document.createRange()
        range.selectNodeContents(bubble)
        const words = [...range.getClientRects()]
          .filter((rect) => rect.width > 0)
          .map((rect) => `${rect.left.toFixed(1)},${rect.top.toFixed(1)}`)
        const box = bubble.getBoundingClientRect()
        return `${box.width.toFixed(1)}x${box.height.toFixed(1)} ${words.join(' ')}`
      }
      const result: string[] = []
      for (const [index, html] of samples.entries()) {
        bubble.innerHTML = html
        for (let width = 200; width <= 560; width += 5) {
          list.style.inlineSize = `${String(width)}px`
          root.setAttribute('data-status', 'complete')
          const without = layout()
          root.setAttribute('data-status', 'streaming')
          if (layout() !== without) {
            result.push(`${String(index)} at ${String(width)}`)
          }
        }
      }
      return result
    })
    expect(moved).toEqual([])

    // Before the first word the caret holds one line open.
    const heights = await message.evaluate((root) => {
      const bubble = root.querySelector('[data-part="bubble"]')
      if (!bubble) throw new Error('no bubble')
      const heightWith = (html: string) => {
        bubble.innerHTML = html
        return bubble.getBoundingClientRect().height
      }
      return [heightWith(''), heightWith('Word')]
    })
    expect(heights[0]).toBeCloseTo(heights[1] ?? 0, 1)
  })

  test('the caret is neither read out nor copied @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const message = await openMessage(page, playgroundUrl)
    const read = async (status: string) => {
      await caretsOf(message, status, 'The export is fixed.')
      return {
        tree: await message.ariaSnapshot(),
        copied: await message
          .locator('[data-part="bubble"]')
          .evaluate((bubble) => {
            getSelection()?.selectAllChildren(bubble)
            return getSelection()?.toString()
          }),
      }
    }
    const complete = await read('complete')
    expect(complete.copied).toBe('The export is fixed.')
    expect(await read('streaming')).toEqual(complete)
  })
})

test.describe('GhostChatMessage days, groups and versions', () => {
  async function openHistory(page: Page, playgroundUrl: string) {
    const preview = await waitForExamplePreview(
      page,
      playgroundUrl,
      'chat-message/history',
    )
    const button = (name: string | RegExp) =>
      preview.getByRole('button', { name })
    return {
      preview,
      button,
      status: preview.getByRole('status'),
      reply: preview.getByRole('article', { name: /^Assistant/ }),
      previous: button('Previous version'),
      next: button('Next version'),
      names: () =>
        preview.getByRole('article').evaluateAll((articles) =>
          articles.map((article) => {
            const id = article.getAttribute('aria-labelledby')
            const header = id ? document.getElementById(id) : null
            return (
              article.getAttribute('aria-label') ??
              [...(header?.children ?? [])].map((el) => el.textContent).join()
            )
          }),
        ),
    }
  }

  test('wraps version actions as a pair on a phone', async ({
    page,
    playgroundUrl,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    const { previous, next, reply } = await openHistory(page, playgroundUrl)
    const retry = reply.getByRole('button', { name: 'Try again' })
    const remove = reply.getByRole('button', { name: 'Remove version' })
    const row = (button: Locator) =>
      button.evaluate((el) => el.getBoundingClientRect().top)
    await previous.press('Enter')
    await expect(previous).toBeFocused()
    expect(await row(previous)).toBeCloseTo(await row(next), 0)
    expect(await row(retry)).toBeCloseTo(await row(remove), 0)
  })

  test('keeps a version number in reading order when the controls mirror', async ({
    page,
    playgroundUrl,
  }) => {
    const { previous, next, reply } = await openHistory(page, playgroundUrl)
    await page.evaluate(() => {
      document.documentElement.dir = 'rtl'
    })
    await previous.press('Enter')
    await expect(previous).toBeFocused()
    await expect(reply.getByText('2 of 3', { exact: true })).toHaveCSS(
      'direction',
      'ltr',
    )
    expect((await previous.boundingBox())?.x).toBeGreaterThan(
      (await next.boundingBox())?.x ?? 0,
    )
  })

  test('switches versions by keyboard, keeps focus at the ends, and announces the position @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const { previous, next, reply, status } = await openHistory(
      page,
      playgroundUrl,
    )
    // The newest version until someone chooses, without an announcement.
    await expect(reply).toContainText('3 of 3')
    await expect(status).toHaveText('')
    await expect(next).toHaveAttribute('aria-disabled', 'true')

    await previous.focus()
    await page.keyboard.press('Enter')
    await expect(status).toHaveText('Version 2 of 3')
    await expect(reply).toContainText('Exports count the last month twice.')
    await page.keyboard.press('Space')
    await expect(status).toHaveText('Version 1 of 3')
    await expect(previous).toHaveAttribute('aria-disabled', 'true')
    await expect(previous).toBeFocused()

    // At the end a press does nothing, not even a second announcement.
    await status.locator('span').evaluate((spoken) => {
      spoken.setAttribute('data-spoken', '')
    })
    await page.keyboard.press('Enter')
    await expect(reply).toContainText('1 of 3')
    await expect(previous).toBeFocused()
    await expect(status.locator('[data-spoken]')).toHaveCount(1)

    await page.keyboard.press('Tab')
    await expect(next).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(status).toHaveText('Version 2 of 3')
    await expect(previous).not.toHaveAttribute('aria-disabled')
  })

  test('a chosen version stays while messages and versions come, and gives way when it is removed', async ({
    page,
    playgroundUrl,
  }) => {
    const { button, previous, next, reply, status } = await openHistory(
      page,
      playgroundUrl,
    )
    // Without a choice the newest version is shown, also a new one.
    await button('Receive a message').click()
    await expect(reply).toContainText('Fixed: export totals.')
    await expect(reply).toContainText('4 of 4')

    await previous.click()
    await previous.click()
    const second = 'Exports count the last month twice.'
    await expect(reply).toContainText(second)
    await button('Receive a message').click()
    await button('Load earlier').click()
    await expect(reply).toContainText(second)
    await expect(reply).toContainText('2 of 5')

    // The next version takes the place of the removed one, or the one before.
    const remove = button('Remove version')
    await remove.focus()
    await page.keyboard.press('Enter')
    await expect(reply).toContainText('no longer count the last month twice')
    await expect(status).toHaveText('Version 2 of 4')
    await next.click()
    await next.click()
    await expect(reply).toContainText('4 of 4')
    await remove.focus()
    await page.keyboard.press('Enter')
    await expect(status).toHaveText('Version 3 of 3')
    await page.keyboard.press('Enter')
    await page.keyboard.press('Enter')
    await expect(status).toHaveText('Version 1 of 1')
    await page.keyboard.press('Enter')
    await expect(reply).toContainText('Totals are wrong.')
    await expect(remove).toBeFocused()
    await expect(remove).toHaveAttribute('aria-disabled', 'true')

    // Whoever asks for a new version sees it.
    await button('Try again').click()
    await expect(reply).toContainText('in exports and previews')
    await expect(status).toHaveText('Version 2 of 2')
  })

  test('groups and days follow the messages', async ({
    page,
    playgroundUrl,
  }) => {
    const { preview, button, names } = await openHistory(page, playgroundUrl)
    const headings = preview.getByRole('heading')
    await expect(headings).toHaveText(['Monday 2 March', 'Tuesday 3 March'])
    await expect(preview.getByRole('list')).toHaveCount(2)
    await expect(
      preview.getByRole('list').first().getByRole('listitem'),
    ).toHaveCount(2)
    // The first message after midnight has its author again.
    expect(await names()).toEqual([
      'Northstar Studio,23:41',
      'Northstar Studio, 23:43',
      'Northstar Studio,00:02',
      'You,08:15',
      'Assistant,08:16',
    ])

    // A continued message has no avatar and lines up with its group.
    const lefts = await preview
      .getByRole('list')
      .first()
      .locator('[data-part="bubble"]')
      .evaluateAll((bubbles) =>
        bubbles.map((bubble) => bubble.getBoundingClientRect().left),
      )
    expect(lefts[1]).toBeCloseTo(lefts[0] ?? 0, 1)

    // An earlier message by the same author takes the head of the group over.
    await button('Load earlier').click()
    expect((await names()).slice(0, 4)).toEqual([
      'You,23:30',
      'Northstar Studio,23:39',
      'Northstar Studio, 23:41',
      'Northstar Studio, 23:43',
    ])

    // Without its first message, the next one starts the group.
    await button('Take back').click()
    expect((await names()).slice(0, 3)).toEqual([
      'You,23:30',
      'Northstar Studio,23:41',
      'Northstar Studio, 23:43',
    ])
    await button('Receive a message').click()
    expect((await names()).at(-1)).toBe('Northstar Studio,08:20')
    await scanAxe(page, 'chat-message/history')
  })
})

/*
 * A reply in Markdown that arrives in chunks which also end inside a fence.
 * The reader itself is checked for every prefix of a reply in
 * tests/integration/chat-message-markdown-example.test.ts.
 */
test.describe('GhostChatMessage Markdown example', () => {
  const HTML =
    '<p id="status" role="status"></p>\n' +
    '<script type="module" src="/status.js"></script>\n'
  const JS =
    "const response = await fetch('/api/projects/checkout-api/status')\n" +
    'const { release, region } = await response.json()\n\n' +
    "document.querySelector('#status').textContent =\n" +
    '  `${release} is live in ${region}`\n'

  const EXAMPLE = 'chat-message/markdown'

  function partsOf(preview: Locator) {
    // By attribute: Firefox crashes when named role queries are repeated here.
    const reply = preview.locator('.ghost-chat-message[data-side="start"]')
    const blocks = reply.locator('.ghost-code-block')
    return {
      reply,
      codes: blocks.locator('[data-part="code"]'),
      copies: blocks.getByRole('button', { name: /^Copy/ }),
      status: preview.locator('.chat-markdown > [role="status"]'),
      ask: preview.getByRole('button', { name: 'Ask again' }),
      stop: preview.getByRole('button', { name: 'Stop' }),
    }
  }

  async function openMarkdown(page: Page, playgroundUrl: string) {
    await page.clock.install()
    const preview = await waitForExamplePreview(page, playgroundUrl, EXAMPLE)
    await page.clock.pauseAt(new Date(Date.now() + 60_000))
    const parts = partsOf(preview)
    return {
      ...parts,
      /** Lets chunks arrive until the condition holds. No fence mark may show. */
      until: async (condition: () => Promise<boolean>) => {
        for (let step = 0; step < 400; step++) {
          if (await condition()) return
          await page.clock.runFor(20)
          expect((await parts.reply.allTextContents()).join()).not.toContain(
            '``',
          )
        }
        throw new Error('The reply ended first')
      },
    }
  }

  test('code grows without fence marks or a jump, keeps focus, and is copied as it was sent @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    await page.addInitScript(() => {
      const copied: string[] = []
      Object.assign(window, { copied })
      Object.defineProperty(Navigator.prototype, 'clipboard', {
        configurable: true,
        get: () => ({
          writeText: (text: string) => Promise.resolve(copied.push(text)),
        }),
      })
    })
    const { reply, codes, copies, status, ask, stop, until } =
      await openMarkdown(page, playgroundUrl)

    await ask.focus()
    await page.keyboard.press('Enter')
    await expect(status).toHaveText('Assistant is replying')
    await expect(ask).toBeFocused()
    await expect(ask).toHaveAttribute('aria-disabled', 'true')
    // A second press while the reply comes in does nothing.
    await page.keyboard.press('Enter')
    await expect(reply).toHaveCount(1)

    const link = reply.getByRole('link', { name: 'Status API' })
    await until(async () => (await link.count()) === 1)
    await link.focus()

    await until(async () => (await codes.count()) === 1)
    const codeTop = () =>
      codes.first().evaluate((code) => code.getBoundingClientRect().top)
    const top = await codeTop()
    await expect(copies).toHaveCount(0)
    await until(async () => {
      const text = await codes.first().textContent()
      expect(HTML.startsWith(text ?? '')).toBe(true)
      return (await copies.count()) === 1
    })
    expect(await codeTop()).toBeCloseTo(top, 0)

    await until(
      async () => (await status.textContent()) === 'Assistant replied',
    )
    await expect(link).toBeFocused()
    await expect(stop).toHaveAttribute('aria-disabled', 'true')
    expect(await codes.allTextContents()).toEqual([HTML, JS])

    for (const copy of await copies.all()) {
      await copy.focus()
      await page.keyboard.press('Enter')
    }
    const copied: unknown = await page.evaluate(
      () => (window as unknown as { copied: string[] }).copied,
    )
    expect(copied).toEqual([HTML, JS])
  })

  test('switches the Markdown controls without transitions under reduced motion', async ({
    page,
    playgroundUrl,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    const preview = await waitForExamplePreview(page, playgroundUrl, EXAMPLE)
    const { ask, stop } = partsOf(preview)
    await ask.press('Enter')
    await expect(stop).toBeEnabled()
    for (const action of [ask, stop]) {
      await expect(action).toHaveCSS('transition-duration', '0s')
      expect(
        await action.evaluate(
          (el) => getComputedStyle(el, '::after').transitionDuration,
        ),
      ).toBe('0s')
    }
    await stop.press('Space')
    await expect(stop).toBeFocused()
    await expect(ask).toBeEnabled()
  })

  test('Stop inside a code block keeps what has arrived, and no late chunk changes it or the next reply @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const { reply, codes, copies, status, ask, stop, until } =
      await openMarkdown(page, playgroundUrl)
    const paragraph = reply.locator('p').first()
    const look = () =>
      paragraph.evaluate((element: HTMLElement) => {
        const { fontSize, color, margin } = getComputedStyle(element)
        return { fontSize, color, margin, height: element.offsetHeight }
      })
    const finished = await look()

    await ask.click()
    await until(async () => (await codes.count()) === 2)
    await page.clock.runFor(300)
    await stop.focus()
    await page.keyboard.press('Enter')
    await expect(status).toHaveText('Reply stopped')
    await expect(stop).toBeFocused()
    await expect(reply).toContainText('Stopped')
    await expect(reply).toHaveAttribute('data-status', 'complete')
    const stopped = (await codes.last().textContent()) ?? ''
    expect(stopped.length).toBeGreaterThan(0)
    expect(stopped.length).toBeLessThan(JS.length)
    expect(JS.startsWith(stopped)).toBe(true)
    // What has arrived is all there is, so it can be copied.
    await expect(copies).toHaveCount(2)
    expect(await look()).toEqual(finished)

    // The chunk that was under way comes in now.
    await page.clock.runFor(1000)
    await expect(codes.last()).toHaveText(stopped)
    await expect(status).toHaveText('Reply stopped')

    // Stop before the first chunk leaves no empty message, and the next reply
    // gets each chunk once.
    await ask.click()
    await stop.click()
    await expect(reply).toHaveCount(0)
    await ask.click()
    await until(
      async () => (await status.textContent()) === 'Assistant replied',
    )
    await expect(reply).toHaveCount(1)
    expect(await codes.allTextContents()).toEqual([HTML, JS])
    await expect(reply).not.toContainText('Stopped')
  })

  for (const mode of ['light', 'dark'] as const) {
    // On the real clock, because axe waits on timers.
    test(`markup in a reply stays text, and each state passes axe at 320px in ${mode} mode`, async ({
      page,
      playgroundUrl,
    }) => {
      await page.setViewportSize({ width: 320, height: 720 })
      const preview = await waitForExamplePreview(
        page,
        playgroundUrl,
        EXAMPLE,
        mode,
      )
      const { reply, codes, ask, stop } = partsOf(preview)
      await expect(reply).toContainText(
        `a release named <img src="x" onerror="alert('hi')"> would run`,
      )
      await expect(
        reply.locator('img, script, [onerror], #status'),
      ).toHaveCount(0)
      await scanAxe(page, 'complete')

      await ask.click()
      await expect(codes).toHaveCount(1)
      await stop.click()
      await expect(reply).toContainText('Stopped')
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth - window.innerWidth,
        ),
      ).toBeLessThanOrEqual(0)
      await scanAxe(page, 'stopped')

      await ask.click()
      await expect(codes).toHaveCount(1)
      await scanAxe(page, 'streaming')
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
    await expect(preview.getByText('Northstar Studio is typing')).toHaveCount(1)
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
