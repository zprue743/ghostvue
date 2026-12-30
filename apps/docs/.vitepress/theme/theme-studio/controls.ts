import type { ThemeColorOverride } from '../../../../../packages/themes/scripts/lib/define-theme'
import { allSettings, exact, fixedVariables } from './all-settings'
import type { SettingId, SettingValue, ThemeSettings } from './settings'

interface ControlBase {
  id: SettingId
  label: string
  help?: string
  /** More words that find the setting in the search. */
  words?: string
}

/** Free text, such as the theme's name. */
export interface TextControl extends ControlBase {
  kind: 'text'
  /** What to do when `defineTheme` refuses the text. */
  accepts: string
}

/** A list of font families: a prepared one, or the person's own. */
export interface FontControl extends ControlBase {
  kind: 'font'
  accepts: string
  options: readonly { label: string; value: string | undefined }[]
}

/** A color, or a hue, that a part of the palette is made from. */
export interface SeedControl extends ControlBase {
  kind: 'seed'
  /** The token whose color stands for this seed while no color is set. */
  token: string
  /**
   * What the chosen color is used for as it is. `defineTheme` moves it when text
   * on it would be hard to read, and the control then says so with this word.
   */
  exactOn?: string
  /** What the setting can be besides a color of one's own. */
  alternatives?: readonly { label: string; value: 'none' | undefined }[]
}

/** A share from 0 to 1. */
export interface AmountControl extends ControlBase {
  kind: 'amount'
  /** What the two ends mean. */
  ends: readonly [none: string, full: string]
}

export interface ChoiceControl extends ControlBase {
  kind: 'choice'
  options: readonly { label: string; value: string }[]
}

/** An exact color for each mode. */
export interface ExactColorControl extends ControlBase {
  kind: 'exact'
  token: string
  alpha: boolean
}

/** A number, or a length in one unit. Empty leaves it to `defineTheme`. */
export interface MeasureControl extends ControlBase {
  kind: 'measure'
  accepts?: string
  unit: '' | 'em' | 'px' | 'rem'
  min: number
  max: number
  step: number
}

/** How a movement speeds up and slows down, as the numbers of `cubic-bezier()`. */
export interface CurveControl extends ControlBase {
  kind: 'curve'
}

export interface SpringControl extends ControlBase {
  kind: 'spring'
  accepts: string
}

/** OpenType features with their numbers. */
export interface FeaturesControl extends ControlBase {
  kind: 'features'
  accepts: string
}

export type StudioControl =
  | TextControl
  | FontControl
  | SeedControl
  | AmountControl
  | ChoiceControl
  | ExactColorControl
  | MeasureControl
  | CurveControl
  | SpringControl
  | FeaturesControl

/** Public variables that no setting changes, and why. */
export interface FixedVariables {
  title: string
  tokens: readonly string[]
  reason: string
}

export interface ControlGroup {
  title?: string
  controls: readonly StudioControl[]
}

export interface ControlSection {
  id: string
  title: string
  help?: string
  groups: readonly ControlGroup[]
  fixed?: readonly FixedVariables[]
}

/** Types the options of a choice by the input they are for. */
function choice<Id extends keyof ThemeSettings>(
  id: Id & SettingId,
  label: string,
  options: readonly [
    label: string,
    value: NonNullable<ThemeSettings[Id]> & string,
  ][],
  more: Pick<ControlBase, 'help' | 'words'> = {},
): ChoiceControl {
  return {
    kind: 'choice',
    id,
    label,
    options: options.map(([text, value]) => ({ label: text, value })),
    ...more,
  }
}

function status(
  tone: 'success' | 'warning' | 'danger' | 'info',
  label: string,
): SeedControl {
  return {
    kind: 'seed',
    id: `status.${tone}`,
    label,
    token: `action.${tone}.bg`,
    exactOn: 'Buttons and solid badges',
    words: 'status alert badge toast',
  }
}

const FONT_LIST =
  'Separate fonts with commas and put a name with digits or signs in quotes, such as "Source Sans 3", system-ui, sans-serif.'

