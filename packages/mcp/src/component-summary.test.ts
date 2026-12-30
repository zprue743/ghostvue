/** @vitest-environment node */

import { readdirSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

import { describe, expect, it } from 'vitest'

import { manifestFieldsSchema } from './component-catalog.js'
import { summarizeComponent } from './component-summary.js'

/** A manifest with only the required fields filled in. */
const manifest = (fields: object) =>
  manifestFieldsSchema.parse({
    schemaVersion: '1.2.0',
    name: 'GhostPanel',
    package: '@ghostvue/vue',
    status: 'beta',
    description: 'A panel. It has a long description.',
    summary: 'A panel.',
    props: [],
    models: [],
    events: [],
    slots: [],
    exposed: [],
    styling: { parts: [], states: [], cssProperties: [] },
    accessibility: {
      role: 'region',
      keyboard: {},
      requiredAriaAttributes: [],
    },
    examples: [],
    ...fields,
  })

/** The summary of one component, headless unless `themed` is given. */
const summarize = (
  headless: object,
  themed?: object,
  detail: 'compact' | 'styling' = 'compact',
) =>
  summarizeComponent(
    {
      headless: manifest(headless),
      themed: themed && manifest({ package: '@ghostvue/themes', ...themed }),
    },
    detail,
  )

const prop = (name: string, fields: object = {}) => ({
  name,
  type: 'string',
  required: false,
  description: `The ${name}. More about it.`,
  deprecated: false,
  ...fields,
})

describe('summarizeComponent', () => {
  it('writes a prop as a line of TypeScript with its first sentence', () => {
    expect(
      summarize({
        props: [
          prop('title', { required: true }),
          prop('size', { type: "'sm' | 'md'", default: 'md' }),
          prop('side', {
            type: 'PanelSide | null',
            values: ['end', 'start', 2, false, null],
            default: 'end',
          }),
          prop('open', { type: 'boolean', default: false }),
          prop('label'),
          prop('old', { deprecated: true, description: 'Dated. Use `size`.' }),
        ],
      }).props,
    ).toEqual([
      'title: string // The title.',
      `size?: 'sm' | 'md' = "md" // The size.`,
      // The name of a type says nothing about what it accepts.
      `side?: 'end' | 'start' | 2 | false | null = "end" // The side.`,
      'open?: boolean = false // The open.',
      'label?: string // The label.',
      // The replacement can be in any sentence.
      'old?: string // Deprecated. Dated. Use `size`.',
    ])
  })

  it('writes events, v-models and slots with what each one carries', () => {
    const slot = (name: string, fields: object = {}) => ({
      name,
      receivesBindings: false,
      props: [],
      description: `The ${name} slot. More.`,
      ...fields,
    })
    const summary = summarize({
      schemaVersion: '1.3.0',
      models: [
        {
          prop: 'modelValue',
          event: 'update:modelValue',
          type: 'string',
          description: 'The value.',
        },
      ],
      events: [
        { name: 'select', payloadType: 'PanelRow', description: 'Chosen. So.' },
      ],
      slots: [
        slot('default'),
        slot('row', {
          receivesBindings: true,
          bindingType: 'PanelRowProps',
          props: [
            { name: 'row', type: 'PanelRow', description: 'The row.' },
            { name: 'open', type: '() => void', description: 'Opens it.' },
          ],
        }),
        slot('empty', { receivesBindings: true, bindingType: 'PanelEmpty' }),
        slot('actions', { enabledBy: 'layoutSlots' }),
      ],
      dynamicSlots: [
        {
          pattern: '${column.id}',
          source: 'columns[].id',
          bindingType: 'PanelCell',
          props: [],
          description: 'One cell. More.',
        },
      ],
    })

    expect(summary.models).toEqual(['modelValue'])
    expect(summary.events).toEqual(['select: PanelRow // Chosen.'])
    expect(summary.slots).toEqual([
      'default() // The default slot.',
      'row(row: PanelRow, open: () => void) // The row slot.',
      'empty(PanelEmpty) // The empty slot.',
      'actions() // Needs its name in layoutSlots. The actions slot.',
      '${column.id}(PanelCell) // Name from columns[].id. One cell.',
    ])
  })

  it('leaves out what a component does not have', () => {
    expect(
      summarize({
        schemaVersion: '1.3.0',
        setup: {
          providers: [
            {
              names: ['GhostTheme'],
              required: false,
              description: 'Shared delays.',
            },
          ],
          portal: 'never',
        },
      }),
    ).toEqual({
      name: 'GhostPanel',
      summary: 'A panel.',
      status: 'beta',
      accessibility: { role: 'region' },
    })
  })

  it('names required providers, a portal and required ARIA attributes', () => {
    expect(
      summarize({
        schemaVersion: '1.3.0',
        setup: {
          providers: [
            {
              names: ['GhostMenu', 'GhostSubmenu'],
              required: true,
              description: 'Open state.',
            },
          ],
          portal: 'default',
        },
        accessibility: {
          role: 'dialog',
          keyboard: { Escape: 'Closes.' },
          requiredAriaAttributes: ['aria-labelledby'],
        },
      }),
    ).toMatchObject({
      setup: { providers: ['GhostMenu | GhostSubmenu'], portal: 'default' },
      accessibility: {
        role: 'dialog',
        aria: ['aria-labelledby'],
        keyboard: ['Escape'],
      },
    })
  })

  it('joins a themed manifest with the headless API it forwards', () => {
    const summary = summarize(
      {
        props: [
          prop('size', { default: 'sm' }),
          prop('open', { type: 'boolean' }),
        ],
        models: [
          {
            prop: 'open',
            event: 'update:open',
            type: 'boolean',
            description: 'Open.',
          },
        ],
        exposed: [
          {
            name: 'focus',
            kind: 'method',
            type: '() => void',
            description: 'Focuses it.',
          },
        ],
        accessibility: {
          role: 'region',
          keyboard: { Enter: 'Opens.' },
          requiredAriaAttributes: ['aria-label'],
        },
        examples: ['panel/basic'],
      },
      {
        status: 'experimental',
        summary: 'A styled panel.',
        props: [prop('size', { default: 'lg' }), prop('tone')],
        examples: ['panel/themed'],
      },
    )

    expect(summary).toEqual({
      name: 'GhostPanel',
      summary: 'A styled panel.',
      status: 'experimental',
      props: [
        'size?: string = "lg" // The size.',
        'open?: boolean // The open.',
        'tone?: string // The tone.',
      ],
      models: ['open'],
      accessibility: {
        role: 'region',
        aria: ['aria-label'],
        keyboard: ['Enter'],
      },
      exposed: ['focus'],
      examples: ['panel/themed'],
    })
  })

  it('adds the styling hooks of both packages for detail "styling"', () => {
    const hook = (name: string) => ({ name, description: `The ${name}. More.` })
    const headless = {
      schemaVersion: '1.3.0',
      host: { kind: 'native', element: 'section' },
      styling: {
        parts: [hook('root'), hook('title')],
        states: [hook('open')],
        attributes: [
          { ...hook('data-size'), values: ['sm', 'md'] },
          { ...hook('data-disabled'), values: [] },
        ],
        cssProperties: [],
      },
    }
    const themed = {
      styling: {
        parts: [{ name: 'root', description: 'The themed root.' }],
        states: [],
        cssProperties: [hook('--ghost-panel-bg')],
      },
    }

    expect(summarize(headless, themed)).not.toHaveProperty('parts')
    expect(summarize(headless, themed, 'styling')).toMatchObject({
      host: { kind: 'native', element: 'section' },
      parts: ['root // The themed root.', 'title // The title.'],
      states: ['open // The open.'],
      attributes: [
        'data-size="sm" | "md" // The data-size.',
        'data-disabled // The data-disabled.',
      ],
      cssProperties: ['--ghost-panel-bg // The --ghost-panel-bg.'],
    })
  })
})

/** Every shipped manifest of one package, by component name. */
function shipped(pkg: 'vue' | 'themes') {
  const directory = fileURLToPath(
    new URL(`../../${pkg}/manifests/`, import.meta.url),
  )
  return new Map(
    readdirSync(directory)
      .filter((file) => file.endsWith('.manifest.json'))
      .map((file) => {
        const read = manifestFieldsSchema.parse(
          JSON.parse(readFileSync(`${directory}${file}`, 'utf8')),
        )
        return [read.name, read] as const
      }),
  )
}

describe('a renderless component', () => {
  const headless = shipped('vue')
  const themed = shipped('themes')
  const renderless = [...headless.values()]
    .filter((each) => each.host?.kind === 'renderless')
    .map((each) => each.name)

  /** The names whose compact answer says that it renders no element. */
  const saying = (pkg: 'vue' | 'themes') =>
    [...headless.keys()].filter(
      (name) =>
        summarizeComponent(
          {
            headless: headless.get(name),
            themed: pkg === 'themes' ? themed.get(name) : undefined,
          },
          'compact',
        ).renders !== undefined,
    )

  it('says so in the compact answer, and no other component does', () => {
    expect(renderless).toContain('GhostCollapsible')
    expect(saying('vue')).toEqual(renderless)
  })

  // A themed wrapper can add the element that the headless root lacks.
  it('says nothing for a themed wrapper that renders an element', () => {
    expect(saying('themes')).toEqual(
      renderless.filter(
        (name) => !['GhostCalendar', 'GhostDataTable'].includes(name),
      ),
    )
  })

  it('leaves the styling answer to its host field', () => {
    const answer = summarizeComponent(
      { headless: headless.get('GhostCollapsible'), themed: undefined },
      'styling',
    )
    expect(answer.renders).toBeUndefined()
    expect(answer.host?.kind).toBe('renderless')
  })
})
