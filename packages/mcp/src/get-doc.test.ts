/** @vitest-environment node */

import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js'
import { type CallToolResult } from '@modelcontextprotocol/sdk/types.js'
import { afterEach, describe, expect, it } from 'vitest'

import { type GhostvueStamp } from './contract.js'
import { type ToolErrorEnvelope } from './errors.js'
import { createGetDocTool } from './get-doc.js'
import { createGhostvueServer } from './server.js'
import { type GhostvueTool } from './tool.js'

const stamp: GhostvueStamp = {
  version: '0.1.0',
  assetBundleId: `sha256:${'c'.repeat(64)}`,
  manifestSchemaId: 'https://ghostvue.dev/schemas/v1/manifest.schema.json',
}

const fixtureTool = createGetDocTool({
  assetsDirectory: new URL('../test/fixtures/assets/', import.meta.url),
})

const clients: Client[] = []
const directories: string[] = []
let logged: string[] = []

afterEach(async () => {
  logged = []
  await Promise.all(clients.splice(0).map((client) => client.close()))
  await Promise.all(
    directories
      .splice(0)
      .map((directory) => rm(directory, { recursive: true, force: true })),
  )
})

/** The tool over one page at `/guide/long`, next to one shipped example. */
async function toolWithPage(body: string): Promise<GhostvueTool> {
  const directory = await mkdtemp(join(tmpdir(), 'ghostvue-mcp-doc-'))
  directories.push(directory)
  await mkdir(join(directory, 'docs'))
  await mkdir(join(directory, 'examples/sources/tree'), { recursive: true })
  await writeFile(
    join(directory, 'docs/pages.json'),
    JSON.stringify({
      pages: [
        {
          section: 'Docs',
          title: 'Long guide',
          link: '/guide/long',
          description: 'A long page.',
          body,
        },
      ],
    }),
  )
  await writeFile(
    join(directory, 'examples/catalog.json'),
    JSON.stringify({
      examples: [
        {
          id: 'tree/basic',
          title: 'Basic',
          description: 'A tree.',
          layer: 'headless',
          sourcePath: 'examples/tree/basic.vue',
        },
      ],
    }),
  )
  await writeFile(
    join(directory, 'examples/sources/tree/basic.vue'),
    '<template>\n  <p>tree</p>\n</template>\n',
  )
  return createGetDocTool({ assetsDirectory: pathToFileURL(`${directory}/`) })
}

async function callTool(
  args?: Record<string, unknown>,
  tool: GhostvueTool = fixtureTool,
  callStamp: GhostvueStamp = stamp,
): Promise<CallToolResult> {
  const server = createGhostvueServer({
    stamp: callStamp,
    tools: [tool],
    log: (line) => logged.push(line),
  })
  const [clientTransport, serverTransport] =
    InMemoryTransport.createLinkedPair()
  const client = new Client({ name: 'test-client', version: '1.0.0' })
  clients.push(client)
  await server.connect(serverTransport)
  await client.connect(clientTransport)
  await client.listTools()
  return (await client.callTool({
    name: 'get_doc',
    arguments: args,
  })) as CallToolResult
}

interface Doc {
  link: string
  headings?: string[]
  content: string
  nextCursor?: string
}

function docOf(result: CallToolResult): Doc {
  expect(result.isError, JSON.stringify(result.content)).toBeUndefined()
  return result.structuredContent as unknown as Doc
}

function envelopeOf(result: CallToolResult): ToolErrorEnvelope {
  expect(result.isError).toBe(true)
  const [block] = result.content
  if (block?.type !== 'text') throw new Error('expected a text error block')
  return JSON.parse(block.text) as ToolErrorEnvelope
}

/** Every answer for a link, following the cursor to the end. */
async function readAll(link: string, tool: GhostvueTool): Promise<Doc[]> {
  const docs: Doc[] = []
  let cursor: string | undefined
  do {
    const result = await callTool(
      { link, ...(cursor === undefined ? {} : { cursor }) },
      tool,
    )
    expect(
      Buffer.byteLength(JSON.stringify(result.structuredContent)),
    ).toBeLessThanOrEqual(8192)
    const doc = docOf(result)
    docs.push(doc)
    cursor = doc.nextCursor
  } while (cursor !== undefined)
  return docs
}

const paragraph = 'Consumers own every visual detail through parts. '.repeat(8)
const longBody = [
  '# Long guide',
  'Read this first.',
  ...Array.from({ length: 60 }, (_, n) =>
    [`## Part ${String(n)}`, `${String(n)}: ${paragraph.trim()}`].join('\n\n'),
  ),
  '## Late API',
  '```ts\nexport const late = true\n```',
].join('\n\n')

