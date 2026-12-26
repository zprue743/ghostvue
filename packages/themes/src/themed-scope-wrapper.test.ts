import { mount } from '@vue/test-utils'
import ts from 'typescript'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, type Component, type VNode } from 'vue'

import { GhostColorPicker, GhostForm, parseZonedDateTime } from '@ghostvue/vue'

import defaultThemeDoc from '../../../docs/themes/default.md?raw'
import { GhostDataTable } from './ghost-data-table'
import { GhostDateTimePicker } from './ghost-date-time-picker'
import { GhostPromptComposer } from './ghost-prompt-composer'
import { GhostInputGroup } from './ghost-input-group'
import {
  useThemedScopeWrapper,
  type ThemedScopeShape,
} from './themed-scope-wrapper'

/*
 * The wrapper list in this file is derived from the source, not kept by hand:
 * every `useThemedScopeWrapper('<shape>')` call in `packages/themes/src` is a
 * wrapper, named by the `name` option of the `defineComponent` around it. A new
 * wrapper is covered by the scope-id, `inheritAttrs` and docs checks below as
 * soon as it uses the helper, and one that builds `.ghost-themed-scope` itself
 * fails the bypass check.
 */

const sources = import.meta.glob<string>(['./*.ts', '!./*.test.ts'], {
  query: '?raw',
  import: 'default',
  eager: true,
})

const modules = import.meta.glob<Record<string, unknown>>(
  ['./ghost-*.ts', '!./*.test.ts'],
  { eager: true },
)

const helperFile = './themed-scope-wrapper.ts'

/**
 * Files that render `.ghost-themed-scope` without the helper, and why. The
 * helper puts `class` and the scope id on the inner root, which none of these
 * want. A file is listed here only when the bypass is deliberate.
 */
const bypassAllowlist: Record<string, string> = {
  './ghost-alert-dialog.ts':
    'The scope node is the dialog surface itself, so `attrs` and the scope id already land on it.',
  './ghost-calendar.ts':
    'The headless calendar root renders no element, so `class` and `style` land on the scope container itself.',
  './ghost-number-input.ts':
    'The scope node is the visible frame: `class` and `style` land on it and other attributes go to the text input.',
  './ghost-data-table.ts':
    'The scope node is the DataTable root element itself, so `attrs` and the scope id already land on it.',
  './ghost-date-picker.ts':
    'The headless root renders no element, so there is no inner root for `class` or the scope id.',
  './ghost-date-picker-content.ts':
    'The scope node wraps the content slot inside the portaled content root, which forwards the scope id itself.',
  './ghost-color-picker-trigger.ts':
    'The headless trigger is the scope node: it gets `class` and the scope id itself.',
  './ghost-tree-select-content.ts':
    'The headless content is the scope node: it gets `class` and forwards the scope id itself.',
  './ghost-date-time-picker.ts':
    'The headless root renders no element, so there is no inner root for `class` or the scope id.',
  './ghost-time-picker.ts':
    'The headless root renders no element, so there is no inner root for `class` or the scope id.',
  './ghost-tour.ts':
    'The scope node is the dialog surface itself, so `attrs` and the scope id already land on it.',
}

interface ScannedWrapper {
  readonly file: string
  readonly name: string
  readonly shape: ThemedScopeShape
}

const shapes: readonly ThemedScopeShape[] = ['contents', 'table', 'code-block']

function isShape(value: string): value is ThemedScopeShape {
  return (shapes as readonly string[]).includes(value)
}

function isCallTo(node: ts.Node, name: string): node is ts.CallExpression {
  return (
    ts.isCallExpression(node) &&
    ts.isIdentifier(node.expression) &&
    node.expression.text === name
  )
}

// The `name` option of the nearest enclosing `defineComponent` call. Both the
// options form and the generic function form (`defineComponent(fn, options)`)
// carry it in an object literal argument.
function componentName(node: ts.Node): string | undefined {
  const call = ts.findAncestor(node.parent, (ancestor) =>
    isCallTo(ancestor, 'defineComponent'),
  )
  if (!call || !ts.isCallExpression(call)) return undefined
  for (const argument of call.arguments) {
    if (!ts.isObjectLiteralExpression(argument)) continue
    for (const property of argument.properties) {
      if (
        ts.isPropertyAssignment(property) &&
        ts.isIdentifier(property.name) &&
        property.name.text === 'name' &&
        ts.isStringLiteral(property.initializer)
      ) {
        return property.initializer.text
      }
    }
  }
  return undefined
}

