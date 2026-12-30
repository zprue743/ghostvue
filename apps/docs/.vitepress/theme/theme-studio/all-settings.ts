import type {
  ControlGroup,
  ControlSection,
  CurveControl,
  ExactColorControl,
  FixedVariables,
  MeasureControl,
  SpringControl,
} from './controls'
import type { SettingId } from './settings'

/*
 * The last level of the drawer: a control for every other variable that
 * `overrides` takes. `defineTheme` has the last word on a value. The limits here
 * only stop a field where it would refuse one, and a test compares them.
 */

type OverrideId = Extract<SettingId, `overrides.${string}`>

type Limits = readonly [min: number, max: number, step: number]

interface More {
  accepts?: string
  help?: string
  words?: string
}

export function exact(
  id: OverrideId,
  label: string,
  help: string,
  alpha = false,
): ExactColorControl {
  return {
    kind: 'exact',
    id,
    label,
    help,
    token: id.slice('overrides.'.length),
    alpha,
  }
}

function measure(
  id: OverrideId,
  label: string,
  unit: MeasureControl['unit'],
  [min, max, step]: Limits,
  more: More = {},
): MeasureControl {
  return { kind: 'measure', id, label, unit, min, max, step, ...more }
}

function curve(id: OverrideId, label: string, help: string): CurveControl {
  return { kind: 'curve', id, label, help, words: 'easing timing bezier' }
}

function spring(id: OverrideId, label: string, help: string): SpringControl {
  return {
    kind: 'spring',
    id,
    label,
    help,
    accepts:
      'This spring takes more than 2 seconds to rest. With too little damping it keeps swinging, and with too much it creeps.',
    words: 'bounce stiffness damping mass',
  }
}

const TEXT_SIZE: Limits = [0.625, 2, 0.0625]
const TITLE_SIZE: Limits = [0.625, 6, 0.125]
const WEIGHT: Limits = [100, 900, 50]
const LETTER: Limits = [-0.1, 0.25, 0.01]
const LINE: Limits = [1, 2, 0.05]
const LAYER: Limits = [0, 0.16, 0.01]
const NOISE: Limits = [0, 0.2, 0.01]
const TRACK = {
  thickness: [0.125, 1.5, 0.0625],
  thumb: [0.5, 1.5, 0.0625],
} satisfies Record<string, Limits>
const IN_TEXT: Limits = [0.75, 2, 0.05]

const FLUID = 'Grows with the window until you set it.'

function trackSize(
  size: 'sm' | 'md' | 'lg',
  part: keyof typeof TRACK,
  label: string,
): MeasureControl {
  return measure(`overrides.track.${part}.${size}`, label, 'rem', TRACK[part], {
    accepts:
      'A thumb is at least as large as its track. Make the thumb larger or the track thinner.',
    words: 'slider',
  })
}

const buttonColors: ControlGroup = {
  title: 'Colors',
  controls: [
    exact(
      'overrides.action.primary.bg',
      'Primary fill',
      'Buttons, checked boxes, selected days. Links keep a shade that is easy to read.',
    ),
    exact(
      'overrides.action.primary.fg',
      'Primary label',
      'Follows the fill until you set it',
    ),
    exact(
      'overrides.action.neutral.bg',
      'Neutral fill',
      'Neutral buttons and solid badges',
    ),
    exact(
      'overrides.action.neutral.fg',
      'Neutral label',
      'Follows the fill until you set it',
    ),
    exact(
      'overrides.action.danger.bg',
      'Danger fill',
      'Buttons that delete, solid danger badges',
    ),
    exact(
      'overrides.action.danger.fg',
      'Danger label',
      'Follows the fill until you set it',
    ),
  ],
}

