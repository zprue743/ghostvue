import { expect } from '@playwright/test'

import {
  gotoPlaygroundSection,
  playgroundTest,
  waitForExamplePreview,
} from '../support'

/**
 * Keyboard evidence for parts and themed wrappers that declare a key their
 * family's root does not, so the root's own record cannot cover them. The
 * parts' manifests name these tests.
 */
playgroundTest.describe('Family part keyboard', () => {
  for (const key of ['Enter', 'Space'] as const) {
    playgroundTest(
      `${key} opens the breadcrumb ellipsis and Escape closes it`,
      async ({ page, playgroundUrl }) => {
        await waitForExamplePreview(page, playgroundUrl, 'breadcrumb/collapsed')
        const trigger = page.getByRole('button', {
          name: 'Show hidden segments',
        })
        const catalog = page.getByRole('link', { name: 'Catalog' })
        await expect(catalog).toHaveCount(0)

        await trigger.focus()
        await page.keyboard.press(key)
        await expect(catalog).toBeVisible()
        await expect(trigger).toHaveAttribute('aria-expanded', 'true')

        await page.keyboard.press('Escape')
        await expect(catalog).toHaveCount(0)
        await expect(trigger).toHaveAttribute('aria-expanded', 'false')
        await expect(trigger).toBeFocused()
      },
    )

    playgroundTest(
      `${key} opens the command palette from its trigger`,
      async ({ page, playgroundUrl }) => {
        await waitForExamplePreview(
          page,
          playgroundUrl,
          'command-palette/basic',
        )
        const trigger = page.getByRole('button', {
          name: 'Open command palette',
        })
        await trigger.focus()
        await page.keyboard.press(key)
        await expect(
          page.getByRole('dialog', { name: 'Command palette' }),
        ).toBeVisible()
        await expect(
          page.getByRole('combobox', { name: 'Command palette' }),
        ).toBeFocused()
      },
    )

    playgroundTest(
      `${key} runs a toast action`,
      async ({ page, playgroundUrl }) => {
        await waitForExamplePreview(page, playgroundUrl, 'toast/countdown')
        const send = page.getByRole('button', { name: 'Send message' })
        const toast = page.locator('[data-ghost-toast]')
        await send.focus()
        await page.keyboard.press('Enter')
        await expect(toast).toHaveCount(1)

        // The example's action takes the message back and removes the toast.
        await page.keyboard.press('Tab')
        await expect(page.getByRole('button', { name: 'Undo' })).toBeFocused()
        await page.keyboard.press(key)
        await expect(toast).toHaveCount(0)
        await expect(send).toBeFocused()
      },
    )

    playgroundTest(
      `${key} dismisses a toast from its close button`,
      async ({ page, playgroundUrl }) => {
        await waitForExamplePreview(page, playgroundUrl, 'toast/countdown')
        const send = page.getByRole('button', { name: 'Send message' })
        const toast = page.locator('[data-ghost-toast]')
        await send.focus()
        await page.keyboard.press('Enter')
        await expect(toast).toHaveCount(1)

        await page.keyboard.press('Tab')
        await page.keyboard.press('Tab')
        await expect(
          page.getByRole('button', { name: 'Dismiss' }),
        ).toBeFocused()
        await page.keyboard.press(key)
        await expect(toast).toHaveCount(0)
        await expect(send).toBeFocused()
      },
    )
  }

  for (const [section, id] of [
    ['Dialog', 'dialog-nonmodal'],
    ['Drawer', 'drawer-nonmodal'],
  ] as const) {
    playgroundTest(
      `Tab and Shift+Tab leave a non-modal ${section.toLowerCase()} and keep it open`,
      async ({ page, playgroundUrl }) => {
        await gotoPlaygroundSection(page, playgroundUrl, section)
        const content = page.getByTestId(`${id}-content`)
        const stops = content.getByRole('button')
        await page.getByTestId(`${id}-trigger`).focus()
        await page.keyboard.press('Enter')
        await expect(stops.first()).toBeFocused()

        for (const [key, edge] of [
          ['Tab', stops.last()],
          ['Shift+Tab', stops.first()],
        ] as const) {
          await edge.focus()
          await page.keyboard.press(key)
          await expect(content.locator(':focus')).toHaveCount(0)
          await expect(content).toBeVisible()
        }
      },
    )
  }

  playgroundTest(
    'Enter follows a breadcrumb link',
    async ({ page, playgroundUrl }) => {
      await waitForExamplePreview(page, playgroundUrl, 'breadcrumb/collapsed')
      await expect(page).not.toHaveURL(/#$/u)
      await page.getByRole('link', { name: 'Home' }).focus()
      await page.keyboard.press('Enter')
      await expect(page).toHaveURL(/#$/u)
    },
  )

  playgroundTest(
    'Enter on a link in the breadcrumb ellipsis follows it, closes the list and returns focus',
    async ({ page, playgroundUrl }) => {
      await waitForExamplePreview(page, playgroundUrl, 'breadcrumb/collapsed')
      await expect(page).not.toHaveURL(/#$/u)
      const trigger = page.getByRole('button', { name: 'Show hidden segments' })
      const catalog = page.getByRole('link', { name: 'Catalog' })
      await trigger.focus()
      await page.keyboard.press('Enter')
      await expect(page.getByRole('link', { name: 'Products' })).toBeFocused()
      await page.keyboard.press('Tab')
      await expect(catalog).toBeFocused()

      await page.keyboard.press('Enter')
      await expect(page).toHaveURL(/#$/u)
      await expect(catalog).toHaveCount(0)
      await expect(trigger).toBeFocused()
    },
  )

  playgroundTest(
    'Tab moves focus to a tooltip trigger and shows the tooltip',
    async ({ page, playgroundUrl }) => {
      await waitForExamplePreview(page, playgroundUrl, 'tooltip/basic')
      const trigger = page.getByRole('button', { name: 'Archive row' })
      // Leave the trigger backwards, so that Tab is what brings focus to it.
      await trigger.focus()
      await page.keyboard.press('Shift+Tab')
      await expect(trigger).not.toBeFocused()
      await expect(page.getByRole('tooltip')).toHaveCount(0)

      await page.keyboard.press('Tab')
      await expect(trigger).toBeFocused()
      await expect(page.getByRole('tooltip')).toBeVisible()
    },
  )

  playgroundTest(
    'Tab moves through a themed input and Enter submits its form',
    async ({ page, playgroundUrl }) => {
      await waitForExamplePreview(page, playgroundUrl, 'input/format-on-change')
      const serial = page.getByRole('textbox', { name: 'Serial number' })
      await serial.focus()
      await page.keyboard.press('Tab')
      const next = page.getByRole('button', { name: 'Register' })
      await expect(next).toBeFocused()
      await page.keyboard.press('Shift+Tab')
      await expect(serial).toBeFocused()

      await page.keyboard.type('ab12cd34ef56')
      await page.keyboard.press('Enter')
      await expect(page.getByText('Registered AB12-CD34-EF56.')).toBeVisible()
    },
  )

  playgroundTest(
    'Tab leaves a themed textarea without typing a tab character',
    async ({ page, playgroundUrl }) => {
      await waitForExamplePreview(page, playgroundUrl, 'textarea/form')
      const comment = page.getByRole('textbox', { name: 'Comment' })
      await comment.focus()
      await page.keyboard.type('Looks good')
      await page.keyboard.press('Tab')
      await expect(comment).not.toBeFocused()
      await expect(comment).toHaveValue('Looks good')
      await page.keyboard.press('Shift+Tab')
      await expect(comment).toBeFocused()
    },
  )
})