const mainSections: readonly ControlSection[] = [
  {
    id: 'brand',
    title: 'Brand',
    groups: [
      {
        controls: [
          {
            kind: 'text',
            id: 'name',
            label: 'Theme name',
            help: 'Your app turns the theme on with this name.',
            accepts:
              'Use lowercase letters, digits and single hyphens, and start with a letter, such as acme or acme-2. The name default is taken.',
            words: 'data-ghost-theme',
          },
          {
            kind: 'seed',
            id: 'primary',
            label: 'Primary color',
            token: 'action.primary.bg',
            exactOn: 'Buttons',
            words: 'brand accent',
          },
          {
            kind: 'seed',
            id: 'neutralTint',
            label: 'Neutrals',
            help: 'The tint of grays, lines and dark surfaces.',
            token: 'action.neutral.bg',
            alternatives: [
              { label: 'Primary', value: undefined },
              { label: 'Gray', value: 'none' },
            ],
            words: 'gray tint background surface',
          },
          choice(
            'ink',
            'Text tint',
            [
              ['Slate', 'fixed'],
              ['Like neutrals', 'tinted'],
            ],
            {
              help: 'Body text, focus rings and inverse areas.',
              words: 'ink font color',
            },
          ),
        ],
      },
    ],
  },
  {
    id: 'status',
    title: 'Status colors',
    groups: [
      {
        controls: [
          status('success', 'Success'),
          status('warning', 'Warning'),
          status('danger', 'Danger'),
          status('info', 'Info'),
        ],
      },
    ],
  },
  {
    id: 'shape',
    title: 'Shape and size',
    groups: [
      {
        controls: [
          {
            kind: 'amount',
            id: 'roundness',
            label: 'Corners',
            ends: ['Sharp', 'Round'],
            words: 'radius roundness border',
          },
          choice(
            'density',
            'Density',
            [
              ['Compact', 'compact'],
              ['Comfortable', 'comfortable'],
              ['Spacious', 'spacious'],
            ],
            { words: 'spacing padding height size' },
          ),
        ],
      },
    ],
  },
  {
    id: 'type',
    title: 'Fonts',
    groups: [
      {
        controls: [
          {
            kind: 'font',
            id: 'fontFamily',
            label: 'Text font',
            help: 'The Studio loads no fonts. You see one that is on this device.',
            accepts: FONT_LIST,
            options: [
              { label: 'System', value: undefined },
              {
                label: 'Humanist',
                value:
                  'Seravek, "Gill Sans Nova", Ubuntu, Calibri, "DejaVu Sans", source-sans-pro, sans-serif',
              },
              {
                label: 'Geometric',
                value:
                  'Avenir, Montserrat, Corbel, "URW Gothic", source-sans-pro, sans-serif',
              },
              {
                label: 'Serif',
                value:
                  'Charter, "Bitstream Charter", "Sitka Text", Cambria, serif',
              },
            ],
            words: 'typeface family type',
          },
          {
            kind: 'font',
            id: 'monoFamily',
            label: 'Code font',
            accepts: FONT_LIST,
            options: [
              { label: 'System', value: undefined },
              {
                label: 'Typewriter',
                value: '"Courier New", Courier, monospace',
              },
            ],
            words: 'typeface family type monospace',
          },
        ],
      },
    ],
  },
  {
    id: 'depth',
    title: 'Depth and motion',
    groups: [
      {
        controls: [
          choice(
            'elevation',
            'Shadows',
            [
              ['Subtle', 'subtle'],
              ['Standard', 'standard'],
              ['Dramatic', 'dramatic'],
            ],
            { words: 'elevation depth' },
          ),
          choice(
            'gradient',
            'Gradients',
            [
              ['None', 'none'],
              ['Subtle', 'subtle'],
              ['Aurora', 'aurora'],
            ],
            { help: 'They go from primary to the status colors.' },
          ),
          choice(
            'interactivity',
            'Pointer glow',
            [
              ['None', 'none'],
              ['Subtle', 'subtle'],
              ['Expressive', 'expressive'],
            ],
            { words: 'spotlight hover interactivity' },
          ),
          {
            kind: 'amount',
            id: 'motionIntensity',
            label: 'Motion',
            ends: ['None', 'Full'],
            help: 'Always short for people who ask their device for less motion.',
            words: 'animation duration speed transition',
          },
        ],
      },
    ],
  },
  {
    id: 'charts',
    title: 'Heatmaps and print',
    groups: [
      {
        controls: [
          {
            kind: 'seed',
            id: 'chartScaleHue',
            label: 'Heatmap hue',
            help: 'Only the hue of your color counts, so a gray one does not work.',
            token: 'chart.scale.3',
            alternatives: [{ label: 'Blue', value: undefined }],
            words: 'chart scale shades',
          },
          choice(
            'print',
            'Printed pages',
            [
              ['As on screen', 'mode'],
              ['Always light', 'light'],
            ],
            { words: 'paper dark' },
          ),
        ],
      },
    ],
  },
  {
    id: 'exact',
    title: 'Exact colors',
    help: 'The settings above make these. Set the ones that your brand has already decided.',
    groups: [
      {
        title: 'Surfaces',
        controls: [
          exact('overrides.surface.bg', 'Page', 'Behind everything else'),
          exact(
            'overrides.surface.subtle.bg',
            'Quiet fill',
            'Table headers, code blocks',
          ),
          exact(
            'overrides.surface.muted.bg',
            'Strong fill',
            'Hovered items, tracks',
          ),
          exact('overrides.elevation.1.bg', 'Raised 1', 'Cards'),
          exact('overrides.elevation.2.bg', 'Raised 2', 'Tooltips, tabs'),
          exact('overrides.elevation.3.bg', 'Raised 3', 'Menus, popovers'),
          exact('overrides.elevation.4.bg', 'Raised 4', 'Dialogs, drawers'),
          exact('overrides.elevation.5.bg', 'Raised 5', 'Your topmost layers'),
          exact(
            'overrides.surface.inverse.bg',
            'Inverse fill',
            'Areas in the opposite mode',
          ),
        ],
      },
      {
        title: 'Text',
        controls: [
          exact(
            'overrides.surface.fg',
            'Text on surfaces',
            'Cards, panels, menus',
          ),
          exact('overrides.text.default', 'Body text', 'Follows the one above'),
          exact('overrides.text.muted', 'Secondary text', 'Hints, labels'),
          exact('overrides.text.subtle', 'Tertiary text', 'The quietest one'),
          exact('overrides.text.primary', 'Brand text', 'In the brand color'),
          exact(
            'overrides.surface.inverse.fg',
            'Text on inverse',
            'Inverse areas',
          ),
          exact(
            'overrides.text.inverse',
            'Inverse text',
            'Follows the one above',
          ),
        ],
      },
      {
        title: 'Lines',
        controls: [
          exact('overrides.border.default', 'Line', 'Tables, dividers', true),
          exact('overrides.border.muted', 'Quiet line', 'Grids', true),
          exact(
            'overrides.border.strong',
            'Strong line',
            'Hovered fields',
            true,
          ),
          exact(
            'overrides.border.hairline',
            'Panel edge',
            'Cards, menus, dialogs',
            true,
          ),
          exact(
            'overrides.border.primary',
            'Brand line',
            'Selected items',
            true,
          ),
          exact(
            'overrides.border.focus',
            'Focus ring',
            'Around the focused control',
          ),
          exact(
            'overrides.control.border',
            'Field edge',
            'Inputs, selects',
            true,
          ),
        ],
      },
    ],
  },
]

