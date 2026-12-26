import { type Writable } from 'node:stream'
import { parseArgs, type ParseArgsOptionsConfig } from 'node:util'

import * as z from 'zod'

import { type GhostvueStamp } from './contract.js'
import { type DiagnosticLog, type GhostvueTool } from './tool.js'

/**
 * One-shot lookups: `ghostvue-mcp get-component GhostSelect` (ADR 0015
 * amendment). Each command is one tool called once, for scripts and agents
 * whose host cannot attach an MCP server.
 *
 * Names, options, and help are read from the tool's own descriptor, so a new
 * tool or input needs no second definition here and the two cannot drift.
 */

/** Arguments the program does not understand; the message is one line. */
export class CliUsageError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'CliUsageError'
  }
}

/** `list_components` → `list-components`. */
export function commandName(tool: GhostvueTool): string {
  return tool.name.replaceAll('_', '-')
}

/** `includeSource` → `include-source`, written `--include-source`. */
function optionName(property: string): string {
  return property.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)
}

/** The parts of a tool's draft-07 input properties a command line needs. */
const inputPropertySchema = z.looseObject({
  type: z.enum(['string', 'integer', 'number', 'boolean', 'array']),
  description: z.string().default(''),
  enum: z.array(z.string()).optional(),
  default: z.union([z.string(), z.number(), z.boolean()]).optional(),
  items: z.looseObject({ enum: z.array(z.string()).optional() }).optional(),
})

interface CommandInput extends z.output<typeof inputPropertySchema> {
  readonly property: string
  readonly option: string
}

function commandInputs(tool: GhostvueTool): CommandInput[] {
  return Object.entries(tool.descriptor.inputSchema.properties ?? {}).map(
    ([property, schema]) => ({
      ...inputPropertySchema.parse(schema),
      property,
      option: optionName(property),
    }),
  )
}

/** The input a bare value fills, as in `search-docs "color mode"`. */
function positionalInput(
  tool: GhostvueTool,
  inputs: readonly CommandInput[],
): CommandInput | undefined {
  return inputs.find((input) => input.property === tool.bareInput)
}

/**
 * Text to the JSON type the schema declares. Text that does not convert is
 * passed on unchanged, so the tool's own validation reports it with the same
 * message an MCP client gets.
 */
function toInputValue(
  type: CommandInput['type'],
  value: string | boolean | (string | boolean)[],
): unknown {
  if (typeof value !== 'string') return value
  if (type === 'integer' || type === 'number') {
    const number = Number(value)
    return value.trim() === '' || Number.isNaN(number) ? value : number
  }
  if (type === 'boolean' && (value === 'true' || value === 'false')) {
    return value === 'true'
  }
  return value
}

/** What a command line asks for. */
export interface CommandCall {
  /** Tool arguments. */
  readonly args: Record<string, unknown>
  /** Indent the result for a person to read. */
  readonly pretty: boolean
}

