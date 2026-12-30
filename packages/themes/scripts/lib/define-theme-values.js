/**
 * The tokens of `overrides` that take one value for both modes (ADR 0008,
 * "every theme variable through `overrides`").
 *
 * Settings can arrive in a shared link, so a rule never returns the text it was
 * given: it reads numbers out of the value and builds the CSS from those. That
 * leaves nothing for `url()`, `;`, a brace or a comment to hide in.
 *
 * The limits come from the recipes. A checked box, for example, shrinks five
 * times as much as `motion.scale` says and would vanish at 0.8.
 */
import { springComesToRest } from './spring.js'

/**
 * An object literal, also one from another frame. A `Map` has no keys to read,
 * so it would pass for an empty object.
 */
function isPlainObject(value) {
  if (typeof value !== 'object' || value === null) return false
  const prototype = Object.getPrototypeOf(value)
  return prototype === null || Object.getPrototypeOf(prototype) === null
}

function isWithin(value, min, max) {
  return Number.isFinite(value) && value >= min && value <= max
}

/**
 * A rule says what it accepts, for the error message, and reads a value.
 * `read` returns `undefined` for one it refuses.
 */
function length(unit, min, max) {
  const pattern = new RegExp(`^(-?(?:\\d+(?:\\.\\d+)?|\\.\\d+))${unit}$`)
  return {
    accepts: `a length from ${min}${unit} to ${max}${unit}`,
    read(raw) {
      const match = typeof raw === 'string' ? pattern.exec(raw) : null
      if (!match) return undefined
      const amount = Number(match[1])
      return isWithin(amount, min, max) ? `${amount}${unit}` : undefined
    },
  }
}

function number(min, max) {
  return {
    accepts: `a number from ${min} to ${max}`,
    read: (raw) => (isWithin(raw, min, max) ? raw : undefined),
  }
}

const easing = {
  accepts: 'four numbers [x1, y1, x2, y2], x from 0 to 1 and y from -1 to 2',
  read(raw) {
    if (!Array.isArray(raw) || raw.length !== 4) return undefined
    const [x1, y1, x2, y2] = raw
    return isWithin(x1, 0, 1) &&
      isWithin(x2, 0, 1) &&
      isWithin(y1, -1, 2) &&
      isWithin(y2, -1, 2)
      ? [x1, y1, x2, y2]
      : undefined
  },
}

const spring = {
  accepts:
    'a spring { stiffness, damping, mass } that comes to rest within 2 seconds, with a stiffness up to 2000',
  read(raw) {
    if (!isPlainObject(raw)) return undefined
    const { stiffness, damping, mass = 1, ...unknown } = raw
    const value = { stiffness, damping, mass }
    return Object.keys(unknown).length === 0 &&
      isWithin(stiffness, 0, 2000) &&
      springComesToRest(value)
      ? value
      : undefined
  },
}

const features = {
  accepts:
    'an object of OpenType tags with whole numbers from 0 to 99, such as { kern: 1, ss01: 1 }',
  read(raw) {
    if (!isPlainObject(raw)) return undefined
    const entries = Object.entries(raw)
    if (
      !entries.every(
        ([tag, value]) =>
          /^[A-Za-z0-9]{4}$/.test(tag) &&
          Number.isInteger(value) &&
          isWithin(value, 0, 99),
      )
    ) {
      return undefined
    }
    // An empty list is not valid CSS. `normal` says the same.
    return (
      entries.map(([tag, value]) => `"${tag}" ${value}`).join(', ') || 'normal'
    )
  },
}

const VALUE_RULES = new Map(
  [
    [
      length('rem', 0.625, 2),
      ['type.size.xs', 'type.size.sm', 'type.size.md', 'type.size.lg'],
    ],
    [
      length('rem', 0.625, 6),
      ['type.size.xl', 'type.size.2xl', 'type.size.3xl'],
    ],
    [
      number(100, 900),
      [
        'type.weight.regular',
        'type.weight.medium',
        'type.weight.semibold',
        'type.weight.bold',
        'action.label.weight',
      ],
    ],
    [
      length('em', -0.1, 0.25),
      [
        'type.letter.tight',
        'type.letter.normal',
        'type.letter.wide',
        'action.label.letter',
      ],
    ],
    [
      number(1, 2),
      [
        'type.line.tight',
        'type.line.snug',
        'type.line.normal',
        'action.label.line',
      ],
    ],
    [features, ['type.feature.default']],
    [
      easing,
      [
        'motion.easing.standard',
        'motion.easing.decelerate',
        'motion.easing.accelerate',
        'motion.enter.easing',
        'motion.exit.easing',
      ],
    ],
    [
      spring,
      [
        'motion.spring.gentle',
        'motion.spring.snappy',
        'motion.spring.bouncy',
        'interactive.leave.spring',
      ],
    ],
    [length('rem', 0, 2), ['motion.translate']],
    [number(0.9, 1), ['motion.scale', 'motion.press.scale']],
    [
      number(0, 0.16),
      [
        'state.layer.hover',
        'state.layer.press',
        'state.layer.selected',
        'state.layer.dragged',
      ],
    ],
    [number(0, 0.12), ['state.mix.soft']],
    [number(0, 1), ['state.mix.border', 'action.spinner.opacity']],
    [
      length('rem', 0.125, 1.5),
      ['track.thickness.sm', 'track.thickness.md', 'track.thickness.lg'],
    ],
    [
      length('rem', 0.5, 1.5),
      ['track.thumb.sm', 'track.thumb.md', 'track.thumb.lg'],
    ],
    [length('rem', 0, 4), ['material.glass.blur']],
    [number(0, 3), ['material.glass.saturate']],
    [
      number(0, 0.2),
      ['material.glass.noise.opacity', 'material.grain.noise.opacity'],
    ],
    [number(0.3, 1), ['action.disabled.opacity']],
    [length('em', 0.75, 2), ['action.icon.size', 'action.spinner.size']],
    [length('px', 1, 4), ['action.spinner.width']],
    [length('px', 0.5, 4), ['border.hairline.width']],
    [length('px', 2, 6), ['focus.ring.width']],
    [length('px', 0, 6), ['focus.ring.offset']],
    [number(0, 15), ['interactive.tilt.max']],
    [length('px', 0, 16), ['interactive.magnetic.distance']],
    [length('rem', 1, 20), ['interactive.lens.size']],
    [length('rem', 0, 1), ['space.inset.2xs']],
  ].flatMap(([rule, tokens]) => tokens.map((token) => [token, rule])),
)

/** The rule for a token that takes one value, or `undefined`. */
export function valueRule(token) {
  return VALUE_RULES.get(token)
}
