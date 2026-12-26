import { jsonBytes } from './compact.js'

/**
 * Reads one bundled docs page in parts for `get_doc` (compact contract §5).
 * Pure functions only: a page is split into units, a section is a run of
 * units, and an answer takes as many units as fit.
 *
 * A unit is the smallest text an answer can end after: a heading, a code
 * block, one list item, one table row with its header, or one paragraph line.
 */
interface DocsUnit {
  readonly text: string
  /** Text between this unit and the one before it. */
  readonly join: string
  /** Units of one Markdown block share a number and stay together if possible. */
  readonly block: number
  /** Header rows to repeat when an answer starts at this table row. */
  readonly header?: string
  /** Set on a heading. */
  readonly heading?: DocsHeading
}

export type DocsUnits = readonly DocsUnit[]

/** One heading of a page, with the anchor the docs site gives it. */
export interface DocsHeading {
  readonly level: number
  /** Heading text without Markdown. */
  readonly text: string
  readonly anchor: string
}

/** A page or section, ready to be read in parts. */
export interface DocsContent {
  readonly units: DocsUnits
  readonly headings: readonly DocsHeading[]
}

const fenceStart = /^\s*(`{3,}|~{3,})(.*)$/u
const headingLine = /^(#{1,6})\s+(.*?)\s*#*$/u
const quoteLine = /^\s*>/u
const tableDivider = /^\s*\|?\s*:?-+:?\s*(?:\|\s*:?-+:?\s*)*\|?\s*$/u
const listItem = /^(\s*)(?:[-*+]|\d+[.)])\s/u
const customAnchor = /\s*\{#([\w-]+)\}$/u

/** Unit before headings are numbered and blocks are counted. */
interface RawUnit {
  readonly text: string
  readonly join: string
  readonly startsBlock: boolean
  readonly header?: string
  readonly headingSource?: { readonly level: number; readonly text: string }
}

/**
 * Splits a page body into units.
 *
 * `exampleId` returns the id of the shipped example with exactly this source.
 * The docs embed whole examples, some above 25 KB. `get_examples` already
 * returns them by id, so a page names the example instead of repeating it.
 *
 * Comments and the spaces that align table columns are left out. Everything
 * else is served as written.
 */
export function parseDocsPage(
  body: string,
  exampleId: (source: string) => string | undefined,
): DocsContent {
  const anchors = new Set<string>()
  const headings: DocsHeading[] = []
  let block = -1
  const units = splitUnits(body.split(/\r?\n/u), exampleId).map(
    ({ startsBlock, headingSource, ...unit }): DocsUnit => {
      if (startsBlock) block += 1
      if (headingSource === undefined) return { ...unit, block }
      const heading = nameHeading(headingSource, anchors)
      headings.push(heading)
      return { ...unit, block, heading }
    },
  )
  return { units, headings }
}

function splitUnits(
  lines: readonly string[],
  exampleId: (source: string) => string | undefined,
): RawUnit[] {
  const units: RawUnit[] = []
  let blankBefore = false
  const add = (
    parts: readonly (Omit<RawUnit, 'join' | 'startsBlock'> & {
      readonly join?: string
      readonly startsBlock?: boolean
    })[],
  ) => {
    for (const [index, part] of parts.entries()) {
      const outer = units.length === 0 ? '' : blankBefore ? '\n\n' : '\n'
      units.push({
        ...part,
        join: index === 0 ? outer : (part.join ?? '\n'),
        startsBlock: index === 0 || (part.startsBlock ?? false),
      })
    }
    blankBefore = false
  }

  let index = 0
  /** Takes lines from `index` while `belongs` holds. */
  const takeWhile = (belongs: (line: string) => boolean): string[] => {
    const start = index
    while (index < lines.length && belongs(lines[index] ?? '')) index += 1
    return lines.slice(start, index)
  }

  while (index < lines.length) {
    const line = lines[index] ?? ''
    if (line.trim() === '') {
      blankBefore = true
      index += 1
      continue
    }

    const fence = fenceStart.exec(line)
    if (fence !== null) {
      const [, marker = '', info = ''] = fence
      index += 1
      const code = takeWhile((next) => !closesFence(next, marker))
      const end = lines[index]
      index += 1
      const id =
        info.trim() === 'vue' ? exampleId(code.join('\n').trimEnd()) : undefined
      add([
        {
          text:
            id === undefined
              ? [line, ...code, ...(end === undefined ? [] : [end])].join('\n')
              : `Example \`${id}\`: call \`get_examples\` with this id for its source.`,
        },
      ])
      continue
    }

    if (line.trimStart().startsWith('<!--')) {
      takeWhile((next) => !next.includes('-->'))
      index += 1
      continue
    }

    const heading = headingLine.exec(line)
    if (heading !== null) {
      const [, marks = '', text = ''] = heading
      index += 1
      add([{ text: line, headingSource: { level: marks.length, text } }])
      continue
    }

    if (quoteLine.test(line)) {
      const quoted = takeWhile((next) => quoteLine.test(next))
      add(
        splitUnits(
          quoted.map((next) => next.replace(/^\s*> ?/u, '')),
          exampleId,
        ).map((unit, position) => ({
          text: quote(unit.text),
          join: unit.join === '\n\n' ? '\n>\n' : unit.join,
          startsBlock: position === 0,
          ...(unit.header === undefined ? {} : { header: quote(unit.header) }),
        })),
      )
      continue
    }

    if (line.includes('|') && tableDivider.test(lines[index + 1] ?? '')) {
      const rows = takeWhile((next) => next.includes('|')).map(trimRow)
      const header = rows.slice(0, 2).join('\n')
      const [first, ...rest] = rows.slice(2)
      add([
        { text: first === undefined ? header : `${header}\n${first}` },
        ...rest.map((text) => ({ text, header })),
      ])
      continue
    }

    const item = listItem.exec(line)
    const text = takeWhile(
      (next) =>
        next.trim() !== '' &&
        !fenceStart.test(next) &&
        !headingLine.test(next) &&
        !quoteLine.test(next),
    )
    const parts = item === null ? text : splitItems(text, item[1] ?? '')
    add(parts.map((part) => ({ text: part })))
  }
  return units
}

