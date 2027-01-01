import { readdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'

import type { Component, ComponentInternalInstance, VNode } from 'vue'

import { componentKeys, visitExamples } from './component-hosts'

/** Every `ghost-<slug>.css` of `@ghostvue/themes` as published, by slug. */
export async function readRecipeFiles(
  repositoryRoot: string,
): Promise<Record<string, string>> {
  const directory = join(repositoryRoot, 'packages/themes/src')
  const files = (await readdir(directory)).filter((file) =>
    /^ghost-.*\.css$/u.test(file),
  )
  return Object.fromEntries(
    await Promise.all(
      files.map(async (file) => [
        file.slice('ghost-'.length, -'.css'.length),
        await readRecipe(directory, file),
      ]),
    ),
  ) as Record<string, string>
}

/** A recipe with the pieces that it imports, such as `ghost-scheduler.css`. */
async function readRecipe(directory: string, file: string): Promise<string> {
  const css = await readFile(join(directory, file), 'utf8')
  const pieces = await Promise.all(
    [...css.matchAll(/^@import '\.\/([^']+)';$/gmu)].map(([, piece = '']) =>
      readRecipe(directory, piece),
    ),
  )
  return [css.replaceAll(/^@import .*$/gmu, ''), ...pieces].join('\n')
}

/**
 * Selectors of a stylesheet, without the states a mounted page is not in.
 * Nested rules are resolved against their parent.
 */
export function readSelectors(css: string): string[] {
  const text = css.replaceAll(/\/\*[\s\S]*?\*\//gu, '')
  const selectors: string[] = []
  const parents: (string | undefined)[] = []
  let start = 0
  for (let index = 0; index < text.length; index += 1) {
    const character = text[index]
    if (character === '{') {
      const prelude = text.slice(start, index).trim()
      const parent = parents.at(-1)
      const isRule = !prelude.startsWith('@')
      const selector = !isRule
        ? parent
        : parent === undefined
          ? prelude
          : prelude.includes('&')
            ? prelude.replaceAll('&', `:is(${parent})`)
            : `:is(${parent}) :is(${prelude})`
      if (isRule && selector !== undefined) selectors.push(selector)
      // Steps of an animation are not selectors.
      if (/^@(?:-webkit-)?keyframes/u.test(prelude)) {
        let depth = 1
        while (depth > 0) {
          index += 1
          if (text[index] === '{') depth += 1
          if (text[index] === '}') depth -= 1
        }
      } else {
        parents.push(selector)
      }
      start = index + 1
    } else if (character === '}') {
      parents.pop()
      start = index + 1
    } else if (character === ';') {
      start = index + 1
    }
  }
  return [...new Set(selectors.map(withoutStates))]
}

const withoutStates = (selector: string) =>
  selector
    .replaceAll(/::[a-z-]+(?:\([^)]*\))?/gu, '')
    .replaceAll(
      /:(?:hover|active|focus-visible|focus-within|focus)(?![a-z-])/gu,
      '',
    )