/** The call a command line describes, or `'help'` when it asks for help. */
export function parseCommandArgs(
  tool: GhostvueTool,
  args: readonly string[],
): CommandCall | 'help' {
  const inputs = commandInputs(tool)
  const usageError = (message: string) =>
    // parseArgs messages can span lines.
    new CliUsageError(
      `${message.replace(/\s*\n\s*/g, ' ')} Try ${commandName(tool)} --help.`,
    )

  // Every tool input takes a value, booleans included (`--include-source false`):
  // one rule to learn, and it can express a default-true input's `false`.
  const options: ParseArgsOptionsConfig = {
    help: { type: 'boolean', short: 'h' },
    pretty: { type: 'boolean' },
  }
  for (const { option, type } of inputs) {
    options[option] = { type: 'string', multiple: type === 'array' }
  }

  const parse = () =>
    parseArgs({ args: [...args], options, allowPositionals: true })
  let parsed: ReturnType<typeof parse>
  try {
    parsed = parse()
  } catch (error) {
    if (
      error instanceof TypeError &&
      'code' in error &&
      String(error.code).startsWith('ERR_PARSE_ARGS')
    ) {
      // Node's unknown-option message adds advice about `--` that does not
      // apply here, so keep its first sentence.
      const [reason = error.message] =
        error.code === 'ERR_PARSE_ARGS_UNKNOWN_OPTION'
          ? error.message.split('. ')
          : [error.message]
      throw usageError(/[.?!]$/.test(reason) ? reason : `${reason}.`)
    }
    throw error
  }
  const { values, positionals } = parsed
  if (values['help'] === true) return 'help'

  const toolArgs: Record<string, unknown> = {}
  for (const { property, option, type } of inputs) {
    const value = values[option]
    if (value !== undefined) toolArgs[property] = toInputValue(type, value)
  }

  const positional = positionalInput(tool, inputs)
  const [first, second] = positionals
  const extra = positional === undefined ? first : second
  if (extra !== undefined) {
    const hint = positional === undefined ? '' : ' Quote a value with spaces.'
    throw usageError(`unexpected argument ${JSON.stringify(extra)}.${hint}`)
  }
  if (positional !== undefined && first !== undefined) {
    if (positional.property in toolArgs) {
      throw usageError(
        `${positional.property} is given twice, as ${JSON.stringify(first)} and as --${positional.option}.`,
      )
    }
    toolArgs[positional.property] = toInputValue(positional.type, first)
  }
  return { args: toolArgs, pretty: values['pretty'] === true }
}

/** Help for one command, from the tool's descriptions. */
export function commandHelpText(binName: string, tool: GhostvueTool): string {
  const inputs = commandInputs(tool)
  const positional = positionalInput(tool, inputs)
  const usage = [
    binName,
    commandName(tool),
    ...(positional === undefined ? [] : [`<${positional.option}>`]),
    '[options]',
  ].join(' ')
  const options = inputs.map((input) => {
    const values = input.enum ?? input.items?.enum
    const notes = [
      ...(values === undefined ? [] : [`One of: ${values.join(', ')}.`]),
      ...(input.type === 'array' ? ['Repeat for several.'] : []),
      ...(input.default === undefined
        ? []
        : [`Default: ${String(input.default)}.`]),
    ]
    return `  --${input.option} <${input.type === 'array' ? 'string' : input.type}>\n      ${[input.description, ...notes].join(' ').trim()}`
  })
  return `Usage: ${usage}

${tool.descriptor.description ?? ''}

Prints the result of the ${tool.name} tool as one line of JSON.

Options:
${options.join('\n')}
  --pretty
      Indent the JSON.
`
}

/**
 * Writes one-shot output. A reader that stops early, as in
 * `ghostvue-mcp list-components | head`, closes the pipe; that is not a
 * failure, and without a listener Node would crash on the stream error.
 */
export function writeOutput(stdout: Writable, text: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const onError = (error: Error) => {
      if ('code' in error && error.code === 'EPIPE') resolve()
      else reject(error)
    }
    stdout.once('error', onError)
    stdout.write(text, (error) => {
      // On failure the stream still emits `error` after this callback.
      if (error) return
      stdout.off('error', onError)
      resolve()
    })
  })
}

/**
 * Calls the tool once and resolves to the process exit code. The payload goes
 * to stdout exactly as MCP clients get it in `structuredContent`; a failed
 * call writes the tool's JSON error envelope to stderr and nothing to stdout.
 */
export async function runCommand(options: {
  readonly tool: GhostvueTool
  readonly call: CommandCall
  readonly stamp: GhostvueStamp
  readonly stdout: Writable
  readonly stderr: Writable
  readonly log: DiagnosticLog
}): Promise<number> {
  const { tool, call, stamp, stdout, stderr, log } = options
  const result = await tool.call(call.args, { stamp }, log)
  if (result.isError === true) {
    for (const block of result.content) {
      if (block.type === 'text') stderr.write(`${block.text}\n`)
    }
    return 1
  }
  await writeOutput(
    stdout,
    `${JSON.stringify(result.structuredContent, null, call.pretty ? 2 : undefined)}\n`,
  )
  return 0
}
