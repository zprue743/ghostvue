import type { GhostExampleId } from '../../examples/registry'
import { expectNoAxeViolations } from '../support/axe'
import { waitForExamplePreview } from '../support/examples'
import { expect, playgroundTest as test } from '../support/playground'

/*
 * GhostAvatarGroup browser evidence (docs/components/avatar-group-spec.md,
 * "Test plan"), on the registered examples.
 */

const MEMBERS = 'avatar-group/project-members' satisfies GhostExampleId
const EVERYONE = 'avatar-group/show-everyone' satisfies GhostExampleId
const HEADLESS = 'avatar-group/headless' satisfies GhostExampleId

test.describe('GhostAvatarGroup @component:GhostAvatarGroup', () => {
  test('reads every shown person by full name with a loaded, failed or missing photo @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await waitForExamplePreview(page, playgroundUrl, MEMBERS)
    const group = preview.getByRole('list', { name: 'Project members' })
    const avatar = (index: number) => group.locator('.ghost-avatar').nth(index)
    await expect(avatar(0)).toHaveAttribute('data-state', 'loaded')
    await expect(avatar(1)).not.toHaveAttribute('data-state')
    // Nothing is served for the fourth photo, so it shows the initials.
    await expect(avatar(3)).toHaveAttribute('data-state', 'error')
    await expect(avatar(3)).toHaveText('MJ')

    await expect(group).toMatchAriaSnapshot(`
      - list "Project members":
        - listitem: Ada Lovelace
        - listitem: Grace Hopper
        - listitem: Alan Turing
        - listitem: Mary Jackson
        - listitem: 1 more
    `)
  })

  test('adding someone in front keeps the others mounted and loads no photo again', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await waitForExamplePreview(page, playgroundUrl, MEMBERS)
    const group = preview.getByRole('list', { name: 'Project members' })
    const photo = group.locator('.ghost-avatar img').first()
    await expect(photo).toBeVisible()
    await photo.evaluate((image) => {
      image.setAttribute('data-kept', '')
    })
    await preview.getByRole('button', { name: 'Add Lin' }).press('Enter')
    await expect(group).toMatchAriaSnapshot(`
      - list "Project members":
        - listitem: Lin Clark
        - listitem: Ada Lovelace
        - listitem: Grace Hopper
        - listitem: Alan Turing
        - listitem: 2 more
    `)
    await expect(
      group.locator('[data-part="item"]').nth(1).locator('img[data-kept]'),
    ).toBeVisible()
  })

  test('an overlapping avatar does not cover the initials before it', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await waitForExamplePreview(page, playgroundUrl, MEMBERS)
    const group = preview.getByRole('list', { name: 'Project members' })
    await expect(group.locator('.ghost-avatar').nth(3)).toHaveText('MJ')
    // The space between the end of the initials and the ring of the next entry.
    const gaps = await group.evaluate((list) =>
      [...list.children].flatMap((entry) => {
        const next = entry.nextElementSibling
        const initials = entry.querySelector('[data-part="fallback"]')
        if (!next || !initials) return []
        const range = document.createRange()
        range.selectNodeContents(initials)
        const ring =
          2 *
          parseFloat(
            getComputedStyle(list).getPropertyValue(
              '--ghost-border-hairline-width',
            ),
          )
        return [
          next.getBoundingClientRect().left -
            ring -
            range.getBoundingClientRect().right,
        ]
      }),
    )
    expect(gaps).toHaveLength(2)
    for (const gap of gaps) expect(gap).toBeGreaterThanOrEqual(0)
  })

  test('avatars overlap from the inline start in LTR and RTL, and wrapped rows line up @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await waitForExamplePreview(page, playgroundUrl, MEMBERS)
    const group = preview.getByRole('list', { name: 'Project members' })
    const boxes = () =>
      group.evaluate((list) =>
        [...list.children].map((element) => {
          const { left, right, top } = element.getBoundingClientRect()
          return { left, right, top }
        }),
      )
    const ltr = await boxes()
    for (const [index, box] of ltr.slice(1).entries()) {
      const previous = ltr[index]
      expect(box.left).toBeLessThan(previous?.right ?? 0)
      expect(box.left).toBeGreaterThan(previous?.left ?? 0)
    }
    await preview.evaluate((element) => {
      element.setAttribute('dir', 'rtl')
    })
    const rtl = await boxes()
    for (const [index, box] of rtl.slice(1).entries()) {
      const previous = rtl[index]
      expect(box.right).toBeGreaterThan(previous?.left ?? 0)
      expect(box.right).toBeLessThan(previous?.right ?? 0)
    }

    await preview.evaluate((element) => {
      element.setAttribute('dir', 'ltr')
    })
    await group.evaluate((element) => {
      element.style.inlineSize = '100px'
    })
    const wrapped = await boxes()
    const rowStarts = wrapped.filter(
      (box, index) => index === 0 || box.top > (wrapped[index - 1]?.top ?? 0),
    )
    expect(rowStarts.length).toBeGreaterThan(1)
    for (const { left } of rowStarts) {
      expect(left).toBeCloseTo(rowStarts[0]?.left ?? 0, 0)
    }
  })

  test('keyboard: the count button is a named tab stop above its neighbor and opens everyone @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await waitForExamplePreview(page, playgroundUrl, EVERYONE)
    const more = preview.getByRole('button', { name: 'Show 2 more' })
    await more.focus()
    await expect(preview.locator('[data-part="overflow"]')).toHaveCSS(
      'z-index',
      '1',
    )
    await page.keyboard.press('Enter')
    const popover = page.getByRole('dialog', { name: 'More reviewers' })
    await expect(popover.getByRole('listitem')).toHaveText([
      /Omar Said, Product/,
      /Ines Duarte, Engineering/,
    ])
    await page.keyboard.press('Escape')
    await expect(popover).toBeHidden()
    await expect(more).toBeFocused()
  })

  test('links in the item slot keep their names and are ordinary tab stops', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await waitForExamplePreview(page, playgroundUrl, HEADLESS)
    await preview.getByRole('link', { name: 'Ada Lovelace' }).focus()
    await page.keyboard.press('Tab')
    await expect(
      preview.getByRole('link', { name: 'Grace Hopper' }),
    ).toBeFocused()
    await expectNoAxeViolations(page, {
      include: '[data-testid="ghost-example-preview"]',
      exampleId: HEADLESS,
    })
  })

  test('forced colors: avatars and the count have a border', async ({
    page,
    playgroundUrl,
  }) => {
    await page.emulateMedia({ forcedColors: 'active' })
    const preview = await waitForExamplePreview(page, playgroundUrl, MEMBERS)
    const edges = preview.locator(
      '.ghost-avatar, [data-part="overflow"] > [aria-hidden="true"]',
    )
    await expect(edges).toHaveCount(5)
    for (const edge of await edges.all()) {
      await expect(edge).toHaveCSS('border-top-style', 'solid')
    }
  })

  for (const mode of ['light', 'dark'] as const) {
    test(`axe (${mode}): the group, and the open list of everyone`, async ({
      page,
      playgroundUrl,
    }) => {
      const include = '[data-testid="ghost-example-preview"]'
      await waitForExamplePreview(page, playgroundUrl, MEMBERS, mode)
      await expectNoAxeViolations(page, { include, exampleId: MEMBERS, mode })
      const preview = await waitForExamplePreview(
        page,
        playgroundUrl,
        EVERYONE,
        mode,
      )
      await expectNoAxeViolations(page, { include, exampleId: EVERYONE, mode })
      await preview.getByRole('button', { name: 'Show 2 more' }).click()
      const popover = page.getByRole('dialog', { name: 'More reviewers' })
      await expect(popover).toBeVisible()
      await expectNoAxeViolations(page, {
        include: '[role="dialog"]',
        exampleId: EVERYONE,
        mode,
      })
    })
  }
})
