import type { Locator, Page } from '@playwright/test'

import { expectNoAxeViolations } from '../support/axe'
import { paintedColor } from '../support/painted-color'
import { expect, playgroundTest as test } from '../support/playground'
import { wcagContrastRatio } from '../support/wcag-contrast'

/*
 * State cues in the themed Select list, in the themed Listbox, and on the
 * themed Combobox list and trigger.
 * `/theme-states.html` renders each one twice: in a host that follows the page
 * mode, and in a nested host that is always dark.
 */
const scopes = ['page', 'nested'] as const
const modes = ['light', 'dark'] as const

async function openFixture(
  page: Page,
  url: string,
  media: Parameters<Page['emulateMedia']>[0],
): Promise<void> {
  await page.emulateMedia({ reducedMotion: 'reduce', ...media })
  await page.goto(`${url}/theme-states.html`)
}

/** Opens a scope's Select and returns its options by state. */
async function openSelect(page: Page, scope: string) {
  const host = page.getByTestId(scope)
  await host.getByRole('combobox', { name: `Sort in the ${scope}` }).click()
  const list = host.getByRole('listbox')
  await expect(list).toBeVisible()
  return {
    list,
    checked: list.getByRole('option', { name: 'Last updated' }),
    plain: list.getByRole('option', { name: 'Name' }),
    disabled: list.getByRole('option', { name: 'Owner' }),
  }
}

/** The row's fill as painted on the open list. */
async function rowFill(list: Locator, row: Locator): Promise<string> {
  const read = (part: Locator) =>
    part.evaluate((element) => getComputedStyle(element).backgroundColor)
  return paintedColor(row, [
    { color: await read(list) },
    { color: await read(row) },
  ])
}

/** Size and painted color of a mark that the recipe draws on a row. */
async function readMark(row: Locator, part: '::before' | '::after') {
  const mark = await row.evaluate((element, pseudo) => {
    const style = getComputedStyle(element, pseudo)
    return {
      content: style.content,
      color: style.backgroundColor,
      inline: parseFloat(style.inlineSize),
      block: parseFloat(style.blockSize),
    }
  }, part)
  return { ...mark, color: await paintedColor(row, [{ color: mark.color }]) }
}

/** The bar at a selected row's start edge, where one option can be chosen. */
const readBar = (row: Locator) => readMark(row, '::before')

/** The check at a selected row's end edge, where several can be chosen. */
const readCheck = (row: Locator) => readMark(row, '::after')

async function look(control: Locator) {
  return control.evaluate((element) => {
    const style = getComputedStyle(element)
    return {
      background: style.backgroundColor,
      border: style.borderTopColor,
      color: style.color,
      cursor: style.cursor,
      outline: `${style.outlineStyle} ${style.outlineWidth} ${style.outlineColor}`,
      shadow: style.boxShadow,
    }
  })
}

test.describe('Themed Select option states', () => {
  for (const mode of modes) {
    for (const scope of scopes) {
      test(`checked, hovered and focused options differ in ${mode} mode, ${scope} host`, async ({
        page,
        playgroundUrl,
      }) => {
        await openFixture(page, playgroundUrl, { colorScheme: mode })
        const { list, checked, plain, disabled } = await openSelect(page, scope)
        await expect(checked).toHaveAttribute('aria-selected', 'true')

        // A bar marks the checked row, whatever its fill.
        const bar = await readBar(checked)
        expect(bar.inline).toBeGreaterThanOrEqual(2)
        expect(bar.block).toBeGreaterThanOrEqual(16)
        for (const row of [plain, disabled]) {
          expect((await readBar(row)).content).toBe('none')
        }

        await page.mouse.move(0, 0)
        const plainRest = await rowFill(list, plain)
        const checkedRest = await rowFill(list, checked)
        const disabledRest = await rowFill(list, disabled)

        await plain.hover()
        expect(await rowFill(list, plain)).not.toBe(plainRest)

        await checked.hover()
        const checkedHover = await rowFill(list, checked)
        expect(checkedHover).not.toBe(checkedRest)
        for (const fill of [checkedRest, checkedHover]) {
          expect(wcagContrastRatio(bar.color, fill)).toBeGreaterThanOrEqual(3)
        }

        await disabled.hover({ force: true })
        expect(await rowFill(list, disabled)).toBe(disabledRest)

        // Focus adds a ring to a row and leaves the checked mark alone.
        await page.keyboard.press('ArrowDown')
        await expect(plain).toBeFocused()
        await expect(plain).toHaveCSS('outline-style', 'solid')
        await expect(checked).toHaveCSS('outline-style', 'none')
        await page.keyboard.press('ArrowUp')
        await expect(checked).toBeFocused()
        await expect(checked).toHaveCSS('outline-style', 'solid')
        await expect(plain).toHaveCSS('outline-style', 'none')

        await expectNoAxeViolations(page, {
          include: `[data-testid="${scope}"]`,
        })
      })
    }
  }

  test('checked, hovered and focused options differ in forced colors', async ({
    page,
    playgroundUrl,
  }) => {
    await openFixture(page, playgroundUrl, { forcedColors: 'active' })
    const { checked, plain, disabled } = await openSelect(page, 'page')
    await page.keyboard.press('ArrowDown')
    await expect(plain).toBeFocused()
    const focused = await look(plain)

    const checkedRest = await look(checked)
    expect(checkedRest.background).not.toBe(focused.background)
    await checked.hover()
    const checkedHover = await look(checked)
    expect(checkedHover.background).toBe(checkedRest.background)
    expect(checkedHover.outline).not.toBe(checkedRest.outline)

    await page.keyboard.press('ArrowUp')
    await expect(checked).toBeFocused()
    await page.mouse.move(0, 0)
    const plainRest = await look(plain)
    await plain.hover()
    const plainHover = await look(plain)
    expect(plainHover.outline).not.toBe(plainRest.outline)
    expect(plainHover.outline).not.toBe(focused.outline)

    const disabledRest = await look(disabled)
    await disabled.hover({ force: true })
    expect(await look(disabled)).toEqual(disabledRest)
  })

  test('an app rule still sets the hovered and checked fills', async ({
    page,
    playgroundUrl,
  }) => {
    await openFixture(page, playgroundUrl, { colorScheme: 'light' })
    await page.addStyleTag({
      content: `
        [role='option'][data-state='checked'] { background: rgb(1, 2, 3); }
        [role='option']:hover { background: rgb(4, 5, 6); }
      `,
    })
    const { checked, plain } = await openSelect(page, 'page')
    await plain.hover()
    await expect(plain).toHaveCSS('background-color', 'rgb(4, 5, 6)')
    await expect(checked).toHaveCSS('background-color', 'rgb(1, 2, 3)')
  })
})

