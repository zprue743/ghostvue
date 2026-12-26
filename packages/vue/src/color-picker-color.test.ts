/** @vitest-environment node */

import { describe, expect, it } from 'vitest'

import {
  channelsToHex,
  emptyColorChannels,
  hexToChannels,
  parseHexColor,
} from './color-picker-color'

describe('color-picker-color', () => {
  it('reads 3, 4, 6 and 8 digits in any case, and nothing else', () => {
    expect(parseHexColor('#FfF')).toBe('#ffffffff')
    expect(parseHexColor('#1238')).toBe('#11223388')
    expect(parseHexColor('#1D4ED8')).toBe('#1d4ed8ff')
    expect(parseHexColor('#1d4ed880')).toBe('#1d4ed880')
    for (const other of [
      '',
      '#',
      '#12',
      '#12345',
      '#1234567',
      '#ggg',
      '1d4ed8',
      ' #1d4ed8',
      'red',
      null,
      undefined,
      0xffffff,
    ]) {
      expect(parseHexColor(other), String(other)).toBeNull()
    }
  })

  it('converts the corners of the color space', () => {
    const at = (hue: number, saturation = 100, brightness = 100) =>
      channelsToHex({ hue, saturation, brightness, opacity: 100 })
    expect([0, 60, 120, 180, 240, 300].map((hue) => at(hue))).toEqual([
      '#ff0000ff',
      '#ffff00ff',
      '#00ff00ff',
      '#00ffffff',
      '#0000ffff',
      '#ff00ffff',
    ])
    expect(at(200, 0)).toBe('#ffffffff')
    expect(at(200, 100, 0)).toBe('#000000ff')
    expect(channelsToHex(emptyColorChannels)).toBe('#ff0000ff')
  })

  it('comes back to the same hex color', () => {
    // Steps of 15 reach both ends and every sector of the hue.
    for (let red = 0; red < 256; red += 15) {
      for (let green = 0; green < 256; green += 15) {
        for (let blue = 0; blue < 256; blue += 15) {
          const hex = `#${[red, green, blue, 255 - red]
            .map((byte) => byte.toString(16).padStart(2, '0'))
            .join('')}`
          const channels = hexToChannels(hex, 0)
          expect(channelsToHex(channels)).toBe(hex)
          expect(channels.hue).toBeGreaterThanOrEqual(0)
          expect(channels.hue).toBeLessThan(360)
        }
      }
    }
  })

  it('keeps the given hue for colors without one', () => {
    expect(hexToChannels('#000000ff', 221)).toMatchObject({
      hue: 221,
      brightness: 0,
    })
    expect(hexToChannels('#808080ff', 221)).toMatchObject({
      hue: 221,
      saturation: 0,
    })
    expect(hexToChannels('#ff0000ff', 221).hue).toBe(0)
  })
})
