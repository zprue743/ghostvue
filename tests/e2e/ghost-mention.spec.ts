import type { Locator, Page } from '@playwright/test'

import type { GhostExampleId } from '../../examples/registry'
import { axeScan, expectNoAxeViolations } from '../support/axe'
import { waitForExamplePreview } from '../support/examples'
import { addFocusSentinels } from '../support/keyboard'
import { expect, playgroundTest as test } from '../support/playground'

/*
 * GhostMention evidence (docs/components/mention-spec.md, "Test plan").
 * Caret moves, native undo and the position of a character in a text field only
 * exist in a real browser, and engines report them at different times.
 */

const EXAMPLES = [
  'mention/comment-box',
  'mention/chat-composer',
  'mention/remote-search',
  'mention/resolve-ids',
  'mention/in-dialog',
  'mention/headless',
] as const satisfies readonly GhostExampleId[]

const open = (page: Page, url: string, id: GhostExampleId) =>
  waitForExamplePreview(page, url, id)

const listOf = (page: Page) =>
  page.getByRole('listbox', { name: 'Suggestions', exact: true })

/** Fills the field and puts the caret where `|` is, without a user gesture. */
async function place(field: Locator, marked: string): Promise<void> {
  await field.fill(marked.replaceAll('|', ''))
  await field.press('End')
  await field.evaluate((element, caret) => {
    ;(element as HTMLTextAreaElement).setSelectionRange(caret, caret)
  }, marked.indexOf('|'))
}

/** The text of the field with `|` at the caret. */
async function readMarked(field: Locator): Promise<string> {
  return field.evaluate((element) => {
    const { value, selectionStart } = element as HTMLTextAreaElement
    const caret = selectionStart
    return `${value.slice(0, caret)}|${value.slice(caret)}`
  })
}

async function expectHighlighted(
  page: Page,
  field: Locator,
  name: string | RegExp,
): Promise<void> {
  const option = listOf(page).getByRole('option', { name, selected: true })
  await expect(option).toHaveCount(1)
  await expect(field).toBeFocused()
  await expect(field).toHaveAttribute(
    'aria-activedescendant',
    (await option.getAttribute('id')) ?? 'missing',
  )
}

