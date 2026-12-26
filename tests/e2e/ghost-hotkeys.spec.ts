import { expect, type Page } from '@playwright/test'

import { axeScan, playgroundTest as test } from '../support'

/*
 * useGhostHotkeys in a real browser: focus, native activation, modal layers and
 * listener order (docs/plans/hotkeys.md).
 */

const log = (page: Page) => page.getByRole('status', { name: 'Log' })

async function open(page: Page, playgroundUrl: string, query = '') {
  await page.goto(`${playgroundUrl}/hotkeys.html${query}`)
  await expect(page.getByRole('heading', { name: 'Hotkeys' })).toBeVisible()
}

test.describe('useGhostHotkeys', () => {
  test('never intercepts typing @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    await open(page, playgroundUrl)
    const input = page.getByRole('textbox', { name: 'Input' })
    const shadowField = page.getByRole('textbox', { name: 'Shadow field' })
    const fields = [
      input,
      page.getByRole('textbox', { name: 'Textarea' }),
      page.getByRole('textbox', { name: 'Editor' }),
      shadowField,
    ]
    for (const field of fields) {
      await field.focus()
      await page.keyboard.type('sd ')
    }
    await expect(input).toHaveValue('sd ')
    await expect(shadowField).toHaveValue('sd ')
    await page.getByRole('combobox', { name: 'Native select' }).focus()
    await page.keyboard.press('d')
    await expect(log(page)).toHaveText('')

    // The WebKit project reports a Mac on every host, so `mod` follows the page
    // and not the machine as `ControlOrMeta` does.
    const mod = await page.evaluate(() =>
      navigator.userAgent.includes('Mac OS X') ? 'Meta' : 'Control',
    )
    await shadowField.focus()
    await page.keyboard.press(`${mod}+b`)
    await expect(log(page)).toHaveText('')
    await page.keyboard.press(`${mod}+j`)
    await expect(log(page)).toHaveText('page:mod+j')
  })

  test('leaves Enter and Space to what they activate', async ({
    page,
    playgroundUrl,
  }) => {
    await open(page, playgroundUrl)
    await page.getByRole('button', { name: 'Plain button' }).focus()
    await page.keyboard.press('Enter')
    await page.keyboard.press('Space')
    await page.getByRole('link', { name: 'Link' }).focus()
    await page.keyboard.press('Enter')
    await expect(log(page)).toHaveText('button:click button:click link:click')
    const checkbox = page.getByRole('checkbox', { name: 'Checkbox' })
    await checkbox.focus()
    await page.keyboard.press('Space')
    await expect(checkbox).toBeChecked()
    // A single key still answers there, because nothing uses it.
    await page.keyboard.press('s')
    await expect(log(page)).toHaveText(
      'button:click button:click link:click page:s',
    )
  })

  test('leaves arrow keys to a native slider and radio group', async ({
    page,
    playgroundUrl,
  }) => {
    await open(page, playgroundUrl)
    const slider = page.getByRole('slider', { name: 'Volume' })
    await slider.focus()
    await page.keyboard.press('ArrowRight')
    await expect(slider).toHaveValue('6')
    await page.getByRole('radio', { name: 'Small' }).focus()
    await page.keyboard.press('ArrowRight')
    await expect(page.getByRole('radio', { name: 'Large' })).toBeChecked()
    await page.getByRole('button', { name: 'Plain button' }).focus()
    await page.keyboard.press('ArrowRight')
    await expect(log(page)).toHaveText('page:right')
  })

  test('leaves Escape to an open popover, whichever listener came first', async ({
    page,
    playgroundUrl,
  }) => {
    const popover = page.getByRole('dialog', { name: 'Details' })
    await open(page, playgroundUrl)
    await page.getByRole('button', { name: 'Popover' }).click()
    await expect(popover).toBeVisible()
    // Not modal, so the page still answers.
    await page.keyboard.press('s')
    await expect(log(page)).toHaveText('page:s')
    await page.keyboard.press('Escape')
    await expect(popover).toHaveCount(0)
    await expect(log(page)).toHaveText('page:s')
    await page.keyboard.press('Escape')
    await expect(log(page)).toHaveText('page:s page:esc')

    await open(page, playgroundUrl, '?late')
    await expect(popover).toBeVisible()
    await expect(async () => {
      await page.keyboard.press('s')
      await expect(log(page)).toContainText('page:s', { timeout: 100 })
    }).toPass()
    await page.keyboard.press('Escape')
    await expect(popover).toHaveCount(0)
    await expect(log(page)).not.toContainText('page:esc')
  })

  test('leaves single characters to widgets that use them', async ({
    page,
    playgroundUrl,
  }) => {
    await open(page, playgroundUrl)
    await page.getByRole('button', { name: 'Menu' }).click()
    await expect(page.getByRole('menu')).toBeVisible()
    await page.keyboard.press('d')
    await expect(
      page.getByRole('menuitem', { name: 'Duplicate' }),
    ).toBeFocused()
    await page.keyboard.press('Escape')

    await page.getByRole('combobox', { name: 'Plan' }).click()
    await expect(page.getByRole('listbox')).toBeVisible()
    await page.keyboard.press('d')
    await page.keyboard.press('Escape')

    await page.getByRole('treeitem', { name: 'docs' }).focus()
    await page.keyboard.press('s')
    await expect(page.getByRole('treeitem', { name: 'source' })).toBeFocused()

    await page.getByRole('gridcell', { name: 'Mia' }).click()
    await page.keyboard.press('s')
    await expect(log(page)).toHaveText('')
  })

  test('nothing behind an open modal answers', async ({
    page,
    playgroundUrl,
  }) => {
    await open(page, playgroundUrl)
    await page.keyboard.press('s')
    await expect(log(page)).toHaveText('page:s')

    await page.getByRole('button', { name: 'Open dialog' }).click()
    const outer = page.getByRole('dialog', { name: 'Outer' })
    await outer.getByRole('button', { name: 'Outer action' }).focus()
    await page.keyboard.press('s')
    await expect(log(page)).toHaveText('page:s outer:s')

    // The list teleports, and still belongs to the dialog.
    await outer.getByRole('combobox', { name: 'Plan' }).click()
    await expect(page.getByRole('listbox')).toBeVisible()
    await page.keyboard.press('ControlOrMeta+b')
    await expect(log(page)).toHaveText('page:s outer:s outer:mod+b')
    await page.keyboard.press('Escape')
    await expect(page.getByRole('listbox')).toHaveCount(0)

    await outer.getByRole('button', { name: 'Open confirm' }).click()
    const inner = page.getByRole('dialog', { name: 'Inner' })
    await inner.getByRole('button', { name: 'Inner action' }).focus()
    await page.keyboard.press('s')
    await page.keyboard.press('ControlOrMeta+b')
    await expect(log(page)).toHaveText('page:s outer:s outer:mod+b')

    await page.keyboard.press('Escape')
    await expect(inner).toHaveCount(0)
    await page.keyboard.press('s')
    await expect(log(page)).toHaveText('page:s outer:s outer:mod+b outer:s')
  })

  test('two palettes with the same keys: one opens @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    await open(page, playgroundUrl)
    const palettes = page.getByRole('dialog')
    // As above: WebKit reports a Mac on every host.
    const keys = await page.evaluate(() =>
      navigator.userAgent.includes('Mac OS X') ? 'Meta+k' : 'Control+k',
    )

    // Files is registered first and wins in its region, Everything elsewhere.
    for (const name of ['Files', 'Everything']) {
      const filter = page.getByRole('textbox', { name: `${name} filter` })
      await filter.focus()
      await page.keyboard.press(keys)
      await expect(palettes).toHaveCount(1)
      await expect(page.getByRole('dialog', { name })).toBeVisible()
      await expect(page.getByRole('combobox', { name: 'Search' })).toBeFocused()

      // An open palette blocks the shortcut of the other one.
      await page.keyboard.press(keys)
      await expect(palettes).toHaveCount(1)
      await expect(page.getByRole('dialog', { name })).toBeVisible()

      await page.keyboard.press('Escape')
      await expect(palettes).toHaveCount(0)
      await expect(filter).toBeFocused()
    }
  })

  test('the example opens its palette and turns single keys off', async ({
    page,
    playgroundUrl,
  }) => {
    await page.goto(`${playgroundUrl}/examples.html?id=hotkeys/command-palette`)
    const issues = page.getByRole('listitem')
    await expect(issues).toHaveCount(2)
    await page.keyboard.press('n')
    await expect(issues).toHaveCount(3)
    const comment = page.getByRole('textbox', { name: 'Comment' })
    await comment.focus()
    await page.keyboard.press('n')
    await expect(comment).toHaveValue('n')
    await expect(issues).toHaveCount(3)

    await page.keyboard.press('ControlOrMeta+j')
    const palette = page.getByRole('dialog', { name: 'Commands' })
    await expect(palette).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(palette).toHaveCount(0)
    await expect(comment).toBeFocused()

    const setting = page.getByRole('switch', { name: 'Single-key shortcuts' })
    await setting.click()
    await page.keyboard.press('n')
    await expect(issues).toHaveCount(3)
  })

  test('the example has no axe violations', async ({ page, playgroundUrl }) => {
    await axeScan(page, playgroundUrl, 'hotkeys/command-palette')
  })
})
