import { spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
import {
  copyFile,
  mkdir,
  mkdtemp,
  readFile,
  rm,
  writeFile,
} from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, sep } from 'node:path'
import { createInterface } from 'node:readline'
import { pathToFileURL } from 'node:url'

import { execPackageManagerSync } from '../package-manager.js'
import { ensureWorkspaceBuilt } from '../workspace-build-lock.js'

const PROTOCOL_VERSION = '2025-06-18'

/**
 * Builds `@ghostvue/mcp` when its server or asset bundle is missing. Both
 * conditions read their docs from that build.
 *
 * @param {string} repositoryRoot
 * @param {boolean} ensureBuilt Throw instead of building when false.
 */
function requireMcpBuild(repositoryRoot, ensureBuilt) {
  const dist = join(repositoryRoot, 'packages', 'mcp', 'dist')
  const isBuilt = () =>
    existsSync(join(dist, 'bin.js')) &&
    existsSync(join(dist, 'assets', 'bundle.json'))

  if (isBuilt()) return
  if (!ensureBuilt) {
    throw new Error(
      '@ghostvue/mcp is not built (missing packages/mcp/dist/bin.js or bundle.json). Run `pnpm build` first.',
    )
  }
  ensureWorkspaceBuilt({
    root: repositoryRoot,
    isBuilt,
    build: () => {
      // The MCP bundle reads tokens emitted by the themes build.
      for (const filter of ['@ghostvue/themes...', '@ghostvue/mcp']) {
        execPackageManagerSync('pnpm', ['--filter', filter, 'build'], {
          cwd: repositoryRoot,
          stdio: 'pipe',
        })
      }
    },
  })
}

/**
 * Docs pages of the built `@ghostvue/mcp` asset bundle.
 *
 * @param {string} repositoryRoot
 * @returns {string}
 */
function bundledPagesPath(repositoryRoot) {
  return join(
    repositoryRoot,
    'packages',
    'mcp',
    'dist',
    'assets',
    'docs',
    'pages.json',
  )
}

/**
 * Loads the docs corpus that `@ghostvue/mcp` serves.
 *
 * @param {string} repositoryRoot
 * @returns {Promise<readonly import('./mcp-client.d.ts').DocsCorpusPage[]>}
 */
export async function loadDocsCorpus(repositoryRoot) {
  const { pages } = JSON.parse(
    await readFile(bundledPagesPath(repositoryRoot), 'utf8'),
  )
  return pages
}

/**
 * Simple deterministic token-overlap search over the docs corpus for the
 * `docs-only` comparison condition (no MCP manifests/examples/tokens tools).
 *
 * @param {readonly import('./mcp-client.d.ts').DocsCorpusPage[]} pages
 * @param {string} query
 * @param {number} limit
 */
function searchDocsCorpus(pages, query, limit) {
  const terms = query
    .toLowerCase()
    .split(/\s+/)
    .map((term) => term.trim())
    .filter((term) => term.length >= 2)
  if (terms.length === 0) {
    return []
  }

  const scored = []
  for (const page of pages) {
    const titleLower = page.title.toLowerCase()
    const descLower = (page.description ?? '').toLowerCase()
    const bodyLower = page.body.toLowerCase()
    let score = 0
    for (const term of terms) {
      if (titleLower.includes(term)) score += 3
      if (descLower.includes(term)) score += 2
      if (bodyLower.includes(term)) score += 1
    }
    if (score > 0) {
      const firstHit = terms
        .map((term) => bodyLower.indexOf(term))
        .filter((index) => index >= 0)
        .sort((a, b) => a - b)[0]
      const start = firstHit !== undefined ? Math.max(0, firstHit - 80) : 0
      const snippet = page.body
        .slice(start, start + 280)
        .replace(/\s+/g, ' ')
        .trim()
      scored.push({
        title: page.title,
        link: page.link,
        section: page.section,
        score,
        snippet,
      })
    }
  }

  scored.sort((a, b) => b.score - a.score || a.link.localeCompare(b.link))
  return scored.slice(0, limit)
}

/**
 * `docs_read` is the server's own `get_doc` over the docs alone, so a page is
 * split, continued and searched for sections the same way in both conditions.
 *
 * `get_doc` names an example the bundle ships instead of repeating it. This
 * condition has no `get_examples`, so the copy it reads lists no examples and
 * the pages keep their full source.
 *
 * @param {string} repositoryRoot
 * @returns {Promise<(args: Record<string, unknown>) => ReturnType<import('./mcp-client.d.ts').EvalToolEnvironment['callTool']>>}
 */
