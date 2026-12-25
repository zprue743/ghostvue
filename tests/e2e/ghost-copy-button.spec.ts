import type { Locator, Page } from '@playwright/test'

import type { GhostExampleId } from '../../examples/registry'
import { expectNoAxeViolations } from '../support/axe'
import { waitForExamplePreview } from '../support/examples'
import { expect, playgroundTest as test } from '../support/playground'

/*
 * GhostCopyButton browser evidence (docs/components/copy-button-spec.md, "Test
 * plan"), on the registered examples. Tests that replace the Clipboard API with
 * a script are tagged @cross-browser; real clipboard read-back is
 * Chromium-only.
 */

const INVITE_LINK = 'copy-button/invite-link' satisfies GhostExampleId
const TABLE_ROWS = 'copy-button/table-rows' satisfies GhostExampleId
const HEADLESS = 'copy-button/headless' satisfies GhostExampleId

const LINK = 'https://app.example.com/join/7f3c-team-design'
const FAILED_TEXT = 'Copy failed. The link is selected.'

interface ClipboardCall {
  text: string
  /** `window.event` at call time: `click` when called inside the handler. */
  event: string | null
}

interface ClipboardHooks {
  __clipboardCalls: ClipboardCall[]
}

/**
 * Replaces `navigator.clipboard` with a recorder whose writes settle as
 * scripted, in call order; calls beyond the script succeed at once.
 */
async function scriptClipboard(
  page: Page,
  outcomes: readonly { delay: number; ok: boolean }[],
): Promise<void> {
  await page.addInitScript((script) => {
    const pending = [...script]
    const calls: { text: string; event: string | null }[] = []
    const hooks = window as unknown as { __clipboardCalls: typeof calls }
    hooks.__clipboardCalls = calls
    const clipboard = {
      writeText: (text: string) => {
        // eslint-disable-next-line @typescript-eslint/no-deprecated -- window.event is the portable way to see the handler the call runs in.
        const current = window.event
        calls.push({ text, event: current ? current.type : null })
        const next = pending.shift() ?? { delay: 0, ok: true }
        return new Promise<void>((resolve, reject) => {
          setTimeout(() => {
            if (next.ok) resolve()
            else reject(new DOMException('Denied', 'NotAllowedError'))
          }, next.delay)
        })
      },
    }
    Object.defineProperty(Navigator.prototype, 'clipboard', {
      configurable: true,
      get: () => clipboard,
    })
  }, outcomes)
}

function clipboardCalls(page: Page): Promise<ClipboardCall[]> {
  return page.evaluate(
    () => (window as unknown as ClipboardHooks).__clipboardCalls,
  )
}

/** Counts the texts put into a status element: what a live region announces. */
async function recordAnnouncements(
  status: Locator,
): Promise<() => Promise<string[]>> {
  const log = await status.evaluateHandle((element) => {
    const texts: string[] = []
    new MutationObserver((records) => {
      for (const { addedNodes } of records) {
        for (const node of addedNodes) {
          if (node.textContent) texts.push(node.textContent)
        }
      }
    }).observe(element, { childList: true })
    return texts
  })
  return () => log.evaluate((texts) => [...texts])
}

function parts(root: Locator) {
  return {
    button: root.locator('.ghost-copy-button').first(),
    status: root.locator('.ghost-copy-button-status').first(),
  }
}

/** The shape of the built-in mark, which the recipe draws with `clip-path`. */
function markOf(button: Locator): Promise<string> {
  return button.evaluate(
    (element) => getComputedStyle(element, '::before').clipPath,
  )
}