// String content only: comments that mention the class are not renders.
function literalText(node: ts.Node): string | undefined {
  if (ts.isStringLiteralLike(node)) return node.text
  if (ts.isTemplateExpression(node)) {
    return [node.head, ...node.templateSpans.map((span) => span.literal)]
      .map((part) => part.text)
      .join(' ')
  }
  return undefined
}

function scan() {
  const wrappers: ScannedWrapper[] = []
  const bypassFiles: string[] = []
  const problems: string[] = []

  for (const [file, text] of Object.entries(sources)) {
    if (file === helperFile) continue
    const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true)
    const bypassLiterals: string[] = []
    const visit = (node: ts.Node): void => {
      const literal = literalText(node)
      if (literal !== undefined && /\bghost-themed-scope\b/.test(literal)) {
        bypassLiterals.push(literal)
      }
      if (isCallTo(node, 'useThemedScopeWrapper')) {
        const [shapeArgument] = node.arguments
        const name = componentName(node)
        if (
          !shapeArgument ||
          !ts.isStringLiteral(shapeArgument) ||
          !isShape(shapeArgument.text)
        ) {
          problems.push(`${file}: shape must be a string literal`)
        } else if (!name) {
          problems.push(`${file}: no defineComponent \`name\` around the call`)
        } else {
          wrappers.push({ file, name, shape: shapeArgument.text })
        }
      }
      ts.forEachChild(node, visit)
    }
    visit(source)
    if (bypassLiterals.length > 0) bypassFiles.push(file)
  }

  return {
    wrappers: wrappers.sort((a, b) => a.name.localeCompare(b.name)),
    bypassFiles: bypassFiles.sort(),
    problems,
  }
}

const scanned = scan()

function wrapperComponent(wrapper: ScannedWrapper): Component {
  const component = modules[wrapper.file]?.[wrapper.name]
  if (!component || typeof component !== 'object') {
    throw new Error(`${wrapper.file} does not export ${wrapper.name}`)
  }
  return component as Component
}

const consumerScope = 'data-v-consumer'

// DataTable parts throw outside a DataTable root, so they mount inside one.
function insideDataTable(child: () => VNode): VNode {
  return h(
    GhostDataTable,
    {
      data: [],
      columns: [],
      getRowId: (_row: unknown, index: number) => String(index),
    },
    { default: child },
  )
}

/** The summary renders nothing without an error. */
function insideFormWithError(child: () => VNode): VNode {
  return h(
    GhostForm,
    {
      schema: {
        '~standard': {
          version: 1,
          vendor: 'test',
          validate: (value: unknown) => ({ value }),
        },
      },
      values: {},
      initialIssues: [{ message: 'The link has expired.' }],
    },
    child,
  )
}

/** The choice renders nothing unless the time occurs twice. */
function insideRepeatedTime(child: () => VNode): VNode {
  return h(
    GhostDateTimePicker,
    {
      timeZone: 'America/Chicago',
      defaultValue: parseZonedDateTime(
        '2027-11-07T01:30:00-06:00[America/Chicago]',
      ),
    },
    child,
  )
}

/**
 * Mount context for wrappers that need required props or a parent. A wrapper
 * not listed here mounts with no props; a required prop it lacks fails the
 * scope-id test, which names the wrapper.
 */
const mountContext: Record<
  string,
  {
    readonly props?: Record<string, unknown>
    readonly wrap?: (child: () => VNode) => VNode
  }
