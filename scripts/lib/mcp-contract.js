/**
 * Checks of the `@ghostvue/mcp` tool contract against a running server
 * (docs/plans/mcp-compact-protocol.md, sections 7 and 8).
 *
 * Both take a `call` function, so `pnpm mcp:packed` runs them over stdio
 * against the installed package while the unit tests run them in process. They
 * return problems instead of throwing, so one run names every one.
 */
import Ajv from 'ajv'

/** Tools that answer compactly by default and take `detail`. */
export const COMPACT_TOOLS = Object.freeze([
  'get_component',
  'get_examples',
  'get_tokens',
  'list_components',
  'search_docs',
])

/** Largest page `list_components` returns. */
const LIST_LIMIT = 500

/** The request that the compact contract is about, section 2. */
const DIALOG_AND_SELECT = Object.freeze({
  names: ['GhostDialog', 'GhostSelect'],
  package: '@ghostvue/themes',
})
const DIALOG_AND_SELECT_BYTES = 16_384

/** Ten families that are too large for one answer. */
const LARGE_FAMILIES = Object.freeze([
  'GhostDataTable',
  'GhostCommandPalette',
  'GhostDropdownMenu',
  'GhostContextMenu',
  'GhostMenubar',
  'GhostCombobox',
  'GhostDatePicker',
  'GhostDrawer',
  'GhostSelect',
  'GhostDialog',
])

/** @param {unknown} value UTF-8 bytes of a value as JSON. */
export function jsonBytes(value) {
  return Buffer.byteLength(JSON.stringify(value), 'utf8')
}

/**
 * Measures answers for every public component, example and docs page, not a
 * sample.
 *
 * @param {import('./mcp-contract.d.ts').CallMcpTool} call
 * @param {import('./mcp-contract.d.ts').McpResponseLimits} limits
 * @param {import('./mcp-contract.d.ts').ResponseLimitSources} sources
 * @returns {Promise<import('./mcp-contract.d.ts').ResponseLimitReport>}
 */
