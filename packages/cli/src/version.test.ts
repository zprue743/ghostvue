/** @vitest-environment node */

import { describe, expect, it } from 'vitest'

import { isBelow, lowestVersion, majorOf, readVersion } from './version.js'

describe('lowestVersion', () => {
  it.each([
    ['3.5.48', '3.5.48'],
    ['=3.5.48', '3.5.48'],
    ['v3.5.48', '3.5.48'],
    ['^3.5.0', '3.5.0'],
    ['~4.7', '4.7.0'],
    ['4', '4.0.0'],
    ['4.x', '4.0.0'],
    ['4.6.*', '4.6.0'],
    ['>=4.6', '4.6.0'],
    ['>= 4.6.1 < 5', '4.6.1'],
    ['<5 >=4.6.1', '4.6.1'],
    ['>3.5.0', '3.5.1'],
    ['>3.5', '3.6.0'],
    ['>3', '4.0.0'],
    ['3.5.2 - 3.6', '3.5.2'],
    ['^4.0.0 || ^3.4.0', '3.4.0'],
    ['^4.6.0-rc.1', '4.6.0-rc.1'],
    ['workspace:^3.5.0', '3.5.0'],
    ['npm:nuxt-nightly@^4.7.0', '4.7.0'],
    ['npm:@scope/vue@3.5.1', '3.5.1'],
  ])('reads %s as %s', (range, version) => {
    expect(lowestVersion(range)).toBe(version)
  })

  it.each([
    '',
    '*',
    'x',
    'latest',
    'catalog:',
    'catalog:vue3',
    'workspace:*',
    'workspace:^',
    'npm:nuxt-nightly@latest',
    'npm:nuxt-nightly',
    'file:../vue',
    'github:vuejs/core',
    'https://example.com/vue-3.5.0.tgz',
    // Allows every older version, so its lowest one says nothing.
    '<5',
    '^3.5.0 || <3',
    '^3.5.0 || latest',
  ])('finds no version in %j', (range) => {
    expect(lowestVersion(range)).toBeNull()
  })
})

describe('readVersion', () => {
  it('accepts exact versions only', () => {
    expect(readVersion('4.7.0-29300000.abcdef')).toBe('4.7.0-29300000.abcdef')
    expect(readVersion('3.5.48+build.1')).toBe('3.5.48+build.1')
    expect(readVersion('^3.5.0')).toBeNull()
    expect(readVersion('3.5.0\u001b[31m')).toBeNull()
    expect(readVersion(3)).toBeNull()
  })
})

describe('isBelow', () => {
  it.each([
    ['3.4.38', '3.5.0', true],
    ['3.5.0', '3.5.0', false],
    ['3.10.0', '3.5.0', false],
    ['2.7.16', '3.5.0', true],
    // A pre-release comes before its release.
    ['4.6.0-rc.1', '4.6.0', true],
    ['4.7.0-rc.1', '4.6.0', false],
    ['4.6.0+build', '4.6.0', false],
  ])('%s below %s: %s', (version, minimum, expected) => {
    expect(isBelow(version, minimum)).toBe(expected)
  })
})

describe('majorOf', () => {
  it('returns the first number', () => {
    expect(majorOf('4.1.2')).toBe(4)
    expect(majorOf('10.0.0-beta')).toBe(10)
  })
})
