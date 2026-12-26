/** @vitest-environment node */

import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { PassThrough } from 'node:stream'
import { pathToFileURL } from 'node:url'

import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { runCli } from '../../packages/mcp/src/cli'
import { createGetDocTool } from '../../packages/mcp/src/get-doc'
import {
  type GhostCode,
  ghostCodeDocsUrl,
  ghostCodes,
  retiredGhostCodes,
} from '../../packages/vue/src/dev-codes'
import { renderGhostCodeDocs } from '../../packages/vue/src/dev-codes-docs'

/*
 * A console warning ends with its link. An agent or a script passes that link
 * to `get_doc` and gets this one warning, not the whole page.
 */

/** Several times smaller than the page, and enough for the longest entry. */
const ENTRY_BYTES = 2048

let assets: string
let tools: ReturnType<typeof createGetDocTool>[]

beforeAll(async () => {
  assets = await mkdtemp(join(tmpdir(), 'ghostvue-warning-lookups-'))
  await mkdir(join(assets, 'docs'))
  await mkdir(join(assets, 'examples'))
  await writeFile(
    join(assets, 'docs/pages.json'),
    JSON.stringify({
      pages: [
        {
          section: 'Docs',
          title: 'Dev warnings',
          link: '/warnings',
          description: 'Development warnings.',
          body: renderGhostCodeDocs(),
        },
      ],
    }),
  )
  await writeFile(
    join(assets, 'examples/catalog.json'),
    JSON.stringify({ examples: [] }),
  )
  tools = [createGetDocTool({ assetsDirectory: pathToFileURL(`${assets}/`) })]
})

afterAll(async () => {
  await rm(assets, { recursive: true, force: true })
})

async function lookUp(link: string) {
  const stdout = new PassThrough({ encoding: 'utf8' })
  const stderr = new PassThrough({ encoding: 'utf8' })
  const code = await runCli({
    args: ['get-doc', link],
    stdin: new PassThrough(),
    stdout,
    stderr,
    tools,
    sources: {
      assetsDirectory: new URL(
        '../../packages/mcp/test/fixtures/assets/',
        import.meta.url,
      ),
      packageJson: new URL('../../packages/mcp/package.json', import.meta.url),
    },
  })
  const text = String((code === 0 ? stdout : stderr).read())
  return {
    code,
    bytes: Buffer.byteLength(text),
    answer: JSON.parse(text) as { content?: string; nextCursor?: string },
  }
}

describe('looking up a development warning', () => {
  it('answers the link of every active code with its own entry', async () => {
    for (const code of Object.keys(ghostCodes) as GhostCode[]) {
      const { answer, bytes, code: exit } = await lookUp(ghostCodeDocsUrl(code))
      const { title, message, relatedDocs } = ghostCodes[code]
      const content = answer.content ?? ''

      expect(exit, code).toBe(0)
      expect(content.match(/^#+ .*$/gm), code).toEqual([`## ${code}`])
      expect(content).toContain(title)
      expect(content).toContain(message)
      expect(content).toContain(`(${relatedDocs})`)
      expect(answer.nextCursor, code).toBeUndefined()
      expect(bytes, code).toBeLessThan(ENTRY_BYTES)
    }
  })

  it('says what a retired code meant', async () => {
    for (const [code, { reason }] of Object.entries(retiredGhostCodes)) {
      const { answer, bytes } = await lookUp(
        ghostCodeDocsUrl(code as GhostCode),
      )
      expect(answer.content).toBe(`### ${code}\n\n${reason}`)
      expect(bytes).toBeLessThan(ENTRY_BYTES)
    }
  })

  it('answers an unknown code with a short error and close codes', async () => {
    const { answer, bytes, code } = await lookUp('/warnings#ghost999')
    expect(code).toBe(1)
    expect(answer).toMatchObject({
      code: 'NOT_FOUND',
      message: 'No section #ghost999 on /warnings.',
    })
    expect(bytes).toBeLessThan(ENTRY_BYTES)
  })
})
