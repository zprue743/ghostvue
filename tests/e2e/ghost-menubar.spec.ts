import { expect, test } from '@playwright/test'

import {
  AxeBuilder,
  expectNoAxeViolations,
  playgroundTest,
  waitForAnimationsToSettle,
  waitForExamplePreview,
  gotoPlaygroundSection,
} from '../support'
import { startStaticServer } from './static-server'

for (const dir of ['ltr', 'rtl'] as const) {
  playgroundTest(
    `nested menubar switches top-level menus and tabs out of a portaled grandchild in ${dir} @cross-browser`,
    async ({ page, playgroundUrl }) => {
      const scanTargets = [
        '[data-testid="ghost-example-preview"]',
        '[role="menu"]',
      ]
      // Menus fade in and items transition their highlight; axe must sample
      // settled colors, not a frame of the entrance fade (flaky in CI).
      const scanMenus = async () => {
        await waitForAnimationsToSettle(page, scanTargets)
        await expectNoAxeViolations(page, { include: scanTargets })
      }
      const preview = await waitForExamplePreview(
        page,
        playgroundUrl,
        'menubar/themed',
      )
      await preview.evaluate((el, direction) => {
        el.setAttribute('dir', direction)
        // The standalone preview is last on the page. Give it a real next stop.
        const after = document.createElement('button')
        after.textContent = 'After document actions'
        el.after(after)
      }, dir)
      const file = preview.getByRole('menuitem', { name: 'File' })
      const edit = preview.getByRole('menuitem', { name: 'Edit' })
      const submenu = page.getByRole('menuitem', {
        name: 'Export',
        exact: true,
      })
      const pdf = page.getByRole('menuitem', { name: 'PDF' })
      const formats = page.getByRole('menuitem', { name: 'Text formats' })
      const markdown = page.getByRole('menuitem', { name: 'Markdown' })
      const before = page.getByRole('link', { name: 'All examples' })
      const after = page.getByRole('button', { name: 'After document actions' })
      const forward = dir === 'rtl' ? 'ArrowLeft' : 'ArrowRight'
      const back = dir === 'rtl' ? 'ArrowRight' : 'ArrowLeft'
      await scanMenus()
      await before.focus()
      await page.keyboard.press('Tab')
      await expect(file).toBeFocused()
      await page.keyboard.press('Tab')
      await expect(after).toBeFocused()
      await page.keyboard.press('Shift+Tab')
      await expect(file).toBeFocused()
      await page.keyboard.press('ArrowDown')
      await expect(
        page.getByRole('menuitem', { name: 'New draft' }),
      ).toBeFocused()
      await scanMenus()
      await page.keyboard.press('End')
      await expect(submenu).toBeFocused()
      await page.keyboard.press(forward)
      await expect(pdf).toBeFocused()
      await expect(submenu).toHaveAttribute('aria-expanded', 'true')
      await scanMenus()
      await page.keyboard.press('ArrowDown')
      await expect(formats).toBeFocused()
      await page.keyboard.press('Enter')
      await expect(markdown).toBeFocused()
      await expect(
        page.getByRole('menu', { name: 'Text formats' }),
      ).toBeVisible()
      await scanMenus()
      await page.keyboard.press('p')
      await expect(
        page.getByRole('menuitem', { name: 'Plain text' }),
      ).toBeFocused()
      await page.keyboard.press(back)
      await expect(formats).toBeFocused()
      await page.keyboard.press('Home')
      await expect(pdf).toBeFocused()
      await page.keyboard.press(forward)
      await expect(edit).toHaveAttribute('aria-expanded', 'true')
      await expect(page.getByRole('menuitem', { name: 'Undo' })).toBeFocused()
      await expect(file).toHaveAttribute('aria-expanded', 'false')
      await page.keyboard.press(back)
      await expect(
        page.getByRole('menuitem', { name: 'New draft' }),
      ).toBeFocused()
      await page.keyboard.press('Escape')
      await expect(file).toBeFocused()

      for (const [key, destination] of [
        ['Tab', after],
        ['Shift+Tab', before],
      ] as const) {
        await file.focus()
        await page.keyboard.press('ArrowUp')
        await expect(submenu).toBeFocused()
        await page.keyboard.press('Space')
        await expect(pdf).toBeFocused()
        await page.keyboard.press('ArrowUp')
        await expect(formats).toBeFocused()
        await page.keyboard.press(forward)
        await expect(markdown).toBeFocused()
        await page.keyboard.press(key)
        await expect(destination).toBeFocused()
        await expect(page.getByRole('menu')).toHaveCount(0)
      }
      await file.focus()
      await page.keyboard.press('ArrowUp')
      await expect(submenu).toBeFocused()
      await page.keyboard.press(forward)
      await expect(pdf).toBeFocused()
      await page.keyboard.press('End')
      await expect(formats).toBeFocused()
      await page.keyboard.press(forward)
      await expect(markdown).toBeFocused()
      await markdown.dispatchEvent('keydown', {
        key: forward,
        isComposing: true,
        bubbles: true,
        cancelable: true,
      })
      await expect(markdown).toBeFocused()
      await page.keyboard.press('Enter')
      await expect(preview.getByRole('status')).toContainText(
        'Exported Markdown',
      )
      await expect(file).toBeFocused()

      // The labels in View name their groups, and arrow keys cross from one
      // group into the next.
      await page.keyboard.press(back)
      await page.keyboard.press('ArrowDown')
      const viewMenu = page.getByRole('menu', { name: 'View' })
      const editorItems = viewMenu
        .getByRole('group', { name: 'Editor' })
        .getByRole('menuitemcheckbox')
      const densityItems = viewMenu
        .getByRole('group', { name: 'Density' })
        .getByRole('menuitemradio')
      await expect(editorItems).toHaveText(['Word wrap', 'Line numbers'])
      await expect(densityItems).toHaveText(['Comfortable', 'Compact'])
      await expect(editorItems.first()).toBeFocused()
      await scanMenus()
      await page.keyboard.press('ArrowDown')
      await page.keyboard.press('ArrowDown')
      await expect(densityItems.first()).toBeFocused()
    },
  )
}

