import { expect, test } from '@playwright/test'

import { startStaticServer } from './static-server'
import { AxeBuilder, gotoPlaygroundSection } from '../support'

test.describe('GhostDropdownMenu', () => {
  test('passes axe, opens with menu semantics, arrow/typeahead navigation, escape, items, checkbox, and radio', async ({
    page,
  }) => {
    const playground = await startStaticServer('apps/playground/dist')

    try {
      await gotoPlaygroundSection(page, playground.url, 'DropdownMenu')

      const trigger = page.getByTestId('dropdown-basic-trigger')
      const content = page.getByTestId('dropdown-basic-content')
      const editItem = page.getByTestId('dropdown-basic-item-edit')
      const disabledItem = page.getByTestId('dropdown-basic-item-disabled')
      const checkbox = page.getByTestId('dropdown-checkbox-item')
      const radioA = page.getByTestId('dropdown-radio-a')
      const radioB = page.getByTestId('dropdown-radio-b')
      const outsideTarget = page.getByTestId('dropdown-outside-target')

      await trigger.scrollIntoViewIfNeeded()

      const closedAxe = await new AxeBuilder({ page }).analyze()
      expect(closedAxe.violations).toEqual([])

      await trigger.click()
      await expect(content).toBeVisible()
      await expect(trigger).toHaveAttribute('aria-expanded', 'true')
      await expect(trigger).toHaveAttribute('aria-haspopup', 'menu')
      await expect(content).toHaveAttribute('role', 'menu')
      await expect(content).toHaveAttribute('data-state', 'open')
      await expect(editItem).toBeFocused()

      // Portaled `role="menu"` is not a landmark; scope axe to the menu surface and trigger.
      const openAxe = await new AxeBuilder({ page })
        .include('[data-testid="dropdown-basic-content"]')
        .include('[data-testid="dropdown-basic-trigger"]')
        .analyze()
      expect(openAxe.violations).toEqual([])

      await page.keyboard.press('ArrowDown')
      await expect(checkbox).toBeFocused()
      await page.keyboard.press('ArrowDown')
      await expect(radioA).toBeFocused()
      await page.keyboard.press('ArrowUp')
      await expect(checkbox).toBeFocused()

      await page.keyboard.press('s')
      await expect(checkbox).toBeFocused()

      // Extending 'o' -> 'op' keeps Option A focused rather than cycling to Option B.
      await page.waitForTimeout(550)
      await page.keyboard.press('o')
      await expect(radioA).toBeFocused()
      await page.keyboard.press('p')
      await expect(radioA).toBeFocused()
      await expect(editItem).toHaveAttribute('tabindex', '-1')
      await expect(disabledItem).toHaveAttribute('tabindex', '-1')
      await expect(checkbox).toHaveAttribute('tabindex', '-1')
      await expect(radioA).toHaveAttribute('tabindex', '0')
      await expect(radioB).toHaveAttribute('tabindex', '-1')

      // Repeated 'o' after timeout cycles to Option B.
      await page.waitForTimeout(550)
      await page.keyboard.press('o')
      await expect(radioB).toBeFocused()
      await expect(radioA).toHaveAttribute('tabindex', '-1')
      await expect(radioB).toHaveAttribute('tabindex', '0')

      await page.keyboard.press('Escape')
      await expect(content).toHaveCount(0)
      await expect(trigger).toBeFocused()

      await trigger.click()
      await expect(content).toBeVisible()
      await expect(editItem).toBeFocused()

      await editItem.click()
      await expect(content).toHaveCount(0)

      await trigger.click()
      await expect(content).toBeVisible()
      // Toggle via activation (Space is covered in unit/docs; Playwright targets the item in portaled menus).
      await checkbox.click()
      await expect(checkbox).toHaveAttribute('aria-checked', 'true')
      await expect(content).toBeVisible()

      await radioB.click()
      await expect(content).toHaveCount(0)

      await trigger.click()
      await expect(content).toBeVisible()
      await expect(radioB).toHaveAttribute('aria-checked', 'true')
      await page.keyboard.press('Escape')

      await trigger.click()
      await expect(content).toBeVisible()
      await outsideTarget.click()
      await expect(content).toHaveCount(0)
      await expect(outsideTarget).toBeFocused()

      await trigger.click()
      await expect(content).toBeVisible()
      await editItem.focus()
      await page.keyboard.press('ArrowDown')
      await expect(disabledItem).not.toBeFocused()
      await expect(checkbox).toBeFocused()

      await page.keyboard.press('Tab')
      await expect(content).toHaveCount(0)
      await expect(trigger).toHaveAttribute('aria-expanded', 'false')
    } finally {
      await playground.close()
    }
  })
})

