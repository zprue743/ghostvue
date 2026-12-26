import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

import { expect, type Locator, type Page } from '@playwright/test'

import { AxeBuilder, playgroundTest, waitForExamplePreview } from '../support'

/** Names of the files that the example would submit inside a form. */
function submittedNames(preview: Locator): Promise<string[]> {
  return preview.evaluate((element) => {
    const form = document.createElement('form')
    element.before(form)
    form.append(element)
    return [...new FormData(form).values()]
      .filter((value): value is File => value instanceof File)
      .map((value) => value.name)
      .filter(Boolean)
  })
}

async function expectNoViolations(page: Page): Promise<void> {
  const results = await new AxeBuilder({ page })
    .include('[data-testid="ghost-example-preview"]')
    .analyze()
  expect(results.violations).toEqual([])
}

playgroundTest.describe('GhostFileUpload other sources', () => {
  playgroundTest(
    'file-upload/paste adds a pasted picture and leaves text to the field',
    async ({ page, context, playgroundUrl, browserName }) => {
      playgroundTest.skip(
        browserName !== 'chromium',
        'Needs clipboard permissions.',
      )
      await context.grantPermissions(['clipboard-read', 'clipboard-write'])
      const preview = await waitForExamplePreview(
        page,
        playgroundUrl,
        'file-upload/paste',
      )
      const reply = preview.getByRole('textbox', { name: 'Reply' })
      const pictures = preview.getByRole('listitem')
      const copy = (kinds: ('picture' | 'text')[]): Promise<void> =>
        page.evaluate(async (wanted) => {
          const data: Record<string, Blob> = {}
          if (wanted.includes('text')) {
            data['text/plain'] = new Blob(['Total 42'], { type: 'text/plain' })
          }
          if (wanted.includes('picture')) {
            const canvas = document.createElement('canvas')
            canvas.width = canvas.height = 4
            data['image/png'] = await new Promise<Blob>((resolve, reject) => {
              canvas.toBlob((blob) => {
                if (blob) resolve(blob)
                else reject(new Error('No picture'))
              })
            })
          }
          await navigator.clipboard.write([new ClipboardItem(data)])
        }, kinds)
      await expect(
        preview.getByRole('button', { name: 'Add screenshots' }),
      ).toHaveAccessibleDescription(/paste a picture/)

      await reply.focus()
      await copy(['text'])
      await page.keyboard.press('ControlOrMeta+v')
      await expect(reply).toHaveValue('Total 42')

      // What a spreadsheet copies.
      await copy(['text', 'picture'])
      await page.keyboard.press('ControlOrMeta+v')
      await expect(reply).toHaveValue('Total 42Total 42')
      await expect(pictures).toHaveCount(0)

      await copy(['picture'])
      await page.keyboard.press('ControlOrMeta+v')
      await expect(pictures).toHaveCount(1)
      await expect(reply).toHaveValue('Total 42Total 42')
      await expect(reply).toBeFocused()
      await expect(preview.getByRole('status')).toHaveText('1 file added.')
      await expectNoViolations(page)
    },
  )

  playgroundTest(
    'file-upload/folder adds the files of all subfolders once',
    async ({ page, playgroundUrl }, testInfo) => {
      const folder = testInfo.outputPath('site')
      await mkdir(join(folder, 'images'), { recursive: true })
      await writeFile(join(folder, 'index.txt'), 'Home')
      await writeFile(join(folder, 'images', 'logo.txt'), 'Logo')
      const preview = await waitForExamplePreview(
        page,
        playgroundUrl,
        'file-upload/folder',
      )
      const button = preview.getByRole('button', { name: 'Choose a folder' })
      const choose = async (): Promise<void> => {
        const chooser = page.waitForEvent('filechooser')
        await button.press('Enter')
        await (await chooser).setFiles(folder)
      }

      await choose()
      await expect(preview.getByRole('listitem')).toHaveCount(2)
      await expect(preview.getByText('site/index.txt')).toBeVisible()
      await expect(preview.getByText('site/images/logo.txt')).toBeVisible()
      await expect(preview.getByRole('status')).toHaveText('2 files added.')
      expect((await submittedNames(preview)).sort()).toEqual([
        'index.txt',
        'logo.txt',
      ])

      // The input was emptied, so the same folder can be chosen again.
      await choose()
      await expect(preview.getByRole('listitem')).toHaveCount(4)
      await expectNoViolations(page)
    },
  )

  playgroundTest(
    'file-upload/camera checks a photo like any other file',
    async ({ page, playgroundUrl }) => {
      const preview = await waitForExamplePreview(
        page,
        playgroundUrl,
        'file-upload/camera',
      )
      const chooser = page.waitForEvent('filechooser')
      await preview.getByRole('button', { name: 'Take a photo' }).press('Enter')
      const input = (await chooser).element()
      expect(await input.getAttribute('capture')).toBe('environment')
      await input.setInputFiles({
        name: 'photo.png',
        mimeType: 'image/png',
        buffer: Buffer.from('photo'),
      })
      await expect(preview.getByRole('listitem')).toHaveText([/photo\.png/])
      expect(await submittedNames(preview)).toEqual(['photo.png'])

      await input.setInputFiles({
        name: 'notes.txt',
        mimeType: 'text/plain',
        buffer: Buffer.from('notes'),
      })
      await expect(preview.getByRole('status')).toContainText(
        'notes.txt was not added',
      )
      await expect(preview.getByRole('listitem')).toHaveCount(1)
    },
  )

  playgroundTest(
    'file-upload/preview shows pictures, an icon for others, and frees each URL',
    async ({ page, playgroundUrl }) => {
      await page.addInitScript(() => {
        const log: string[] = []
        const create = URL.createObjectURL.bind(URL)
        const revoke = URL.revokeObjectURL.bind(URL)
        URL.createObjectURL = (source) => {
          const url = create(source)
          log.push(`create ${url}`)
          return url
        }
        URL.revokeObjectURL = (url) => {
          log.push(`revoke ${url}`)
          revoke(url)
        }
        Object.assign(window, { previewUrls: log })
      })
      const urls = async (kind: string): Promise<string[]> => {
        const log = await page.evaluate(
          () => (window as unknown as { previewUrls: string[] }).previewUrls,
        )
        return log
          .filter((entry) => entry.startsWith(kind))
          .map((entry) => entry.slice(kind.length + 1))
          .sort()
      }
      const preview = await waitForExamplePreview(
        page,
        playgroundUrl,
        'file-upload/preview',
      )
      const items = preview.getByRole('listitem')
      const picture = items.filter({ hasText: 'logo.svg' }).locator('img')
      await expect(picture).toBeVisible()
      expect(
        await picture.evaluate((image: HTMLImageElement) => image.naturalWidth),
      ).toBeGreaterThan(0)
      await expect(
        items.filter({ hasText: 'notes.txt' }).locator('svg'),
      ).toBeVisible()

      const chooser = page.waitForEvent('filechooser')
      await preview.getByRole('button', { name: 'Choose files' }).click()
      await (
        await chooser
      ).setFiles({
        name: 'broken.png',
        mimeType: 'image/png',
        buffer: Buffer.from('not a picture'),
      })
      const broken = items.filter({ hasText: 'broken.png' })
      await expect(broken.locator('svg')).toBeVisible()
      await expect(broken.locator('img')).toHaveCount(0)
      await expectNoViolations(page)

      for (const name of ['broken.png', 'logo.svg', 'notes.txt']) {
        await preview.getByRole('button', { name: `Remove ${name}` }).click()
      }
      await expect(items).toHaveCount(0)
      const created = await urls('create')
      expect(created).toHaveLength(2)
      expect(await urls('revoke')).toEqual(created)
    },
  )
})