> = {
  GhostAvatar: { props: { name: 'Ada Lovelace' } },
  GhostAvatarGroup: {
    props: { 'aria-label': 'Reviewers', items: [{ id: 'a', name: 'Ada' }] },
  },
  GhostCarousel: {
    props: { 'aria-label': 'Photos', slides: [{ value: 'a', label: 'A' }] },
  },
  GhostCheckbox: { props: { 'aria-label': 'Agree' } },
  GhostCodeBlock: { props: { code: 'pnpm add ghostvue' } },
  GhostColorPickerPanel: { wrap: (child) => h(GhostColorPicker, null, child) },
  GhostDiff: { props: { before: 'a', after: 'b' } },
  GhostDateTimePickerOccurrence: { wrap: insideRepeatedTime },
  GhostToolCall: { props: { callId: 'call-1', name: 'read_file' } },
  GhostDataTablePreset: { props: { columns: [] }, wrap: insideDataTable },
  GhostDataTableTable: { props: { columns: [] }, wrap: insideDataTable },
  GhostFloatingActionBar: { props: { label: '2 files', open: true } },
  GhostFormErrorSummary: { wrap: insideFormWithError },
  GhostInput: { props: { 'aria-label': 'Name' } },
  GhostInputGroupText: {
    wrap: (child) => h(GhostInputGroup, null, { default: child }),
  },
  GhostLink: { props: { href: '/docs' } },
  GhostPagination: { props: { pageCount: 3 } },
  GhostProgress: { props: { value: 40, 'aria-label': 'Upload' } },
  GhostSlider: { props: { 'aria-label': 'Volume' } },
  GhostStepper: { props: { steps: [{ value: 'a', label: 'A' }] } },
  GhostPromptComposerInput: {
    props: { 'aria-label': 'Message' },
    wrap: (child) => h(GhostPromptComposer, null, child),
  },
  GhostPromptComposerStop: {
    wrap: (child) => h(GhostPromptComposer, { busy: true }, child),
  },
  GhostPromptComposerSubmit: {
    wrap: (child) => h(GhostPromptComposer, null, child),
  },
  GhostSwitch: { props: { 'aria-label': 'Wi-Fi' } },
  GhostTextarea: { props: { 'aria-label': 'Notes' } },
  GhostToolbar: { props: { 'aria-label': 'Format' } },
  GhostTransfer: {
    props: { items: [], sourceLabel: 'Available', targetLabel: 'Granted' },
  },
}

/**
 * Mounts `component` with `class="target"` from a parent that carries a scope
 * id the same way a compiled `<style scoped>` SFC does (`__scopeId`).
 */
function mountFromScopedParent(name: string, component: Component) {
  const { props = {}, wrap = (child: () => VNode) => child() } =
    mountContext[name] ?? {}
  return mount(
    defineComponent({
      __scopeId: consumerScope,
      setup: () => () =>
        h('div', [wrap(() => h(component, { ...props, class: 'target' }))]),
    }),
    { attachTo: document.body },
  )
}

