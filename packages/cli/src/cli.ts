import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { type Writable } from 'node:stream'
import { parseArgs } from 'node:util'

import { detectProject } from './detect.js'
import { isDirectory } from './files.js'
import { detectionTable, unsupportedMessage } from './report.js'

const binName = 'ghostvue'

/** Exit codes, as docs/plans/cli.md defines them. */
const exitCodes = { ok: 0, internal: 1, usage: 2, unsupported: 3 } as const

const optionList = '--cwd <path>, --json, --help, --version'

const helpText = `${binName}: recognizes a Vite or Nuxt project and what it needs for GhostVue.

Usage:
  ${binName} detect [options]

Commands:
  detect         Print the framework, versions and package manager of the
                 project, and whether GhostVue supports it. Writes nothing.

Options:
  --cwd <path>   Look at another folder. Default: the current one.
  --json         Print one JSON object and nothing else.
  -h, --help     Print this help.
  --version      Print the version of this tool.

Exit codes:
  0  The project is supported.
  1  An internal error. DEBUG=${binName} adds the stack trace.
  2  Wrong arguments.
  3  The project is not supported.
`

/** Arguments the program does not understand. */
class UsageError extends Error {}

export interface CliOptions {
  /** Arguments after the executable name. */
  readonly args: readonly string[]
  readonly cwd: string
  readonly env: NodeJS.ProcessEnv
  readonly stdout: Writable
  readonly stderr: Writable
}

function parse(args: readonly string[]) {
  try {
    return parseArgs({
      args: [...args],
      allowPositionals: true,
      options: {
        cwd: { type: 'string' },
        json: { type: 'boolean', default: false },
        help: { type: 'boolean', short: 'h', default: false },
        version: { type: 'boolean', default: false },
      },
    })
  } catch (error) {
    if (
      error instanceof TypeError &&
      'code' in error &&
      String(error.code).startsWith('ERR_PARSE_ARGS_')
    ) {
      // Node adds advice after the first sentence that does not fit here.
      const [problem = error.message] = error.message.split(/\.\s/)
      throw new UsageError(
        `${problem.replace(/\.$/, '')}. Options: ${optionList}`,
        { cause: error },
      )
    }
    throw error
  }
}

async function readOwnVersion(): Promise<string> {
  const file = new URL('../package.json', import.meta.url)
  const { version } = JSON.parse(await readFile(file, 'utf8')) as {
    version: string
  }
  return version
}

async function run(options: CliOptions): Promise<number> {
  const { cwd, stdout, stderr } = options
  const { values, positionals } = parse(options.args)
  if (values.help) {
    stdout.write(helpText)
    return exitCodes.ok
  }
  if (values.version) {
    stdout.write(`${await readOwnVersion()}\n`)
    return exitCodes.ok
  }

  const [command, extra] = positionals
  if (command !== 'detect') {
    throw new UsageError(
      `${command === undefined ? 'No command' : `Unknown command ${JSON.stringify(command)}`}. Commands: detect. Try ${binName} --help`,
    )
  }
  if (extra !== undefined) {
    throw new UsageError(
      `Unexpected argument ${JSON.stringify(extra)}. Name a folder with --cwd <path>`,
    )
  }
  const folder = resolve(cwd, values.cwd ?? '.')
  // An empty value is an unset shell variable, not the current folder.
  if (values.cwd === '' || !(await isDirectory(folder))) {
    throw new UsageError(
      `--cwd <path> needs an existing folder, not ${JSON.stringify(values.cwd ?? cwd)}`,
    )
  }

  const detection = await detectProject(folder)
  const { result } = detection
  if (values.json) {
    stdout.write(`${JSON.stringify(result, null, 2)}\n`)
  } else {
    if (result.root !== null) stdout.write(detectionTable(detection))
    if (result.reason !== null) {
      stderr.write(
        `${binName}: ${unsupportedMessage(detection, result.reason, cwd)}\n`,
      )
    }
  }
  return result.supported ? exitCodes.ok : exitCodes.unsupported
}

/**
 * Runs `ghostvue` and resolves to the process exit code. Data goes to
 * `stdout`; every message goes to `stderr`, so a script can parse the former.
 */
export async function runCli(options: CliOptions): Promise<number> {
  try {
    return await run(options)
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    options.stderr.write(`${binName}: ${message}\n`)
    if (error instanceof UsageError) return exitCodes.usage
    if (options.env['DEBUG'] === binName && error instanceof Error) {
      options.stderr.write(`${error.stack ?? ''}\n`)
    }
    return exitCodes.internal
  }
}
