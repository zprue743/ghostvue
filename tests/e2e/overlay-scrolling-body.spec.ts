import type { Locator, Page } from '@playwright/test'

import { expect, expectNoAxeViolations, playgroundTest } from '../support'

/**
 * `data-part="body"` and `data-part="footer"` in themed dialogs and drawers.
 * `/overlay-scrolling-body.html` is a test-only playground fixture.
 */
const overlays = ['dialog', 'side drawer', 'bottom drawer'] as const

async function openOverlay(
  page: Page,
  url: string,
  overlay: string,
  options: { width: number; height: number; query?: string },
) {
  await page.setViewportSize(options)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto(`${url}/overlay-scrolling-body.html?${options.query ?? ''}`)
  const trigger = page.getByRole('button', {
    name: `Open ${overlay}`,
    exact: true,
  })
  await trigger.scrollIntoViewIfNeeded()
  // Start away from the top, so a page that jumps either way is noticed.
  await page.evaluate(() => {
    window.scrollTo(0, 120)
  })
  await trigger.focus()
  await page.keyboard.press('Enter')
  const surface = page.getByRole('dialog', { name: `Edit ${overlay}` })
  await expect(surface).toBeVisible()
  return {
    surface,
    title: surface.getByRole('heading', { name: `Edit ${overlay}` }),
    body: surface.getByRole('form', { name: 'Details' }),
    field: (index: number) =>
      surface.getByRole('textbox', {
        name: `Field ${String(index)}`,
        exact: true,
      }),
    cancel: surface.getByRole('button', { name: 'Cancel' }),
    save: surface.getByRole('button', { name: 'Save changes' }),
  }
}

const pageScroll = (page: Page) => page.evaluate(() => window.scrollY)
const scrollTop = (target: Locator) =>
  target.evaluate((element) => element.scrollTop)

/** How far the focused control with its ring sticks out of the body, in px. */
async function focusedOverflow(body: Locator): Promise<number> {
  return body.evaluate((element) => {
    const { activeElement } = document
    if (!activeElement || !element.contains(activeElement)) {
      throw new Error('Expected focus in the body')
    }
    const style = getComputedStyle(activeElement)
    const ring =
      parseFloat(style.outlineWidth) +
      Math.max(0, parseFloat(style.outlineOffset))
    const box = activeElement.getBoundingClientRect()
    const clip = element.getBoundingClientRect()
    return Math.max(
      clip.top - (box.top - ring),
      box.bottom + ring - clip.bottom,
      clip.left - (box.left - ring),
      box.right + ring - clip.right,
    )
  })
}

for (const overlay of overlays) {
  playgroundTest(
    `a ${overlay} keeps its title and footer in view while every field is shown`,
    async ({ page, playgroundUrl }) => {
      const { surface, title, body, field, cancel, save } = await openOverlay(
        page,
        playgroundUrl,
        overlay,
        { width: 390, height: 700 },
      )
      await expect(field(1)).toBeFocused()
      const before = [await title.boundingBox(), await save.boundingBox()]

      for (let index = 1; index <= 40; index += 1) {
        await expect(field(index)).toBeFocused()
        expect(await focusedOverflow(body)).toBeLessThanOrEqual(0.5)
        await page.keyboard.press('Tab')
      }
      await expect(cancel).toBeFocused()
      expect(await scrollTop(body)).toBeGreaterThan(0)
      expect(await scrollTop(surface)).toBe(0)
      expect([await title.boundingBox(), await save.boundingBox()]).toEqual(
        before,
      )
      for (const part of [title, cancel, save]) {
        await expect(part).toBeInViewport({ ratio: 1 })
      }
    },
  )

  playgroundTest(
    `Tab that wraps in a ${overlay} with a body shows the focused field @cross-browser`,
    async ({ page, playgroundUrl }) => {
      const { field, save } = await openOverlay(page, playgroundUrl, overlay, {
        width: 800,
        height: 500,
      })
      await expect(field(1)).toBeFocused()
      await page.keyboard.press('Shift+Tab')
      await expect(save).toBeFocused()
      await page.keyboard.press('Shift+Tab')
      await page.keyboard.press('Shift+Tab')
      await expect(field(40)).toBeFocused()
      await expect(field(40)).toBeInViewport({ ratio: 0.8 })
      await expect(field(1)).not.toBeInViewport()

      await page.keyboard.press('Tab')
      await page.keyboard.press('Tab')
      await page.keyboard.press('Tab')
      await expect(field(1)).toBeFocused()
      await expect(field(1)).toBeInViewport({ ratio: 0.8 })
      expect(await pageScroll(page)).toBe(120)
    },
  )

  playgroundTest(
    `a ${overlay} with a body opens at a far field @cross-browser`,
    async ({ page, playgroundUrl }) => {
      const { surface, body, field, save } = await openOverlay(
        page,
        playgroundUrl,
        overlay,
        { width: 800, height: 500, query: 'start=30' },
      )
      await expect(field(30)).toBeFocused()
      expect(await focusedOverflow(body)).toBeLessThanOrEqual(0.5)
      await expect(save).toBeInViewport({ ratio: 1 })
      expect(await scrollTop(surface)).toBe(0)
      expect(await pageScroll(page)).toBe(120)
    },
  )

  playgroundTest(
    `the body of a ${overlay} keeps a usable height under a long description`,
    async ({ page, playgroundUrl }) => {
      const { body, field, save } = await openOverlay(
        page,
        playgroundUrl,
        overlay,
        { width: 320, height: 490, query: 'description=600' },
      )
      const box = await body.boundingBox()
      expect(box?.height).toBeGreaterThanOrEqual(96)
      await field(40).focus()
      await expect(field(40)).toBeInViewport({ ratio: 0.99 })
      await save.focus()
      await expect(save).toBeInViewport({ ratio: 0.99 })
    },
  )

  playgroundTest(
    `a ${overlay} scrolls as a whole in a short window`,
    async ({ page, playgroundUrl }) => {
      const { surface, body, title, field, cancel, save } = await openOverlay(
        page,
        playgroundUrl,
        overlay,
        { width: 320, height: 256 },
      )
      for (const control of [field(1), field(20), field(40), cancel, save]) {
        await control.focus()
        await expect(control).toBeInViewport({ ratio: 1 })
      }
      expect(await scrollTop(surface)).toBeGreaterThan(0)
      expect(await scrollTop(body)).toBe(0)
      await expect(title).not.toBeInViewport()
    },
  )

  playgroundTest(
    `a short body does not scroll in a ${overlay}`,
    async ({ page, playgroundUrl }) => {
      const { surface, body, save } = await openOverlay(
        page,
        playgroundUrl,
        overlay,
        { width: 800, height: 700, query: 'fields=3' },
      )
      const sizes = await body.evaluate((element) => [
        element.scrollHeight - element.clientHeight,
      ])
      expect(sizes).toEqual([0])
      const outer = await surface.boundingBox()
      const footer = await save.boundingBox()
      if (!outer || !footer) throw new Error('Expected rendered boxes')
      // A side drawer fills the window; the others are as tall as their content.
      if (overlay === 'side drawer') expect(outer.height).toBe(700)
      else expect(outer.height).toBeLessThan(400)
      const below = outer.y + outer.height - footer.y - footer.height
      expect(below).toBeGreaterThan(0)
      expect(below).toBeLessThanOrEqual(24)
      // Buttons sit at the inline end.
      const beside = outer.x + outer.width - footer.x - footer.width
      expect(beside).toBeLessThanOrEqual(24)
    },
  )
}