describe('get_doc', () => {
  it('advertises one required link, a cursor, and no detail', () => {
    const { inputSchema, outputSchema, annotations } = fixtureTool.descriptor

    expect(Object.keys(inputSchema.properties ?? {})).toEqual([
      'link',
      'cursor',
      'expectedGhostvueVersion',
    ])
    expect(inputSchema.required).toEqual(['link'])
    expect(outputSchema?.required).toEqual(
      expect.arrayContaining(['link', 'title', 'section', 'content']),
    )
    expect(annotations).toMatchObject({ readOnlyHint: true })
  })

  it('returns a page with its headings', async () => {
    const result = await callTool({ link: '/components/button' })

    expect(result.structuredContent).toEqual({
      schemaVersion: '2.0.0',
      ghostvue: stamp,
      link: '/components/button',
      title: 'Button',
      section: 'Components',
      headings: ['## Usage {#usage}', '## Keyboard {#keyboard}'],
      content: expect.stringMatching(
        /^# Button\n\n[^]*matching the platform\.$/,
      ) as string,
    })
  })

  it('returns one section for a link with an anchor', async () => {
    const doc = docOf(await callTool({ link: '/components/button#keyboard' }))

    expect(doc).toEqual({
      schemaVersion: '2.0.0',
      ghostvue: stamp,
      link: '/components/button#keyboard',
      title: 'Button',
      section: 'Components',
      content:
        '## Keyboard\n\nSpace and Enter activate the button, matching the platform.',
    })
  })

  it.each([
    'components/button',
    '/components/button/',
    '/components/button.md',
    '/components/button.html',
    'https://ghostvue.dev/components/button',
  ])('reads %s as the page /components/button', async (link) => {
    expect(docOf(await callTool({ link })).link).toBe('/components/button')
    expect(docOf(await callTool({ link: `${link}#usage` })).link).toBe(
      '/components/button#usage',
    )
  })

  it('does not read a link to another host as a page', async () => {
    const link = 'https://ghostvue.devcomponents/button'
    expect((await callTool({ link })).isError).toBe(true)
  })

  it('reaches a heading past 12,000 characters directly and by cursor', async () => {
    expect(longBody.indexOf('## Late API')).toBeGreaterThan(12_000)
    const tool = await toolWithPage(longBody)

    expect(
      docOf(await callTool({ link: '/guide/long#late-api' }, tool)).content,
    ).toBe('## Late API\n\n```ts\nexport const late = true\n```')

    const [first, ...rest] = await readAll('/guide/long', tool)
    expect(first?.headings).toContain('## Late API {#late-api}')
    expect(rest.length).toBeGreaterThan(1)
    for (const doc of rest) expect(doc).not.toHaveProperty('headings')
    expect([first, ...rest].map((doc) => doc?.content).join('\n\n')).toBe(
      longBody,
    )
  })

  it('lists what a long section holds', async () => {
    const tool = await toolWithPage(
      longBody.replace('## Late', '# Late').replaceAll('## Part', '### Part'),
    )
    const [first] = await readAll('/guide/long#long-guide', tool)

    expect(first?.headings?.[0]).toBe('### Part 0 {#part-0}')
  })

  it('names a shipped example instead of repeating its source', async () => {
    const tool = await toolWithPage(
      '# Long guide\n\n```vue\n<template>\n  <p>tree</p>\n</template>\n```',
    )

    expect(docOf(await callTool({ link: '/guide/long' }, tool)).content).toBe(
      '# Long guide\n\nExample `tree/basic`: call `get_examples` with this id for its source.',
    )
  })

  it('rejects a cursor of another link or bundle', async () => {
    const tool = await toolWithPage(longBody)
    const { nextCursor } = docOf(await callTool({ link: '/guide/long' }, tool))
    const results = [
      await callTool(
        { link: '/guide/long#long-guide', cursor: nextCursor },
        tool,
      ),
      await callTool({ link: '/guide/long', cursor: nextCursor }, tool, {
        ...stamp,
        assetBundleId: `sha256:${'d'.repeat(64)}`,
      }),
      await callTool({ link: '/guide/long', cursor: 'nope' }, tool),
    ]

    for (const result of results) {
      expect(envelopeOf(result)).toMatchObject({
        code: 'INVALID_INPUT',
        message: expect.stringMatching(
          /^Invalid arguments: cursor: /,
        ) as string,
      })
    }
  })

  it('suggests pages for an unknown link', async () => {
    expect(
      envelopeOf(await callTool({ link: '/component/buton' })),
    ).toMatchObject({
      code: 'NOT_FOUND',
      message: 'No docs page /component/buton.',
      data: { tool: 'get_doc', suggestions: ['/components/button'] },
    })
    expect(
      envelopeOf(await callTool({ link: '/zzz/unrelated' })).data,
    ).not.toHaveProperty('suggestions')
  })

  it('suggests sections for an unknown anchor', async () => {
    expect(
      envelopeOf(await callTool({ link: '/components/button#keybord' })),
    ).toMatchObject({
      code: 'NOT_FOUND',
      message: 'No section #keybord on /components/button.',
      data: { suggestions: ['/components/button#keyboard'] },
    })
  })

  it.each([
    [{}, /link:/],
    [{ link: '' }, /link:/],
    [{ link: '/components/button', cursor: '' }, /cursor:/],
    [{ link: '/components/button', detail: 'full' }, /Unrecognized key/],
  ])('rejects %j as INVALID_INPUT', async (args, message) => {
    const envelope = envelopeOf(await callTool(args))

    expect(envelope.code).toBe('INVALID_INPUT')
    expect(envelope.message).toMatch(message)
  })

  it('checks the version before reading, and hides a missing corpus', async () => {
    const tool = createGetDocTool({
      assetsDirectory: new URL('./does-not-exist/', import.meta.url),
    })
    const link = '/components/button'

    expect(
      envelopeOf(
        await callTool({ link, expectedGhostvueVersion: '9.9.9' }, tool),
      ).code,
    ).toBe('VERSION_MISMATCH')
    expect(logged).toEqual([])
    const envelope = envelopeOf(await callTool({ link }, tool))
    expect(envelope.code).toBe('INTERNAL')
    expect(envelope.message).not.toMatch(/does-not-exist/)
  })
})