export const allSettings: readonly ControlSection[] = [
  {
    id: 'buttons',
    title: 'Buttons',
    groups: [
      buttonColors,
      {
        title: 'Labels and icons',
        controls: [
          measure('overrides.action.label.weight', 'Label weight', '', WEIGHT, {
            words: 'bold font',
          }),
          measure(
            'overrides.action.label.letter',
            'Label letter spacing',
            'em',
            LETTER,
            { words: 'tracking' },
          ),
          measure(
            'overrides.action.label.line',
            'Label line height',
            '',
            LINE,
            { words: 'leading' },
          ),
          measure('overrides.action.icon.size', 'Icon size', 'em', IN_TEXT, {
            help: 'Next to the size of the text. Menus and links use it too.',
          }),
          measure(
            'overrides.action.disabled.opacity',
            'Disabled strength',
            '',
            [0.3, 1, 0.05],
            {
              help: 'Menus, tabs, sliders and other controls. Buttons have disabled colors instead.',
              words: 'opacity',
            },
          ),
        ],
      },
      {
        title: 'Loading',
        controls: [
          measure(
            'overrides.action.spinner.size',
            'Spinner size',
            'em',
            IN_TEXT,
          ),
          measure(
            'overrides.action.spinner.width',
            'Spinner line',
            'px',
            [1, 4, 0.5],
          ),
          measure(
            'overrides.action.spinner.opacity',
            'Spinner pulse',
            '',
            [0, 1, 0.05],
            {
              help: 'How faint it gets for people who ask for less motion.',
              words: 'opacity',
            },
          ),
        ],
      },
    ],
  },
  {
    id: 'text',
    title: 'Text sizes and weights',
    groups: [
      {
        title: 'Sizes',
        controls: [
          measure(
            'overrides.type.size.xs',
            'Extra small text',
            'rem',
            TEXT_SIZE,
            {
              help: 'Badges, table headers, dates.',
            },
          ),
          measure('overrides.type.size.sm', 'Small text', 'rem', TEXT_SIZE, {
            help: 'Menus, tables, dialogs.',
          }),
          measure('overrides.type.size.md', 'Medium text', 'rem', TEXT_SIZE, {
            help: 'Checkboxes, chat messages, calendars.',
          }),
          measure('overrides.type.size.lg', 'Large text', 'rem', TEXT_SIZE, {
            help: 'Body text, titles of dialogs and drawers.',
          }),
          measure('overrides.type.size.xl', 'Title 3', 'rem', TITLE_SIZE, {
            help: FLUID,
            words: 'heading xl',
          }),
          measure('overrides.type.size.2xl', 'Title 2', 'rem', TITLE_SIZE, {
            help: FLUID,
            words: 'heading',
          }),
          measure('overrides.type.size.3xl', 'Title 1', 'rem', TITLE_SIZE, {
            help: FLUID,
            words: 'heading',
          }),
        ],
      },
      {
        title: 'Weights',
        controls: [
          measure(
            'overrides.type.weight.regular',
            'Regular weight',
            '',
            WEIGHT,
          ),
          measure('overrides.type.weight.medium', 'Medium weight', '', WEIGHT, {
            help: 'Field labels, badges, table headers.',
          }),
          measure(
            'overrides.type.weight.semibold',
            'Semibold weight',
            '',
            WEIGHT,
            {
              help: 'Titles.',
            },
          ),
          measure('overrides.type.weight.bold', 'Bold weight', '', WEIGHT),
        ],
      },
      {
        title: 'Spacing',
        controls: [
          measure('overrides.type.line.tight', 'Tight lines', '', LINE, {
            help: 'Badges, tags, large titles.',
            words: 'line height leading',
          }),
          measure('overrides.type.line.snug', 'Snug lines', '', LINE, {
            help: 'Titles and short texts.',
            words: 'line height leading',
          }),
          measure('overrides.type.line.normal', 'Normal lines', '', LINE, {
            help: 'Body text.',
            words: 'line height leading',
          }),
          measure(
            'overrides.type.letter.tight',
            'Tight letters',
            'em',
            LETTER,
            {
              help: 'Large titles and keys.',
              words: 'letter spacing tracking',
            },
          ),
          measure(
            'overrides.type.letter.normal',
            'Normal letters',
            'em',
            LETTER,
            {
              help: 'Fields and small titles.',
              words: 'letter spacing tracking',
            },
          ),
          measure('overrides.type.letter.wide', 'Wide letters', 'em', LETTER, {
            help: 'For your own CSS. No component uses it.',
            words: 'letter spacing tracking',
          }),
          {
            kind: 'features',
            id: 'overrides.type.feature.default',
            label: 'Font features',
            help: 'OpenType tags with a number, such as kern 1, ss01 1.',
            accepts:
              'Separate tags with commas. A tag has four letters or digits, and can have a whole number up to 99 after it, such as kern 1, ss01 1.',
            words: 'opentype ligatures',
          },
        ],
      },
    ],
  },
  {
    id: 'series',
    title: 'Charts and glass',
    groups: [
      {
        title: 'Chart series',
        controls: [
          exact(
            'overrides.chart.series.0',
            'Chart color 1',
            'The first line or bar series',
          ),
          exact('overrides.chart.series.1', 'Chart color 2', 'The second'),
          exact('overrides.chart.series.2', 'Chart color 3', 'The third'),
          exact('overrides.chart.series.3', 'Chart color 4', 'The fourth'),
        ],
      },
      {
        title: 'Glass and grain',
        controls: [
          exact(
            'overrides.material.glass.bg',
            'Glass fill',
            'The fill over what is behind it',
            true,
          ),
          measure(
            'overrides.material.glass.blur',
            'Glass blur',
            'rem',
            [0, 4, 0.25],
          ),
          measure(
            'overrides.material.glass.saturate',
            'Glass saturation',
            '',
            [0, 3, 0.05],
            { help: 'At 1, colors behind the glass stay as they are.' },
          ),
          measure(
            'overrides.material.glass.noise.opacity',
            'Glass noise',
            '',
            NOISE,
            { words: 'opacity texture' },
          ),
          measure(
            'overrides.material.grain.noise.opacity',
            'Grain noise',
            '',
            NOISE,
            {
              words: 'opacity texture noise',
            },
          ),
        ],
      },
    ],
  },
  {
    id: 'curves',
    title: 'Curves and springs',
    groups: [
      {
        title: 'Curves',
        controls: [
          curve(
            'overrides.motion.easing.standard',
            'Standard curve',
            'Hovers and changes in place',
          ),
          curve(
            'overrides.motion.easing.decelerate',
            'Slowing down',
            'Focus rings. Opening curve follows it.',
          ),
          curve(
            'overrides.motion.easing.accelerate',
            'Speeding up',
            'Closing curve follows it.',
          ),
          curve(
            'overrides.motion.enter.easing',
            'Opening curve',
            'Menus, dialogs, toasts. Follows Slowing down until you set it.',
          ),
          curve(
            'overrides.motion.exit.easing',
            'Closing curve',
            'Menus, dialogs, toasts. Follows Speeding up until you set it.',
          ),
        ],
      },
      {
        title: 'Springs',
        controls: [
          spring(
            'overrides.motion.spring.gentle',
            'Gentle spring',
            'Drawers, segmented controls',
          ),
          spring(
            'overrides.motion.spring.snappy',
            'Snappy spring',
            'Buttons, switches, dialogs',
          ),
          spring(
            'overrides.motion.spring.bouncy',
            'Bouncy spring',
            'Check marks',
          ),
          spring(
            'overrides.interactive.leave.spring',
            'Leaving spring',
            'Surfaces that follow the pointer, when it goes',
          ),
        ],
      },
      {
        title: 'Distance',
        controls: [
          measure(
            'overrides.motion.translate',
            'Slide distance',
            'rem',
            [0, 2, 0.125],
            { help: 'Dialogs and toasts come from this far away.' },
          ),
          measure(
            'overrides.motion.scale',
            'Opening size',
            '',
            [0.9, 1, 0.01],
            { help: 'Popovers grow from this size to 1.', words: 'scale' },
          ),
          measure(
            'overrides.motion.press.scale',
            'Pressed size',
            '',
            [0.9, 1, 0.01],
            { help: 'Buttons.', words: 'scale' },
          ),
        ],
      },
    ],
  },
  {
    id: 'states',
    title: 'Hover and press',
    groups: [
      {
        title: 'Strength',
        controls: [
          measure('overrides.state.layer.hover', 'Hover strength', '', LAYER, {
            words: 'state layer opacity',
          }),
          measure('overrides.state.layer.press', 'Press strength', '', LAYER, {
            words: 'state layer opacity',
          }),
          measure(
            'overrides.state.layer.selected',
            'Selected strength',
            '',
            LAYER,
            {
              words: 'state layer opacity',
            },
          ),
          measure('overrides.state.layer.dragged', 'Drag strength', '', LAYER, {
            words: 'state layer opacity',
          }),
        ],
      },
      {
        title: 'Soft fills',
        controls: [
          measure(
            'overrides.state.mix.soft',
            'Soft tint',
            '',
            [0, 0.12, 0.01],
            { help: 'How much color is in soft buttons, badges and alerts.' },
          ),
          measure('overrides.state.mix.border', 'Soft edge', '', [0, 1, 0.05], {
            help: 'How much color is in their edge.',
          }),
        ],
      },
      {
        title: 'Surfaces that follow the pointer',
        controls: [
          measure('overrides.interactive.tilt.max', 'Tilt', '', [0, 15, 1], {
            help: 'In degrees.',
          }),
          measure(
            'overrides.interactive.magnetic.distance',
            'Pull distance',
            'px',
            [0, 16, 1],
            { words: 'magnetic' },
          ),
          measure(
            'overrides.interactive.lens.size',
            'Lens size',
            'rem',
            [1, 20, 0.5],
            { words: 'x-ray' },
          ),
        ],
      },
    ],
  },
  {
    id: 'lines',
    title: 'Tracks, rings and lines',
    groups: [
      {
        title: 'Sliders and progress',
        controls: [
          trackSize('sm', 'thickness', 'Small track'),
          trackSize('md', 'thickness', 'Medium track'),
          trackSize('lg', 'thickness', 'Large track'),
          trackSize('sm', 'thumb', 'Small thumb'),
          trackSize('md', 'thumb', 'Medium thumb'),
          trackSize('lg', 'thumb', 'Large thumb'),
        ],
      },
      {
        title: 'Rings and lines',
        controls: [
          measure(
            'overrides.focus.ring.width',
            'Focus ring width',
            'px',
            [2, 6, 0.5],
          ),
          measure(
            'overrides.focus.ring.offset',
            'Focus ring gap',
            'px',
            [0, 6, 0.5],
          ),
          measure(
            'overrides.border.hairline.width',
            'Line width',
            'px',
            [0.5, 4, 0.5],
            {
              help: 'Until you set it: 1px, and 0.5px on sharp screens.',
              words: 'border hairline',
            },
          ),
          measure(
            'overrides.space.inset.2xs',
            'Smallest inset',
            'rem',
            [0, 1, 0.0625],
            { help: 'Around the items of menus and lists.', words: 'padding' },
          ),
        ],
      },
    ],
  },
]

