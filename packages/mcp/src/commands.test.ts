/** @vitest-environment node */

import { PassThrough, Writable } from 'node:stream'

import { describe, expect, it } from 'vitest'
import * as z from 'zod'

import { builtInTools, runCli } from './cli.js'
import { commandName, parseCommandArgs, writeOutput } from './commands.js'
import { loadGhostvueStamp } from './identity.js'
import { createGetTokensTool } from './get-tokens.js'
import { defineTool, type GhostvueTool } from './tool.js'

const sources = {
  assetsDirectory: new URL('../test/fixtures/assets/', import.meta.url),
  packageJson: new URL('../package.json', import.meta.url),
}

function collect(stream: PassThrough): () => string {
  let text = ''
  stream.setEncoding('utf8')
  stream.on('data', (chunk: string) => (text += chunk))
  return () => text
}

/** stdin stays open and silent, as in a terminal. */
async function run(
  args: readonly string[],
  tools: readonly GhostvueTool[] = builtInTools,
  runSources = sources,
) {
  const stdout = new PassThrough()
  const stderr = new PassThrough()
  const output = collect(stdout)
  const diagnostics = collect(stderr)
  const code = await runCli({
    args,
    stdin: new PassThrough(),
    stdout,
    stderr,
    tools,
    sources: runSources,
  })
  return { code, stdout: output(), stderr: diagnostics() }
}

function builtIn(name: string): GhostvueTool {
  const tool = builtInTools.find((candidate) => candidate.name === name)
  if (tool === undefined) throw new Error(`${name} is not registered`)
  return tool
}

// The committed catalog that `tokens.json` is built from, so the comparison
// runs a real tool over real data without a build.
const tokensTool = createGetTokensTool({
  assetsDirectory: new URL('../../themes/src/generated/', import.meta.url),
})

