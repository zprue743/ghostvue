import type { DefineThemeInput } from '../../packages/themes/scripts/lib/define-theme.js'

/**
 * Inputs that the Node and browser builds of `defineTheme` must treat the same
 * (ADR 0008): every knob, one color in each CSS syntax, and rejected values.
 */
export const defineThemeInputs: DefineThemeInput[] = [
  {
    name: 'every-knob',
    primary: 25,
    neutralTint: 280,
    status: { info: '#5b6b3a', danger: 12 },
    roundness: 0.25,
    density: 'compact',
    motionIntensity: 0.5,
    elevation: 'dramatic',
    gradient: 'aurora',
    interactivity: 'expressive',
    ink: 'tinted',
    print: 'light',
    chartScaleHue: '#8a5a00',
    fontFamily: '"Inter", system-ui, sans-serif',
    monoFamily: '"JetBrains Mono", monospace',
  },
  {
    name: 'gray',
    primary: '#171717',
    neutralTint: 'none',
    gradient: 'none',
    elevation: 'subtle',
  },
  {
    name: 'exact',
    primary: '#8a5a00',
    overrides: {
      'surface.bg': { light: '#f7f1e6', dark: '#17120b' },
      'surface.fg': { light: '#2b2013', dark: '#f3e9d8' },
      'border.hairline': {
        light: 'rgb(43 32 19 / 0.16)',
        dark: 'rgb(243 233 216 / 0.16)',
      },
    },
  },
  ...[
    '#0f766e',
    'rebeccapurple',
    'rgb(15 118 110)',
    'hsl(175 77% 26%)',
    'hwb(200 10% 30%)',
    'lab(45% 40 20)',
    'lch(45% 50 200)',
    'oklab(0.5 0.1 0.05)',
    'oklch(0.55 0.2 320)',
    'color(srgb 0.2 0.3 0.7)',
    'color(srgb-linear 0.2 0.3 0.4)',
    'color(display-p3 0.1 0.6 0.4)',
    'color(a98-rgb 0.3 0.4 0.5)',
    'color(prophoto-rgb 0.3 0.4 0.5)',
    'color(rec2020 0.3 0.5 0.2)',
    'color(xyz-d50 0.2 0.3 0.4)',
    'color(xyz-d65 0.2 0.3 0.4)',
  ].map((primary) => ({ name: 'acme', primary })),
  // Rejected.
  { name: 'Not Kebab', primary: 200 },
  { name: 'acme', primary: 400 },
  { name: 'acme', primary: Number.NaN },
  { name: 'acme', primary: '' },
  { name: 'acme', primary: 'currentColor' },
  { name: 'acme', primary: 'not-a-color' },
  { name: 'acme', primary: 200, roundness: 2 },
  { name: 'acme', primary: 200, chartScaleHue: '#777777' },
  { name: 'acme', primary: 200, fontFamily: 'Inter; color: red' },
  {
    name: 'acme',
    primary: 200,
    overrides: { 'text.default': { light: '#eeeeee', dark: '#ffffff' } },
  },
]

/** How many of `defineThemeInputs` must throw. */
export const rejectedInputCount = 10

/** The sheets and catalogs `defineTheme` returned, or the error it threw. */
export function defineThemeOutcome<Input>(
  defineTheme: (input: Input) => object,
  input: Input,
): string {
  try {
    return JSON.stringify(defineTheme(input))
  } catch (error) {
    return error instanceof Error
      ? `${error.name}: ${error.message}`
      : `threw ${String(error)}`
  }
}