test.describe('Themed Listbox option states', () => {
  for (const mode of modes) {
    for (const scope of scopes) {
      test(`selected, hovered and focused options differ in ${mode} mode, ${scope} host`, async ({
        page,
        playgroundUrl,
      }) => {
        await openFixture(page, playgroundUrl, { colorScheme: mode })
        const host = page.getByTestId(`${scope}-lists`)
        const single = host.getByRole('listbox', { name: 'Folder' })
        const multiple = host.getByRole('listbox', { name: 'Labels' })
        const option = (list: Locator, name: string) =>
          list.getByRole('option', { name })

        for (const {
          list,
          selected,
          plain,
          read,
          readOther,
          minInline,
          minBlock,
        } of [
          {
            list: single,
            selected: ['Inbox'],
            plain: 'Drafts',
            read: readBar,
            readOther: readCheck,
            minInline: 2,
            minBlock: 16,
          },
          {
            list: multiple,
            selected: ['Red', 'Green'],
            plain: 'Blue',
            read: readCheck,
            readOther: readBar,
            minInline: 14,
            minBlock: 14,
          },
        ]) {
          const plainRow = option(list, plain)
          expect((await readBar(plainRow)).content).toBe('none')
          expect((await readCheck(plainRow)).content).toBe('none')
          await page.mouse.move(0, 0)
          const plainRest = await rowFill(list, plainRow)
          await plainRow.hover()
          expect(await rowFill(list, plainRow)).not.toBe(plainRest)

          // Every selected row has its own mark, whatever its fill: a bar, or a
          // check where several can be chosen. Never both.
          for (const name of selected) {
            const row = option(list, name)
            await expect(row).toHaveAttribute('aria-selected', 'true')
            expect((await readOther(row)).content).toBe('none')
            const mark = await read(row)
            expect(mark.content).not.toBe('none')
            expect(mark.inline).toBeGreaterThanOrEqual(minInline)
            expect(mark.block).toBeGreaterThanOrEqual(minBlock)
            const rest = await rowFill(list, row)
            await row.hover()
            const hover = await rowFill(list, row)
            expect(hover).not.toBe(rest)
            for (const fill of [rest, hover]) {
              expect(
                wcagContrastRatio(mark.color, fill),
              ).toBeGreaterThanOrEqual(3)
            }
          }
        }

        const disabled = option(single, 'Spam')
        await page.mouse.move(0, 0)
        const disabledRest = await rowFill(single, disabled)
        await disabled.hover({ force: true })
        expect(await rowFill(single, disabled)).toBe(disabledRest)

        // Focus moves without selecting here, and leaves the marks alone.
        await option(multiple, 'Green').click()
        await expect(option(multiple, 'Green')).toHaveAttribute(
          'aria-selected',
          'false',
        )
        await page.keyboard.press('ArrowDown')
        await expect(option(multiple, 'Blue')).toBeFocused()
        await expect(option(multiple, 'Blue')).toHaveCSS(
          'outline-style',
          'solid',
        )
        expect((await readCheck(option(multiple, 'Blue'))).content).toBe('none')
        expect((await readCheck(option(multiple, 'Red'))).content).not.toBe(
          'none',
        )

        await expectNoAxeViolations(page, {
          include: `[data-testid="${scope}-lists"]`,
        })
      })
    }
  }

  test('selected, hovered and focused options differ in forced colors', async ({
    page,
    playgroundUrl,
  }) => {
    await openFixture(page, playgroundUrl, { forcedColors: 'active' })
    const list = page
      .getByTestId('page-lists')
      .getByRole('listbox', { name: 'Folder' })
    const selected = list.getByRole('option', { name: 'Inbox' })
    const plain = list.getByRole('option', { name: 'Drafts' })
    await selected.click()
    await page.mouse.move(0, 0)
    await page.keyboard.press('ArrowDown')
    await expect(plain).toBeFocused()

    const selectedRest = await look(selected)
    const focused = await look(plain)
    expect(selectedRest.background).not.toBe(focused.background)
    await selected.hover()
    expect((await look(selected)).background).toBe(selectedRest.background)
    expect((await look(selected)).outline).not.toBe(selectedRest.outline)

    await page.keyboard.press('ArrowUp')
    await expect(selected).toBeFocused()
    await page.mouse.move(0, 0)
    const plainRest = await look(plain)
    await plain.hover()
    const plainHover = await look(plain)
    expect(plainHover.outline).not.toBe(plainRest.outline)
    expect(plainHover.outline).not.toBe(focused.outline)
  })
})

