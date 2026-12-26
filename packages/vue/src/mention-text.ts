import type { GhostMentionTrigger } from './ghost-mention'

/** The trigger text in front of the caret. */
export interface MentionMatch {
  readonly char: string
  /** Position of the trigger character. */
  readonly start: number
  readonly query: string
}

/** A replaced range: `start` to `oldEnd` became `start` to `newEnd`. */
export interface TextEdit {
  readonly start: number
  readonly oldEnd: number
  readonly newEnd: number
}

// Opening brackets and opening quotes of any script, plus the ASCII quotes and
// `<`, which Unicode does not class as opening punctuation.
const OPENING = /[\p{Ps}\p{Pi}"'`<]/u

function isAllowedAt(
  text: string,
  index: number,
  at: GhostMentionTrigger['at'],
): boolean {
  const before = text.charAt(index - 1)
  if (index === 0 || before === '\n') {
    return true
  }
  return at !== 'line' && (/\s/.test(before) || OPENING.test(before))
}

/**
 * Finds the trigger text that ends at `caret`: the nearest trigger in an
 * allowed place, then no whitespace up to the caret.
 */
export function findMention(
  text: string,
  caret: number,
  triggers: readonly GhostMentionTrigger[],
): MentionMatch | undefined {
  for (let start = caret - 1; start >= 0; start -= 1) {
    if (/\s/.test(text.charAt(start))) {
      return undefined
    }
    const trigger = triggers.find(
      ({ char, at }) =>
        char !== '' &&
        start + char.length <= caret &&
        text.startsWith(char, start) &&
        isAllowedAt(text, start, at),
    )
    if (trigger) {
      const { char } = trigger
      return { char, start, query: text.slice(start + char.length, caret) }
    }
  }
  return undefined
}

/**
 * The edit that turned `before` into `after`. An edit ends at the caret, which
 * tells apart edits that give the same text, such as typing `@` before or
 * after another `@`.
 */
export function findEdit(
  before: string,
  after: string,
  caret: number,
): TextEdit {
  const shorter = Math.min(before.length, after.length)
  const longestTail = Math.min(shorter, after.length - caret)
  let tail = 0
  while (
    tail < longestTail &&
    before.charAt(before.length - 1 - tail) ===
      after.charAt(after.length - 1 - tail)
  ) {
    tail += 1
  }
  let start = 0
  while (
    start < shorter - tail &&
    before.charAt(start) === after.charAt(start)
  ) {
    start += 1
  }
  return { start, oldEnd: before.length - tail, newEnd: after.length - tail }
}

/** Where the character at `index` is after `edit`, if it is still there. */
export function moveThroughEdit(
  index: number,
  edit: TextEdit,
): number | undefined {
  if (index < edit.start) {
    return index
  }
  return index < edit.oldEnd ? undefined : index + edit.newEnd - edit.oldEnd
}
