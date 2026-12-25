/** Text before a period that does not end a sentence. */
const abbreviation = /\b(?:e\.g|i\.e|etc|vs)\.$/u

/**
 * The first sentence of a description, on one line. Compact answers carry
 * this instead of the whole text (MCP compact contract, section 4). A sentence
 * ends at `.`, `!`, or `?` when the next one starts with a capital, a digit,
 * or a code span, so `tokens.json` and `e.g. Grid` do not end it.
 */
export function firstSentence(text: string): string {
  const line = text.replace(/\s+/gu, ' ').trim()
  for (const end of line.matchAll(/[.!?][)"'”’]*(?= [\p{Lu}\d`("“])/gu)) {
    const sentence = line.slice(0, end.index + end[0].length)
    if (!abbreviation.test(sentence)) return sentence
  }
  return line
}

/** UTF-8 bytes of a value as JSON, the unit of every response limit. */
export function jsonBytes(value: unknown): number {
  return Buffer.byteLength(JSON.stringify(value), 'utf8')
}