async function createDocsReader(repositoryRoot) {
  const dist = join(repositoryRoot, 'packages', 'mcp', 'dist')
  const [{ createGetDocTool }, { loadGhostvueStamp, packageStampSources }] =
    await Promise.all(
      ['get-doc.js', 'identity.js'].map(
        (file) => import(pathToFileURL(join(dist, file)).href),
      ),
    )
  const stamp = await loadGhostvueStamp(packageStampSources())
  const assets = await mkdtemp(join(tmpdir(), 'ghostvue-eval-docs-'))
  const { call } = createGetDocTool({
    assetsDirectory: pathToFileURL(`${assets}${sep}`),
  })

  /** @param {Record<string, unknown>} args */
  const read = async (args) => {
    const result = await call(args, { stamp }, (/** @type {string} */ line) => {
      console.error(line)
    })
    if (result.isError === true) {
      const { code, message, data } = JSON.parse(result.content[0].text)
      const error = message.replaceAll('get_doc', 'docs_read')
      return {
        ok: false,
        content: JSON.stringify({
          code,
          message: error,
          ...(data.suggestions ? { suggestions: data.suggestions } : {}),
        }),
        error,
      }
    }
    const answer = { ...result.structuredContent }
    // They identify an MCP server, which this condition does not have.
    delete answer.schemaVersion
    delete answer.ghostvue
    return { ok: true, content: JSON.stringify(answer) }
  }

  try {
    await Promise.all([
      mkdir(join(assets, 'docs')),
      mkdir(join(assets, 'examples')),
    ])
    await Promise.all([
      copyFile(
        bundledPagesPath(repositoryRoot),
        join(assets, 'docs', 'pages.json'),
      ),
      writeFile(join(assets, 'examples', 'catalog.json'), '{"examples":[]}'),
    ])
    // The tool keeps the pages in memory after its first call.
    const probe = await read({ link: '/getting-started' })
    if (!probe.ok) {
      throw new Error(`docs_read cannot read the docs: ${probe.error}`)
    }
  } finally {
    await rm(assets, { recursive: true, force: true })
  }
  return read
}

/**
 * Docs-only baseline environment: exposes `docs_search` and `docs_read` over
 * GhostVue's published Markdown/llms corpus, with NO MCP manifest, example, or
 * token tools.
 *
 * @param {{ repositoryRoot: string, ensureBuilt?: boolean }} options
 * @returns {Promise<import('./mcp-client.d.ts').EvalToolEnvironment>}
 */
export async function createDocsOnlyToolEnvironment(options) {
  const { repositoryRoot, ensureBuilt = true } = options
  requireMcpBuild(repositoryRoot, ensureBuilt)
  const pages = await loadDocsCorpus(repositoryRoot)
  const readDoc = await createDocsReader(repositoryRoot)

  /** @type {readonly import('./mcp-client.d.ts').EvalToolDefinition[]} */
  const tools = [
    {
      name: 'docs_search',
      description:
        'Search GhostVue published documentation pages by keywords (title, description, body).',
      inputSchema: {
        type: 'object',
        properties: {
          query: {
            type: 'string',
            description: 'Whitespace-separated keywords.',
          },
          limit: { type: 'number', description: 'Maximum hits (1-15).' },
        },
        required: ['query'],
      },
    },
    {
      name: 'docs_read',
      description:
        'Read one GhostVue documentation page or section as Markdown, by the link docs_search returned (e.g. /components/button). Add an #anchor from `headings` to read only that section.',
      inputSchema: {
        type: 'object',
        properties: {
          link: {
            type: 'string',
            description:
              'Docs link, e.g. /components/select or /themes/tokens#usage.',
          },
          cursor: {
            type: 'string',
            description: 'nextCursor of the previous part.',
          },
        },
        required: ['link'],
      },
    },
  ]

  return {
    tools,
    mcpStamp: null,
    docsCorpusPageCount: pages.length,
    async callTool(name, args) {
      if (name === 'docs_search') {
        const query = typeof args.query === 'string' ? args.query : ''
        const rawLimit = typeof args.limit === 'number' ? args.limit : 8
        const limit = Math.max(1, Math.min(15, Math.floor(rawLimit)))
        if (query.trim() === '') {
          return {
            ok: false,
            content: JSON.stringify({
              code: 'INVALID_INPUT',
              message: 'query must not be empty',
            }),
            error: 'query must not be empty',
          }
        }
        const hits = searchDocsCorpus(pages, query, limit)
        return {
          ok: true,
          content: JSON.stringify({ hits }),
        }
      }

      if (name === 'docs_read') return readDoc(args)

      return {
        ok: false,
        content: JSON.stringify({
          code: 'UNKNOWN_TOOL',
          message: `Tool ${name} is not available in docs-only mode`,
        }),
        error: `Tool ${name} is not available in docs-only mode`,
      }
    },
    async close() {
      // No external process in docs-only mode.
    },
  }
}