test.describe('GhostMention @component:GhostMention', () => {
  test('replaces only the trigger text, and one undo restores it @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await open(page, playgroundUrl, 'mention/comment-box')
    const field = preview.getByRole('textbox', { name: 'Comment' })
    await expect(field).toHaveAccessibleDescription(
      'Type @ to mention someone.',
    )

    for (const [before, after] of [
      ['@ma|', '@mary |'],
      ['Hi @ma|, thanks', 'Hi @mary |, thanks'],
      ['Ask @ma| today', 'Ask @mary| today'],
    ] as const) {
      await place(field, before)
      await expectHighlighted(page, field, /Mary/)
      await page.keyboard.press('Enter')
      await expect(listOf(page)).toHaveCount(0)
      expect(await readMarked(field)).toBe(after)
    }

    await field.fill('')
    await page.keyboard.type('Hi @ma')
    await expectHighlighted(page, field, /Mary/)
    await page.keyboard.press('Enter')
    await expect(field).toHaveValue('Hi @mary ')
    await page.keyboard.press('ControlOrMeta+z')
    await expect(field).toHaveValue('Hi @ma')
  })

  test('the arrows move the highlight, and Tab chooses @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await open(page, playgroundUrl, 'mention/comment-box')
    const field = preview.getByRole('textbox', { name: 'Comment' })
    await field.focus()
    await page.keyboard.type('@')
    await expectHighlighted(page, field, /Mary/)
    await expect(preview.locator('[data-part="announcer"]')).toHaveText(
      '4 suggestions available',
    )
    await page.keyboard.press('ArrowDown')
    await expectHighlighted(page, field, /Mark/)
    await page.keyboard.press('ArrowUp')
    await page.keyboard.press('ArrowUp')
    await expectHighlighted(page, field, /Priya/)
    // The caret stayed behind the trigger, so typing goes on there.
    expect(await readMarked(field)).toBe('@|')
    await page.keyboard.press('Tab')
    await expect(field).toHaveValue('@priya ')
    await expect(field).toBeFocused()
  })

  test('Shift+Tab leaves the field and closes the list @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await open(page, playgroundUrl, 'mention/headless')
    const field = preview.getByRole('textbox', { name: 'Task title' })
    const { before } = await addFocusSentinels(page)
    await field.focus()
    await page.keyboard.type('#d')
    await expectHighlighted(page, field, 'design')
    await page.keyboard.press('Shift+Tab')
    await expect(before).toBeFocused()
    await expect(listOf(page)).toHaveCount(0)
    await expect(field).toHaveValue('#d')
  })

  test('the text around the caret decides, not only typing @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await open(page, playgroundUrl, 'mention/comment-box')
    const field = preview.getByRole('textbox', { name: 'Comment' })
    await place(field, 'name@ja|')
    await expect(field).toBeFocused()
    await expect(listOf(page)).toHaveCount(0)

    await field.fill('@ja')
    await expect(listOf(page)).toBeVisible()
    await field.blur()
    await expect(listOf(page)).toHaveCount(0)
    // Back into the same place with the pointer.
    await field.click()
    await expectHighlighted(page, field, /Jamal/)
    await page.keyboard.press('Home')
    await expect(listOf(page)).toHaveCount(0)
    await page.keyboard.press('ArrowRight')
    await expect(listOf(page)).toBeVisible()
  })

  test('Enter sends only while there is nothing to choose @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await open(page, playgroundUrl, 'mention/chat-composer')
    const field = preview.getByRole('textbox', { name: 'Message' })
    const messages = preview.getByRole('listitem')
    await field.focus()
    await page.keyboard.type('Hi @ja')
    await expectHighlighted(page, field, 'jamal')
    await page.keyboard.press('Enter')
    await expect(field).toHaveValue('Hi @jamal ')
    await expect(messages).toHaveCount(1)
    await page.keyboard.press('Enter')
    await expect(messages).toHaveCount(2)
    await expect(messages.last()).toHaveText('Hi @jamal')
    await expect(field).toHaveValue('')

    // Without a match the literal text is sent.
    await page.keyboard.type('@nobody')
    await expect(page.getByText('No matches')).toBeVisible()
    await page.keyboard.press('Enter')
    await expect(messages.last()).toHaveText('@nobody')
  })

  test('a command runs, and only at the start of a line @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await open(page, playgroundUrl, 'mention/chat-composer')
    const field = preview.getByRole('textbox', { name: 'Message' })
    await field.focus()
    await page.keyboard.type('and /')
    await expect(listOf(page)).toHaveCount(0)
    await page.keyboard.press('Shift+Enter')
    await page.keyboard.type('/')
    await expectHighlighted(page, field, /mute/)
    await expect(listOf(page).getByRole('option')).toHaveCount(2)
    await page.keyboard.press('Enter')
    await expect(field).toHaveValue('and /\n')
    await expect(preview.getByRole('status')).toHaveText(
      'Notifications are off.',
    )
    await expect(preview.getByRole('listitem')).toHaveCount(1)
  })

  test('late results neither reopen the list nor get chosen by key @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await open(page, playgroundUrl, 'mention/remote-search')
    const field = preview.getByRole('textbox', { name: 'Note' })
    await field.focus()
    // The answer for `m` arrives after the one for `mark`.
    await page.keyboard.type('@m')
    await expect(page.getByText('Searching')).toBeVisible()
    await expect(preview.locator('[data-part="announcer"]')).toHaveText(
      'Loading suggestions',
    )
    await page.keyboard.type('ark')
    await expectHighlighted(page, field, 'mark')
    await page.waitForTimeout(700)
    await expect(listOf(page).getByRole('option')).toHaveCount(1)

    // Mark is still on screen while the next search runs.
    await page.keyboard.type('x')
    await expect(listOf(page)).toHaveAttribute('aria-busy', 'true')
    await expect(listOf(page).getByRole('option')).toHaveCount(1)
    await page.keyboard.press('Enter')
    await expect(field).toHaveValue('@markx\n')
    await expect(listOf(page)).toHaveCount(0)
    await page.waitForTimeout(500)
    await expect(listOf(page)).toHaveCount(0)
    await expect(field).toHaveValue('@markx\n')
  })

  test('Escape closes the list for one trigger, then the dialog @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await open(page, playgroundUrl, 'mention/in-dialog')
    await preview.getByRole('button', { name: 'Add a note' }).click()
    const dialog = page.getByRole('dialog', { name: 'Add a note' })
    const field = dialog.getByRole('textbox', { name: 'Note' })
    await field.click()
    await page.keyboard.type('@m')
    await expectHighlighted(page, field, 'mary')
    await page.keyboard.press('Escape')
    await expect(listOf(page)).toHaveCount(0)
    await expect(dialog).toBeVisible()
    await page.keyboard.type('a')
    await expect(listOf(page)).toHaveCount(0)
    await page.keyboard.type(' @j')
    await expectHighlighted(page, field, 'jamal')
    // A press reaches the list above the dialog and leaves focus in the field.
    await listOf(page).getByRole('option', { name: 'jamal' }).click()
    await expect(field).toHaveValue('@ma @jamal ')
    await expect(field).toBeFocused()
    await page.keyboard.press('Escape')
    await expect(dialog).toHaveCount(0)
  })

  test('keys of an input method stay with it @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await open(page, playgroundUrl, 'mention/comment-box')
    const field = preview.getByRole('textbox', { name: 'Comment' })
    await field.focus()
    await page.keyboard.type('@m')
    await expectHighlighted(page, field, /Mary/)
    const prevented = await field.evaluate((element) =>
      ['Enter', 'Tab', 'Escape', 'ArrowDown'].flatMap((key) =>
        [{ isComposing: true }, { keyCode: 229 }].map(
          (init) =>
            !element.dispatchEvent(
              new KeyboardEvent('keydown', {
                key,
                bubbles: true,
                cancelable: true,
                ...init,
              }),
            ),
        ),
      ),
    )
    expect(prevented).not.toContain(true)
    await expectHighlighted(page, field, /Mary/)
    await expect(field).toHaveValue('@m')
  })

  test('maxlength refuses a suggestion that does not fit @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await open(page, playgroundUrl, 'mention/comment-box')
    const field = preview.getByRole('textbox', { name: 'Comment' })
    await field.evaluate((element) => {
      element.setAttribute('maxlength', '5')
    })
    await field.focus()
    await page.keyboard.type('@m')
    await expectHighlighted(page, field, /Mary/)
    await page.keyboard.press('Enter')
    await expect(field).toHaveValue('@m')
    await expect(preview.locator('[data-part="announcer"]')).toHaveText(
      'Not enough room for this suggestion.',
    )
    await expect(listOf(page)).toBeVisible()
  })

  test('the submitted ids come from the final text @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await open(page, playgroundUrl, 'mention/resolve-ids')
    const field = preview.getByRole('textbox', { name: 'Review request' })
    await field.focus()
    await page.keyboard.type('@ma')
    await expectHighlighted(page, field, 'mary')
    await page.keyboard.press('Enter')
    await page.keyboard.type('@ja')
    await expectHighlighted(page, field, 'jamal')
    await page.keyboard.press('Enter')
    const submit = preview.getByRole('button', { name: 'Request review' })
    await submit.click()
    await expect(preview.locator('output')).toHaveText('u1, u3')
    await field.fill('only @jamal please')
    await submit.click()
    await expect(preview.locator('output')).toHaveText('u3')
  })

  test('the list starts at the trigger and stays beside the field @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await open(page, playgroundUrl, 'mention/comment-box')
    const field = preview.getByRole('textbox', { name: 'Comment' })
    const content = page.locator('.ghost-mention-content')
    const boxes = async () => {
      await expect(content).toBeVisible()
      const [list, box] = await Promise.all([
        content.boundingBox(),
        field.boundingBox(),
      ])
      if (!list || !box) throw new Error('The list or the field has no box')
      return { list, box }
    }
    await field.focus()
    await page.keyboard.type('@')
    const first = await boxes()
    expect(first.list.x - first.box.x).toBeGreaterThanOrEqual(0)
    expect(first.list.x - first.box.x).toBeLessThan(24)
    // Below the first line, over the rest of the field.
    expect(first.list.y).toBeLessThan(first.box.y + first.box.height)

    await field.fill('')
    await page.keyboard.type('Some words before @')
    const later = await boxes()
    expect(later.list.x - first.list.x).toBeGreaterThan(80)

    // Scrolled out of the field, the list waits 6px from its edge.
    await field.fill(`@${'\n'.repeat(12)}`)
    await field.press('ControlOrMeta+Home')
    await page.keyboard.press('ArrowRight')
    await expect(content).toBeVisible()
    await field.evaluate((element) => {
      element.scrollTop = element.scrollHeight
    })
    await expect
      .poll(async () => {
        const { list, box } = await boxes()
        return Math.round(list.y - box.y)
      })
      .toBeLessThanOrEqual(7)
    const { list, box } = await boxes()
    expect(list.y + list.height).toBeGreaterThan(box.y - 1)
  })

  test('the list follows the text direction and stays in a phone viewport', async ({
    page,
    playgroundUrl,
  }) => {
    await page.setViewportSize({ width: 320, height: 480 })
    const preview = await open(page, playgroundUrl, 'mention/comment-box')
    const field = preview.getByRole('textbox', { name: 'Comment' })
    await page.evaluate(() => {
      document.documentElement.dir = 'rtl'
    })
    await field.focus()
    await page.keyboard.type('@')
    const content = page.locator('.ghost-mention-content')
    await expect(content).toBeVisible()
    const list = await content.boundingBox()
    const box = await field.boundingBox()
    if (!list || !box) throw new Error('The list or the field has no box')
    expect(Math.abs(list.x + list.width - (box.x + box.width))).toBeLessThan(24)
    expect(list.x).toBeGreaterThanOrEqual(0)
    expect(list.y + list.height).toBeLessThanOrEqual(480)
  })

  test('every example passes axe in light and dark, open and closed', async ({
    page,
    playgroundUrl,
  }) => {
    for (const id of EXAMPLES)
      for (const mode of ['light', 'dark'] as const)
        await axeScan(page, playgroundUrl, id, { mode })

    // Scoped, because the page-level landmark rule reports any portaled list.
    for (const [id, text] of [
      ['mention/comment-box', '@'],
      ['mention/chat-composer', '@nobody'],
      ['mention/remote-search', '@m'],
      ['mention/headless', '#'],
    ] as const) {
      const preview = await open(page, playgroundUrl, id)
      await preview.getByRole('textbox').focus()
      await page.keyboard.type(text)
      await expect(page.locator('.ghost-mention-content')).toBeVisible()
      await expectNoAxeViolations(page, {
        include: ['.ghost-mention-input', '.ghost-mention-content'],
      })
    }
  })
})
