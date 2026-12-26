import { expect, type Locator, type Page } from '@playwright/test'

import { playgroundTest } from '../support'

/**
 * Uses `/input-composition.html`, a test-only playground fixture. Chromium only:
 * the DevTools protocol sends trusted composition and `input` events. A real
 * input method on Windows, macOS and Android stays a manual check.
 */
playgroundTest.describe('Text fields during a composition', () => {
  playgroundTest.skip(
    ({ browserName }) => browserName !== 'chromium',
    'Composition is driven through the DevTools protocol.',
  )

  async function startComposer(page: Page): Promise<{
    compose: (field: Locator, steps: readonly string[]) => Promise<void>
    commit: (text: string) => Promise<void>
  }> {
    const cdp = await page.context().newCDPSession(page)
    return {
      /** Leaves each step on screen for a frame, so Vue has rendered it. */
      async compose(field, steps) {
        for (const text of steps) {
          await cdp.send('Input.imeSetComposition', {
            text,
            selectionStart: text.length,
            selectionEnd: text.length,
          })
          await page.evaluate(
            () => new Promise((resolve) => requestAnimationFrame(resolve)),
          )
          await expect(field).toHaveValue(text)
        }
      },
      async commit(text) {
        await cdp.send('Input.insertText', { text })
      },
    }
  }

  async function caretOf(field: Locator): Promise<number | null> {
    return field.evaluate(
      (input: HTMLInputElement | HTMLTextAreaElement) => input.selectionStart,
    )
  }

  playgroundTest(
    'a parent that changes the text gets each step and has the last word',
    async ({ page, playgroundUrl }) => {
      await page.goto(`${playgroundUrl}/input-composition.html`)
      const field = page.getByRole('textbox', { name: 'Uppercase' })
      const updates = page.getByLabel('Updates')
      const { compose, commit } = await startComposer(page)
      await field.focus()

      await compose(field, ['k', 'ka', 'kan'])
      await expect(updates).toHaveText('k,ka,kan')
      await commit('kan')
      await expect(field).toHaveValue('KAN')
      expect(await caretOf(field)).toBe(3)

      // Ordinary typing and a second composition go on from there.
      await page.keyboard.type('x')
      await expect(field).toHaveValue('KANX')
      await commit('日本')
      await expect(field).toHaveValue('KANX日本')
      await expect(field).toBeFocused()
    },
  )

  playgroundTest(
    'parents that shorten, refuse or delay the text do not disturb it',
    async ({ page, playgroundUrl }) => {
      await page.goto(`${playgroundUrl}/input-composition.html`)
      const { compose, commit } = await startComposer(page)

      const short = page.getByRole('textbox', { name: 'At most two' })
      await short.focus()
      await compose(short, ['か', 'かん', 'かんじ'])
      await commit('かんじ')
      await expect(short).toHaveValue('かん')
      expect(await caretOf(short)).toBe(2)

      const locked = page.getByRole('textbox', { name: 'Locked' })
      await locked.focus()
      await compose(locked, ['か', 'かん'])
      await commit('漢')
      await expect(locked).toHaveValue('')

      const delayed = page.getByRole('textbox', { name: 'Delayed' })
      await delayed.focus()
      await compose(delayed, ['k', 'ka', 'kan'])
      await commit('kan')
      await expect(delayed).toHaveValue('KAN')
    },
  )

  playgroundTest(
    'leaving the field ends the composition with the text of the parent',
    async ({ page, playgroundUrl }) => {
      await page.goto(`${playgroundUrl}/input-composition.html`)
      const field = page.getByRole('textbox', { name: 'Uppercase' })
      const { compose } = await startComposer(page)
      await field.focus()
      await compose(field, ['k', 'ka'])

      await page.getByRole('button', { name: 'Replace' }).click()
      await expect(field).toHaveValue('replaced')
    },
  )

  for (const name of ['Notes', 'Themed notes']) {
    playgroundTest(
      `the "${name}" text area leaves the composition alone and ends with the text of the parent`,
      async ({ page, playgroundUrl }) => {
        await page.goto(`${playgroundUrl}/input-composition.html`)
        const field = page.getByRole('textbox', { name, exact: true })
        const { compose, commit } = await startComposer(page)
        await field.focus()

        await compose(field, ['k', 'ka', 'kan'])
        await commit('kan')
        await expect(field).toHaveValue('KAN')
        expect(await caretOf(field)).toBe(3)

        await page.keyboard.press('Enter')
        await commit('日本')
        await expect(field).toHaveValue('KAN\n日本')
        await expect(field).toBeFocused()
      },
    )
  }

  playgroundTest(
    'an auto-resizing text area follows the composed text and the text it ends with',
    async ({ page, playgroundUrl }) => {
      await page.goto(`${playgroundUrl}/input-composition.html`)
      const field = page.getByRole('textbox', { name: 'One line' })
      const { compose, commit } = await startComposer(page)
      const height = (): Promise<number> =>
        field.evaluate((element: HTMLTextAreaElement) => element.offsetHeight)
      const long = 'かんじ'.repeat(8)
      await field.focus()

      await compose(field, ['か'])
      const oneLine = await height()
      await compose(field, [long])
      expect(await height()).toBeGreaterThan(oneLine)

      await commit(long)
      await expect(field).toHaveValue('かん')
      expect(await height()).toBe(oneLine)

      // A text the app sets by itself is measured too.
      await page.getByRole('button', { name: 'Replace' }).click()
      await expect(field).toHaveValue('A text that needs more than one line')
      expect(await height()).toBeGreaterThan(oneLine)
    },
  )
})
