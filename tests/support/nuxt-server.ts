import { spawn, type ChildProcess } from 'node:child_process'
import { existsSync } from 'node:fs'
import { createServer } from 'node:net'

import type { Page } from '@playwright/test'

/** Helpers for browser tests against the server output of a Nuxt build. */

async function freePort(): Promise<number> {
  return new Promise((resolvePort, reject) => {
    const probe = createServer()
    probe.once('error', reject)
    probe.listen(0, '127.0.0.1', () => {
      const address = probe.address()
      const port = typeof address === 'object' && address ? address.port : 0
      probe.close(() => {
        resolvePort(port)
      })
    })
  })
}

/**
 * Starts one built Nitro server owned by a single test. `base` is the
 * application's `app.baseURL`.
 */
export async function startNuxtServer(
  entry: string,
  base = '/',
): Promise<{ url: string; close: () => Promise<void> }> {
  if (!existsSync(entry)) throw new Error(`Missing ${entry}.`)
  const port = await freePort()
  const server: ChildProcess = spawn(process.execPath, [entry], {
    env: { ...process.env, HOST: '127.0.0.1', PORT: String(port) },
    stdio: 'ignore',
  })
  const url = `http://127.0.0.1:${String(port)}${base}`

  const deadline = Date.now() + 15_000
  for (;;) {
    try {
      const response = await fetch(url)
      if (response.ok) break
    } catch {
      // Not listening yet.
    }
    if (Date.now() > deadline || server.exitCode !== null) {
      server.kill()
      throw new Error(`${entry} did not start on ${url}`)
    }
    await new Promise((wait) => setTimeout(wait, 100))
  }

  return {
    url,
    close: () =>
      new Promise((done) => {
        if (server.exitCode !== null) {
          done()
          return
        }
        server.once('exit', () => {
          done()
        })
        server.kill()
      }),
  }
}

/** Console output that signals an SSR/client divergence or a runtime error. */
export function collectProblems(page: Page): string[] {
  const problems: string[] = []
  page.on('console', (message) => {
    const text = message.text()
    if (
      message.type() === 'error' ||
      /hydrat|mismatch/i.test(text) ||
      (message.type() === 'warning' && text.includes('[Vue warn]'))
    ) {
      problems.push(`${message.type()}: ${text}`)
    }
  })
  page.on('pageerror', (error) => {
    problems.push(`pageerror: ${error.message}`)
  })
  return problems
}

/** Resolves once Vue has hydrated `#__nuxt`, so later clicks hit live handlers. */
export async function waitForHydration(page: Page): Promise<void> {
  await page.waitForFunction(() => {
    const root = document.querySelector('#__nuxt')
    return Boolean(root && '__vue_app__' in root)
  })
}
