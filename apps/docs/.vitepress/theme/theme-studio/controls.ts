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

export type StudioControl =
  | TextControl
  | FontControl
  | SeedControl
  | AmountControl
  | ChoiceControl
  | ExactColorControl

export interface ControlGroup {
  title?: string
  controls: readonly StudioControl[]
}

export interface ControlSection {
  id: string
  title: string
  help?: string
  groups: readonly ControlGroup[]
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

type OverrideId = Extract<SettingId, `overrides.${string}`>

function exact(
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

const FONT_LIST =
  'Separate fonts with commas and put a name with digits or signs in quotes, such as "Source Sans 3", system-ui, sans-serif.'

/** Everything in the settings drawer, in its order. */
export const controlSections: readonly ControlSection[] = [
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
 * The sections with the settings that contain every word of the search. A
 * word of a section's or group's title finds all that is in it.
 */
export function searchControls(query: string): readonly ControlSection[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean)
  if (words.length === 0) return controlSections
  return controlSections
    .map((section) => ({
      ...section,
      groups: section.groups
        .map((group) => ({
          ...group,
          controls: group.controls.filter((control) => {
            const text = [
              section.title,
              group.title,
              control.label,
              control.help,
              control.words,
              control.id,
              'options' in control
                ? control.options.map(({ label }) => label).join(' ')
                : '',
            ]
              .join(' ')
              .toLowerCase()
            return words.every((word) => text.includes(word))
          }),
        }))
        .filter(({ controls }) => controls.length > 0),
    }))
    .filter(({ groups }) => groups.length > 0)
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
    default:
      return typeof value === 'string'
  }
}

export function isColorPair(
  value: unknown,
): value is Extract<SettingValue, object> {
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
