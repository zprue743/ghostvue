/** @vitest-environment node */

import { readFile } from 'node:fs/promises'
import { join } from 'node:path'

import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { commandName, parseCommandArgs } from '../../packages/mcp/src/commands'
import {
  AI_AGENTS_GUIDE_PATH,
  extractFences,
} from '../../scripts/lib/ai-agents-guide.js'
import { CONSUMER_SKILL_PATH } from '../../scripts/lib/consumer-skill.js'
import { loadExampleCatalog } from '../../scripts/lib/mcp-asset-sources.js'
import { MCP_VERSION_PIN_PATHS } from '../../scripts/sync-mcp-version-pins.mjs'
import {
  createRepositoryMcpBundle,
  type RepositoryMcpBundle,
} from '../support/mcp-bundle'

/*
 * The agent guides teach a lookup order: find a component, read its contract,
 * then fetch one example by id. This runs the calls the pages print over the
 * repository's own bundle, so a renamed example, a call that stops working, or
 * advice that loads every example of a component again fails here.
 */

const repositoryRoot = process.cwd()
/** Every page that prints lookups. The skill installs nothing, so has no pins. */
const lookupPages = [...MCP_VERSION_PIN_PATHS, CONSUMER_SKILL_PATH]
const { version } = JSON.parse(
  await readFile(join(repositoryRoot, 'packages/mcp/package.json'), 'utf8'),
) as { version: string }
const stamp = {
  version,
  assetBundleId: `sha256:${'0'.repeat(64)}`,
  manifestSchemaId: 'https://ghostvue.dev/schemas/v1/manifest.schema.json',
}

interface DocumentedCall {
  /** Page and call as printed, for failure messages. */
  readonly label: string
  readonly name: string
  readonly args: Record<string, unknown>
}

interface ExamplesPage {
  readonly examples: { readonly id: string; readonly source?: string }[]
}

let bundle: RepositoryMcpBundle

beforeAll(async () => {
  bundle = await createRepositoryMcpBundle(repositoryRoot)
})

afterAll(async () => {
  await bundle.dispose()
})

/** `{ "name": …, "arguments": … }` tool calls printed as JSON. */
function jsonCalls(path: string, markdown: string): DocumentedCall[] {
  // The numbered steps indent their fences, which extractFences leaves out.
  return extractFences(markdown.replace(/^ {3}/gm, ''))
    .filter((fence) => fence.lang === 'json')
    .map((fence) => JSON.parse(fence.body) as Record<string, unknown>)
    .filter((body) => 'name' in body && 'arguments' in body)
    .map((body) => ({
      label: `${path}: ${JSON.stringify(body)}`,
      name: String(body['name']),
      args: body['arguments'] as Record<string, unknown>,
    }))
}

/** `ghostvue-mcp <tool> …` commands, read by the package's own parser. */
function commandCalls(path: string, markdown: string): DocumentedCall[] {
  const calls: DocumentedCall[] = []
  for (const fence of extractFences(markdown)) {
    if (fence.lang !== 'bash') continue
    for (const line of fence.body.split('\n')) {
      const command = /\bghostvue-mcp ([a-z]+-[a-z]+)(.*)$/.exec(line)
      const tool = bundle.tools.find(
        (entry) => commandName(entry) === command?.[1],
      )
      if (!command || !tool) continue
      const words = [...(command[2] ?? '').matchAll(/"([^"]*)"|(\S+)/g)]
      const parsed = parseCommandArgs(
        tool,
        words.map((word) => word[1] ?? word[2] ?? ''),
      )
      if (parsed === 'help') continue
      calls.push({
        label: `${path}: ${line.trim()}`,
        name: tool.name,
        args: parsed.args,
      })
    }
  }
  return calls
}

async function call(name: string, args: Record<string, unknown>) {
  const tool = bundle.tools.find((entry) => entry.name === name)
  if (!tool) throw new Error(`${name} is not one of the lookup tools`)
  const result = await tool.call(args, { stamp }, () => undefined)
  expect(result.isError, JSON.stringify(result.content)).toBeUndefined()
  return result.structuredContent
}