test.describe('Themed Combobox option states', () => {
  for (const mode of modes) {
    for (const scope of scopes) {
      test(`the checked option keeps its bar while another is highlighted in ${mode} mode, ${scope} host`, async ({
        page,
        playgroundUrl,
      }) => {
        await openFixture(page, playgroundUrl, { colorScheme: mode })
        const field = page.getByTestId(`${scope}-combobox-enabled`)
        await field.getByRole('combobox').focus()
        await page.keyboard.press('ArrowDown')
        const list = field.getByRole('listbox')
        await expect(list).toBeVisible()
        const checked = list.getByRole('option', { name: 'Ana' })
        const plain = list.getByRole('option', { name: 'Ben' })
        await expect(checked).toHaveAttribute('data-state', 'checked')

        for (const highlighted of [checked, plain]) {
          await highlighted.hover()
          await expect(highlighted).toHaveAttribute('data-highlighted', /.*/)
          const bar = await readBar(checked)
          expect(bar.inline).toBeGreaterThanOrEqual(2)
          expect(bar.block).toBeGreaterThanOrEqual(16)
          expect(
            wcagContrastRatio(bar.color, await rowFill(list, checked)),
          ).toBeGreaterThanOrEqual(3)
          expect((await readBar(plain)).content).toBe('none')
        }
      })
    }
  }
})

test.describe('Themed Combobox trigger states', () => {
  for (const mode of modes) {
    for (const scope of scopes) {
      test(`hover, focus and disabled match the input in ${mode} mode, ${scope} host`, async ({
        page,
        playgroundUrl,
      }) => {
        await openFixture(page, playgroundUrl, { colorScheme: mode })
        const field = page.getByTestId(`${scope}-combobox-enabled`)
        const input = field.getByRole('combobox')
        const trigger = field.getByRole('button')
        const rest = await look(trigger)
        expect(rest.cursor).toBe('pointer')

        await input.hover()
        const inputHover = await look(input)
        await trigger.hover()
        const hover = await look(trigger)
        expect(hover.border).toBe(inputHover.border)
        expect(hover.border).not.toBe(rest.border)
        await page.mouse.move(0, 0)

        await input.focus()
        const inputFocus = await look(input)
        await page.keyboard.press('Tab')
        // The trigger may be out of the Tab order; focus it from the keyboard.
        await trigger.focus()
        await expect(trigger).toBeFocused()
        const focus = await look(trigger)
        expect(focus.outline).toBe(inputFocus.outline)
        expect(focus.shadow).toBe(inputFocus.shadow)
        expect(focus.border).toBe(inputFocus.border)

        const locked = page.getByTestId(`${scope}-combobox-disabled`)
        const lockedTrigger = locked.getByRole('button')
        await expect(lockedTrigger).toBeDisabled()
        const disabled = await look(lockedTrigger)
        expect(disabled).toEqual(await look(locked.getByRole('combobox')))
        expect(disabled.background).not.toBe(rest.background)
        expect(disabled.cursor).toBe('not-allowed')
        await lockedTrigger.hover({ force: true })
        expect(await look(lockedTrigger)).toEqual(disabled)
      })
    }
  }

  test('a disabled trigger turns gray in forced colors', async ({
    page,
    playgroundUrl,
  }) => {
    await openFixture(page, playgroundUrl, { forcedColors: 'active' })
    const locked = page.getByTestId('page-combobox-disabled')
    const enabled = page.getByTestId('page-combobox-enabled')
    const disabled = await look(locked.getByRole('button'))
    const input = await look(locked.getByRole('combobox'))
    expect(disabled.color).toBe(input.color)
    expect(disabled.border).toBe(input.border)
    expect(disabled.color).not.toBe(
      (await look(enabled.getByRole('button'))).color,
    )
  })
})
