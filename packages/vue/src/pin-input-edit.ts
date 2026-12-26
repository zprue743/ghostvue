import type { GhostPinInputCharacters } from './ghost-pin-input'

/** What a code can hold. */
export interface PinInputRule {
  readonly length: number
  readonly characters: GhostPinInputCharacters
}

/** The input just before an edit. */
export interface PinInputSnapshot {
  readonly value: string
  readonly start: number
  readonly end: number
  /** `inputType` of the edit. */
  readonly type: string
}

/** A value and where the caret belongs in it. */
export interface PinInputEdit {
  readonly value: string
  readonly caret: number
}

const FULL_WIDTH = /[\uFF10-\uFF19\uFF21-\uFF3A\uFF41-\uFF5A]/g
/** Distance between a full-width character and its ASCII form. */
const FULL_WIDTH_OFFSET = 0xfee0

/** Makes full-width letters and digits ASCII, then drops what is not allowed. */
function allowedCharacters(text: string, rule: PinInputRule): string {
  return text
    .replace(FULL_WIDTH, (character) =>
      String.fromCharCode(character.charCodeAt(0) - FULL_WIDTH_OFFSET),
    )
    .replace(rule.characters === 'numeric' ? /[^0-9]/g : /[^A-Za-z0-9]/g, '')
}

/** The code in a text: allowed characters only, and at most `length` of them. */
export function toPinValue(text: string, rule: PinInputRule): string {
  return allowedCharacters(text, rule).slice(0, rule.length)
}

/** The text an edit put in, or `undefined` when it did something else. */
function readInsertedText(
  before: PinInputSnapshot,
  raw: string,
): string | undefined {
  const head = before.value.slice(0, before.start)
  const tail = before.value.slice(before.end)
  if (
    !before.type.startsWith('insert') ||
    raw.length < head.length + tail.length ||
    !raw.startsWith(head) ||
    !raw.endsWith(tail)
  ) {
    return undefined
  }
  return raw.slice(head.length, raw.length - tail.length)
}

/**
 * Turns what the browser did to the text into the code after the edit. The
 * browser inserts and pushes the rest along. Here a character replaces the one
 * in its cell, so a correction does not move the others.
 */
export function resolvePinEdit(
  before: PinInputSnapshot,
  raw: string,
  rawCaret: number,
  rule: PinInputRule,
): PinInputEdit {
  const inserted = readInsertedText(before, raw)
  // A deletion, or an undo.
  if (inserted === undefined) {
    return { value: toPinValue(raw, rule), caret: rawCaret }
  }

  const text = allowedCharacters(inserted, rule)
  if (!text) return { value: before.value, caret: before.start }

  // Also a code that a phone fills in as typed text.
  if (inserted.length > 1 && text.length >= rule.length) {
    return { value: text.slice(0, rule.length), caret: rule.length }
  }

  const pasted =
    before.type === 'insertFromPaste' || before.type === 'insertFromDrop'
  // With the caret after a full code, a paste goes to the last cell. Typing
  // there changes nothing, so a stray extra digit is harmless.
  const start = pasted ? Math.min(before.start, rule.length - 1) : before.start
  // One selected character is the active cell, not a selection to replace.
  const hasRange = before.end - before.start > 1
  let rest = before.value.slice(start + text.length)
  if (hasRange) rest = before.value.slice(before.end)
  else if (pasted) rest = ''

  const value = (before.value.slice(0, start) + text + rest).slice(
    0,
    rule.length,
  )
  return { value, caret: Math.min(start + text.length, value.length) }
}
