/**
 * Reads the instructions for app builders that `@ghostvue/mcp` ships
 * (`packages/mcp/SKILL.md`), so that checks run the commands and build the
 * files that the text shows, instead of a second copy of them.
 */
import { extractFences } from './ai-agents-guide.js'

/** Repository-relative path of the instructions. */
export const CONSUMER_SKILL_PATH = 'packages/mcp/SKILL.md'

/** Path in the published package. */
export const PUBLISHED_SKILL_PATH = 'dist/SKILL.md'

/**
 * The fields between the two `---` lines. Every value is one line of text.
 *
 * @param {string} markdown
 * @returns {Record<string, string>}
 */
export function skillFields(markdown) {
  const block = /^---\n([\s\S]*?)\n---\n/u.exec(markdown)?.[1]
  if (block === undefined) throw new Error('The skill has no fields.')
  return Object.fromEntries(
    block.split('\n').map((line) => {
      const field = /^([a-z][a-z-]*): (\S.*)$/u.exec(line)
      if (!field) throw new Error(`Not a one-line field: ${line}`)
      return [field[1], field[2]]
    }),
  )
}

/**
 * Arguments of every `npx ghostvue-mcp …` command, in the order of the text.
 *
 * @param {string} markdown
 * @returns {string[][]}
 */
export function skillLookups(markdown) {
  return [...markdown.matchAll(/npx ghostvue-mcp ([^\n`]+)/gu)].map(
    ([, command = '']) =>
      [...command.matchAll(/"([^"]*)"|(\S+)/gu)].map(
        ([, quoted, word]) => quoted ?? word ?? '',
      ),
  )
}

/**
 * The files of the app that the text builds, by path. A code block names its
 * file in a comment on the first line.
 *
 * @param {string} markdown
 * @returns {Record<string, string>}
 */
export function skillFiles(markdown) {
  /** @type {Record<string, string>} */
  const files = {}
  for (const { body } of extractFences(markdown)) {
    const named = /^(?:\/\/ (\S+)|<!-- (\S+) -->)\n([\s\S]+)$/u.exec(body)
    const path = named?.[1] ?? named?.[2]
    if (path) files[path] = `${String(named?.[3])}\n`
  }
  return files
}
