import type { Locator, Page } from '@playwright/test'

import { expectNoAxeViolations } from '../support/axe'
import { expect, playgroundTest as test } from '../support/playground'

/*
 * Browser evidence for board lanes
 * (docs/components/board-spec.md#board-additions-0-10-guardrails). The page
 * (apps/playground/board-lanes.html) shows Team A with more cards than Team B,
 * and Platform with none, in the opt-in recipe. A request stays outstanding
 * until the test settles it, and the hooks change the records as someone else
 * would.
 */

interface Host {
  dir?: 'rtl'
  mode?: 'dark'
  /** Column IDs, comma separated; also gives every column a toggle. */
  collapsed?: string
  /** Any value moves the card before the outcome. */
  optimistic?: string
}

async function openLanes(
  page: Page,
  playgroundUrl: string,
  host: Host = {},
): Promise<Locator> {
  const url = new URL('/board-lanes.html', playgroundUrl)
  for (const [key, value] of Object.entries(host)) {
    url.searchParams.set(key, String(value))
  }
  await page.goto(url.href)
  const region = page.getByRole('region', { name: 'Work by team', exact: true })
  await expect(region).toBeVisible()
  await page.evaluate(() => document.fonts.ready)
  return region
}

/** Calls one of the page's test hooks. */
function hook(page: Page, name: string, ...args: unknown[]): Promise<unknown> {
  return page.evaluate(
    ({ name, args }) => {
      const hooks = Reflect.get(window, 'boardLanes') as Record<
        string,
        (...args: unknown[]) => unknown
      >
      return hooks[name]?.(...args)
    },
    { name, args },
  )
}

const cell = (region: Locator, laneId: string, columnId: string) =>
  region.locator(`[data-lane-id="${laneId}"] > [data-column-id="${columnId}"]`)
const card = (region: Locator, id: string) =>
  region.locator(`[data-card-id="${id}"]`)
const moveTo = (region: Locator, title: string) =>
  region.getByRole('button', { name: `Move to… ${title}`, exact: true })
const cardIds = (section: Locator) =>
  section
    .locator('[data-part="card"]')
    .evaluateAll((cards) => cards.map((el) => el.getAttribute('data-card-id')))
const status = (page: Page) =>
  page.locator('[data-ghost-board] > [data-part="status"]')
const dialog = (page: Page) => page.getByRole('dialog')

async function choose(page: Page, field: string, option: string) {
  await dialog(page).getByRole('combobox', { name: field }).click()
  await page
    .getByRole('listbox')
    .getByRole('option', { name: option, exact: true })
    .click()
  await expect(page.getByRole('listbox')).toBeHidden()
}

const confirm = (page: Page) =>
  dialog(page).getByRole('button', { name: 'Move', exact: true }).click()

async function box(locator: Locator) {
  const value = await locator.boundingBox()
  if (!value) throw new Error('no box')
  return value
}

/** Presses a card with the mouse and passes the drag threshold. */
async function grab(page: Page, target: Locator) {
  const { x, y, width } = await box(target)
  const from = { x: x + width / 2, y: y + 5 }
  await page.mouse.move(from.x, from.y)
  await page.mouse.down()
  await page.mouse.move(from.x + 3, from.y + 3)
  await expect(target).toHaveAttribute('data-dragging', '')
}

/** The one cell that is the drop target, as "lane/column". */
const dropTarget = (region: Locator) =>
  region
    .locator('[data-drop-target]')
    .evaluateAll((cells) =>
      cells
        .map(
          (el) =>
            `${el.parentElement?.getAttribute('data-lane-id') ?? ''}/${el.getAttribute('data-column-id') ?? ''}`,
        )
        .join(' '),
    )

/* Traces 1 and 2 of the spec. */
const TRACE_1 = {
  cardId: 'login',
  fromColumnId: 'todo',
  toColumnId: 'todo',
  placement: { kind: 'before', cardId: 'auth' },
  fromLaneId: 'a',
  toLaneId: 'b',
}
const TRACE_2 = {
  cardId: 'docs',
  fromColumnId: 'todo',
  toColumnId: 'doing',
  placement: { kind: 'end' },
  fromLaneId: 'a',
  toLaneId: 'b',
}