export async function checkResponseLimits(call, limits, sources) {
  /** @type {string[]} */
  const problems = []
  /** @type {Record<string, { largest: number, count: number, request: string }>} */
  const measured = {}

  /**
   * @param {string} limitName
   * @param {string} request
   * @param {number} bytes
   */
  const record = (limitName, request, bytes) => {
    const known = measured[limitName]
    if (known === undefined || bytes > known.largest) {
      measured[limitName] = {
        largest: bytes,
        count: (known?.count ?? 0) + 1,
        request,
      }
    } else {
      known.count += 1
    }
  }

  /**
   * Calls a tool and checks its size. `extra` is what the answer may hold on
   * top of the limit, such as the source a client asked for.
   *
   * @param {string} limitName
   * @param {string} name
   * @param {Record<string, unknown>} args
   * @param {(payload: Record<string, any>) => { bytes: number, times?: number }} [extra]
   */
  const measure = async (limitName, name, args, extra) => {
    const request = `${name} ${JSON.stringify(args)}`
    const base = limits.responses[limitName]
    if (base === undefined) {
      throw new Error(`response-limits.json has no "${limitName}"`)
    }
    const result = await call(name, args)
    const isError = limitName === 'error'
    if ((result.isError === true) !== isError) {
      throw new Error(
        `${request} ${isError ? 'did not fail' : `failed: ${JSON.stringify(result.content)}`}`,
      )
    }
    const payload = result.structuredContent ?? {}
    const { bytes: extraBytes, times = 1 } = extra?.(payload) ?? { bytes: 0 }
    const limit = base * times + extraBytes
    // An error has no structured result; its envelope is the text.
    const bytes = isError
      ? Buffer.byteLength(result.content[0]?.text ?? '', 'utf8')
      : jsonBytes(payload)

    record(limitName, request, bytes - extraBytes)
    if (bytes > limit) {
      problems.push(
        `${request} is ${String(bytes)} bytes, over the ${String(limit)} of "${limitName}".`,
      )
      return payload
    }
    // A host that forwards only text gives its model this block.
    const [block, ...more] = result.content
    if (
      !isError &&
      (more.length > 0 || block?.text !== JSON.stringify(payload))
    ) {
      problems.push(`${request} has text that is not its structured result.`)
    }
    const whole = jsonBytes(result)
    const wholeLimit = Math.floor(limit * limits.wholeResultFactor)
    if (whole > wholeLimit) {
      problems.push(
        `${request} is ${String(whole)} bytes with its text block, over ${String(wholeLimit)}.`,
      )
    }
    return payload
  }

  // Source counts as the client receives it: a JSON string.
  const exampleSource = (/** @type {Record<string, any>} */ payload) => ({
    bytes: payload.examples.reduce(
      (/** @type {number} */ total, /** @type {{ source: string }} */ entry) =>
        total + jsonBytes(entry.source),
      0,
    ),
    times: payload.examples.length,
  })

  for (const tool of sources.tools) {
    const name = 'tools/list per tool'
    const bytes = jsonBytes(tool)
    const limit = limits.responses[name] ?? 0
    record(name, tool.name, bytes)
    if (bytes > limit) {
      problems.push(
        `${tool.name} takes ${String(bytes)} bytes of the tool list, over ${String(limit)}.`,
      )
    }
  }

  /** @type {string[]} */
  const exampleIds = []
  let page = await measure('get_examples catalog page', 'get_examples', {})
  exampleIds.push(...page.examples.map((/** @type {any} */ e) => e.id))
  while (page.nextCursor) {
    page = await measure('get_examples catalog page', 'get_examples', {
      cursor: page.nextCursor,
    })
    exampleIds.push(...page.examples.map((/** @type {any} */ e) => e.id))
  }
  for (const id of exampleIds) {
    await measure(
      'get_examples source allowance',
      'get_examples',
      { id },
      exampleSource,
    )
  }

  const firstPage = await measure(
    'list_components default page',
    'list_components',
    {},
  )
  const components = await measure(
    'list_components row above the default page',
    'list_components',
    { limit: LIST_LIMIT },
    ({ items }) => ({
      bytes: limits.responses['list_components default page'] ?? 0,
      times: Math.max(0, items.length - firstPage.items.length),
    }),
  )
  if (components.nextCursor) {
    throw new Error('list_components has more than one page')
  }
  for (const { name, packages } of components.items) {
    for (const owner of Object.keys(packages)) {
      const args = { name, package: owner }
      await measure('get_component component', 'get_component', {
        ...args,
        parts: false,
      })
      const answer = await call('get_component', args)
      const [family] =
        /** @type {{ families?: { root: string }[] }} */ (
          answer.structuredContent ?? {}
        ).families ?? []
      if (family?.root !== name) continue
      await measure('get_component family', 'get_component', args)
      await measure('get_component family, styling', 'get_component', {
        ...args,
        detail: 'styling',
      })
    }
  }
  for (const detail of ['compact', 'styling']) {
    /** @type {string[] | undefined} */
    let names = [...LARGE_FAMILIES]
    while (names !== undefined) {
      const batch = await measure('get_component batch', 'get_component', {
        names,
        detail,
      })
      names = batch.omitted
    }
  }

  for (const { name: component } of components.items) {
    for (const audience of ['consumer', 'contributor']) {
      await measure('search_docs default page', 'search_docs', {
        query: component,
        audience,
      })
    }
    const args = { component }
    let listed = await measure(
      'get_examples by component',
      'get_examples',
      args,
    )
    if (listed.examples.length === 0) continue
    while (listed.nextCursor) {
      listed = await measure('get_examples by component', 'get_examples', {
        ...args,
        cursor: listed.nextCursor,
      })
    }
    await measure(
      'get_examples source allowance',
      'get_examples',
      { ...args, includeSource: true },
      exampleSource,
    )
  }

  const { prefixes } = await measure('get_tokens header', 'get_tokens', {})
  for (const prefix of Object.keys(prefixes)) {
    await measure('get_tokens by prefix', 'get_tokens', { prefix })
  }

  // Every page to its end.
  for (const link of sources.docsLinks) {
    /** @type {string | undefined} */
    let cursor
    do {
      const part = await measure('get_doc', 'get_doc', {
        link,
        ...(cursor === undefined ? {} : { cursor }),
      })
      cursor = part.nextCursor
    } while (cursor !== undefined)
  }

  await measure('error', 'get_doc', { link: `/${'x'.repeat(5000)}` })
  await measure('error', 'get_examples', { id: 'unknown/example' })
  await measure('error', 'get_examples', { component: 'a/b', limit: 0 })

  for (const name of Object.keys(limits.responses)) {
    if (!(name in measured)) {
      problems.push(`"${name}" has a limit but no request.`)
    }
  }
  return { problems, measured }
}

