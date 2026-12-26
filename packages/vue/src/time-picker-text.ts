/**
 * Localized text of a time of day for GhostTimePicker: one formatter and one
 * reader per locale and hour cycle. Not exported from the barrel.
 */

/** A time of day in whole minutes since midnight. */
export type Minutes = number

export const MINUTES_PER_DAY = 1440
const HALF_DAY = 720

/**
 * What a text says. Two readings mean a 12-hour time without AM or PM, the
 * morning first. No reading means the text is not a time.
 */
export type TimeReadings =
  readonly [] | readonly [Minutes] | readonly [Minutes, Minutes]

export interface TimeText {
  readonly hourCycle: 'h12' | 'h23'
  readonly format: (minutes: Minutes) => string
  readonly read: (text: string) => TimeReadings
}

type HalfOfDay = 'am' | 'pm'

/** Words accepted in every locale, as `compact` writes them. */
const COMMON_HALVES: Readonly<Record<string, HalfOfDay>> = {
  a: 'am',
  am: 'am',
  p: 'pm',
  pm: 'pm',
}

const TIME_RE = /^(\D*?)(\d{1,4})(?:(\D+)(\d{2}))?(\D*)$/

/** Letters only, so `p. m.`, `P.M.` and `pm` are one word. */
function compact(text: string): string {
  return text.replace(/[\s.]/g, '')
}

/** Formatters disagree on the space before AM or PM; a keyboard has one. */
function plainSpaces(text: string): string {
  return text.replace(/[\u00a0\u2009\u202f]/g, ' ')
}

type HourCycle = TimeText['hourCycle']

function createFormatter(
  locale: string,
  options: Intl.DateTimeFormatOptions,
): Intl.DateTimeFormat {
  return new Intl.DateTimeFormat(locale, { ...options, timeZone: 'UTC' })
}

function createCycleFormatter(
  locale: string,
  hourCycle: HourCycle,
): Intl.DateTimeFormat {
  // `timeStyle` alone would be the locale's short time, but it writes words
  // such as "early morning" for AM in some locales. It only tells whether the
  // locale writes 9:00 or 09:00.
  const shortTime = createFormatter(locale, { timeStyle: 'short', hourCycle })
  const hour = shortTime
    .formatToParts(instant(60))
    .find((part) => part.type === 'hour')
  const isPadded = hourCycle === 'h23' && hour?.value.length === 2
  return createFormatter(locale, {
    hour: isPadded ? '2-digit' : 'numeric',
    minute: '2-digit',
    hourCycle,
  })
}

/** An instant whose UTC clock shows `minutes`. The date is never shown. */
function instant(minutes: Minutes): number {
  return minutes * 60_000
}

function createTimeText(
  locale: string,
  requestedCycle: HourCycle | undefined,
): TimeText {
  const hourCycle =
    requestedCycle ??
    (createFormatter(locale, { hour: 'numeric' })
      .resolvedOptions()
      .hourCycle?.startsWith('h1')
      ? 'h12'
      : 'h23')
  // Both, because the words of the other cycle are accepted too.
  const formatters = {
    h12: createCycleFormatter(locale, 'h12'),
    h23: createCycleFormatter(locale, 'h23'),
  }

  const localDigits = new Intl.NumberFormat(locale, {
    useGrouping: false,
  }).format(9876543210)
  const digits = new Map(
    Array.from(localDigits, (digit, index) => [digit, String(9 - index)]),
  )

  /** One spelling for text that means the same. */
  function normalize(text: string): string {
    return Array.from(text, (character) => digits.get(character) ?? character)
      .join('')
      .normalize('NFKC')
      .replace(/[\u200e\u200f\u061c]/g, '')
      .toLowerCase()
      .trim()
  }

  const separators = new Set([':', '.', 'h'])
  /** Text around the digits: which half it names, or `null` for neither. */
  const words = new Map<string, HalfOfDay | null>([['', null]])
  for (const formatter of Object.values(formatters)) {
    for (const half of ['am', 'pm'] as const) {
      const sample = formatter.formatToParts(
        instant(half === 'am' ? 60 : 60 + HALF_DAY),
      )
      const [, before = '', , separator = '', , after = ''] =
        TIME_RE.exec(normalize(sample.map((part) => part.value).join(''))) ?? []
      separators.add(separator.trim())
      const period = sample.find((part) => part.type === 'dayPeriod')
      const named = period ? compact(normalize(period.value)) : undefined
      for (const text of [compact(before), compact(after)]) {
        words.set(text, named && text.includes(named) ? half : null)
      }
      if (named) words.set(named, half)
    }
  }
  for (const [word, half] of Object.entries(COMMON_HALVES)) {
    words.set(word, half)
  }

  function read(text: string): TimeReadings {
    const [, before = '', lead = '', separator, tail, after = ''] =
      TIME_RE.exec(normalize(text)) ?? []
    if (!lead) return []
    // Without a separator the last two of three or four digits are minutes.
    const hasJoinedMinutes = tail === undefined && lead.length > 2
    if (
      separator !== undefined &&
      (lead.length > 2 || !separators.has(separator.trim()))
    ) {
      return []
    }
    const hour = Number(hasJoinedMinutes ? lead.slice(0, -2) : lead)
    const minute = Number(hasJoinedMinutes ? lead.slice(-2) : (tail ?? 0))
    const first = words.get(compact(before))
    const last = words.get(compact(after))
    // Unknown words, or a half of the day on both sides.
    if (first === undefined || last === undefined || (first && last)) return []
    if (hour > 23 || minute > 59) return []

    const half = first ?? last
    const isTwelveHour = hour >= 1 && hour <= 12
    if (half) {
      if (!isTwelveHour) return []
      return [(hour % 12) * 60 + minute + (half === 'pm' ? HALF_DAY : 0)]
    }
    if (hourCycle === 'h23' || !isTwelveHour) return [hour * 60 + minute]
    const morning = (hour % 12) * 60 + minute
    return [morning, morning + HALF_DAY]
  }

  return {
    hourCycle,
    format: (minutes) =>
      plainSpaces(formatters[hourCycle].format(instant(minutes))),
    read,
  }
}

const cache = new Map<string, TimeText>()

/** The text rules of a locale, built once. */
export function getTimeText(
  locale: string,
  hourCycle: HourCycle | undefined,
): TimeText {
  const key = `${locale}|${hourCycle ?? ''}`
  let text = cache.get(key)
  if (!text) {
    text = createTimeText(locale, hourCycle)
    cache.set(key, text)
  }
  return text
}