playgroundTest(
  'headless and alert dialogs keep their own body and footer',
  async ({ page, playgroundUrl }) => {
    await page.goto(`${playgroundUrl}/overlay-scrolling-body.html`)
    await page.getByRole('button', { name: 'Open headless dialog' }).click()
    const headless = page.getByRole('dialog', { name: 'Headless dialog' })
    for (const part of ['body', 'footer']) {
      const element = headless.locator(`[data-part="${part}"]`)
      await expect(element).toHaveCSS('display', 'block')
      await expect(element).toHaveCSS('overflow-y', 'visible')
    }
    await page.keyboard.press('Escape')
    await expect(headless).toHaveCount(0)

    await page.getByRole('button', { name: 'Open alert dialog' }).click()
    const alert = page.getByRole('alertdialog', { name: 'Alert dialog' })
    await expect(alert).toHaveCSS('display', 'grid')
    await expect(alert.locator('[data-part="body"]')).toHaveCSS(
      'overflow-y',
      'visible',
    )
  },
)

/* The two examples that show the layout, in a window too low for them. */
playgroundTest(
  'the profile form submits once from a field and once from the footer',
  async ({ page, playgroundUrl }) => {
    await page.setViewportSize({ width: 390, height: 500 })
    await page.goto(`${playgroundUrl}/examples.html?id=dialog/edit-profile`)
    const trigger = page.getByRole('button', { name: 'Edit profile' })
    const dialog = page.getByRole('dialog', { name: 'Edit profile' })
    const form = dialog.getByRole('form', { name: 'Profile details' })
    const save = dialog.getByRole('button', { name: 'Save changes' })
    const submits = () =>
      page.evaluate(() => document.documentElement.dataset['submits'])
    await page.evaluate(() => {
      const { dataset } = document.documentElement
      dataset['submits'] = '0'
      document.addEventListener(
        'submit',
        () => {
          dataset['submits'] = String(Number(dataset['submits']) + 1)
        },
        true,
      )
    })

    await trigger.press('Enter')
    await expect(form).toBeVisible()
    await expect(save).toBeInViewport({ ratio: 1 })
    expect(
      await form.evaluate(
        (element) => element.scrollHeight - element.clientHeight,
      ),
    ).toBeGreaterThan(0)
    await dialog.getByRole('textbox', { name: /Full name/ }).press('Enter')
    await expect(dialog).toHaveCount(0)
    expect(await submits()).toBe('1')

    await trigger.press('Enter')
    await save.press('Enter')
    await expect(dialog).toHaveCount(0)
    expect(await submits()).toBe('2')
  },
)

playgroundTest(
  'the text of the order drawer scrolls with the arrow keys',
  async ({ page, playgroundUrl }) => {
    // Rows taller than usual, so that they do not fit.
    await page.setViewportSize({ width: 320, height: 490 })
    await page.goto(`${playgroundUrl}/examples.html?id=drawer/themed`)
    await page.addStyleTag({
      content: '.order-details__row { padding-block: 60px !important }',
    })
    await page.getByRole('button', { name: 'Inspect order' }).press('Enter')
    const drawer = page.getByRole('dialog', { name: 'Order #4182' })
    const body = drawer.getByRole('region', { name: 'Order details' })
    await expect(body).toBeFocused()
    expect(await scrollTop(body)).toBe(0)
    await page.keyboard.press('ArrowDown')
    await expect.poll(() => scrollTop(body)).toBeGreaterThan(0)
    await expect(
      drawer.getByRole('button', { name: 'Issue refund' }),
    ).toBeInViewport({ ratio: 1 })
    await expectNoAxeViolations(page, { include: '[role="dialog"]' })
  },
)