test.describe('nested DropdownMenu', () => {
  test('navigates each menu level and restores focus across portals @cross-browser', async ({
    page,
  }) => {
    const playground = await startStaticServer('apps/playground/dist')
    try {
      await gotoPlaygroundSection(page, playground.url, 'DropdownMenu')
      const trigger = page.getByRole('button', { name: 'Nested file actions' })
      const root = page.getByRole('menu', { name: 'Nested file actions' })
      const exportItem = page.getByRole('menuitem', { name: 'Export file' })
      const shareItem = page.getByRole('menuitem', { name: 'Share file' })
      const child = page.getByRole('menu', { name: 'Export file' })
      const grandchild = page.getByRole('menu', { name: 'Advanced' })
      const notes = child.getByRole('menuitemcheckbox', {
        name: 'Include notes',
      })
      const refresh = child.getByRole('menuitem', { name: 'Refresh formats' })
      const advanced = child.getByRole('menuitem', { name: 'Advanced' })
      const runAxe = async () => {
        const result = await new AxeBuilder({ page })
          .include('[data-testid="nested-dropdown-fixture"]')
          .include('[data-part="sub-content"]')
          .analyze()
        expect(result.violations).toEqual([])
      }

      await runAxe()
      await trigger.press('Enter')
      await expect(exportItem).toBeFocused()
      await expect(
        root.getByRole('menuitem', { name: 'Unavailable' }),
      ).toHaveAttribute('aria-disabled', 'true')
      await runAxe()
      await page.keyboard.press('ArrowRight')
      await expect(notes).toBeFocused()
      await expect(exportItem).toHaveAttribute('aria-expanded', 'true')
      const childId = await child.getAttribute('id')
      expect(childId).toBeTruthy()
      await expect(exportItem).toHaveAttribute('aria-controls', childId ?? '')
      await runAxe()
      await page.keyboard.press('Space')
      await expect(notes).toHaveAttribute('aria-checked', 'true')
      await page.keyboard.press('ArrowDown')
      await expect(refresh).toBeFocused()
      await page.keyboard.press('Enter')
      await expect(refresh).toBeFocused()
      await page.keyboard.press('ArrowDown')
      await expect(child.getByRole('menuitem', { name: 'SVG' })).toBeFocused()
      await page.keyboard.press('End')
      await expect(advanced).toBeFocused()
      await page.keyboard.press('Enter')
      await expect(
        grandchild.getByRole('menuitem', { name: 'Plain text' }),
      ).toBeFocused()
      await runAxe()
      await page.keyboard.press('ArrowLeft')
      await expect(advanced).toBeFocused()
      await expect(grandchild).toHaveCount(0)
      await page.keyboard.press('Home')
      await expect(notes).toBeFocused()
      await page.keyboard.press('ArrowUp')
      await expect(advanced).toBeFocused()
      await page.keyboard.press('p')
      const pdf = child.getByRole('menuitem', { name: 'PDF' })
      await expect(pdf).toBeFocused()
      await page.keyboard.press('Escape')
      await expect(exportItem).toBeFocused()
      await expect(exportItem).toHaveAttribute('aria-expanded', 'false')
      await expect(exportItem).not.toHaveAttribute('aria-controls', /.+/)
      await page.keyboard.press('ArrowDown')
      await expect(shareItem).toBeFocused()
      await page.keyboard.press('Space')
      await expect(
        page.getByRole('menuitem', { name: 'Copy link' }),
      ).toBeFocused()
      await page.keyboard.press('Tab')
      await expect(page.getByTestId('after-nested-dropdown')).toBeFocused()
      await expect(root).toHaveCount(0)

      await trigger.click()
      await exportItem.click()
      await expect(notes).toBeFocused()
      await page.keyboard.press('Shift+Tab')
      await expect(page.getByTestId('before-nested-dropdown')).toBeFocused()
      await expect(root).toHaveCount(0)
    } finally {
      await playground.close()
    }
  })

  test('mirrors child entry and keeps pointer interactions within their branch @cross-browser', async ({
    page,
  }) => {
    const playground = await startStaticServer('apps/playground/dist')
    try {
      await gotoPlaygroundSection(page, playground.url, 'DropdownMenu')
      const fixture = page.getByTestId('nested-dropdown-fixture')
      await fixture.evaluate((element) => {
        element.setAttribute('dir', 'rtl')
      })
      const trigger = page.getByRole('button', { name: 'Nested file actions' })
      const root = page.getByRole('menu', { name: 'Nested file actions' })
      const exportItem = page.getByRole('menuitem', { name: 'Export file' })
      const shareItem = page.getByRole('menuitem', { name: 'Share file' })
      const child = page.getByRole('menu', { name: 'Export file' })
      const notes = child.getByRole('menuitemcheckbox', {
        name: 'Include notes',
      })

      await trigger.click()
      await expect(exportItem).toBeFocused()
      await page.keyboard.press('ArrowLeft')
      await expect(notes).toBeFocused()
      await expect(child).toHaveAttribute('dir', 'rtl')
      await page.keyboard.press('ArrowRight')
      await expect(exportItem).toBeFocused()
      await expect(child).toHaveCount(0)

      await exportItem.hover()
      await expect(child).toBeVisible()
      await expect(exportItem).toBeFocused()
      await notes.click()
      await expect(notes).toHaveAttribute('aria-checked', 'true')
      await expect(root).toBeVisible()
      await shareItem.click()
      await expect(child).toHaveCount(0)
      await expect(
        page.getByRole('menuitem', { name: 'Copy link' }),
      ).toBeFocused()
      const outside = fixture.getByRole('searchbox', { name: 'File search' })
      await outside.click()
      await expect(outside).toBeFocused()
      await expect(root).toHaveCount(0)

      await trigger.click()
      await exportItem.click()
      await child.getByRole('menuitem', { name: 'PDF' }).click()
      await expect(fixture.getByTestId('nested-dropdown-result')).toHaveText(
        'PDF',
      )
      await expect(trigger).toBeFocused()
      await expect(root).toHaveCount(0)
    } finally {
      await playground.close()
    }
  })
})