function closesFence(line: string, marker: string): boolean {
  const text = line.trim()
  return (
    text.length >= marker.length &&
    text === (marker[0] ?? '').repeat(text.length)
  )
}

function quote(text: string): string {
  return text.replace(/^/gmu, '> ').replace(/^> $/gmu, '>')
}

/** One table row without the spaces and dashes that align columns. */
function trimRow(row: string): string {
  return tableDivider.test(row)
    ? row.replace(/-{3,}/gu, '---').replace(/ {2,}/gu, ' ')
    : row.replace(/ {2,}/gu, ' ')
}

/** Items of the outermost list in `lines`, each with what is nested in it. */
function splitItems(lines: readonly string[], indent: string): string[] {
  const items: string[][] = []
  for (const line of lines) {
    const own = listItem.exec(line)?.[1] === indent
    const current = items.at(-1)
    if (own || current === undefined) items.push([line])
    else current.push(line)
  }
  return items.map((item) => item.join('\n'))
}

/**
 * Text and anchor of a heading as VitePress writes them. The integration test
 * compares every heading of the docs with VitePress's own renderer.
 */
function nameHeading(
  source: { readonly level: number; readonly text: string },
  taken: Set<string>,
): DocsHeading {
  const custom = customAnchor.exec(source.text)?.[1]
  const text = plainText(source.text.replace(customAnchor, ''))
  const base = custom ?? slugify(text)
  let anchor = base
  for (let copy = 1; taken.has(anchor); copy += 1) {
    anchor = `${base}-${String(copy)}`
  }
  taken.add(anchor)
  return { level: source.level, text, anchor }
}