test.describe('GhostCopyButton @component:GhostCopyButton', () => {
  test('Chromium: the clipboard holds exactly the text, line breaks included', async ({
    page,
    context,
    playgroundUrl,
  }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write'])
    const preview = await waitForExamplePreview(page, playgroundUrl, HEADLESS)
    const { button, status } = parts(preview)

    await button.click()
    await expect(status).toHaveText('Members copied as CSV')
    await expect(button).toHaveAttribute('data-state', 'copied')
    await expect(button).toHaveAccessibleName('Copy as CSV')
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
      'Name,Role\nAda Lovelace,Owner\nGrace Hopper,Editor\n',
    )

    await expect(button).toHaveAttribute('data-state', 'idle', {
      timeout: 4000,
    })
    await expect(status).toHaveText('')
  })

  test('keyboard: Enter and Space copy, keep focus and announce once per press @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    await scriptClipboard(page, [])
    const preview = await waitForExamplePreview(
      page,
      playgroundUrl,
      INVITE_LINK,
    )
    const { button, status } = parts(preview)
    const announcements = await recordAnnouncements(status)

    await button.focus()
    await page.keyboard.press('Enter')
    await expect(status).toHaveText('Invite link copied')
    await expect(button).toBeFocused()
    await page.keyboard.press('Space')
    await expect
      .poll(announcements)
      .toEqual(['Invite link copied', 'Invite link copied'])
    await expect(button).toBeFocused()
    await expect(button).toHaveAccessibleName('Copy invite link')
    expect(await clipboardCalls(page)).toEqual([
      { text: LINK, event: 'click' },
      { text: LINK, event: 'click' },
    ])

    // The timeout clears the feedback without another announcement.
    await expect(button).toHaveAttribute('data-state', 'idle', {
      timeout: 4000,
    })
    expect(await announcements()).toHaveLength(2)
  })

  test('a rejected write shows and announces the failure, and the next press succeeds @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    await scriptClipboard(page, [{ delay: 0, ok: false }])
    const preview = await waitForExamplePreview(
      page,
      playgroundUrl,
      INVITE_LINK,
    )
    const { button, status } = parts(preview)
    const field = preview.getByRole('textbox', { name: 'Team invite link' })

    await button.click()
    await expect(button).toHaveAttribute('data-state', 'failed')
    await expect(status).toHaveText(FAILED_TEXT)
    await expect(button).toBeEnabled()
    // The app, told by copySettled, selects the link for a manual copy.
    await expect(field).toBeFocused()
    expect(
      await field.evaluate((input: HTMLInputElement) =>
        input.value.slice(input.selectionStart ?? 0, input.selectionEnd ?? 0),
      ),
    ).toBe(LINK)

    await button.press('Enter')
    await expect(button).toHaveAttribute('data-state', 'copied')
    await expect(status).toHaveText('Invite link copied')
  })

  test('an older write that settles last cannot change newer feedback @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    await scriptClipboard(page, [
      { delay: 600, ok: false },
      { delay: 0, ok: true },
    ])
    const preview = await waitForExamplePreview(
      page,
      playgroundUrl,
      INVITE_LINK,
    )
    const { button, status } = parts(preview)
    const announcements = await recordAnnouncements(status)

    await button.focus()
    await page.keyboard.press('Enter')
    await page.keyboard.press('Enter')
    await expect(button).toHaveAttribute('data-state', 'copied')
    await expect(button).toHaveAttribute('data-state', 'idle', {
      timeout: 4000,
    })
    expect(await announcements()).toEqual(['Invite link copied'])
  })

  test('table rows: Tab visits each named button, and feedback stays in its row @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    await scriptClipboard(page, [])
    const preview = await waitForExamplePreview(page, playgroundUrl, TABLE_ROWS)
    const production = preview.getByRole('button', {
      name: 'Copy Production key',
    })
    const staging = preview.getByRole('button', { name: 'Copy Staging key' })
    const idleMark = await markOf(staging)
    const idleBox = await staging.boundingBox()

    await production.focus()
    await page.keyboard.press('Tab')
    await expect(staging).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(staging).toHaveAttribute('data-state', 'copied')
    await expect(production).toHaveAttribute('data-state', 'idle')
    expect(await clipboardCalls(page)).toEqual([
      { text: 'pk_test_3Jd7nW1cK5', event: 'click' },
    ])

    // The result shows by shape, not only by color, and moves nothing.
    expect(await markOf(staging)).not.toBe(idleMark)
    expect(await staging.boundingBox()).toEqual(idleBox)

    await page.keyboard.press('Shift+Tab')
    await expect(production).toBeFocused()
  })

  for (const mode of ['light', 'dark'] as const) {
    test(`axe (${mode}): idle, copied and failed`, async ({
      page,
      playgroundUrl,
    }) => {
      await scriptClipboard(page, [
        { delay: 0, ok: false },
        { delay: 0, ok: true },
      ])
      const preview = await waitForExamplePreview(
        page,
        playgroundUrl,
        INVITE_LINK,
        mode,
      )
      const { button } = parts(preview)
      const scan = {
        include: '[data-testid="ghost-example-preview"]',
        exampleId: INVITE_LINK,
        mode,
      }
      await expectNoAxeViolations(page, scan)
      await button.click()
      await expect(button).toHaveAttribute('data-state', 'failed')
      await expectNoAxeViolations(page, scan)
      await button.click()
      await expect(button).toHaveAttribute('data-state', 'copied')
      await expectNoAxeViolations(page, scan)
    })
  }

  test('forced colors: the mark uses system colors and still shows the state', async ({
    page,
    playgroundUrl,
  }) => {
    await page.emulateMedia({ forcedColors: 'active' })
    await scriptClipboard(page, [])
    const preview = await waitForExamplePreview(page, playgroundUrl, TABLE_ROWS)
    const { button } = parts(preview)
    const colors = () =>
      button.evaluate((element) => ({
        mark: getComputedStyle(element, '::before').backgroundColor,
        button: getComputedStyle(element).backgroundColor,
      }))
    const idleMark = await markOf(button)
    const { mark, button: background } = await colors()
    expect(mark).not.toBe(background)
    await button.click()
    await expect(button).toHaveAttribute('data-state', 'copied')
    expect(await markOf(button)).not.toBe(idleMark)
  })
})
