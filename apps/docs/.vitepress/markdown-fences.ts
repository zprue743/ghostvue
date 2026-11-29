/**
 * Walk markdown, transforming only the text that sits outside fenced code.
 * Docs processors that rewrite `<GhostExample>` must skip quoted illustrations.
 * `start` is the chunk's offset in `markdown`, for callers that must relate
 * chunks to the whole page (for example an HTML comment that spans a fence).
 *
 * Fences follow CommonMark (https://spec.commonmark.org/0.31.2/#fenced-code-blocks),
 * as markdown-it renders them: an opening or closing marker may be indented by
 * up to three spaces, and a backtick fence's info string may not contain a
 * backtick. Four spaces would make an indented code block, which is out of
 * scope here; without the 0-3 space allowance a quoted `<GhostExample>` in an
 * indented fence would be treated as live.
 *
 * A fence may also sit inside a blockquote (`> ```md`). Its content and closing
 * lines carry the same `>` markers, and a line with fewer markers ends the
 * blockquote and the fence with it. Without this, a quoted tag inside the
 * blockquote would be expanded into unquoted lines that split the code block.
 * Other containers (list items nested past three spaces) are out of scope.
 */
export function mapOutsideFences(
  markdown: string,
  transform: (chunk: string, start: number) => string,
): string {
  let result = ''
  let index = 0

  while (index < markdown.length) {
    const fence = fenceAt(markdown, index)
    if (!fence) {
      const nextFence = findNextFence(markdown, index + 1)
      const end = nextFence ?? markdown.length
      result += transform(markdown.slice(index, end), index)
      index = end
      continue
    }

    const closeEnd = closingFenceEnd(
      markdown,
      fence.contentStart,
      fence.char,
      fence.length,
      fence.depth,
    )
    result += markdown.slice(index, closeEnd)
    index = closeEnd
  }

  return result
}

/**
 * Index after `depth` blockquote markers (each up to three spaces, `>`, and
 * one optional space) at the start of a line, or undefined when the line has
 * fewer. With no `depth`, every marker on the line is consumed.
 */
function skipQuoteMarkers(
  markdown: string,
  lineStart: number,
  depth = Number.POSITIVE_INFINITY,
): { end: number; depth: number } | undefined {
  let cursor = lineStart
  let count = 0
  while (count < depth) {
    const marker = skipFenceIndent(markdown, cursor)
    if (markdown[marker] !== '>') break
    cursor = markdown[marker + 1] === ' ' ? marker + 2 : marker + 1
    count += 1
  }
  if (depth !== Number.POSITIVE_INFINITY && count < depth) {
    return undefined
  }
  return { end: cursor, depth: count }
}

/** Index after the 0-3 spaces CommonMark allows before a fence marker. */
function skipFenceIndent(markdown: string, lineStart: number): number {
  let cursor = lineStart
  while (cursor - lineStart < 3 && markdown[cursor] === ' ') {
    cursor += 1
  }
  return cursor
}

function fenceAt(
  markdown: string,
  index: number,
):
  | { char: '`' | '~'; length: number; contentStart: number; depth: number }
  | undefined {
  if (index !== 0 && markdown[index - 1] !== '\n') {
    return undefined
  }

  const quote = skipQuoteMarkers(markdown, index)
  const markerStart = skipFenceIndent(markdown, quote?.end ?? index)
  const char = markdown[markerStart]
  if (char !== '`' && char !== '~') {
    return undefined
  }

  let length = 0
  while (markdown[markerStart + length] === char) {
    length += 1
  }
  if (length < 3) {
    return undefined
  }

  const lineEnd = markdown.indexOf('\n', markerStart)
  // A backtick in the info string makes the line inline code, not a fence.
  const info = markdown.slice(
    markerStart + length,
    lineEnd === -1 ? markdown.length : lineEnd,
  )
  if (char === '`' && info.includes('`')) {
    return undefined
  }

  return {
    char,
    length,
    contentStart: lineEnd === -1 ? markdown.length : lineEnd + 1,
    depth: quote?.depth ?? 0,
  }
}

function findNextFence(markdown: string, from: number): number | undefined {
  for (let index = from; index < markdown.length; index += 1) {
    if (fenceAt(markdown, index)) {
      return index
    }
  }

  return undefined
}

function closingFenceEnd(
  markdown: string,
  from: number,
  char: '`' | '~',
  minLength: number,
  depth: number,
): number {
  for (let index = from; index < markdown.length; index += 1) {
    if (index !== 0 && markdown[index - 1] !== '\n') {
      continue
    }

    const quote = skipQuoteMarkers(markdown, index, depth)
    if (!quote) {
      // Fewer `>` markers end the blockquote, which closes its fence here.
      return index
    }
    const markerStart = skipFenceIndent(markdown, quote.end)
    let length = 0
    while (markdown[markerStart + length] === char) {
      length += 1
    }
    if (length < minLength) {
      continue
    }

    let cursor = markerStart + length
    while (markdown[cursor] === ' ' || markdown[cursor] === '\t') {
      cursor += 1
    }
    if (markdown[cursor] === undefined || markdown[cursor] === '\n') {
      return markdown[cursor] === '\n' ? cursor + 1 : cursor
    }
  }

  return markdown.length
}
