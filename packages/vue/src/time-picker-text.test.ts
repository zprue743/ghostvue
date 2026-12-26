/** @vitest-environment node */

import { describe, expect, it } from 'vitest'

import { getTimeText } from './time-picker-text'

const at = (hour: number, minute = 0) => hour * 60 + minute

const LOCALES = [
  'en-US',
  'en-GB',
  'de-DE',
  'cs-CZ',
  'fr-CA',
  'es-ES',
  'es-MX',
  'ar-EG',
  'fa-IR',
  'fi-FI',
  'bg-BG',
  'ja-JP',
  'ko-KR',
  'zh-TW',
  'tr-TR',
  'hu-HU',
  'my-MM',
  'dz',
  'ee',
]

describe('time picker text', () => {
  it.each(
    LOCALES.flatMap((locale) => [
      [locale, 'h12'] as const,
      [locale, 'h23'] as const,
    ]),
  )('reads back every time it writes in %s with %s', (locale, hourCycle) => {
    const text = getTimeText(locale, hourCycle)
    for (let hour = 0; hour < 24; hour += 1) {
      for (const minute of [0, 5, 59]) {
        const written = text.format(at(hour, minute))
        expect(text.read(written), written).toEqual([at(hour, minute)])
      }
    }
  })

  it('follows the locale without an hour cycle', () => {
    expect(getTimeText('en-US', undefined).hourCycle).toBe('h12')
    expect(getTimeText('de-DE', undefined).hourCycle).toBe('h23')
    expect(getTimeText('ja-JP-u-hc-h11', undefined).hourCycle).toBe('h12')
    expect(getTimeText('ja-JP-u-hc-h11', undefined).format(at(12, 30))).toBe(
      '午後12:30',
    )
  })

  it.each([
    ['en-US', '9:05 AM'],
    ['en-GB', '09:05'],
    ['de-DE', '09:05'],
    ['es-ES', '9:05'],
    ['zh-TW', '上午9:05'],
  ])('writes the short time of %s', (locale, text) => {
    expect(getTimeText(locale, undefined).format(at(9, 5))).toBe(text)
  })

  it('writes a plain space before AM or PM', () => {
    expect(getTimeText('en-US', undefined).format(at(14, 30))).toBe('2:30 PM')
    expect(getTimeText('es-ES', 'h12').format(at(14, 30))).toBe('2:30 p. m.')
  })

  it.each([
    ['2:30 PM', at(14, 30)],
    ['  2:30pm ', at(14, 30)],
    ['230p', at(14, 30)],
    ['2.30 p.m.', at(14, 30)],
    ['2h30 P. M.', at(14, 30)],
    ['pm 2:30', at(14, 30)],
    ['9a', at(9)],
    ['12 AM', at(0)],
    ['12 pm', at(12)],
    ['0930', at(9, 30), at(21, 30)],
    ['0', at(0)],
    ['0:15', at(0, 15)],
    ['14', at(14)],
    ['1430', at(14, 30)],
    ['12', at(0), at(12)],
    ['2:30', at(2, 30), at(14, 30)],
    ['2：30 ＰＭ', at(14, 30)],
    ['２３０ｐ', at(14, 30)],
  ])('reads %j in 12-hour text', (text, ...readings) => {
    expect(getTimeText('en-US', undefined).read(text)).toEqual(readings)
  })

  it.each([
    ['9', at(9)],
    ['930', at(9, 30)],
    ['2:30', at(2, 30)],
    ['12', at(12)],
    ['2:30 pm', at(14, 30)],
    ['9h30', at(9, 30)],
  ])('reads %j in 24-hour text', (text, reading) => {
    expect(getTimeText('de-DE', undefined).read(text)).toEqual([reading])
  })

  it.each([
    '',
    ' ',
    'noon',
    '24:00',
    '2400',
    '13 PM',
    '0 AM',
    '9:60',
    '960',
    '9:3',
    '9:300',
    '9:30:15',
    '12345',
    '930:15',
    '9-30',
    '9 30',
    '-9',
    'am 9 pm',
    '9 pmx',
    '9:30 ⁣',
  ])('does not read %j', (text) => {
    for (const locale of ['en-US', 'de-DE']) {
      expect(getTimeText(locale, undefined).read(text), locale).toEqual([])
    }
  })

  it("reads a locale's own words, separator and digits in both cycles", () => {
    for (const hourCycle of ['h12', 'h23'] as const) {
      expect(getTimeText('ar-EG', hourCycle).read('٢:٣٠ م')).toEqual([
        at(14, 30),
      ])
      expect(getTimeText('ko-KR', hourCycle).read('오후 2:30')).toEqual([
        at(14, 30),
      ])
      expect(getTimeText('fr-CA', hourCycle).read('14 h 30')).toEqual([
        at(14, 30),
      ])
      expect(getTimeText('de-DE', hourCycle).read('2:30 PM')).toEqual([
        at(14, 30),
      ])
    }
  })
})