/**
 * Calls as a program written for contract `1.0.0` makes them.
 *
 * @type {Readonly<Record<string, readonly Record<string, unknown>[]>>}
 */
const CONTRACT_1_CALLS = Object.freeze({
  get_component: [
    { name: 'GhostButton' },
    { name: 'GhostButton', package: '@ghostvue/themes' },
    { name: 'GhostTabsTrigger', package: '@ghostvue/themes' },
  ],
  get_examples: [
    {},
    { limit: 5, layer: 'themed' },
    { id: 'button/basic' },
    { component: 'select' },
    { component: 'select', includeSource: false },
  ],
  get_tokens: [
    {},
    { name: 'action.primary.bg' },
    { prefix: 'color', tier: 'primitive', limit: 5 },
    { prefix: 'action', includeValues: false },
    { prefix: 'unknown.prefix' },
  ],
  list_components: [
    {},
    { package: '@ghostvue/themes', status: ['beta'], limit: 5 },
    { query: 'dialog' },
  ],
  search_docs: [
    { query: 'button' },
    { query: 'focus trap', section: 'Components', limit: 25 },
  ],
})

/**
 * Runs the compatibility matrix. Each case is one kind of client.
 *
 * @param {import('./mcp-contract.d.ts').CallMcpTool} call
 * @param {import('./mcp-contract.d.ts').ContractMatrixOptions} options
 * @returns {Promise<import('./mcp-contract.d.ts').ContractMatrixReport>}
 */
export async function checkContractMatrix(call, { outputSchemas, tools }) {
  const ajv = new Ajv({ strict: false, allErrors: true })
  const oldCalls = tools.flatMap((name) => {
    const calls = CONTRACT_1_CALLS[name]
    if (calls === undefined) throw new Error(`No 1.0.0 calls for ${name}`)
    return calls.map((args) => ({
      name,
      args,
      request: `${name} ${JSON.stringify(args)}`,
    }))
  })

  /** @type {Record<string, () => Promise<string | undefined>>} */
  const cases = {
    'old calls with detail "full" match the frozen 1.0.0 schemas': async () => {
      for (const { name, args, request } of oldCalls) {
        const result = await call(name, { ...args, detail: 'full' })
        if (result.isError || !result.structuredContent) {
          return `${request} failed: ${JSON.stringify(result.content)}`
        }
        const { detail, ...payload } = result.structuredContent
        if (detail !== 'full') return `${request} says detail ${String(detail)}`
        const validate = ajv.compile(
          /** @type {object} */ (outputSchemas[name]),
        )
        // The contract version is the one value that is meant to differ.
        if (!validate({ ...payload, schemaVersion: '1.0.0' })) {
          return `${request} ${ajv.errorsText(validate.errors)}`
        }
      }
      return undefined
    },

    'old calls unchanged report contract 2 and detail "compact"': async () => {
      for (const { name, args, request } of oldCalls) {
        const { structuredContent } = await call(name, args)
        const version = String(structuredContent?.schemaVersion)
        if (version.split('.')[0] !== '2') {
          return `${request} has schemaVersion ${version}`
        }
        if (structuredContent?.detail !== 'compact') {
          return `${request} says detail ${String(structuredContent?.detail)}`
        }
      }
      return undefined
    },

    'a call pinned to another version fails with VERSION_MISMATCH before any work':
      async () => {
        for (const name of tools) {
          // The unknown input would be reported if validation ran first.
          const result = await call(name, {
            expectedGhostvueVersion: '0.0.1',
            unknownInput: true,
          })
          const text = result.content[0]?.text ?? ''
          if (
            result.isError !== true ||
            JSON.parse(text).code !== 'VERSION_MISMATCH'
          ) {
            return `${name} answered ${text}`
          }
        }
        return undefined
      },

    'one request has a themed dialog and select with every part': async () => {
      const { structuredContent } = await call(
        'get_component',
        DIALOG_AND_SELECT,
      )
      const families = /** @type {{ components: unknown[] }[]} */ (
        structuredContent?.families ?? []
      )
      const parts = families.flatMap(({ components }) => components).length
      if (families.length !== 2 || parts !== 14) {
        return `has ${String(families.length)} families and ${String(parts)} components`
      }
      const bytes = jsonBytes(structuredContent)
      return bytes > DIALOG_AND_SELECT_BYTES
        ? `takes ${String(bytes)} bytes, over ${String(DIALOG_AND_SELECT_BYTES)}`
        : undefined
    },

    'a host that reads only text gets the same dialog and select': async () => {
      const { content, structuredContent } = await call(
        'get_component',
        DIALOG_AND_SELECT,
      )
      const text = content[0]?.text ?? ''
      return content.length === 1 && text === JSON.stringify(structuredContent)
        ? undefined
        : `reads ${JSON.stringify(text.slice(0, 80))}`
    },

    'ten large families arrive once each, however many requests it takes':
      async () => {
        /** @type {string[]} */
        const roots = []
        /** @type {string[] | undefined} */
        let names = [...LARGE_FAMILIES]
        while (names !== undefined) {
          const { structuredContent } = await call('get_component', { names })
          const { families = [], omitted } =
            /** @type {{ families?: { root: string }[], omitted?: string[] }} */ (
              structuredContent ?? {}
            )
          for (const { root } of families) {
            if (roots.includes(root)) return `has ${root} twice`
            roots.push(root)
          }
          names = omitted
        }
        const missing = LARGE_FAMILIES.filter((root) => !roots.includes(root))
        return missing.length > 0
          ? `never answered: ${missing.join(', ')}`
          : undefined
      },
  }
  return runCases(cases)
}