describe('themed scope wrappers in packages/themes/src', () => {
  beforeEach(() => {
    // jsdom has no matchMedia; GhostInteractiveSurface reads reduced motion.
    vi.stubGlobal('matchMedia', (query: string) => ({
      matches: false,
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }))
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('finds the wrappers through readable helper calls', () => {
    expect(scanned.problems).toEqual([])
    // Guards the scan itself: an empty or tiny list means the glob or the
    // AST walk stopped matching, not that the wrappers went away.
    expect(scanned.wrappers.length).toBeGreaterThan(20)
    const names = scanned.wrappers.map((wrapper) => wrapper.name)
    expect(new Set(names).size).toBe(names.length)
  })

  it('renders `.ghost-themed-scope` only through the helper or a listed exception', () => {
    // A new file here must use `useThemedScopeWrapper`, or be added to the
    // allowlist with its reason. A listed file that stops bypassing must be
    // removed, so the list stays exact.
    expect(scanned.bypassFiles).toEqual(Object.keys(bypassAllowlist).sort())
  })

  it('keeps mount context only for wrappers that exist', () => {
    const names = new Set(scanned.wrappers.map((wrapper) => wrapper.name))
    expect(
      Object.keys(mountContext).filter((name) => !names.has(name)),
    ).toEqual([])
  })

  it.each(scanned.wrappers.map((wrapper) => [wrapper.name, wrapper] as const))(
    '%s sets inheritAttrs: false',
    (_, wrapper) => {
      // Without it Vue would also put `attrs` on the scope node.
      expect(wrapperComponent(wrapper)).toMatchObject({
        name: wrapper.name,
        inheritAttrs: false,
      })
    },
  )

  it.each(scanned.wrappers.map((wrapper) => [wrapper.name, wrapper] as const))(
    '%s forwards class and the scope id to the inner root',
    (name, wrapper) => {
      const mounted = mountFromScopedParent(name, wrapperComponent(wrapper))
      const target = mounted.get('.target').element
      const scope = target.closest('.ghost-themed-scope')
      expect(scope?.tagName).toBe(wrapper.shape === 'contents' ? 'SPAN' : 'DIV')
      expect(target.classList.contains('ghost-themed-scope')).toBe(false)
      expect(target.hasAttribute(consumerScope)).toBe(true)
      // The scope node keeps the attribute Vue gives a component root.
      expect(scope?.hasAttribute(consumerScope)).toBe(true)
      mounted.unmount()
    },
  )
})

describe('Styling themed components from your app (docs/themes/default.md)', () => {
  const rowLabels: Record<ThemedScopeShape, string> = {
    contents: '`display: contents` span',
    table: '`div` around a table',
    'code-block': '`div` around a code block, diff or tool call',
  }

  // First two cells of each row in the wrapper table, keyed by the first.
  function docsRows(): Map<string, string> {
    const section = defaultThemeDoc.split(
      '### Scoped styles and wrapper roots',
    )[1]
    const rows = new Map<string, string>()
    for (const line of (section ?? '').split('\n')) {
      if (!line.startsWith('|')) {
        if (rows.size > 0) break
        continue
      }
      const [label, components] = line
        .split('|')
        .slice(1)
        .map((cell) => cell.trim())
      if (label !== undefined && components !== undefined) {
        rows.set(label, components)
      }
    }
    return rows
  }

  it.each(shapes.map((shape) => [rowLabels[shape], shape] as const))(
    'lists every %s wrapper and no other component',
    (label, shape) => {
      const cell = docsRows().get(label)
      if (cell === undefined) throw new Error(`No "${label}" row in the docs`)
      const documented = [...cell.matchAll(/`(Ghost\w+)`/g)]
        .map((match) => match[1])
        .sort()
      const rendered = scanned.wrappers
        .filter((wrapper) => wrapper.shape === shape)
        .map((wrapper) => wrapper.name)
        .sort()
      expect(documented).toEqual(rendered)
    },
  )
})

describe('useThemedScopeWrapper', () => {
  const Inner = defineComponent({
    props: { label: { type: String, default: '' } },
    setup:
      (props, { attrs }) =>
      () =>
        h('section', { ...attrs, 'data-label': props.label }),
  })

  it('renders the shape tag with its own attributes and forwards attrs inward', () => {
    const Wrapper = defineComponent({
      name: 'TestWrapper',
      inheritAttrs: false,
      setup() {
        const themedScope = useThemedScopeWrapper('table', {
          class: 'test-wrapper',
          'data-themed': '',
        })
        return () =>
          themedScope(Inner, { label: 'own', 'data-state': 'wrapper' })
      },
    })
    const mounted = mount(
      defineComponent({
        __scopeId: consumerScope,
        setup: () => () =>
          h('main', [
            h(Wrapper, {
              class: 'target',
              id: 'table',
              'data-state': 'consumer',
            }),
          ]),
      }),
    )
    const scope = mounted.get('main > div').element
    expect(scope.getAttribute('class')).toBe('test-wrapper ghost-themed-scope')
    expect(scope.getAttribute('data-themed')).toBe('')
    expect(scope.hasAttribute('id')).toBe(false)

    const inner = mounted.get('section').element
    expect(inner.parentElement).toBe(scope)
    expect(inner.getAttribute('class')).toBe('target')
    expect(inner.id).toBe('table')
    expect(inner.hasAttribute(consumerScope)).toBe(true)
    expect(inner.getAttribute('data-label')).toBe('own')
    // The wrapper's own value wins over a fallthrough attribute.
    expect(inner.getAttribute('data-state')).toBe('wrapper')
    mounted.unmount()
  })
})