test.describe('GhostBoard lanes: moves @component:GhostBoard', () => {
  test('traces 1 and 2 with Move to…: the lane first, then an equal request, position and focus @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const region = await openLanes(page, playgroundUrl)
    await moveTo(region, 'Fix login').click()
    await expect(
      dialog(page).getByRole('combobox', { name: 'Lane' }),
    ).toBeFocused()
    await choose(page, 'Lane', 'Team B')
    await choose(page, 'Position', 'Before Refactor auth')
    await confirm(page)
    expect(await hook(page, 'requests')).toEqual([TRACE_1])
    await hook(page, 'settle', 'login', true)
    await expect(status(page)).toHaveText(
      'Fix login moved to To do in Team B, 1 of 2.',
    )
    await expect(moveTo(region, 'Fix login')).toBeFocused()
    expect(await cardIds(cell(region, 'b', 'todo'))).toEqual(['login', 'auth'])

    await moveTo(region, 'Update docs').click()
    await choose(page, 'Lane', 'Team B')
    await choose(page, 'Column', 'In progress')
    await confirm(page)
    expect(await hook(page, 'requests')).toEqual([TRACE_1, TRACE_2])
  })

  test('traces 1 and 2 by mouse: the same requests as Move to… @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const region = await openLanes(page, playgroundUrl)
    await grab(page, card(region, 'login'))
    const auth = await box(card(region, 'auth'))
    await page.mouse.move(auth.x + auth.width / 2, auth.y + 4, { steps: 6 })
    await expect(card(region, 'auth')).toHaveAttribute('data-drop-before', '')
    expect(await dropTarget(region)).toBe('b/todo')
    await page.mouse.up()
    expect(await hook(page, 'requests')).toEqual([TRACE_1])
    await expect(card(region, 'login')).toContainText(
      'Moving to To do in Team B…',
    )
    await hook(page, 'settle', 'login', true)
    await expect(status(page)).toHaveText(
      'Fix login moved to To do in Team B, 1 of 2.',
    )
    await expect(moveTo(region, 'Fix login')).toBeFocused()

    await grab(page, card(region, 'docs'))
    const doing = await box(cell(region, 'b', 'doing'))
    await page.mouse.move(
      doing.x + doing.width / 2,
      doing.y + doing.height / 2,
      { steps: 6 },
    )
    await expect(cell(region, 'b', 'doing')).toHaveAttribute(
      'data-drop-end',
      '',
    )
    await page.mouse.up()
    expect(await hook(page, 'requests')).toEqual([TRACE_1, TRACE_2])
  })

  test('trace 3: a refusal stays in the dialog, and on the card after a drop', async ({
    page,
    playgroundUrl,
  }) => {
    const region = await openLanes(page, playgroundUrl)
    const reason = 'Team B has no room this week.'
    await moveTo(region, 'Fix login').click()
    await choose(page, 'Lane', 'Team B')
    await confirm(page)
    await hook(page, 'settle', 'login', false)
    await expect(
      dialog(page).locator('[data-board-part="move-error"]'),
    ).toHaveText(reason)
    await expect(
      dialog(page).getByRole('combobox', { name: 'Lane' }),
    ).toHaveText('Team B')
    await dialog(page).getByRole('button', { name: 'Cancel' }).click()

    await grab(page, card(region, 'docs'))
    const doing = await box(cell(region, 'b', 'doing'))
    await page.mouse.move(doing.x + 40, doing.y + 40, { steps: 6 })
    await page.mouse.up()
    await hook(page, 'settle', 'docs', false)
    await expect(status(page)).toHaveText(reason)
    await expect(
      card(region, 'docs').locator('[data-part="move-status"]'),
    ).toHaveText(reason)
    expect(await cardIds(cell(region, 'a', 'todo'))).toEqual(['login', 'docs'])
    await expect(moveTo(region, 'Update docs')).toBeFocused()
  })
})

