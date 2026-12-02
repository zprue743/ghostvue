import { expect, test } from '@playwright/test'

import { startStaticServer } from './static-server'
import { AxeBuilder, playgroundTest, waitForExamplePreview } from '../support'

test.describe('GhostTextarea', () => {
  test('edits, submits, auto-resizes, and has no axe violations', async ({
    page,
  }) => {
    const playground = await startStaticServer('apps/playground/dist')

    try {
      await page.goto(playground.url)

      const heading = page.getByRole('heading', {
        name: 'GhostTextarea',
        level: 2,
      })
      await expect(heading).toBeVisible()

      const notes = page.getByTestId('textarea-headless')
      await expect(notes).toHaveValue('Headless notes.')
      await notes.fill('Updated notes.')
      await expect(notes).toHaveValue('Updated notes.')

      const disabled = page.getByTestId('textarea-disabled')
      await expect(disabled).toBeDisabled()

      const readonly = page.getByTestId('textarea-readonly')
      await expect(readonly).toHaveAttribute('readonly')
      await expect(readonly).not.toBeEditable()

      const invalid = page.getByTestId('textarea-invalid')
      await expect(invalid).toHaveAttribute('aria-invalid', 'true')
      await expect(invalid).toHaveAttribute('required')

      const autoResize = page.getByTestId('textarea-auto-resize')
      const startBox = await autoResize.boundingBox()
      expect(startBox).not.toBeNull()
      await autoResize.fill(
        'One\nTwo\nThree\nFour\nFive\nSix\nSeven\nEight\nNine\nTen',
      )
      const grownBox = await autoResize.boundingBox()
      expect(grownBox).not.toBeNull()
      expect(grownBox?.height ?? 0).toBeGreaterThan(startBox?.height ?? 0)

      const overflowY = await autoResize.evaluate(
        (element) => getComputedStyle(element).overflowY,
      )
      expect(overflowY).toBe('auto')

      const comment = page.getByTestId('textarea-comment')
      await comment.fill('Looks good')
      await page.getByRole('button', { name: 'Send comment' }).click()
      await expect(page.getByTestId('textarea-comment-sent')).toHaveText(
        'Sent: Looks good',
      )

      const results = await new AxeBuilder({ page })
        .include('[aria-labelledby="textarea-heading"]')
        .analyze()
      expect(results.violations).toEqual([])
    } finally {
      await playground.close()
    }
  })
})

playgroundTest.describe('GhostTextarea submitOnEnter', () => {
  playgroundTest(
    'textarea/submit-on-enter sends on Enter, keeps Shift+Enter newlines, and keeps focus',
    async ({ page, playgroundUrl }) => {
      const preview = await waitForExamplePreview(
        page,
        playgroundUrl,
        'textarea/submit-on-enter',
      )
      const field = preview.getByRole('textbox', { name: 'Comment' })
      await expect(field).toHaveAccessibleDescription(
        'Enter to send, Shift+Enter for a new line',
      )
      await expect(field).toHaveAttribute('enterkeyhint', 'send')
      const sent = preview.getByRole('list', { name: 'Sent comments' })

      // An empty draft submits, and the form ignores it.
      await field.click()
      await page.keyboard.press('Enter')
      await expect(field).toHaveValue('')
      await expect(sent).toHaveCount(0)

      await field.pressSequentially('Looks good')
      await page.keyboard.press('Shift+Enter')
      await field.pressSequentially('Ship it')
      await expect(field).toHaveValue('Looks good\nShip it')

      await page.keyboard.press('Enter')
      await expect(field).toBeFocused()
      // Read-only while sending: another Enter neither resends nor inserts.
      await expect(field).toHaveAttribute('readonly', '')
      await page.keyboard.press('Enter')
      await expect(field).toHaveValue('Looks good\nShip it')
      await expect(sent.getByRole('listitem')).toHaveCount(1)
      await expect(sent.getByRole('listitem')).toHaveText('Looks good\nShip it')
      await expect(field).toHaveValue('')
      await expect(field).toBeFocused()

      const results = await new AxeBuilder({ page })
        .include('[data-testid="ghost-example-preview"]')
        .analyze()
      expect(results.violations).toEqual([])
    },
  )

  playgroundTest(
    'textarea/submit-on-enter does not submit when Enter confirms an IME composition',
    async ({ page, playgroundUrl, browserName }) => {
      playgroundTest.skip(
        browserName !== 'chromium',
        'Composition is driven through CDP.',
      )
      const preview = await waitForExamplePreview(
        page,
        playgroundUrl,
        'textarea/submit-on-enter',
      )
      const field = preview.getByRole('textbox', { name: 'Comment' })
      await field.click()
      const cdp = await page.context().newCDPSession(page)
      await cdp.send('Input.imeSetComposition', {
        text: 'にほん',
        selectionStart: 3,
        selectionEnd: 3,
      })
      await expect(field).toHaveValue('にほん')
      await page.keyboard.press('Enter')
      await expect(field).not.toHaveAttribute('readonly', '')
      await cdp.send('Input.insertText', { text: '日本' })
      // A CDP composition is not a real input method, so Chromium may still
      // apply Enter's newline; what matters is that nothing was submitted.
      await expect(field).toHaveValue(/^日本/)
      await expect(
        preview.getByRole('list', { name: 'Sent comments' }),
      ).toHaveCount(0)

      await field.fill('日本')
      await page.keyboard.press('Enter')
      await expect(
        preview
          .getByRole('list', { name: 'Sent comments' })
          .getByRole('listitem'),
      ).toHaveText('日本')
      await expect(field).toBeFocused()
    },
  )
})
