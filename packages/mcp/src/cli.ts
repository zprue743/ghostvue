import { type Readable, type Writable } from 'node:stream'

import { createComponentTools } from './components.js'
import { getExamplesTool } from './get-examples.js'
import { getTokensTool } from './get-tokens.js'
import {
  AssetBundleError,
  loadGhostvueStamp,
  loadPackageVersion,
  packageStampSources,
  type StampSources,
} from './identity.js'
import { searchDocsTool } from './search-docs.js'
import { serveStdio } from './server.js'
import { type GhostvueTool } from './tool.js'

/** Executable name declared in `package.json` `bin` (GHO-17 plan §2). */
export const binName = 'ghostvue-mcp'

/** Page the help text sends people to for host setup and tool inputs. */
const docsUrl = 'https://ghostvue.dev/tooling/mcp-server'

/** Exit code for arguments the program does not understand. */
const usageExitCode = 2

/**
 * Tools the published bin serves, each reading the package's own asset
 * bundle (`dist/assets/`).
 */
export const builtInTools: readonly GhostvueTool[] = [
  ...createComponentTools(packageStampSources().assetsDirectory),
  getTokensTool,
  searchDocsTool,
  getExamplesTool,
]

/** Process arguments, streams, and overrides for {@link runCli}. */
export interface CliOptions {
  /** Arguments after the executable name. Defaults to none: serve MCP. */
  readonly args?: readonly string[]
  readonly stdin: Readable
  readonly stdout: Writable
  readonly stderr: Writable
  /** Defaults to {@link builtInTools}. */
  readonly tools?: readonly GhostvueTool[]
  /** Defaults to the package's own bundle; tests pass fixture assets. */
  readonly sources?: StampSources
}

function helpText(tools: readonly GhostvueTool[]): string {
  const width = Math.max(...tools.map((tool) => tool.name.length))
  return `${binName}: read-only MCP server for GhostVue components, examples, docs, and design tokens.

Usage:
  ${binName}              Serve MCP over stdin and stdout
  ${binName} --help, -h   Print this help
  ${binName} --version    Print the package version

An MCP host, such as a coding agent, starts the server and talks to it over
stdin and stdout. Configure the host to run:

  npx -y -p @ghostvue/mcp ${binName}

Run by hand with no arguments, the server waits for a client. Press Ctrl+C to
stop it.

Tools:
${tools.map((tool) => `  ${tool.name.padEnd(width)}   ${tool.descriptor.title ?? ''}`.trimEnd()).join('\n')}

Host setup and tool inputs: ${docsUrl}
`
}

/**
 * Runs `ghostvue-mcp` and resolves to the process exit code. With no
 * arguments it serves MCP over stdio until the client disconnects; `--help`
 * and `--version` print and return without starting the server.
 *
 * While serving, everything human-readable goes to stderr: stdout carries MCP
 * JSON-RPC frames only. A missing or malformed asset bundle exits non-zero
 * before the server answers `initialize`, so an MCP host reports a failed
 * server instead of serving unidentified data.
 */
export async function runCli(options: CliOptions): Promise<number> {
  const log = (line: string) => {
    options.stderr.write(`${binName}: ${line}\n`)
  }
  const tools = options.tools ?? builtInTools
  const sources = options.sources ?? packageStampSources()

  try {
    const [argument, ...rest] = options.args ?? []
    if (argument === undefined) {
      const stamp = await loadGhostvueStamp(sources)
      await serveStdio({
        stamp,
        tools,
        log,
        stdin: options.stdin,
        stdout: options.stdout,
      })
      return 0
    }

    const isHelp = argument === '--help' || argument === '-h'
    const isVersion = argument === '--version'
    const unknown = isHelp || isVersion ? rest[0] : argument
    if (unknown !== undefined) {
      // JSON quoting keeps the message on one line whatever was passed.
      log(`unknown argument ${JSON.stringify(unknown)}. Try --help.`)
      return usageExitCode
    }
    options.stdout.write(
      isHelp ? helpText(tools) : `${await loadPackageVersion(sources)}\n`,
    )
    return 0
  } catch (error) {
    if (error instanceof AssetBundleError) {
      log(error.message)
      return 1
    }
    throw error
  }
}
