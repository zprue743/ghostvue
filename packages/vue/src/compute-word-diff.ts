import { computeLineDiff } from '@ghostvue/core/diff'

import type { GhostDiffLine } from './ghost-diff'

/** One part of a line; neighbors never have the same `changed`. */
export interface WordDiffPart {
  text: string
  changed: boolean
}

/** Longest line, in UTF-16 code units, whose words are compared. */
export const WORD_DIFF_MAX_LENGTH = 5000

/*
 * What is compared and marked as one piece (docs/components/diff-spec.md,
 * "Changed words"), in this order: white space; a Chinese character, hiragana
 * or katakana; any other run of letters, digits, combining marks and
 * underscores; a flag of two regional indicators; an emoji with its skin tone
 * and everything joined to it; one other character. Combining marks stay with
 * the character before them. The rules are fixed instead of asking
 * `Intl.Segmenter`, whose word lists differ between servers and browsers.
 */
function createWordPattern(): RegExp {
  const cjk = '\\p{Script=Han}\\p{Script=Hiragana}\\p{Script=Katakana}'
  // Tag characters spell the flags of regions such as Scotland.
  const emoji =
    '\\p{Extended_Pictographic}[\\p{M}\\p{Emoji_Modifier}\\u{E0020}-\\u{E007F}]*'
  return new RegExp(
    `\\s+|[${cjk}]\\p{M}*|(?:(?![${cjk}])[\\p{L}\\p{N}\\p{M}_])+|\\p{Regional_Indicator}{2}|${emoji}(?:\\u200D${emoji})*|[^]\\p{M}*`,
    'gu',
  )
}
// Marked as pure, so bundles without this comparison leave the pattern out.
const WORDS = /* @__PURE__ */ createWordPattern()

const visibleLength = (text: string) => text.replace(/\s/g, '').length

/** The parts of a line, with what its counterpart does not have as changed. */
export function computeWordDiff(line: GhostDiffLine): WordDiffPart[] {
  const { text, counterpart, change } = line
  const plain = [{ text, changed: false }]
  if (
    counterpart === null ||
    Math.max(text.length, counterpart.length) > WORD_DIFF_MAX_LENGTH
  ) {
    return plain
  }

  // Always from the old to the new line, so both agree on what stayed. A line
  // has no line break, so the words can be compared as the lines of a text.
  const words = (value: string) => (value.match(WORDS) ?? []).join('\n')
  const isOld = change === 'removed'
  const { lines } = isOld
    ? computeLineDiff(words(text), words(counterpart))
    : computeLineDiff(words(counterpart), words(text))

  const parts: WordDiffPart[] = []
  let unchanged = 0
  for (const word of lines) {
    const changed = word.change !== 'unchanged'
    if (changed && word.change !== change) continue
    if (!changed) unchanged += visibleLength(word.text)
    const last = parts.at(-1)
    if (last?.changed === changed) last.text += word.text
    else parts.push({ text: word.text, changed })
  }
  // With little in common, marks would cover the line instead of explaining it.
  const longer = Math.max(visibleLength(text), visibleLength(counterpart))
  return unchanged * 3 < longer ? plain : parts
}