describe('one-shot commands', () => {
  it.each([
    [['--name', 'action.primary.bg'], { name: 'action.primary.bg' }],
    [
      ['--prefix', 'action', '--include-values', 'false', '--limit=3'],
      { prefix: 'action', includeValues: false, limit: 3 },
    ],
    [[], {}],
  ])('prints what the tool returns for %j', async (args, toolArgs) => {
    const stamp = await loadGhostvueStamp(sources)
    const expected = await tokensTool.call(toolArgs, { stamp }, () => undefined)

    const result = await run(['get-tokens', ...args], [tokensTool])

    expect(result).toMatchObject({ code: 0, stderr: '' })
    expect(expected.structuredContent).toBeDefined()
    expect(JSON.parse(result.stdout)).toEqual(expected.structuredContent)
  })

  it('prints one line, and the same value indented with --pretty', async () => {
    const line = await run(['get-tokens', '--prefix', 'text'], [tokensTool])
    const pretty = await run(
      ['get-tokens', '--pretty', '--prefix', 'text'],
      [tokensTool],
    )

    expect(line).toMatchObject({ code: 0, stderr: '' })
    expect(line.stdout).toMatch(/^\{[^\n]*\}\n$/)
    expect(pretty).toMatchObject({ code: 0, stderr: '' })
    expect(pretty.stdout).toMatch(/^\{\n {2}"schemaVersion"/)
    expect(JSON.parse(pretty.stdout)).toEqual(JSON.parse(line.stdout))
  })

  it('writes a tool error envelope to stderr and exits 1', async () => {
    const stamp = await loadGhostvueStamp(sources)
    const expected = await tokensTool.call(
      { name: 'no.such.token' },
      { stamp },
      () => undefined,
    )
    const [block] = expected.content

    const result = await run(
      ['get-tokens', '--name', 'no.such.token'],
      [tokensTool],
    )

    expect(result).toMatchObject({ code: 1, stdout: '' })
    expect(block).toEqual({ type: 'text', text: result.stderr.trimEnd() })
    expect(JSON.parse(result.stderr)).toMatchObject({ code: 'NOT_FOUND' })
  })

  it('leaves value checks to the tool, so messages match MCP', async () => {
    const result = await run(['get-tokens', '--limit', 'many'], [tokensTool])

    expect(result).toMatchObject({ code: 1, stdout: '' })
    expect(JSON.parse(result.stderr)).toMatchObject({
      code: 'INVALID_INPUT',
      message: expect.stringContaining('limit') as string,
    })
  })

  it('supports the version guard', async () => {
    const result = await run(
      ['get-tokens', '--expected-ghostvue-version', '0.0.1'],
      [tokensTool],
    )

    expect(result.code).toBe(1)
    expect(JSON.parse(result.stderr)).toMatchObject({
      code: 'VERSION_MISMATCH',
    })
  })

  it('exits 1 when the asset bundle is missing', async () => {
    const result = await run(['get-tokens'], [tokensTool], {
      ...sources,
      assetsDirectory: new URL('./does-not-exist/', import.meta.url),
    })

    expect(result).toMatchObject({ code: 1, stdout: '' })
    expect(result.stderr).toMatch(/^ghostvue-mcp: Cannot read/)
  })

  it.each([
    [['get-tokens', '--nope', 'x'], "Unknown option '--nope'."],
    [['get-tokens', '--limit'], 'argument missing.'],
    [['get-tokens', '--limit', '--name'], 'is ambiguous.'],
    [['get-tokens', '--pretty=yes'], 'does not take an argument.'],
    [['get-tokens', 'action'], 'unexpected argument "action".'],
    [
      ['search-docs', 'color', 'mode'],
      'unexpected argument "mode". Quote a value with spaces.',
    ],
    [
      ['get-component', 'GhostSelect', '--name', 'GhostTabs'],
      'name is given twice',
    ],
  ])('rejects %j with one stderr line', async (args, message) => {
    const result = await run(args)

    expect(result).toMatchObject({ code: 2, stdout: '' })
    expect(result.stderr).toContain(message)
    expect(result.stderr).toMatch(
      new RegExp(`^ghostvue-mcp: [^\\n]* Try ${args[0] ?? ''} --help\\.\\n$`),
    )
  })
})

describe('command inputs', () => {
  it.each(builtInTools.map((tool) => [commandName(tool), tool] as const))(
    '%s takes every tool input as an option',
    async (command, tool) => {
      const properties = Object.entries(
        tool.descriptor.inputSchema.properties ?? {},
      ).map(([property, schema]) => ({
        property,
        type: z.looseObject({ type: z.string() }).parse(schema).type,
      }))
      const samples: Record<string, [string[], unknown]> = {
        string: [['text'], 'text'],
        integer: [['7'], 7],
        boolean: [['false'], false],
        array: [
          ['one', 'two'],
          ['one', 'two'],
        ],
      }

      const help = await run([command, '--help'])
      expect(help).toMatchObject({ code: 0, stderr: '' })

      const args: string[] = []
      const expected: Record<string, unknown> = {}
      for (const { property, type } of properties) {
        const sample = samples[type]
        if (sample === undefined) throw new Error(`No sample for ${type}`)
        const flag = `--${property.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}`
        args.push(...sample[0].flatMap((value) => [flag, value]))
        expected[property] = sample[1]
        expect(help.stdout).toContain(`  ${flag} <`)
      }

      expect(help.stdout).toContain('  --pretty\n')
      expect(parseCommandArgs(tool, args)).toEqual({
        args: expected,
        pretty: false,
      })
    },
  )

  it('fills the input each tool names with a bare value', () => {
    expect(
      parseCommandArgs(builtIn('get_component'), [
        'GhostSelect',
        '--package',
        '@ghostvue/themes',
      ]),
    ).toEqual({
      args: { name: 'GhostSelect', package: '@ghostvue/themes' },
      pretty: false,
    })
    expect(
      parseCommandArgs(builtIn('search_docs'), ['color mode']),
    ).toMatchObject({ args: { query: 'color mode' } })
    expect(
      parseCommandArgs(builtIn('get_doc'), ['/components/select#size']),
    ).toMatchObject({ args: { link: '/components/select#size' } })
  })

  it('takes a bare value for an input that is not required', () => {
    const tool = defineTool({
      name: 'either_lookup',
      title: 'Either',
      description: 'One name or several.',
      bareInput: 'name',
      input: { name: z.string().optional(), names: z.string().optional() },
      output: {},
      handler: () => ({ structuredContent: {} }),
    })

    expect(parseCommandArgs(tool, ['a'])).toMatchObject({ args: { name: 'a' } })
  })

  it('refuses a bare value when the tool names no input for it', () => {
    const tool = defineTool({
      name: 'pair_lookup',
      title: 'Pair',
      description: 'Two required inputs.',
      input: { left: z.string(), right: z.string() },
      output: {},
      handler: () => ({ structuredContent: {} }),
    })

    expect(() => parseCommandArgs(tool, ['a'])).toThrow(
      'unexpected argument "a"',
    )
  })
})

describe('writeOutput', () => {
  function failingWith(code: string): Writable {
    return new Writable({
      write(_chunk, _encoding, callback) {
        callback(Object.assign(new Error(code), { code }))
      },
    })
  }

  it('treats a reader that closed the pipe as success', async () => {
    await expect(writeOutput(failingWith('EPIPE'), 'x')).resolves.toBe(
      undefined,
    )
  })

  it('reports other write failures', async () => {
    await expect(writeOutput(failingWith('ENOSPC'), 'x')).rejects.toThrow(
      'ENOSPC',
    )
  })
})
