import { describe, expect, it } from 'vitest'

import { matchesHotkey, parseHotkey } from './use-ghost-hotkeys-match'
import { resolveGhostKbdKey } from './use-ghost-kbd'

type Keys = string | readonly string[]

function press(
  key: string,
  code: string,
  held: readonly ('alt' | 'altgr' | 'ctrl' | 'meta' | 'shift')[] = [],
): KeyboardEvent {
  const altGraph = held.includes('altgr')
  return new KeyboardEvent('keydown', {
    key,
    code,
    // Windows reports AltGr as both.
    altKey: held.includes('alt') || altGraph,
    ctrlKey: held.includes('ctrl') || altGraph,
    metaKey: held.includes('meta'),
    shiftKey: held.includes('shift'),
    modifierAltGraph: altGraph,
  })
}

function matches(
  keys: Keys,
  event: KeyboardEvent,
  platform: 'apple' | 'pc' = 'pc',
): boolean {
  const parsed = parseHotkey(keys)
  if (!parsed) throw new Error(`Unreadable: ${JSON.stringify(keys)}`)
  return matchesHotkey(parsed, event, platform)
}

describe('parseHotkey', () => {
  it.each<Keys>([
    'n',
    '?',
    '+',
    'Escape',
    'F12',
    ['mod', 'k'],
    ['Command', 'Shift', 'P'],
    ['mod', 'alt', 'shift', 'up'],
  ])('reads %j', (keys) => {
    expect(parseHotkey(keys)).not.toBeNull()
  })

  it.each<Keys>([
    '',
    'mod',
    'mod+k',
    'f25',
    'banana',
    [],
    ['mod', 'shift'],
    ['g', 'i'],
    ['mod', 'k', 'l'],
  ])('rejects %j', (keys) => {
    expect(parseHotkey(keys)).toBeNull()
  })
})

describe('matchesHotkey', () => {
  it('reads `mod` as the modifier GhostKbd shows', () => {
    const command = press('k', 'KeyK', ['meta'])
    const control = press('k', 'KeyK', ['ctrl'])
    expect(resolveGhostKbdKey('mod', 'apple').abbrTitle).toBe('Command')
    expect(matches(['mod', 'k'], command, 'apple')).toBe(true)
    expect(matches(['mod', 'k'], control, 'apple')).toBe(false)
    expect(resolveGhostKbdKey('mod', 'pc').label).toBe('Ctrl')
    expect(matches(['mod', 'k'], control, 'pc')).toBe(true)
    expect(matches(['mod', 'k'], command, 'pc')).toBe(false)
  })

  it('compares modifiers exactly', () => {
    expect(matches(['mod', 'k'], press('K', 'KeyK', ['ctrl', 'shift']))).toBe(
      false,
    )
    expect(matches('k', press('k', 'KeyK', ['alt']))).toBe(false)
    expect(matches(['shift', 'k'], press('k', 'KeyK'))).toBe(false)
    // Caps Lock types a capital without Shift.
    expect(matches('k', press('K', 'KeyK'))).toBe(true)
  })

  it.each([
    ['enter', 'Enter'],
    ['Return', 'Enter'],
    ['esc', 'Escape'],
    ['space', ' '],
    ['up', 'ArrowUp'],
    ['pagedown', 'PageDown'],
    ['f2', 'F2'],
    ['delete', 'Delete'],
  ])('reads the named key %s as %j', (token, key) => {
    expect(matches(token, press(key, ''))).toBe(true)
  })

  it.each<[string, Keys, KeyboardEvent, 'apple' | 'pc', boolean]>([
    ['US: ? needs Shift', '?', press('?', 'Slash', ['shift']), 'pc', true],
    [
      'German: ? on another key',
      '?',
      press('?', 'Minus', ['shift']),
      'pc',
      true,
    ],
    [
      'US: Shift+1',
      ['shift', '1'],
      press('!', 'Digit1', ['shift']),
      'pc',
      true,
    ],
    [
      'German: Z and Y swap',
      ['mod', 'z'],
      press('z', 'KeyY', ['ctrl']),
      'pc',
      true,
    ],
    [
      'German: not the key where US has Z',
      ['mod', 'z'],
      press('y', 'KeyZ', ['ctrl']),
      'pc',
      false,
    ],
    ['German: AltGr+Q types @', '@', press('@', 'KeyQ', ['altgr']), 'pc', true],
    [
      'German: AltGr is not Ctrl+Alt',
      ['ctrl', 'alt', 'q'],
      press('@', 'KeyQ', ['altgr']),
      'pc',
      false,
    ],
    [
      'French: Mod+comma is not Mod+M',
      ['mod', 'm'],
      press(',', 'KeyM', ['ctrl']),
      'pc',
      false,
    ],
    [
      'French: digits need Shift',
      ['mod', '1'],
      press('&', 'Digit1', ['ctrl']),
      'pc',
      true,
    ],
    [
      'French: Alt+A stays A',
      ['alt', 'q'],
      press('a', 'KeyQ', ['alt']),
      'pc',
      false,
    ],
    [
      'Dvorak: K by its letter',
      ['mod', 'k'],
      press('k', 'KeyV', ['ctrl']),
      'pc',
      true,
    ],
    [
      'Dvorak: not by its place',
      ['mod', 'k'],
      press('t', 'KeyK', ['ctrl']),
      'pc',
      false,
    ],
    [
      'Russian: Mod+K by its place',
      ['mod', 'k'],
      press('\u043b', 'KeyK', ['ctrl']),
      'pc',
      true,
    ],
    ['Russian: N by its place', 'n', press('\u0442', 'KeyN'), 'pc', true],
    ['Russian: its own letter', '\u043b', press('\u043b', 'KeyK'), 'pc', true],
    [
      'Mac: Option+N is a dead key',
      ['alt', 'n'],
      press('Dead', 'KeyN', ['alt']),
      'apple',
      true,
    ],
    [
      'Mac: Option+K types a symbol',
      ['alt', 'k'],
      press('\u02da', 'KeyK', ['alt']),
      'apple',
      true,
    ],
    [
      'Mac: Option+2 types a symbol',
      ['alt', '2'],
      press('\u2122', 'Digit2', ['alt']),
      'apple',
      true,
    ],
    ['Digit keypad', '1', press('1', 'Numpad1'), 'pc', true],
    ['A typed digit decides', '1', press('2', 'Digit1'), 'pc', false],
  ])('%s', (_name, keys, event, platform, expected) => {
    expect(matches(keys, event, platform)).toBe(expected)
  })

  it('reads Option as Alt where a Mac browser reports AltGraph', () => {
    const event = new KeyboardEvent('keydown', {
      key: '\u02da',
      code: 'KeyK',
      altKey: true,
      modifierAltGraph: true,
    })
    expect(matches(['alt', 'k'], event, 'apple')).toBe(true)
  })
})