/**
 * Hosts built before structured results, and hosts that expect a newer
 * protocol without a handshake.
 *
 * @param {import('./mcp-contract.d.ts').OpenMcpSession} open
 * @returns {Promise<import('./mcp-contract.d.ts').ContractMatrixReport>}
 */
export async function checkOlderHosts(open) {
  /**
   * What a session answers, read from the text alone.
   *
   * @param {import('./mcp-packed.d.ts').McpSession} session
   */
  const problemOf = async (session) => {
    const { tools } = await session.request('tools/list')
    if (!Array.isArray(tools) || tools.length === 0) return 'lists no tools'
    const { content } =
      /** @type {import('./mcp-contract.d.ts').McpToolResult} */ (
        /** @type {unknown} */ (
          await session.request('tools/call', {
            name: 'get_examples',
            arguments: { component: 'GhostSelect' },
          })
        )
      )
    const text = content[0]?.text ?? ''
    try {
      if (JSON.parse(text).examples.length > 0) return undefined
    } catch {
      // Reported below, like an answer without examples.
    }
    return `has no data in its text block: ${JSON.stringify(text.slice(0, 80))}`
  }

  const oldest = '2024-11-05'
  const cases = {
    [`a ${oldest} host gets that protocol and the data as text`]: async () => {
      const session = await open({ protocolVersion: oldest })
      try {
        return session.protocolVersion === oldest
          ? await problemOf(session)
          : `was answered with ${session.protocolVersion}`
      } finally {
        await session.close()
      }
    },

    'a host that tries server/discover first falls back to the handshake':
      async () => {
        const session = await open({ firstRequest: 'server/discover' })
        try {
          const { error } = /** @type {{ error?: { code?: number } }} */ (
            session.firstResponse ?? {}
          )
          return error?.code === -32601
            ? await problemOf(session)
            : `was answered ${JSON.stringify(session.firstResponse)}`
        } finally {
          await session.close()
        }
      },
  }
  return runCases(cases)
}

/**
 * @param {Record<string, () => Promise<string | undefined>>} cases
 * @returns {Promise<import('./mcp-contract.d.ts').ContractMatrixReport>}
 */
async function runCases(cases) {
  /** @type {string[]} */
  const problems = []
  /** @type {string[]} */
  const passed = []
  for (const [title, run] of Object.entries(cases)) {
    const problem = await run()
    if (problem === undefined) passed.push(title)
    else problems.push(`${title}: ${problem}`)
  }
  return { problems, passed }
}
