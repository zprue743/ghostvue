import { expect, test, type Locator, type Page } from '@playwright/test'

import { openExampleSource } from './docs-example-source'
import { startStaticServer } from './static-server'
import { AxeBuilder } from '../support/axe'
import {
  copiedExample,
  serveCopiedApps,
  type CopiedFiles,
} from '../support/copied-app'

/*
 * "Open in StackBlitz" sends a whole project to another site. These tests take
 * the project from the request instead of the site, build it in an empty folder
 * and compare the running app with the example on the docs page. StackBlitz
 * itself is never contacted.
 */

interface SandboxCase {
  id: string
  /** One case shows that a browser fills the form and opens the tab. */
  tag?: '@cross-browser'
  page: string
  /** Sets the playground, by its visible labels, when the example has one. */
  configure?: (controls: Locator) => Promise<void>
  /** Uses the example from the keyboard; `page` holds what opens in `<body>`. */
  use: (page: Page, example: Locator) => Promise<void>
}

const cases: readonly SandboxCase[] = [
  {
    id: 'input/search',
    page: 'input',
    configure: async (controls) => {
      await controls.getByLabel('Size', { exact: true }).selectOption('lg')
      await controls.getByLabel('Invalid', { exact: true }).check()
    },
    use: async (page, example) => {
      const field = example.getByRole('searchbox', { name: 'Search reports' })
      await field.focus()
      await page.keyboard.type('churn')
      await expect(field).toHaveAttribute('aria-invalid', 'true')
      await expect(example.getByRole('status')).toHaveText('1 of 4 reports')
    },
  },
  {
    id: 'select/themed',
    tag: '@cross-browser',
    page: 'select',
    use: async (page, example) => {
      const trigger = example.getByRole('combobox', { name: 'Sort by' })
      await trigger.focus()
      await page.keyboard.press('Enter')
      const list = page.getByRole('listbox')
      await expect(list).toBeVisible()
      await page.keyboard.press('ArrowDown')
      await page.keyboard.press('Enter')
      await expect(list).toBeHidden()
      await expect(trigger).toHaveText('Name')
      await expect(trigger).toBeFocused()
      // The closed list returns from `<body>` to its place in the example.
      await expect(example.locator('[data-part="content"]')).toHaveCount(2)
    },
  },
  {
    id: 'data-table/themed-invoices',
    page: 'data-table',
    configure: async (controls) => {
      await controls.getByLabel('Density').selectOption('md')
      await controls.getByLabel('Variant').selectOption('plain')
    },
    use: async (page, example) => {
      await example.getByRole('searchbox').focus()
      await page.keyboard.type('zzz')
      await expect(example.getByText('No matching invoices')).toBeVisible()
      await page.keyboard.press('ControlOrMeta+A')
      await page.keyboard.press('Delete')
      await expect(example.getByText('No matching invoices')).toBeHidden()
    },
  },
]

/** The example as its elements, attributes and text, without generated ids. */
function rendered(example: Locator): Promise<string[]> {
  return example.evaluate((root) =>
    [...root.querySelectorAll('*')].map((element) => {
      const attributes = [...element.attributes]
        .filter(({ name }) => /^(?:data-(?!v-)|class$|role$)/u.test(name))
        .map(({ name, value }) => `${name}=${value}`)
        .sort()
      const text = element.children.length === 0 ? element.textContent : ''
      return [element.localName, ...attributes, text.trim()].join(' ')
    }),
  )
}

/** Opens the sandbox with the keyboard and returns the project it was sent. */
async function openSandbox(page: Page, frame: Locator): Promise<CopiedFiles> {
  const open = frame.getByRole('button', { name: /^Open in StackBlitz: / })
  await expect(open).toHaveAccessibleDescription(
    'Runs on stackblitz.com, in a new tab.',
  )
  const sandbox = page.context().waitForEvent('page')
  const request = page
    .context()
    .waitForEvent(
      'request',
      (sent) => new URL(sent.url()).hostname === 'stackblitz.com',
    )
  // One Tab after the setup, so the reader meets the two ways to run it together.
  await frame.getByText('Run it in your app', { exact: true }).focus()
  await page.keyboard.press('Tab')
  await expect(open).toBeFocused()
  await page.keyboard.press('Enter')

  const sent = await request
  expect(sent.method()).toBe('POST')
  const project = new URLSearchParams(sent.postData() ?? '')
  expect(project.get('project[template]')).toBe('node')
  const files = Object.fromEntries(
    [...project].flatMap(([name, value]) => {
      const path = /^project\[files\]\[(.+)\]$/u.exec(name)?.[1]
      return path ? [[path, value]] : []
    }),
  )
  expect(files).toHaveProperty([
    new URL(sent.url()).searchParams.get('file') ?? 'no file',
  ])
  await (await sandbox).close()
  return files
}

test.describe('an example opened in StackBlitz', () => {
  for (const { id, tag, page: name, configure, use } of cases) {
    test(
      `${id} runs there as it does on the page`,
      { tag: tag ?? [] },
      async ({ context, page }) => {
        test.setTimeout(60_000)
        await context.route('https://stackblitz.com/**', (route) =>
          route.fulfill({ contentType: 'text/html', body: 'sandbox' }),
        )
        await page.emulateMedia({ reducedMotion: 'reduce' })
        const docs = await startStaticServer('apps/docs/.vitepress/dist')
        try {
          await page.goto(`${docs.url}/components/${name}.html`)
          const frame = page.locator(`[data-example-id="${id}"]`)
          const preview = frame.getByTestId('ghost-example-preview')
          await openExampleSource(page, id)
          const original = await copiedExample(id)
          const before = await rendered(
            preview.locator('.ghost-example__stage'),
          )
          await configure?.(frame.getByTestId('ghost-playground'))
          const configured = await rendered(
            preview.locator('.ghost-example__stage'),
          )
          if (configure) expect(configured).not.toEqual(before)

          const files = await openSandbox(page, frame)
          const file = `${id.split('/')[1] ?? ''}.vue`
          // Browsers send line breaks in forms as CRLF.
          expect(files[`src/${file}`]?.replaceAll('\r\n', '\n')).toBe(
            original[file],
          )
          await use(page, preview)
          const used = await rendered(preview.locator('.ghost-example__stage'))

          const apps = await serveCopiedApps({ sandbox: files })
          try {
            const problems: string[] = []
            page.on('pageerror', (error) => problems.push(error.message))
            page.on('console', (message) => {
              if (['error', 'warning'].includes(message.type())) {
                problems.push(message.text())
              }
            })
            await page.goto(apps.urlOf('sandbox'))
            const app = page.locator('#app')
            expect(await rendered(app)).toEqual(configured)
            // The sandbox shows one component, not a document with a heading.
            const { violations } = await new AxeBuilder({ page })
              .disableRules('page-has-heading-one')
              .analyze()
            expect(violations).toEqual([])
            await use(page, app)
            expect(await rendered(app)).toEqual(used)
            expect(problems).toEqual([])
          } finally {
            await apps.close()
          }
        } finally {
          await docs.close()
        }
      },
    )
  }
})