test.describe('GhostMenubar', () => {
  test('passes axe, menubar semantics, single open menu, arrows, escape, checkbox, radio, and outside dismiss', async ({
    page,
  }) => {
    const playground = await startStaticServer('apps/playground/dist')

    try {
      await gotoPlaygroundSection(page, playground.url, 'Menubar')

      const fileTrigger = page.getByTestId('menubar-file-trigger')
      const fileContent = page.getByTestId('menubar-file-content')
      const fileNew = page.getByTestId('menubar-file-item-new')
      const editTrigger = page.getByTestId('menubar-edit-trigger')
      const editContent = page.getByTestId('menubar-edit-content')
      const checkbox = page.getByTestId('menubar-checkbox-item')
      const radioA = page.getByTestId('menubar-radio-a')
      const radioB = page.getByTestId('menubar-radio-b')
      const outsideTarget = page.getByTestId('menubar-outside-target')

      await fileTrigger.scrollIntoViewIfNeeded()

      const menubarRoot = page.locator('[data-part="root"][role="menubar"]')
      await expect(menubarRoot).toBeVisible()
      await expect(fileTrigger).toHaveAttribute('role', 'menuitem')
      await expect(fileTrigger).toHaveAttribute('aria-haspopup', 'menu')

      await expect(fileTrigger).toHaveAttribute('tabindex', '0')
      await expect(editTrigger).toHaveAttribute('tabindex', '-1')

      await outsideTarget.focus()
      await page.keyboard.press('Shift+Tab')
      await expect(fileTrigger).toBeFocused()
      await page.keyboard.press('Tab')
      await expect(outsideTarget).toBeFocused()
      await expect(editTrigger).not.toBeFocused()

      await fileTrigger.focus()
      await page.keyboard.press('ArrowRight')
      await expect(editTrigger).toBeFocused()
      await expect(fileContent).toHaveCount(0)
      await expect(editContent).toHaveCount(0)

      const closedAxe = await new AxeBuilder({ page })
        .include('[data-ghost-menubar]')
        .analyze()
      expect(closedAxe.violations).toEqual([])

      await fileTrigger.click()
      await expect(fileContent).toBeVisible()
      await expect(fileTrigger).toHaveAttribute('aria-expanded', 'true')
      await expect(fileContent).toHaveAttribute('role', 'menu')
      await expect(fileNew).toBeFocused()

      const openFileAxe = await new AxeBuilder({ page })
        .include('[data-testid="menubar-file-content"]')
        .include('[data-testid="menubar-file-trigger"]')
        .analyze()
      expect(openFileAxe.violations).toEqual([])

      await editTrigger.click()
      await expect(fileContent).toHaveCount(0)
      await expect(editContent).toBeVisible()
      await expect(editTrigger).toHaveAttribute('aria-expanded', 'true')
      await expect(fileTrigger).toHaveAttribute('aria-expanded', 'false')

      await page.keyboard.press('Escape')
      await expect(editContent).toHaveCount(0)
      await expect(editTrigger).toBeFocused()

      await fileTrigger.focus()
      await page.keyboard.press('ArrowDown')
      await expect(fileContent).toBeVisible()
      await expect(fileNew).toBeFocused()

      await page.keyboard.press('ArrowRight')
      await expect(fileContent).toHaveCount(0)
      await expect(editContent).toBeVisible()
      await expect(editTrigger).toHaveAttribute('aria-expanded', 'true')
      await expect(checkbox).toBeFocused()

      await fileTrigger.focus()
      await page.keyboard.press('ArrowDown')
      await expect(fileContent).toBeVisible()
      await expect(fileNew).toBeFocused()
      await page.keyboard.press('Tab')
      await expect(fileContent).toHaveCount(0)
      await expect(outsideTarget).toBeFocused()

      await fileTrigger.click()
      await expect(fileContent).toBeVisible()
      await editTrigger.hover()
      await expect(fileContent).toHaveCount(0)
      await expect(editContent).toBeVisible()
      await expect(editTrigger).toHaveAttribute('aria-expanded', 'true')

      await page.keyboard.press('ArrowDown')
      await expect(radioA).toBeFocused()

      await page.keyboard.press('s')
      await expect(checkbox).toBeFocused()

      // Extending 'o' -> 'op' keeps Option A focused rather than cycling to Option B.
      await page.waitForTimeout(550)
      await page.keyboard.press('o')
      await expect(radioA).toBeFocused()
      await page.keyboard.press('p')
      await expect(radioA).toBeFocused()
      await expect(checkbox).toHaveAttribute('tabindex', '-1')
      await expect(radioA).toHaveAttribute('tabindex', '0')
      await expect(radioB).toHaveAttribute('tabindex', '-1')

      // Rapid repeated 'o' after timeout cycles to Option B.
      await page.waitForTimeout(550)
      await page.keyboard.press('o')
      await expect(radioB).toBeFocused()
      await expect(radioA).toHaveAttribute('tabindex', '-1')
      await expect(radioB).toHaveAttribute('tabindex', '0')

      await page.keyboard.press('Escape')
      await expect(editContent).toHaveCount(0)
      await expect(editTrigger).toBeFocused()

      await editTrigger.click()
      await expect(editContent).toBeVisible()

      await checkbox.click()
      await expect(checkbox).toHaveAttribute('aria-checked', 'true')
      await expect(editContent).toBeVisible()

      await radioB.click()
      await expect(editContent).toHaveCount(0)

      await editTrigger.click()
      await expect(editContent).toBeVisible()
      await expect(radioB).toHaveAttribute('aria-checked', 'true')

      await outsideTarget.click()
      await expect(editContent).toHaveCount(0)
      await expect(outsideTarget).toBeFocused()
    } finally {
      await playground.close()
    }
  })
})