/**
 * Docs+MCP environment: spawns the real `@ghostvue/mcp` stdio binary and
 * exposes its six tools (`list_components`, `get_component`, `get_examples`,
 * `search_docs`, `get_doc`, `get_tokens`), recording the server's pinned
 * `ghostvue` stamp.
 *
 * @param {{
 *   repositoryRoot: string
 *   ensureBuilt?: boolean
 *   timeoutMs?: number
 *   onResponse?: (frame: import('./mcp-client.d.ts').McpResponseFrame) => void
 * }} options
 * @returns {Promise<import('./mcp-client.d.ts').EvalToolEnvironment>}
 */
export async function createMcpToolEnvironment(options) {
  const { repositoryRoot, ensureBuilt = true, timeoutMs, onResponse } = options
  requireMcpBuild(repositoryRoot, ensureBuilt)
  const binPath = join(repositoryRoot, 'packages', 'mcp', 'dist', 'bin.js')

  const pages = await loadDocsCorpus(repositoryRoot)
  const child = spawn(process.execPath, [binPath], {
    cwd: repositoryRoot,
    env: process.env,
    stdio: ['pipe', 'pipe', 'pipe'],
  })

  let stderr = ''
  child.stderr.setEncoding('utf8')
  child.stderr.on('data', (chunk) => {
    stderr += chunk
  })

  const connection = openMcpConnection({
    input: child.stdout,
    output: child.stdin,
    ...(timeoutMs === undefined ? {} : { timeoutMs }),
    ...(onResponse ? { onResponse } : {}),
  })
  child.on('error', connection.fail)
  child.on('close', (code) => {
    connection.fail(
      new Error(
        `ghostvue-mcp exited unexpectedly with code ${String(code)}:\n${stderr}`,
      ),
    )
  })

  try {
    return await initializeToolEnvironment(
      connection,
      pages.length,
      async () => {
        child.stdin.end()
        const exited = new Promise((resolve) => {
          if (child.exitCode !== null) resolve(undefined)
          else child.once('exit', resolve)
        })
        const timer = setTimeout(() => child.kill('SIGKILL'), 5_000)
        await exited
        clearTimeout(timer)
      },
    )
  } catch (error) {
    child.kill('SIGKILL')
    throw error
  }
}

/**
 * The same environment over streams the caller already connected to a server,
 * such as the source server in a test that must not need a package build.
 *
 * @param {{
 *   input: import('node:stream').Readable
 *   output: import('node:stream').Writable
 *   onResponse?: (frame: import('./mcp-client.d.ts').McpResponseFrame) => void
 * }} options
 * @returns {Promise<import('./mcp-client.d.ts').EvalToolEnvironment>}
 */
export async function connectMcpToolEnvironment(options) {
  const connection = openMcpConnection(options)
  return initializeToolEnvironment(connection, 0, async () => {
    options.output.end()
  })
}

/**
 * JSON-RPC over newline-delimited frames, as MCP's stdio transport sends them.
 *
 * @param {{
 *   input: import('node:stream').Readable
 *   output: import('node:stream').Writable
 *   timeoutMs?: number
 *   onResponse?: (frame: import('./mcp-client.d.ts').McpResponseFrame) => void
 * }} options
 */
