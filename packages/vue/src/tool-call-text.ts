/** Controls, format characters, separators and blanks that show as nothing. */
const INVISIBLE =
  /(?![\n\t ])[\p{Cc}\p{Cf}\p{Cs}\p{Z}\p{Default_Ignorable_Code_Point}\u2800]/gu

const BIDI_CONTROL = /\p{Bidi_Control}/gu

function writeEscape(character: string): string {
  const hex = (character.codePointAt(0) ?? 0).toString(16)
  return hex.length > 4 ? `\\u{${hex}}` : `\\u${hex.padStart(4, '0')}`
}

/**
 * Writes every invisible or control character except a line break and a tab as
 * an escape, because it can make a command read differently from what it does.
 */
export function escapeInvisible(text: string): string {
  return text.replace(INVISIBLE, writeEscape)
}

/** Writes only the characters that reorder the text around them as escapes. */
export function escapeBidiControls(text: string): string {
  return text.replace(BIDI_CONTROL, writeEscape)
}

/**
 * A tool's input or result as text: a string as it is, anything else as
 * indented JSON. `undefined` when it cannot be written.
 */
export function writePayload(value: unknown): string | undefined {
  // The HTML parser turns \r\n into \n, so server and client text agree.
  if (typeof value === 'string') return value.replaceAll('\r\n', '\n')
  try {
    return writeJson(value)
  } catch {
    // Circular, a getter or toJSON that throws, or nested too deeply.
    return undefined
  }
}

function writeJson(value: unknown): string | undefined {
  const bigInts: string[] = []
  const text = stringify(value, (digits) => {
    bigInts.push(digits)
    return ''
  })
  if (bigInts.length === 0 || text === undefined) return text

  // JSON has no way to write a bigint, so each goes in as a marked string whose
  // quotes come off again. The mark occurs nowhere else in the text.
  let mark = '~'
  while (text.includes(mark)) mark += '~'
  return stringify(value, (digits) => mark + digits)?.replace(
    new RegExp(`"${mark}(-?\\d+)"`, 'g'),
    '$1',
  )
}

function stringify(
  value: unknown,
  writeBigInt: (digits: string) => string,
): string | undefined {
  return JSON.stringify(
    value,
    (_key, member: unknown) =>
      typeof member === 'bigint' ? writeBigInt(String(member)) : member,
    2,
  )
}
