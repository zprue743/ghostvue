/** @vitest-environment node */

import { readFile } from 'node:fs/promises'
import { PassThrough } from 'node:stream'

import { describe, expect, it } from 'vitest'

import { binName, builtInTools, type CliOptions, runCli } from './cli.js'

const fixtureSources = {
  assetsDirectory: new URL('../test/fixtures/assets/', import.meta.url),
  packageJson: new URL('../package.json', import.meta.url),
}

function collect(stream: PassThrough): () => string {
  let text = ''
  stream.setEncoding('utf8')
  stream.on('data', (chunk: string) => (text += chunk))
  return () => text
}

/** Runs the CLI with arguments and an open stdin that never sends a frame. */
async function runWithArgs(
  args: readonly string[],
  overrides: Partial<CliOptions> = {},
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
    sources: fixtureSources,
    ...overrides,
  })
  return { code, stdout: output(), stderr: diagnostics() }
}

const missingBundle = {
  ...fixtureSources,
  assetsDirectory: new URL('./does-not-exist/', import.meta.url),
}

describe('runCli', () => {
  it('matches the bin declared in package.json', async () => {
    const packageJson = JSON.parse(
      await readFile(new URL('../package.json', import.meta.url), 'utf8'),
    ) as { bin?: Record<string, string> }

    expect(packageJson.bin).toEqual({ [binName]: './dist/bin.js' })
  })

  it('serves the landed discovery tools', () => {
    expect(builtInTools.map((tool) => tool.name)).toEqual(
      expect.arrayContaining([
        'list_components',
        'get_component',
        'get_tokens',
        'search_docs',
        'get_examples',
      ]),
    )
  })

  it('serves until stdin ends, then resolves with exit code 0', async () => {
    const stdin = new PassThrough()
    const stdout = new PassThrough()
    const stderr = new PassThrough()
    const diagnostics = collect(stderr)
    const firstFrame = new Promise<string>((resolve) => {
      stdout.once('data', (chunk: Buffer) => {
        resolve(chunk.toString('utf8'))
      })
    })

    const run = runCli({ stdin, stdout, stderr, sources: fixtureSources })
    stdin.write(
      `${JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/list' })}\n`,
    )
    const frame = await firstFrame
    stdin.end()

    await expect(run).resolves.toBe(0)
    expect(JSON.parse(frame)).toEqual({
      jsonrpc: '2.0',
      id: 1,
      result: { tools: builtInTools.map((tool) => tool.descriptor) },
    })
    expect(diagnostics()).toBe('')
  })

  it('writes the bundle failure to stderr only and returns 1', async () => {
    const stdout = new PassThrough()
    const stderr = new PassThrough()
    const output = collect(stdout)
    const diagnostics = collect(stderr)

    await expect(
      runCli({
        stdin: new PassThrough(),
        stdout,
        stderr,
        sources: missingBundle,
      }),
    ).resolves.toBe(1)
    expect(output()).toBe('')
    expect(diagnostics()).toMatch(
      /^ghostvue-mcp: Cannot read Asset bundle identity/,
    )
  })

  // Neither needs the asset bundle, so both also work in a damaged install.
  it.each(['--help', '-h'])(
    'prints help for %s without serving',
    async (arg) => {
      const result = await runWithArgs([arg], { sources: missingBundle })

      expect(result).toMatchObject({ code: 0, stderr: '' })
      expect(result.stdout).toContain('Serve MCP over stdin and stdout')
      expect(result.stdout).toContain('npx -y -p @ghostvue/mcp ghostvue-mcp')
      expect(result.stdout).toContain('https://ghostvue.dev/tooling/mcp-server')
      for (const tool of builtInTools) {
        expect(result.stdout).toContain(tool.name)
      }
    },
  )

  it('prints only the package version for --version', async () => {
    const { version } = JSON.parse(
      await readFile(fixtureSources.packageJson, 'utf8'),
    ) as { version: string }

    await expect(
      runWithArgs(['--version'], { sources: missingBundle }),
    ).resolves.toEqual({ code: 0, stdout: `${version}\n`, stderr: '' })
  })

  it.each([
    [['--nope'], '"--nope"'],
    [['serve'], '"serve"'],
    [['--version', 'extra'], '"extra"'],
    [['two\nlines'], '"two\\nlines"'],
  ])('rejects %j with one stderr line', async (args, quoted) => {
    await expect(runWithArgs(args)).resolves.toEqual({
      code: 2,
      stdout: '',
      stderr: `ghostvue-mcp: unknown argument ${quoted}. Try --help.\n`,
    })
  })
})