function openMcpConnection(options) {
  const { input, output, timeoutMs = 30_000, onResponse } = options

  /** @type {Map<number, { method: string, resolve: (value: Record<string, unknown>) => void, reject: (error: Error) => void }>} */
  const pending = new Map()
  const failAll = (/** @type {Error} */ error) => {
    for (const entry of pending.values()) {
      entry.reject(error)
    }
    pending.clear()
  }

  createInterface({ input }).on('line', (line) => {
    if (!line.trim()) return
    /** @type {Record<string, unknown>} */
    let message
    try {
      message = JSON.parse(line)
    } catch {
      failAll(new Error(`ghostvue-mcp emitted invalid JSON on stdout: ${line}`))
      return
    }
    const id = message.id
    if (typeof id !== 'number') return
    const entry = pending.get(id)
    if (!entry) return
    pending.delete(id)
    onResponse?.({ method: entry.method, frame: line })
    entry.resolve(message)
  })

  let nextId = 1
  /**
   * @param {string} method
   * @param {Record<string, unknown>} [params]
   * @returns {Promise<Record<string, unknown>>}
   */
  const request = (method, params) => {
    const id = nextId++
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        pending.delete(id)
        reject(
          new Error(`MCP ${method} timed out after ${String(timeoutMs)} ms`),
        )
      }, timeoutMs)
      pending.set(id, {
        method,
        resolve: (value) => {
          clearTimeout(timer)
          resolve(value)
        },
        reject: (error) => {
          clearTimeout(timer)
          reject(error)
        },
      })
      output.write(
        `${JSON.stringify({ jsonrpc: '2.0', id, method, params })}\n`,
      )
    })
  }

  return {
    request,
    fail: failAll,
    notify(/** @type {string} */ method) {
      output.write(`${JSON.stringify({ jsonrpc: '2.0', method })}\n`)
    },
  }
}

/**
 * @param {ReturnType<typeof openMcpConnection>} connection
 * @param {number} docsCorpusPageCount
 * @param {() => Promise<void>} close
 * @returns {Promise<import('./mcp-client.d.ts').EvalToolEnvironment>}
 */
async function initializeToolEnvironment(
  connection,
  docsCorpusPageCount,
  close,
) {
  const { request, notify } = connection

  /** @param {Record<string, unknown>} response */
  const unwrap = (response) => {
    if (response.error) {
      throw new Error(`MCP JSON-RPC error: ${JSON.stringify(response.error)}`)
    }
    return /** @type {Record<string, unknown>} */ (response.result)
  }

  unwrap(
    await request('initialize', {
      protocolVersion: PROTOCOL_VERSION,
      capabilities: {},
      clientInfo: { name: 'ghostvue-eval-harness', version: '1.0.0' },
    }),
  )
  notify('notifications/initialized')

  const listed = unwrap(await request('tools/list'))
  const rawTools =
    /** @type {{ name: string, description?: string, inputSchema?: Record<string, unknown> }[]} */ (
      listed.tools ?? []
    )
  const tools = rawTools.map((tool) => ({
    name: tool.name,
    description: tool.description ?? '',
    inputSchema: tool.inputSchema ?? { type: 'object', properties: {} },
  }))

  // Probe list_components once so we capture the live server stamp.
  const probe = unwrap(
    await request('tools/call', {
      name: 'list_components',
      arguments: { limit: 1 },
    }),
  )
  const structured = /** @type {Record<string, unknown> | undefined} */ (
    probe.structuredContent
  )
  const stampRaw = /** @type {Record<string, unknown> | undefined} */ (
    structured?.ghostvue
  )
  /** @type {import('./types.d.ts').McpStampMetadata | null} */
  const mcpStamp =
    stampRaw &&
    typeof stampRaw.version === 'string' &&
    typeof stampRaw.assetBundleId === 'string' &&
    typeof stampRaw.manifestSchemaId === 'string'
      ? {
          version: stampRaw.version,
          assetBundleId: stampRaw.assetBundleId,
          manifestSchemaId: stampRaw.manifestSchemaId,
          schemaVersion:
            typeof structured?.schemaVersion === 'string'
              ? structured.schemaVersion
              : '1.0.0',
        }
      : null

  return {
    tools,
    mcpStamp,
    docsCorpusPageCount,
    async callTool(name, args) {
      const result = unwrap(
        await request('tools/call', {
          name,
          arguments: args,
        }),
      )
      const isError = result.isError === true
      const payload = result.structuredContent ?? result.content ?? {}
      const text =
        typeof payload === 'string' ? payload : JSON.stringify(payload)
      if (isError) {
        const textContent = Array.isArray(result.content)
          ? result.content
              .map((item) =>
                item && typeof item === 'object' && 'text' in item
                  ? String(item.text)
                  : '',
              )
              .join('\n')
          : text
        return {
          ok: false,
          content: textContent,
          error: textContent,
        }
      }
      return {
        ok: true,
        content: text,
      }
    },
    close,
  }
}
