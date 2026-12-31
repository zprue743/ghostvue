import { expect } from '@playwright/test'

import { AxeBuilder, playgroundTest, waitForExamplePreview } from '../support'

playgroundTest(
  'file-upload/upload-queue cancels, fails and retries single files by keyboard',
  async ({ page, playgroundUrl }) => {
    await page.clock.install()
    const preview = await waitForExamplePreview(
      page,
      playgroundUrl,
      'file-upload/upload-queue',
    )
    const summary = preview.getByText(/files uploaded/)
    const item = (name: string) =>
      preview.getByRole('listitem').filter({ hasText: name })
    const button = (name: string) =>
      preview.getByRole('button', { name, exact: true })
    const setOnline = (online: boolean): Promise<void> =>
      page.evaluate((value) => {
        Object.defineProperty(navigator, 'onLine', {
          configurable: true,
          value,
        })
      }, online)
    const expectNoViolations = async (): Promise<void> => {
      const results = await new AxeBuilder({ page })
        .include('[data-testid="ghost-example-preview"]')
        .analyze()
      expect(results.violations).toEqual([])
    }
    await expect(summary).toHaveRole('status')
    await expect(summary).toHaveText(
      '1 of 3 files uploaded. Failed: report.pdf.',
    )

    const chooser = page.waitForEvent('filechooser')
    await button('Choose files').press('Enter')
    await (
      await chooser
    ).setFiles(
      ['a.txt', 'b.txt'].map((name) => ({
        name,
        mimeType: 'text/plain',
        buffer: Buffer.from(name),
      })),
    )
    await page.clock.runFor(800)
    const bar = item('a.txt').getByRole('progressbar', {
      name: 'Uploading a.txt',
    })
    await expect(bar).toHaveAttribute('aria-valuenow', '40')
    await expectNoViolations()

    // The other buttons stay where they are when the bar goes away.
    const before = await button('Cancel b.txt').boundingBox()
    await button('Cancel a.txt').press('Enter')
    await expect(button('Retry a.txt')).toBeFocused()
    await expect(bar).toHaveCount(0)
    expect((await button('Cancel b.txt').boundingBox())?.y).toBe(before?.y)

    await setOnline(false)
    await page.clock.runFor(1200)
    await expect(item('b.txt')).toContainText('Failed. Check your connection.')
    await expect(summary).toHaveText(
      '1 of 5 files uploaded. Failed: report.pdf, b.txt.',
    )
    await expect(button('Retry a.txt')).toBeFocused()
    await expectNoViolations()

    await setOnline(true)
    await button('Retry b.txt').press('Enter')
    await expect(button('Cancel b.txt')).toBeFocused()
    await page.clock.runFor(2000)
    await expect(item('b.txt')).toContainText('Uploaded')
    await expect(button('Remove b.txt')).toBeFocused()
    await expect(item('a.txt')).toContainText('Canceled')
    await expect(item('logo.svg')).toContainText('Uploaded')

    // Removal while it runs: the late answer changes nothing.
    await button('Retry a.txt').press('Enter')
    await page.clock.runFor(1000)
    await button('Remove a.txt').press('Enter')
    await expect(item('a.txt')).toHaveCount(0)
    await expect(button('Remove b.txt')).toBeFocused()
    await page.clock.runFor(2000)
    await expect(summary).toHaveText(
      '2 of 4 files uploaded. Failed: report.pdf.',
    )
  },
)

playgroundTest(
  'file-upload/upload-queue puts the buttons below the name when there is no room',
  async ({ page, playgroundUrl }) => {
    await page.setViewportSize({ width: 390, height: 800 })
    const preview = await waitForExamplePreview(
      page,
      playgroundUrl,
      'file-upload/upload-queue',
    )
    const name = preview.getByText('report.pdf', { exact: true })
    const remove = preview.getByRole('button', { name: 'Remove report.pdf' })
    const below = async () =>
      ((await remove.boundingBox())?.y ?? 0) >
      ((await name.boundingBox())?.y ?? 0) + 40
    expect(await below()).toBe(false)

    await page.addStyleTag({ content: 'html { font-size: 200% }' })
    await expect.poll(below).toBe(true)
    // One line of text, not one letter below the other.
    expect((await name.boundingBox())?.height).toBeLessThan(50)
    const card = await preview.getByRole('listitem').nth(1).boundingBox()
    const button = await remove.boundingBox()
    expect((button?.x ?? 0) + (button?.width ?? 0)).toBeLessThanOrEqual(
      (card?.x ?? 0) + (card?.width ?? 0),
    )
  },
)

playgroundTest(
  'file-upload/upload-queue tells its states apart by color, icon and words',
  async ({ page, playgroundUrl }) => {
    const preview = await waitForExamplePreview(
      page,
      playgroundUrl,
      'file-upload/upload-queue',
    )
    const look = (name: string) =>
      preview
        .getByRole('listitem')
        .filter({ hasText: name })
        .evaluate((item) => {
          const status = item.querySelector('[data-part="item-status"]')
          return {
            edge: getComputedStyle(item).borderTopColor,
            icon: status?.querySelector('svg')?.innerHTML,
            text: status && getComputedStyle(status).color,
            tone: item.getAttribute('data-tone'),
            words: status?.textContent.trim(),
          }
        })
    const rows = [
      await look('logo.svg'),
      await look('report.pdf'),
      await look('photo.png'),
    ]
    expect(rows.map(({ tone }) => tone)).toEqual(['success', 'danger', null])
    for (const key of ['edge', 'icon', 'text', 'words'] as const)
      expect(new Set(rows.map((row) => row[key])).size, key).toBe(3)
  },
)
