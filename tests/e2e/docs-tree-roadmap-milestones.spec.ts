import type { Locator, Page } from '@playwright/test'

import { exampleSourceBlock, openExampleSource } from './docs-example-source'
import { expectNoAxeViolations, waitForExamplePreview } from '../support'
import { docsTest } from '../support/docs'
import { expect, playgroundTest as test } from '../support/playground'

/*
 * The tree/roadmap-milestones example: milestones grouped by initiative in a
 * GhostTree, an example-owned timeline, and one details panel both open. The
 * walkthrough runs from the keyboard and asserts real focus and the
 * accessible names, because the date and status labels are what tell a
 * target from an actual date without relying on marker shapes.
 */

const EXAMPLE_ID = 'tree/roadmap-milestones'

const CSV_EXPORT = 'CSV export, At risk, Target: June 12'
const UNDATED = 'Report sharing permissions, Needs a date, No target date'

function parts(root: Locator) {
  return {
    tree: root.getByRole('tree', { name: 'Milestones by initiative' }),
    timeline: root.getByRole('region', {
      name: 'Timeline, June – August 2026',
    }),
  }
}

/** The details panel, named by the open milestone's title. */
function details(root: Locator, title: string): Locator {
  return root.getByRole('region', { name: title, exact: true })
}

async function expectAtRiskDetails(root: Locator): Promise<void> {
  const panel = details(root, 'CSV export')
  await expect(panel).toBeVisible()
  await expect(panel).toContainText('Reporting initiative')
  await expect(panel.getByRole('definition')).toHaveText([
    'June 12',
    'At risk · required review scheduled for June 14.',
    'Export security review',
  ])
  await expect(panel.getByRole('term')).toHaveText([
    'Target',
    'Status',
    'Linked work',
  ])
}

async function openExample(page: Page, playgroundUrl: string) {
  const preview = await waitForExamplePreview(page, playgroundUrl, EXAMPLE_ID)
  return { preview, ...parts(preview) }
}