/** Class names and parts that a selector or an element mentions. */
const marks = {
  ofSelector: (selector: string) =>
    [
      ...selector.matchAll(/\.([\w-]+)|\[(data-[\w-]*part)=['"]?([\w-]+)/gu),
    ].flatMap(([, className, part, value]) =>
      className === undefined
        ? [`${String(part)}=${String(value)}`]
        : /^ghost-theme(?:d-scope)?$/u.test(className)
          ? []
          : [className],
    ),
  ofElement: (element: Element) => [
    ...element.classList,
    ...[...element.attributes].flatMap(({ name, value }) =>
      /^data-(?:[\w-]+-)?part$/u.test(name) ? [`${name}=${value}`] : [],
    ),
  ],
}

/**
 * The classes of a selector when each of its alternatives names one, so that
 * an element without any of them, on it or around it, cannot match.
 */
function requiredClasses(selector: string): string[] | undefined {
  const named = (alternatives: string) =>
    alternatives
      .split(',')
      .every((alternative) =>
        marks.ofSelector(alternative).some((mark) => !mark.includes('=')),
      )
  let rest = selector
  let before: string
  // From the innermost brackets outwards.
  do {
    before = rest
    rest = rest.replaceAll(
      /:([a-z-]+)\(([^()]*)\)/gu,
      (_, name: string, inner: string) =>
        /^(?:is|where)$/u.test(name) && named(inner) ? '.named' : '',
    )
  } while (rest !== before)
  return named(rest)
    ? marks.ofSelector(selector).filter((mark) => !mark.includes('='))
    : undefined
}

/** Vue links an element to its vnode while developing. */
type RenderedElement = Element & { __vnode?: VNode }

const passes = ({ props }: VNode, type: VNode['type']) =>
  typeof type === 'object' && Object.values(props ?? {}).includes(type)

/** The component a consumer wrote that led to this vnode. */
function writtenComponent(vnode: VNode): string | undefined {
  // After an update of the parent, Vue keeps the component's own vnode here.
  let written =
    typeof vnode.type === 'object' ? componentKeys.get(vnode.type) : undefined
  let current = vnode
  for (;;) {
    const creator = (
      current as VNode & { ctx: ComponentInternalInstance | null }
    ).ctx
    if (!creator) return written
    // A component passed as a prop, such as `as`, is the consumer's choice,
    // unless a wrapper chose it: a mention input renders a textarea.
    if (passes(creator.vnode, current.type)) {
      const { ctx: owner } = creator.vnode as VNode & {
        ctx: ComponentInternalInstance | null
      }
      if (
        !owner ||
        !componentKeys.has(owner.type) ||
        passes(owner.vnode, current.type)
      )
        return written
    }
    // The cells of a data grid come from render functions of the app.
    const key = componentKeys.get(creator.type)
    if (written !== undefined && key === '@ghostvue/vue:GhostDataGrid')
      return written
    written = key ?? written
    current = creator.vnode
  }
}

/**
 * The element with only those ancestors that the same component renders. A
 * menubar styles the buttons that an app puts in it, and that is no reason for
 * a button to need the menubar's stylesheet.
 */
function isolated(element: Element, component: string): Element {
  const copy = element.cloneNode() as Element
  let inner = copy
  for (
    let parent = element.parentElement;
    parent;
    parent = parent.parentElement
  ) {
    const { __vnode: vnode } = parent as RenderedElement
    if (!vnode || writtenComponent(vnode) !== component) continue
    const outer = parent.cloneNode() as Element
    outer.append(inner)
    inner = outer
  }
  const scope = document.createElement('div')
  scope.className = 'ghost-theme'
  scope.append(inner)
  return copy
}

/**
 * For each stylesheet, the components that render an element it styles, with
 * one example each. An element counts for the component a consumer wrote, so
 * the button inside a scheduler counts for the scheduler.
 */
export async function observeStyles(
  stylesheets: Readonly<Record<string, string>>,
  extra: Readonly<Record<string, Component>> = {},
): Promise<Map<string, Map<string, string>>> {
  const observed = new Map<string, Map<string, string>>()
  /** Selectors by mark. Matching every selector is slow. */
  const byMark = new Map<
    string,
    { sheet: string; selector: string; classes: string[] | undefined }[]
  >()
  for (const [sheet, css] of Object.entries(stylesheets)) {
    observed.set(sheet, new Map())
    for (const selector of readSelectors(css)) {
      const classes = requiredClasses(selector)
      for (const mark of new Set(marks.ofSelector(selector))) {
        const known = byMark.get(mark) ?? []
        byMark.set(mark, [...known, { sheet, selector, classes }])
      }
    }
  }

  /** Data attributes that a selector names. The others change no match. */
  const styledData = new Set(
    Object.values(stylesheets).flatMap(
      (css) => css.match(/\bdata-[\w-]+/gu) ?? [],
    ),
  )

  // Most elements repeat.
  const checked = new Set<string>()
  await visitExamples(extra, {
    // Editors of the board, the Gantt chart and the scheduler.
    open: ':is([data-part="edit-button"], [data-part="move-button"], [data-part="reschedule-button"])',
    onChange: (source) => {
      for (const element of document.body.querySelectorAll('*')) {
        const { __vnode: vnode } = element as RenderedElement
        const component = vnode && writtenComponent(vnode)
        if (!component) continue
        const key = [
          component,
          element.localName,
          ...[...element.attributes].flatMap(({ name, value }) =>
            name === 'class' || styledData.has(name) ? [name, value] : [],
          ),
        ].join(' ')
        if (checked.has(key)) continue
        checked.add(key)
        const copy = isolated(element, component)
        const present = new Set<string>()
        for (let at: Element | null = copy; at; at = at.parentElement)
          for (const name of at.classList) present.add(name)
        for (const mark of marks.ofElement(element)) {
          for (const { sheet, selector, classes } of byMark.get(mark) ?? []) {
            const components = observed.get(sheet)
            if (
              !components?.has(component) &&
              // Many components have a part named `cell` or `item`.
              (classes?.some((name) => present.has(name)) ?? true) &&
              copy.matches(selector)
            )
              components?.set(component, `${source} ${selector}`)
          }
        }
      }
    },
  })
  return observed
}