/** Variables that `defineTheme` refuses by name. ADR 0008 has the same list. */
export const fixedVariables: readonly FixedVariables[] = [
  {
    title: 'Touch size',
    tokens: ['control.touch.min'],
    reason: 'On touch screens, controls are at least 44px high.',
  },
  {
    title: 'Pointer size',
    tokens: ['track.target'],
    reason: 'Sliders can be caught in at least 24px, however thin they look.',
  },
  {
    title: 'Text on heatmaps',
    tokens: [
      'chart.scale.0.text',
      'chart.scale.1.text',
      'chart.scale.2.text',
      'chart.scale.3.text',
      'chart.scale.4.text',
    ],
    reason: 'It is easy to read on the shades of every hue.',
  },
  {
    title: 'Label size',
    tokens: ['action.label.size'],
    reason: 'The text of buttons and fields follows the density.',
  },
  {
    title: 'Noise pictures',
    tokens: ['material.glass.noise', 'material.grain.noise'],
    reason: 'A theme loads no pictures. Their strength is a setting.',
  },
  {
    title: 'Kinds of digits',
    tokens: [
      'type.numeric.tabular',
      'type.numeric.proportional',
      'type.feature.tabular',
    ],
    reason: 'Each one turns on one kind of digits.',
  },
  {
    title: 'Room for scrollbars',
    tokens: ['space.inset.scrollbar'],
    reason: 'It keeps content clear of the scrollbars of touch screens.',
  },
  {
    title: 'Empty values',
    tokens: [
      'radius.none',
      'elevation.0.shadow',
      'elevation.0.border',
      'elevation.0.highlight',
      'action.shadow.press',
    ],
    reason: 'They mean none.',
  },
]
