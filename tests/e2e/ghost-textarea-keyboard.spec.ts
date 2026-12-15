import { expect } from '@playwright/test'

import {
  expectNoAxeViolations,
  playgroundTest,
  waitForExamplePreview,
} from '../support'

playgroundTest.describe('GhostTextarea keyboard', () => {
  playgroundTest(
    'Enter inserts a newline by default and never submits the form @cross-browser',
    async ({ page, playgroundUrl }) => {
      await waitForExamplePreview(page, playgroundUrl, 'textarea/form')
      const comment = page.getByRole('textbox', { name: 'Comment' })
      await expectNoAxeViolations(page)

      await comment.focus()
      await page.keyboard.type('First line')
      await page.keyboard.press('Enter')
      await page.keyboard.type('second')
      await page.keyboard.press('Shift+Enter')
      await page.keyboard.type('third')
      await expect(comment).toHaveValue('First line\nsecond\nthird')
      await expect(comment).toBeFocused()
      await expect(page.getByText(/^Sent:/)).toHaveCount(0)
    },
  )

  playgroundTest(
    'with submitOnEnter, Enter submits the form and Shift+Enter inserts a newline @cross-browser',
    async ({ page, playgroundUrl }) => {
      await waitForExamplePreview(
        page,
        playgroundUrl,
        'textarea/submit-on-enter',
      )
      const comment = page.getByRole('textbox', { name: 'Comment' })
      const sent = page.getByRole('list', { name: 'Sent comments' })
      await expectNoAxeViolations(page)

      await comment.focus()
      await page.keyboard.type('Ship it')
      await page.keyboard.press('Shift+Enter')
      await page.keyboard.type('after review')
      await expect(comment).toHaveValue('Ship it\nafter review')
      await expect(sent).toHaveCount(0)

      await page.keyboard.press('Enter')
      await expect(comment).toBeFocused()
      await expect(sent.getByRole('listitem')).toHaveText([
        'Ship it\nafter review',
      ])
      await expect(comment).toHaveValue('')
    },
  )
})
