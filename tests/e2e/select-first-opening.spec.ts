import type { Page } from '@playwright/test'

import { docsTest } from '../support/docs'
import { expect, playgroundTest as test } from '../support/playground'

/*
 * A select whose options do not exist before it first opens (select spec,
 * "Labels and options before the first opening"). The fixture page is
 * apps/playground/select-overflow.html; without `lazy` it is the control.
 */

test.use({ viewport: { width: 1000, height: 700 } })

async function openPage(page: Page, playgroundUrl: string, query: string) {
  await page.goto(new URL(`/select-overflow.html?${query}`, playgroundUrl).href)
  const trigger = page.getByTestId('overflow-trigger')
  const content = page.getByTestId('overflow-content')
  await expect(trigger).toBeVisible()
  return {
    trigger,
    content,
    options: content.locator('[role="option"]'),
    option: (index: number) =>
      content.getByRole('option', {
        name: `Option ${String(index)}`,
        exact: true,
      }),
  }
}

test.describe('GhostSelect first opening with lazy options', () => {
  test('every key and a click open the list on the chosen option @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    for (const key of ['ArrowDown', 'ArrowUp', 'Enter', 'Space', 'click']) {
      await test.step(key, async () => {
        const { trigger, content, options, option } = await openPage(
          page,
          playgroundUrl,
          'lazy',
        )
        await expect(trigger).toHaveText('Option 40')
        await expect(options).toHaveCount(0)

        if (key === 'click') {
          await trigger.click()
        } else {
          await trigger.focus()
          await page.keyboard.press(key)
        }
        await expect(option(40)).toBeFocused()
        await expect(option(40)).toHaveAttribute('aria-selected', 'true')
        await expect(options).toHaveCount(50)
        await expect
          .poll(() =>
            option(40).evaluate((node) => {
              const list = node.closest('[data-part="content"]')
              const box = node.getBoundingClientRect()
              const room = list?.getBoundingClientRect()
              return (
                room !== undefined &&
                box.top > room.top - 1 &&
                box.bottom < room.bottom + 1
              )
            }),
          )
          .toBe(true)

        await page.keyboard.press('Escape')
        await expect(content).toBeHidden()
        await expect(trigger).toBeFocused()
        await expect(options).toHaveCount(50)
      })
    }
  })

  test('with nothing chosen, ArrowDown starts at the first option and ArrowUp at the last', async ({
    page,
    playgroundUrl,
  }) => {
    for (const [key, index] of [
      ['ArrowDown', 1],
      ['ArrowUp', 50],
    ] as const) {
      const { trigger, option } = await openPage(
        page,
        playgroundUrl,
        'lazy&selected=',
      )
      await trigger.focus()
      await page.keyboard.press(key)
      await expect(option(index)).toBeFocused()
    }
  })

  test('letters typed right after the first opening find the option', async ({
    page,
    playgroundUrl,
  }) => {
    // A lost first digit would stop at option 3.
    const { trigger, option } = await openPage(
      page,
      playgroundUrl,
      'lazy&count=1000&selected=1',
    )
    await trigger.focus()
    await page.keyboard.press('ArrowDown')
    await page.keyboard.type('33')
    await expect(option(33)).toBeFocused()
  })

  for (const [name, top] of [
    ['near the top', 60],
    ['near the bottom', 600],
  ] as const) {
    test(`the list has its final size and position at once, ${name}`, async ({
      page,
      playgroundUrl,
    }) => {
      /** The different boxes the list had in the frames that showed it. */
      const boxesWhileOpening = async (query: string) => {
        const { trigger, content, option } = await openPage(
          page,
          playgroundUrl,
          `${query}top=${String(top)}&width=200`,
        )
        // Layout values, so the enter transition does not count.
        await content.evaluate((node: HTMLElement) => {
          const boxes = new Set<string>()
          const record = () => {
            if (!node.hidden && node.style.visibility !== 'hidden') {
              boxes.add(
                [
                  node.dataset['placement'],
                  node.style.left,
                  node.style.top,
                  node.offsetWidth,
                  node.offsetHeight,
                ].join(' '),
              )
            }
            requestAnimationFrame(record)
          }
          record()
          Object.assign(window, { boxes })
        })
        await trigger.click()
        await expect(option(40)).toBeFocused()
        await content.evaluate((node) =>
          Promise.all(node.getAnimations().map(({ finished }) => finished)),
        )
        return page.evaluate(() => [
          ...(window as unknown as { boxes: Set<string> }).boxes,
        ])
      }

      const expected = await boxesWhileOpening('')
      expect(expected).toHaveLength(1)
      expect(await boxesWhileOpening('lazy&')).toEqual(expected)
    })
  }

  test('submits, resets and blocks an empty field before the first opening', async ({
    page,
    playgroundUrl,
  }) => {
    const { trigger, options } = await openPage(page, playgroundUrl, 'lazy')
    const saved = page.locator('output')
    const save = page.getByRole('button', { name: 'Save' })
    await save.click()
    await expect(saved).toHaveText('40')

    await page.getByRole('button', { name: 'Reset' }).click()
    await expect(trigger).toHaveText('Option 7')
    await save.click()
    await expect(saved).toHaveText('7')
    await expect(options).toHaveCount(0)

    const empty = await openPage(page, playgroundUrl, 'lazy&selected=')
    await save.click()
    await expect(empty.trigger).toBeFocused()
    await expect(empty.trigger).toHaveAttribute('aria-invalid', 'true')
    await expect(saved).toHaveText('')
    await expect(empty.options).toHaveCount(0)
  })
})

docsTest(
  'without JavaScript a lazy select shows its labels and has no options',
  async ({ browser, docsUrl }) => {
    // The page is exactly the server-rendered markup.
    const context = await browser.newContext({ javaScriptEnabled: false })
    try {
      const page = await context.newPage()
      await page.goto(`${docsUrl}/components/select.html`)
      const example = page.locator('[data-example-id="select/lazy-options"]')
      await expect(
        example.getByRole('combobox', { name: 'Repository' }),
      ).toHaveText('billing-worker')
      await expect(
        example.getByRole('combobox', { name: 'Also notify' }),
      ).toHaveText('billing-api, web-app')
      await expect(example.locator('[role="listbox"]')).toHaveCount(2)
      await expect(example.locator('[role="option"]')).toHaveCount(0)
    } finally {
      await context.close()
    }
  },
)