export interface ControlLevel {
  id: string
  /** The first level needs no title: it is what the drawer opens with. */
  title?: string
  help?: string
  sections: readonly ControlSection[]
}

/** Everything in the settings drawer, in its order. */
export const controlLevels: readonly ControlLevel[] = [
  { id: 'main', sections: mainSections },
  {
    id: 'all',
    title: 'All settings',
    help: 'The finer parts of a theme. Most brands never need them.',
    sections: [
      ...allSettings,
      {
        id: 'fixed',
        title: 'What stays fixed',
        help: 'No theme changes these. Your own CSS still can.',
        groups: [],
        fixed: fixedVariables,
      },
    ],
  },
]

const controlSections = controlLevels.flatMap(({ sections }) => sections)

export const studioControls: readonly StudioControl[] = controlSections.flatMap(
  ({ groups }) => groups.flatMap(({ controls }) => controls),
)

/** Every setting with a control, in the order of the drawer. */
export const settingIds: readonly SettingId[] = studioControls.map(
  ({ id }) => id,
)

const controlsById = new Map<string, StudioControl>(
  studioControls.map((control) => [control.id, control]),
)

export function findControl(id: string): StudioControl | undefined {
  return controlsById.get(id)
}

export function sectionOf(id: SettingId): string | undefined {
  return controlSections.find(({ groups }) =>
    groups.some(({ controls }) =>
      controls.some((control) => control.id === id),
    ),
  )?.id
}