test.describe('GhostBoard lanes: drop target @component:GhostBoard', () => {
  for (const dir of ['ltr', 'rtl'] as const) {
    test(`a drop lands in the lane under the pointer, or the nearest in a gap (${dir}) @cross-browser`, async ({
      page,
      playgroundUrl,
    }) => {
      const region = await openLanes(
        page,
        playgroundUrl,
        dir === 'rtl' ? { dir } : {},
      )
      const boxes = {
        a: await box(cell(region, 'a', 'done')),
        b: await box(cell(region, 'b', 'done')),
        platform: await box(cell(region, 'platform', 'done')),
        doing: await box(cell(region, 'b', 'doing')),
        laneA: await box(region.locator('[data-lane-id="a"]')),
        laneB: await box(region.locator('[data-lane-id="b"]')),
      }
      // The lanes have different heights, and columns line up across them.
      expect(boxes.a.height).toBeGreaterThan(boxes.b.height + 40)
      expect(boxes.b.x).toBeCloseTo(boxes.a.x, 0)
      expect(boxes.platform.x).toBeCloseTo(boxes.a.x, 0)
      expect(boxes.doing.x < boxes.a.x).toBe(dir === 'ltr')

      await grab(page, card(region, 'vue'))
      const x = boxes.a.x + boxes.a.width / 2
      const targetAt = async (toX: number, y: number) => {
        await page.mouse.move(toX, y, { steps: 3 })
        // The target follows on the next frame.
        await page.evaluate(
          () =>
            new Promise((done) => {
              requestAnimationFrame(() => requestAnimationFrame(done))
            }),
        )
        return dropTarget(region)
      }
      // The last pixels of Team A, far below its last card, are still Team A.
      expect(await targetAt(x, boxes.a.y + boxes.a.height - 2)).toBe('a/done')
      // On Team B's heading, above its columns: Team B, not the column above.
      expect(await targetAt(x, boxes.b.y - 4)).toBe('b/done')
      // Between the two lanes the nearer one gets it.
      const end = boxes.laneA.y + boxes.laneA.height
      const gap = boxes.laneB.y - end
      expect(gap).toBeGreaterThan(4)
      expect(await targetAt(x, end + 1)).toBe('a/done')
      expect(await targetAt(x, end + gap - 1)).toBe('b/done')
      expect(await targetAt(x, boxes.platform.y + 20)).toBe('platform/done')
      expect(
        await targetAt(
          boxes.doing.x + boxes.doing.width / 2,
          boxes.doing.y + 9,
        ),
      ).toBe('b/doing')
      await page.mouse.up()
      expect(await hook(page, 'requests')).toEqual([
        {
          cardId: 'vue',
          fromColumnId: 'doing',
          toColumnId: 'doing',
          placement: { kind: 'end' },
          fromLaneId: 'a',
          toLaneId: 'b',
        },
      ])
    })
  }

  test('with stacked columns, the drop lands in the column of that lane', async ({
    page,
    playgroundUrl,
  }) => {
    await page.setViewportSize({ width: 390, height: 1400 })
    const region = await openLanes(page, playgroundUrl)
    const [todo, doing] = [
      await box(cell(region, 'b', 'todo')),
      await box(cell(region, 'b', 'doing')),
    ]
    expect(doing.x).toBeCloseTo(todo.x, 0)
    expect(doing.y).toBeGreaterThanOrEqual(todo.y + todo.height)
    expect(
      await region.evaluate((el) => el.scrollWidth - el.clientWidth),
    ).toBeLessThanOrEqual(0)

    await grab(page, card(region, 'login'))
    await page.mouse.move(doing.x + 60, doing.y + doing.height / 2, {
      steps: 6,
    })
    await expect.poll(() => dropTarget(region)).toBe('b/doing')
    const empty = await box(cell(region, 'platform', 'todo'))
    await page.mouse.move(empty.x + 60, empty.y + empty.height / 2, {
      steps: 6,
    })
    await expect.poll(() => dropTarget(region)).toBe('platform/todo')
    await page.mouse.up()
    expect(await hook(page, 'requests')).toMatchObject([
      { toLaneId: 'platform', toColumnId: 'todo', placement: { kind: 'end' } },
    ])
  })

  test('a drag ends without a request when its lane goes away', async ({
    page,
    playgroundUrl,
  }) => {
    const region = await openLanes(page, playgroundUrl)
    await grab(page, card(region, 'auth'))
    await hook(page, 'removeLane', 'b')
    await expect(region.locator('[data-dragging]')).toHaveCount(0)
    await page.mouse.up()
    expect(await hook(page, 'requests')).toEqual([])
    await expect(region).toBeFocused()
  })
})