test.describe('Roadmap milestones example @component:GhostTree', () => {
  test('finds an undated milestone, opens the at-risk one and reaches its linked review from the keyboard', async ({
    page,
    playgroundUrl,
  }) => {
    const { preview, tree } = await openExample(page, playgroundUrl)
    await expect(details(preview, 'Milestone details')).toContainText(
      'Choose a milestone',
    )

    // The tree has one Tab stop, on the first item until focus moves.
    const reporting = tree.getByRole('treeitem', {
      name: 'Reporting, 3 milestones',
    })
    await reporting.focus()
    await expect(reporting).toBeFocused()
    await expect(reporting).toHaveAttribute('aria-expanded', 'true')

    await page.keyboard.press('ArrowDown')
    const csv = tree.getByRole('treeitem', { name: CSV_EXPORT, exact: true })
    await expect(csv).toBeFocused()
    await page.keyboard.press('ArrowDown')
    await expect(
      tree.getByRole('treeitem', {
        name: 'Scheduled reports, On track, Target window: July 1 – July 31',
        exact: true,
      }),
    ).toBeFocused()

    // Undated work sits inside its initiative, after the dated commitments.
    await page.keyboard.press('ArrowDown')
    const undatedGroup = tree.getByRole('treeitem', {
      name: 'Undated, 1 milestone',
    })
    await expect(undatedGroup).toBeFocused()
    await expect(undatedGroup).toHaveAttribute('aria-expanded', 'true')
    // Nesting, not aria-level, carries the depth: Undated is in Reporting.
    await expect(
      reporting.getByRole('group').getByRole('treeitem', {
        name: 'Undated, 1 milestone',
      }),
    ).toHaveCount(1)
    await page.keyboard.press('ArrowRight')
    const undated = tree.getByRole('treeitem', { name: UNDATED, exact: true })
    await expect(undated).toBeFocused()
    await expect(
      undatedGroup.getByRole('group').getByRole('treeitem', { name: UNDATED }),
    ).toHaveCount(1)

    // Back to the at-risk milestone and open it with Enter.
    await page.keyboard.press('ArrowLeft')
    await expect(undatedGroup).toBeFocused()
    await page.keyboard.press('ArrowUp')
    await page.keyboard.press('ArrowUp')
    await expect(csv).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(csv).toHaveAttribute('aria-selected', 'true')
    await expectAtRiskDetails(preview)

    // The details follow the tree, so one Tab reaches the linked review.
    await page.keyboard.press('Tab')
    const review = details(preview, 'CSV export').getByRole('link', {
      name: 'Export security review',
    })
    await expect(review).toBeFocused()
    await expect(review).toHaveAttribute(
      'href',
      'https://tracker.example.com/work/export-security-review',
    )

    // The timeline marks the same milestone as the open one.
    const { timeline } = parts(preview)
    await expect(
      timeline.getByRole('button', { name: CSV_EXPORT, exact: true }),
    ).toHaveAttribute('aria-current', 'true')

    await expectNoAxeViolations(page)
  })

  test('opens the same details from the timeline and selects the tree row', async ({
    page,
    playgroundUrl,
  }) => {
    const { preview, tree, timeline } = await openExample(page, playgroundUrl)

    const csvButton = timeline.getByRole('button', {
      name: CSV_EXPORT,
      exact: true,
    })
    await csvButton.focus()
    await page.keyboard.press('Enter')
    await expect(csvButton).toBeFocused()
    await expect(csvButton).toHaveAttribute('aria-current', 'true')
    await expectAtRiskDetails(preview)
    await expect(
      tree.getByRole('treeitem', { name: CSV_EXPORT, exact: true }),
    ).toHaveAttribute('aria-selected', 'true')

    // An undated milestone collapsed away in the tree opens its branches.
    const reporting = tree.getByRole('treeitem', {
      name: 'Reporting, 3 milestones',
    })
    await reporting.focus()
    await page.keyboard.press('ArrowLeft')
    await expect(reporting).toHaveAttribute('aria-expanded', 'false')
    const undatedButton = timeline.getByRole('button', {
      name: UNDATED,
      exact: true,
    })
    await undatedButton.focus()
    await page.keyboard.press('Space')
    await expect(undatedButton).toBeFocused()
    await expect(reporting).toHaveAttribute('aria-expanded', 'true')
    await expect(
      tree.getByRole('treeitem', { name: UNDATED, exact: true }),
    ).toHaveAttribute('aria-selected', 'true')
    const panel = details(preview, 'Report sharing permissions')
    await expect(panel.getByRole('definition')).toHaveText([
      'No target date',
      'Needs a date · waiting on the permissions model decision.',
      'Permissions model decision',
    ])
  })

  test('labels target days, target windows and actual dates in text', async ({
    page,
    playgroundUrl,
  }) => {
    const { preview, timeline } = await openExample(page, playgroundUrl)

    // A single-day target is a marker; a window is a span with both dates.
    const csvRow = timeline.getByRole('button', { name: CSV_EXPORT })
    await expect(csvRow.locator('.roadmap-timeline__target')).toHaveCount(1)
    await expect(csvRow.locator('.roadmap-timeline__window')).toHaveCount(0)
    await expect(csvRow).toContainText('Target: June 12')

    const windowRow = timeline.getByRole('button', {
      name: 'Scheduled reports, On track, Target window: July 1 – July 31',
      exact: true,
    })
    const span = windowRow.locator('.roadmap-timeline__window')
    await expect(span).toHaveCount(1)
    await expect(windowRow).toContainText('Target window: July 1 – July 31')
    const track = await windowRow
      .locator('.roadmap-timeline__track')
      .boundingBox()
    const spanBox = await span.boundingBox()
    expect(track && spanBox).toBeTruthy()
    if (track && spanBox) {
      // July is 31 of the 92 days on the track.
      expect(spanBox.width / track.width).toBeCloseTo(31 / 92, 1)
    }

    // Completed milestones keep the target and add a labeled actual date.
    const lateDay = timeline.getByRole('button', {
      name: 'Invoice PDF redesign, Completed, Target: June 12, Actual: June 15',
      exact: true,
    })
    await expect(lateDay.locator('.roadmap-timeline__dates')).toHaveText(
      /Target: June 12\s*Actual: June 15/,
    )
    await expect(lateDay.locator('.roadmap-timeline__target')).toHaveCount(1)
    await expect(lateDay.locator('.roadmap-timeline__actual')).toHaveCount(1)

    const inWindow = timeline.getByRole('button', {
      name: 'Usage dashboard beta, Completed, Target window: July 1 – July 31, Actual: July 18',
      exact: true,
    })
    await expect(inWindow.locator('.roadmap-timeline__window')).toHaveCount(1)
    await expect(inWindow.locator('.roadmap-timeline__actual')).toHaveCount(1)

    await inWindow.focus()
    await page.keyboard.press('Enter')
    const panel = details(preview, 'Usage dashboard beta')
    await expect(panel.getByRole('term')).toHaveText([
      'Target window',
      'Actual',
      'Status',
    ])
    await expect(panel.getByRole('definition')).toHaveText([
      'July 1 – July 31',
      'July 18',
      'Completed · shipped inside the target window.',
    ])
  })
})

docsTest(
  'renders the roadmap milestones in the Tree guide with its source',
  async ({ page, docsUrl }) => {
    await page.goto(`${docsUrl}/components/tree.html#roadmap-milestones`)
    const example = page.locator(`[data-example-id="${EXAMPLE_ID}"]`)
    const { tree, timeline } = parts(example)
    await expect(tree).toBeVisible()

    // The docs preview is live: the timeline opens details after hydration.
    const csvButton = timeline.getByRole('button', {
      name: CSV_EXPORT,
      exact: true,
    })
    await expect(async () => {
      await csvButton.focus()
      await page.keyboard.press('Enter')
      await expect(csvButton).toHaveAttribute('aria-current', 'true', {
        timeout: 500,
      })
    }).toPass()
    await expect(csvButton).toBeFocused()
    await expectAtRiskDetails(example)
    await expect(
      tree.getByRole('treeitem', { name: CSV_EXPORT, exact: true }),
    ).toHaveAttribute('aria-selected', 'true')

    await openExampleSource(page, EXAMPLE_ID)
    await expect(exampleSourceBlock(page, EXAMPLE_ID)).toContainText(
      'GhostTreeItem',
    )
  },
)