/**
 * The levels with the settings that contain every word of the search. A word
 * of a section's or group's title finds all that is in it.
 */
export function searchControls(query: string): readonly ControlLevel[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean)
  if (words.length === 0) return controlLevels
  const matches = (...texts: (string | undefined)[]): boolean => {
    const text = texts.join(' ').toLowerCase()
    return words.every((word) => text.includes(word))
  }
  return controlLevels
    .map((level) => ({
      ...level,
      sections: level.sections
        .map((section) => ({
          ...section,
          groups: section.groups
            .map((group) => ({
              ...group,
              controls: group.controls.filter((control) =>
                matches(
                  section.title,
                  group.title,
                  control.label,
                  control.help,
                  control.words,
                  control.id,
                  ...('options' in control
                    ? control.options.map(({ label }) => label)
                    : []),
                ),
              ),
            }))
            .filter(({ controls }) => controls.length > 0),
          fixed: (section.fixed ?? []).filter(({ title, tokens, reason }) =>
            matches(section.title, title, reason, ...tokens),
          ),
        }))
        .filter(({ groups, fixed }) => groups.length + fixed.length > 0),
    }))
    .filter(({ sections }) => sections.length > 0)
}

/** Whether a stored value is of the kind that a control can show. */
export function fitsControl(control: StudioControl, value: unknown): boolean {
  switch (control.kind) {
    case 'amount':
      return typeof value === 'number'
    case 'seed':
      return typeof value === 'number' || typeof value === 'string'
    case 'exact':
      return isColorPair(value)
    case 'measure':
      return control.unit === ''
        ? typeof value === 'number'
        : typeof value === 'string' && amountOf(value) !== undefined
    case 'curve':
      return Array.isArray(value) && value.length === 4 && areNumbers(value)
    case 'spring':
      return isSpring(value)
    case 'features':
      return !Array.isArray(value) && areNumbers(value)
    default:
      return typeof value === 'string'
  }
}

function areNumbers(value: unknown): value is object {
  return (
    typeof value === 'object' &&
    value !== null &&
    Object.values(value).every((part) => typeof part === 'number')
  )
}

function isSpring(value: unknown): boolean {
  if (!areNumbers(value)) return false
  const parts = new Set(Object.keys(value))
  parts.delete('mass')
  return parts.size === 2 && parts.has('stiffness') && parts.has('damping')
}

/** The number of a length such as `1.5rem`, or the number itself. */
export function amountOf(value: SettingValue): number | undefined {
  if (typeof value === 'number') return value
  if (typeof value !== 'string') return undefined
  const amount = Number.parseFloat(value)
  return Number.isNaN(amount) ? undefined : amount
}

export function isColorPair(value: unknown): value is ThemeColorOverride {
  return (
    typeof value === 'object' &&
    value !== null &&
    // Nothing else: a value from outside goes to the worker as it is.
    Object.keys(value).length === 2 &&
    'light' in value &&
    'dark' in value &&
    typeof value.light === 'string' &&
    typeof value.dark === 'string'
  )
}