test.describe('GhostBoard lanes: focus @component:GhostBoard', () => {
  test('focus follows a card into another lane, by an outcome or by someone else @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const region = await openLanes(page, playgroundUrl, { optimistic: '1' })
    // Someone else gives the focused card to the other team.
    await moveTo(region, 'Upgrade Vue').focus()
    await hook(page, 'setTeam', 'vue', 'b')
    await expect(
      cell(region, 'b', 'doing').locator('[data-part="card"]'),
    ).toHaveCount(1)
    await expect(moveTo(region, 'Upgrade Vue')).toBeFocused()

    // The application moves the card at once, and back after the refusal.
    await moveTo(region, 'Fix login').click()
    await choose(page, 'Lane', 'Team B')
    await confirm(page)
    await dialog(page).getByRole('button', { name: 'Close' }).click()
    await expect(moveTo(region, 'Fix login')).toBeFocused()
    expect(await cardIds(cell(region, 'b', 'todo'))).toEqual(['auth', 'login'])
    await hook(page, 'settle', 'login', false)
    await expect(status(page)).toHaveText('Team B has no room this week.')
    expect(await cardIds(cell(region, 'a', 'todo'))).toEqual(['login', 'docs'])
    await expect(moveTo(region, 'Fix login')).toBeFocused()

    // The order of the lanes is the application's.
    await hook(page, 'reverseLanes')
    await expect(region.locator('[data-part="lane"]').first()).toHaveAttribute(
      'data-lane-id',
      'platform',
    )
    await expect(moveTo(region, 'Fix login')).toBeFocused()
  })

  test('after a removal, focus goes to the same cell, or to the board when the cell is gone @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const region = await openLanes(page, playgroundUrl)
    await moveTo(region, 'Fix login').focus()
    await hook(page, 'removeCard', 'login')
    await expect(moveTo(region, 'Update docs')).toBeFocused()
    // Team B still has a card in To do, but the cell of Team A is empty now.
    await hook(page, 'removeCard', 'docs')
    await expect(cell(region, 'a', 'todo')).toBeFocused()

    await moveTo(region, 'Upgrade Vue').focus()
    await hook(page, 'removeColumn', 'doing')
    await expect(region).toBeFocused()

    await moveTo(region, 'Refactor auth').focus()
    await hook(page, 'removeLane', 'b')
    await expect(region).toBeFocused()
  })

  test('collapsing a column collapses it in every lane and keeps focus on the pressed toggle @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const region = await openLanes(page, playgroundUrl, { collapsed: 'done' })
    const collapsed = region.locator('[data-collapsed]')
    await expect(collapsed).toHaveCount(3)
    for (const lane of ['Team A', 'Team B', 'Platform']) {
      const toggle = region.getByRole('button', {
        name: `Cards in Done in ${lane}`,
        exact: true,
      })
      await toggle.focus()
      await page.keyboard.press('Enter')
      await expect(collapsed).toHaveCount(0)
      await expect(toggle).toBeFocused()
      await expect(toggle).toHaveAttribute('aria-expanded', 'true')
      await page.keyboard.press('Enter')
      await expect(collapsed).toHaveCount(3)
      await expect(toggle).toBeFocused()
    }

    // Accepted into a collapsed column: focus on the toggle of its new lane.
    await moveTo(region, 'Fix login').click()
    await choose(page, 'Lane', 'Team B')
    await choose(page, 'Column', 'Done')
    await confirm(page)
    await hook(page, 'settle', 'login', true)
    await expect(status(page)).toHaveText(
      'Fix login moved to Done in Team B, 2 of 2.',
    )
    await expect(
      region.getByRole('button', { name: 'Cards in Done in Team B' }),
    ).toBeFocused()
  })
})

test.describe('GhostBoard lanes: structure and layout @component:GhostBoard', () => {
  test('headings and lists name the lane and the cell, without axe violations', async ({
    page,
    playgroundUrl,
  }) => {
    const region = await openLanes(page, playgroundUrl, { collapsed: 'done' })
    await expect(region.getByRole('heading', { level: 2 })).toHaveText([
      'Team A',
      'Team B',
      'Platform',
    ])
    await expect(region.getByRole('heading', { level: 3 })).toHaveCount(9)
    const todo = region.getByRole('region', {
      name: 'To do 2 cards Team A',
      exact: true,
    })
    await expect(todo.getByRole('list').getByRole('listitem')).toHaveCount(2)
    await expectNoAxeViolations(page)
    await moveTo(region, 'Fix login').click()
    await expect(dialog(page)).toBeVisible()
    await expectNoAxeViolations(page)
  })

  test('a long lane name wraps and does not widen a column of its lane', async ({
    page,
    playgroundUrl,
  }) => {
    const region = await openLanes(page, playgroundUrl)
    const title = 'Platform reliability and developer experience for Europe'
    await hook(page, 'renameLane', 'a', title)
    await expect(
      region.getByRole('heading', { level: 2, name: title }),
    ).toBeVisible()
    for (const columnId of ['todo', 'doing', 'done']) {
      const a = await box(cell(region, 'a', columnId))
      const b = await box(cell(region, 'b', columnId))
      expect(a.x).toBeCloseTo(b.x, 0)
      expect(a.width).toBeCloseTo(b.width, 0)
    }
  })

  test('columns keep their width and stay in line when lanes scroll sideways', async ({
    page,
    playgroundUrl,
  }) => {
    await page.setViewportSize({ width: 640, height: 900 })
    const region = await openLanes(page, playgroundUrl, { collapsed: 'doing' })
    const edges = () =>
      region.locator('[data-part="lane"]').evaluateAll((lanes) =>
        lanes.map((lane) =>
          Array.from(lane.querySelectorAll('[data-part="column"]'), (el) => {
            const { left, right } = el.getBoundingClientRect()
            return [Math.round(left), Math.round(right)]
          }),
        ),
      )
    const [a, b, platform] = await edges()
    expect(b).toEqual(a)
    expect(platform).toEqual(a)
    expect(
      await region.evaluate((el) => el.scrollWidth - el.clientWidth),
    ).toBeGreaterThan(0)
    // The page itself does not scroll sideways.
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      ),
    ).toBeLessThanOrEqual(0)
  })
})
