/*
 * Colors pass between the parts of GhostColorPicker as `#rrggbbaa`, so two
 * colors are the same exactly when their texts are.
 */

/** The controls' own color model. Hex has no hue for black, white and grays. */
export interface ColorPickerChannels {
  /** 0 to 360, not included. */
  hue: number
  /** 0 to 100, as the three below. */
  saturation: number
  brightness: number
  opacity: number
}

/** Where the controls stand without a color. */
export const emptyColorChannels: ColorPickerChannels = {
  hue: 0,
  saturation: 100,
  brightness: 100,
  opacity: 100,
}

const HEX = /^#(?:[\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})$/i

/** The `#rrggbbaa` form of a hex color, or `null` for any other text. */
export function parseHexColor(text: unknown): string | null {
  if (typeof text !== 'string' || !HEX.test(text)) return null
  const digits = text.slice(1).toLowerCase()
  const long =
    digits.length < 6 ? digits.replace(/./g, (digit) => digit + digit) : digits
  return `#${long.padEnd(8, 'f')}`
}

const toByte = (percent: number) =>
  Math.round((percent * 255) / 100)
    .toString(16)
    .padStart(2, '0')

export function channelsToHex(channels: ColorPickerChannels): string {
  const { hue, saturation, brightness, opacity } = channels
  const chroma = (brightness * saturation) / 100
  const channel = (offset: number) => {
    const sector = (offset + hue / 60) % 6
    return toByte(
      brightness - chroma * Math.max(0, Math.min(sector, 4 - sector, 1)),
    )
  }
  return `#${channel(5)}${channel(3)}${channel(1)}${toByte(opacity)}`
}

/** @param hue The hue to keep for a color that has none. */
export function hexToChannels(hex: string, hue: number): ColorPickerChannels {
  const [red, green, blue, alpha] = [1, 3, 5, 7].map(
    (start) => Number.parseInt(hex.slice(start, start + 2), 16) / 255,
  ) as [number, number, number, number]
  const high = Math.max(red, green, blue)
  const chroma = high - Math.min(red, green, blue)
  if (chroma > 0) {
    const sector =
      high === red
        ? (green - blue) / chroma
        : high === green
          ? 2 + (blue - red) / chroma
          : 4 + (red - green) / chroma
    hue = (sector * 60 + 360) % 360
  }
  return {
    hue,
    saturation: high === 0 ? 0 : (chroma / high) * 100,
    brightness: high * 100,
    opacity: alpha * 100,
  }
}