async function documentedCalls(): Promise<DocumentedCall[]> {
  const pages = await Promise.all(
    lookupPages.map(async (path) => {
      const markdown = await readFile(join(repositoryRoot, path), 'utf8')
      return [...jsonCalls(path, markdown), ...commandCalls(path, markdown)]
    }),
  )
  return pages.flat()
}

describe('documented MCP lookups', () => {
  it('fetches one example by id, or lists examples without source', async () => {
    const calls = (await documentedCalls()).filter(
      (entry) => entry.name === 'get_examples',
    )
    for (const path of lookupPages) {
      expect(
        calls.filter((entry) => entry.label.startsWith(path)).length,
        `${path} shows get_examples`,
      ).toBeGreaterThan(0)
    }

    for (const { label, name, args } of calls) {
      const { examples } = (await call(name, args)) as unknown as ExamplesPage
      expect(examples.length, label).toBeGreaterThan(0)
      const withSource = examples.filter((entry) => entry.source !== undefined)
      if ('id' in args) {
        expect(examples, label).toHaveLength(1)
        expect(withSource, label).toHaveLength(1)
      } else {
        expect(
          withSource,
          `${label} loads the source of every example`,
        ).toEqual([])
      }
    }
  })

  it('answers every other lookup the pages print', async () => {
    const calls = (await documentedCalls()).filter(
      (entry) => entry.name !== 'get_examples',
    )
    expect(calls.length).toBeGreaterThan(0)
    for (const { name, args } of calls) await call(name, args)
  })

  it('walks the discovery sequence from a search to one listed example', async () => {
    const guide = await readFile(
      join(repositoryRoot, AI_AGENTS_GUIDE_PATH),
      'utf8',
    )
    const [search, contract, example, metadata, ...rest] = jsonCalls(
      AI_AGENTS_GUIDE_PATH,
      guide,
    )
    expect(rest).toEqual([])
    if (!search || !contract || !example || !metadata) {
      throw new Error('The guide no longer prints the four sequence calls')
    }

    const { items } = (await call(search.name, search.args)) as unknown as {
      items: { name: string; packages: Record<string, string> }[]
    }
    const [best] = items
    expect(best?.name, 'the search puts the component of step 2 first').toBe(
      contract.args['name'],
    )
    expect(best?.packages).toHaveProperty([String(contract.args['package'])])

    const { families } = (await call(
      contract.name,
      contract.args,
    )) as unknown as { families: { components: { examples?: string[] }[] }[] }
    expect(families[0]?.components[0]?.examples).toContain(example.args['id'])

    const listed = (await call(
      metadata.name,
      metadata.args,
    )) as unknown as ExamplesPage
    expect(listed.examples.map((entry) => entry.id)).toContain(
      example.args['id'],
    )
  })

  it('names only shipped example ids in prose', async () => {
    const guide = await readFile(
      join(repositoryRoot, AI_AGENTS_GUIDE_PATH),
      'utf8',
    )
    const ids = new Set<string>(
      (await loadExampleCatalog(repositoryRoot)).map((entry) => entry.id),
    )
    const mentioned = [...guide.matchAll(/`(collapsible\/[a-z-]+)`/g)].map(
      (match) => match[1] ?? '',
    )
    expect(mentioned.length).toBeGreaterThan(0)
    expect(mentioned.filter((id) => !ids.has(id))).toEqual([])
  })

  it('pins every install command, so no page installs another release', async () => {
    for (const path of MCP_VERSION_PIN_PATHS) {
      const markdown = await readFile(join(repositoryRoot, path), 'utf8')
      const unpinned = markdown.match(
        /\b(?:pnpm add|npm install|npx)\b[^\n`]*@ghostvue\/mcp(?!@)[^\n`]*/g,
      )
      expect(unpinned, path).toBeNull()
    }
  })
})
