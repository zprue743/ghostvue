/** @vitest-environment node */

import { spawn } from 'node:child_process'
import { readFile } from 'node:fs/promises'
import { createInterface } from 'node:readline'
import { fileURLToPath } from 'node:url'

import { LATEST_PROTOCOL_VERSION } from '@modelcontextprotocol/sdk/types.js'
import { describe, expect, it } from 'vitest'
import { z } from 'zod'

/**
 * Real-process smoke tests: they run the server over a child process's
 * stdin/stdout, exactly as an MCP host does, so stdout framing, stderr
 * diagnostics, and exit on end of input are covered without a build.
 */
const fixtures = new URL('../test/fixtures/', import.meta.url)
// Node resolves --import as an ESM specifier. A file URL also works on Windows.
const resolveTsHook = new URL('resolve-ts.mjs', fixtures).href

interface Exit {
  readonly code: number | null
  readonly stdout: readonly string[]
  readonly stderr: string
}

function startNode(entry: URL) {
  const child = spawn(
    process.execPath,
    ['--import', resolveTsHook, fileURLToPath(entry)],
    { stdio: ['pipe', 'pipe', 'pipe'] },
  )
  const stdoutLines: string[] = []
  const waiting = new Map<number, (message: unknown) => void>()
  let stderr = ''

  child.stderr.setEncoding('utf8')
  child.stderr.on('data', (chunk: string) => (stderr += chunk))
  createInterface({ input: child.stdout }).on('line', (line) => {
    stdoutLines.push(line)
    const message: unknown = JSON.parse(line)
    const id: unknown =
      typeof message === 'object' && message !== null
        ? Reflect.get(message, 'id')
        : undefined
    if (typeof id === 'number') {
      waiting.get(id)?.(message)
      waiting.delete(id)
    }
  })

  const exited = new Promise<Exit>((resolve, reject) => {
    child.once('error', reject)
    child.on('close', (code) => {
      resolve({ code, stdout: stdoutLines, stderr })
    })
  })

  let nextId = 1
  return {
    exited,
    request(method: string, params?: object): Promise<unknown> {
      const id = nextId++
      const response = new Promise<unknown>((resolve) =>
        waiting.set(id, resolve),
      )
      child.stdin.write(
        `${JSON.stringify({ jsonrpc: '2.0', id, method, params })}\n`,
      )
      return Promise.race([
        response,
        exited.then(({ code, stderr }) => {
          throw new Error(
            `ghostvue-mcp exited with code ${String(code)} before replying to ${method}.\n${stderr}`,
          )
        }),
      ])
    },
    notify(method: string) {
      child.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', method })}\n`)
    },
    endInput() {
      child.stdin.end()
    },
  }
}

describe('ghostvue-mcp over stdio', () => {
  it('initializes, lists tools, answers a call, and exits when stdin closes', async () => {
    const packageJson = new URL('../package.json', import.meta.url)
    const { version } = z
      .object({ version: z.string() })
      .parse(JSON.parse(await readFile(packageJson, 'utf8')))
    const server = startNode(new URL('stdio-server.mjs', fixtures))

    await expect(
      server.request('initialize', {
        protocolVersion: LATEST_PROTOCOL_VERSION,
        capabilities: {},
        clientInfo: { name: 'smoke', version: '1.0.0' },
      }),
    ).resolves.toMatchObject({
      id: 1,
      result: {
        protocolVersion: LATEST_PROTOCOL_VERSION,
        capabilities: { tools: {} },
        serverInfo: { name: 'ghostvue', version },
      },
    })
    server.notify('notifications/initialized')

    await expect(server.request('tools/list')).resolves.toMatchObject({
      result: {
        tools: [
          {
            name: 'fixture_lookup',
            annotations: { readOnlyHint: true },
            inputSchema: { type: 'object' },
            outputSchema: { type: 'object' },
          },
        ],
      },
    })

    await expect(
      server.request('tools/call', {
        name: 'fixture_lookup',
        arguments: { name: 'Ada' },
      }),
    ).resolves.toMatchObject({
      result: {
        structuredContent: {
          schemaVersion: '2.0.0',
          ghostvue: {
            version,
            assetBundleId: `sha256:${'0'.repeat(64)}`,
            manifestSchemaId:
              'https://ghostvue.dev/schemas/v1/manifest.schema.json',
          },
          greeting: 'Hello, Ada',
        },
        content: [
          {
            type: 'text',
            text: expect.stringMatching(/^\{.*"Hello, Ada"\}$/) as string,
          },
        ],
      },
    })

    server.endInput()
    const exit = await server.exited

    expect(exit.code).toBe(0)
    // Every stdout line is a JSON-RPC frame; diagnostics never leak there.
    expect(exit.stdout).toHaveLength(3)
    for (const line of exit.stdout) {
      expect(JSON.parse(line)).toMatchObject({ jsonrpc: '2.0' })
    }
  })

  it('passes process arguments to the CLI and exits with stdin still open', async () => {
    // startNode parses stdout as frames, so read this plain-text output here.
    const child = spawn(
      process.execPath,
      [
        '--import',
        resolveTsHook,
        fileURLToPath(new URL('../src/bin.ts', import.meta.url)),
        '--help',
      ],
      { stdio: ['pipe', 'pipe', 'inherit'] },
    )
    let stdout = ''
    child.stdout.setEncoding('utf8')
    child.stdout.on('data', (chunk: string) => (stdout += chunk))
    const code = await new Promise((resolve, reject) => {
      child.once('error', reject)
      child.once('close', resolve)
    })

    expect(code).toBe(0)
    expect(stdout).toContain('Usage:')
  })

  it('exits 1 with a stderr diagnostic when the package bundle is missing', async () => {
    // From src/, the bin's package-relative assets directory does not exist,
    // which is the state of an unbuilt package.
    const bin = startNode(new URL('../src/bin.ts', import.meta.url))
    const reply = bin.request('ping')
    bin.endInput()
    await expect(reply).rejects.toThrow('ghostvue-mcp: Cannot read')
    const exit = await bin.exited

    expect(exit.code).toBe(1)
    expect(exit.stdout).toEqual([])
    expect(exit.stderr).toContain('ghostvue-mcp: Cannot read')
  })
})
