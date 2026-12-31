import { waitForExamplePreview } from '../support'
import { playgroundTest as test, expect } from '../support/playground'

// The catalogue covers first paint. Keep a second baseline for the moment
// someone has to read progress, decide on access or recover a failed upload.
test.describe('Chat in progress', { tag: '@visual' }, () => {
  test.use({ deviceScaleFactor: 1, reducedMotion: 'reduce' })

  for (const width of [390, 1280]) {
    test.describe(`${String(width)}px`, () => {
      test.use({ viewport: { width, height: 900 } })
      for (const mode of ['light', 'dark'] as const) {
        const size = `${String(width)}-${mode}`

        test(`streaming summaries at ${size}`, async ({
          page,
          playgroundUrl,
        }) => {
          await page.clock.install()
          const preview = await waitForExamplePreview(
            page,
            playgroundUrl,
            'reasoning/streaming',
            { mode },
          )
          await page.evaluate(() => document.fonts.ready)
          // Freeze after two steps so the final answer cannot replace the panel.
          await page.clock.pauseAt(new Date(Date.now() + 60_000))
          await preview
            .getByRole('button', { name: 'Ask why the export failed' })
            .press('Enter')
          await page.clock.runFor(1800)
          await expect(preview.getByRole('listitem')).toHaveCount(2)
          await expect(preview).toHaveScreenshot(`reasoning-open-${size}.png`)
        })

        test(`review tool input at ${size}`, async ({
          page,
          playgroundUrl,
        }) => {
          const preview = await waitForExamplePreview(
            page,
            playgroundUrl,
            'tool-call/approval',
            { mode },
          )
          await preview
            .getByRole('button', { name: 'Ask to clean up the exports' })
            .press('Enter')
          const reject = preview.getByRole('button', { name: /^Reject / })
          await reject.focus()
          await expect(reject).toBeFocused()
          await expect(preview).toHaveScreenshot(`tool-approval-${size}.png`)
        })

        test(`retry an attachment at ${size}`, async ({
          page,
          playgroundUrl,
        }) => {
          const preview = await waitForExamplePreview(
            page,
            playgroundUrl,
            'prompt-composer/attachments',
            { mode },
          )
          await preview.locator('input[type=file]').setInputFiles(
            ['traffic.txt', 'checkout-api-production-log.txt'].map((name) => ({
              name,
              mimeType: 'text/plain',
              buffer: Buffer.from(name),
            })),
          )
          await expect(
            preview.getByRole('button', { name: /^Retry / }),
          ).toBeVisible()
          await expect(preview).toHaveScreenshot(
            `attachments-retry-${size}.png`,
          )
        })

        // The card is teleported outside the canvas and has its own width limit.
        if (width === 390) {
          test(`citation preview at ${size}`, async ({
            page,
            playgroundUrl,
          }) => {
            const preview = await waitForExamplePreview(
              page,
              playgroundUrl,
              'citation/chat-message',
              { mode },
            )
            const marker = preview.getByRole('link', {
              name: /^Source 1: Rotate a storage key/,
            })
            await marker.focus()
            const dialog = page.getByRole('dialog')
            await expect(dialog).toBeVisible()
            await expect(marker).toBeFocused()
            await expect(dialog).toHaveScreenshot(
              `citation-preview-${size}.png`,
            )
          })
        }

        test(`assistant waiting for approval at ${size}`, async ({
          page,
          playgroundUrl,
        }) => {
          const preview = await waitForExamplePreview(
            page,
            playgroundUrl,
            'prompt-composer/assistant',
            { mode },
          )
          const field = preview.getByRole('textbox', { name: 'Message' })
          await field.press('Enter')
          await expect(
            preview.getByRole('button', {
              name: 'Approve Read request metrics',
            }),
          ).toBeInViewport()
          await expect(field).toBeFocused()
          await expect(preview).toHaveScreenshot(
            `assistant-approval-${size}.png`,
          )
        })
      }
    })
  }
})