/** Heading text without inline Markdown; code spans keep their content. */
function plainText(markdown: string): string {
  return markdown
    .split(/(`+[^`]+`+)/u)
    .map((part) =>
      part.startsWith('`')
        ? part.replace(/^`+ ?| ?`+$/gu, '')
        : part
            .replace(/!?\[([^\]]*)\]\([^)]*\)/gu, '$1')
            .replace(/(\*{1,3}|(?<!\w)_{1,3})(\S(?:.*?\S)?)\1/gu, '$2')
            // Once, as VitePress does: `<<b>b>` reads as `<b>`. This is plain
            // text for a JSON answer and must not be inserted into a page.
            .split(/<\/?[a-z][^>]*>/iu)
            .join('')
            .replace(/\\([\\`*_{}[\]()#+.!|<>-])/gu, '$1'),
    )
    .join('')
    .trim()
}

/** VitePress's default heading slug (`@mdit-vue/shared`). */
function slugify(text: string): string {
  return (
    text
      .normalize('NFKD')
      .replace(/[\u0300-\u036F]/gu, '')
      // eslint-disable-next-line no-control-regex -- same rule as VitePress
      .replace(/[\u0000-\u001F]/gu, '')
      .replace(/[\s~`!@#$%^&*()\-_+=[\]{}|\\;:"'“”‘’<>,.?/]+/gu, '-')
      .replace(/^-+|-+$/gu, '')
      .replace(/^(\d)/u, '_$1')
      .toLowerCase()
  )
}

/** The heading with `anchor` and everything up to the next one of its level. */
export function findSection(
  page: DocsContent,
  anchor: string,
): DocsContent | undefined {
  const start = page.units.findIndex((unit) => unit.heading?.anchor === anchor)
  const level = page.units[start]?.heading?.level
  if (level === undefined) return undefined
  const length = page.units
    .slice(start + 1)
    .findIndex(({ heading }) => heading !== undefined && heading.level <= level)
  const units = page.units.slice(
    start,
    length === -1 ? undefined : start + 1 + length,
  )
  return {
    units,
    headings: units
      .slice(1)
      .flatMap(({ heading }) => (heading === undefined ? [] : [heading])),
  }
}

/** Room for one answer's text, in bytes of its JSON string. */
export interface DocsRoom {
  readonly room: number
  /** Room of a following answer, which has no heading list. */
  readonly emptyRoom: number
}

/** Text from unit `start`, and the unit the next answer starts at. */
export function readUnits(
  units: DocsUnits,
  start: number,
  { room, emptyRoom }: DocsRoom,
): { readonly text: string; readonly next: number | undefined } {
  const fits = (from: number, end: number, limit: number) =>
    jsonBytes(joinUnits(units.slice(from, end))) <= limit

  let end = start
  while (end < units.length) {
    const block = units[end]?.block
    let blockEnd = end + 1
    while (units[blockEnd]?.block === block) blockEnd += 1
    if (fits(start, blockEnd, room)) {
      end = blockEnd
      continue
    }
    // A block that fits an answer of its own is not cut for the space left.
    if (end > start && fits(end, blockEnd, emptyRoom)) break
    while (end < blockEnd && fits(start, end + 1, room)) end += 1
    break
  }
  // A unit above the limit is returned whole rather than cut.
  end = Math.max(end, start + 1)

  if (end < units.length) {
    let last = end
    while (last > start && units[last - 1]?.heading !== undefined) last -= 1
    // A heading belongs with the text below it, on the next page.
    if (last > start) end = last
  }
  return {
    text: joinUnits(units.slice(start, end)),
    next: end < units.length ? end : undefined,
  }
}

function joinUnits(units: DocsUnits): string {
  return units
    .map(({ text, join, header }, index) =>
      index > 0
        ? join + text
        : header === undefined
          ? text
          : `${header}\n${text}`,
    )
    .join('')
}

/**
 * Headings as Markdown with their anchors. A list above `maxBytes` leaves out
 * the deepest levels first and always keeps the top one.
 */
export function listHeadings(
  headings: readonly DocsHeading[],
  maxBytes: number,
): string[] {
  const top = Math.min(...headings.map(({ level }) => level))
  let deepest = Math.max(...headings.map(({ level }) => level))
  for (;;) {
    const lines = headings
      .filter(({ level }) => level <= deepest)
      .map(
        ({ level, text, anchor }) =>
          `${'#'.repeat(level)} ${text} {#${anchor}}`,
      )
    if (deepest <= top || jsonBytes(lines) <= maxBytes) return lines
    deepest -= 1
  }
}
