import type { ComponentInternalInstance } from 'vue'

import type { GhostDiagnostic } from './ghost-diagnostic'
import { xrayBridge } from './xray-bridge'
import { closestPart, partComponents, partScope } from './xray-measure'

/** @experimental One `--ghost-*` token that styles a part. */
export interface GhostXrayToken {
  name: string
  /** Resolved value, or `undefined` when nothing sets the token. */
  value: string | undefined
  /** Selector of the rule that uses it. */
  rule: string
  /**
   * Whether every listed use of this token has a fallback,
   * `var(--ghost-x, …)`. Without a value, it is then not set and not missing.
   * Uses in a pseudo-element count apart from those of the element.
   */
  hasFallback: boolean
}

/** The value of a token, or what it means that there is none. */
export function tokenText({ value, hasFallback }: GhostXrayToken): string {
  return value ?? (hasFallback ? 'not set' : 'missing')
}

/** @experimental What Ghost X-Ray knows about one part. */
export interface GhostXrayPart {
  element: Element
  /** The `data-part` value. */
  part: string
  /** The component it belongs to, such as `select`, when it can be told. */
  scope: string | undefined
  /** `data-*` attributes other than `data-part`. */
  states: Readonly<Record<string, string>>
  /** `role` and `aria-*` attributes. */
  aria: Readonly<Record<string, string>>
  tokens: readonly GhostXrayToken[]
  /** Stylesheets that the browser did not let the inspector read. */
  unreadableSheets: number
  /** Warnings raised in the component of this part, newest first. */
  diagnostics: readonly GhostDiagnostic[]
}

/** The part around `element`, or `undefined` when it is in none. */
export function describePart(element: Element): GhostXrayPart | undefined {
  const part = closestPart(element)
  if (!part) return undefined
  const states: Record<string, string> = {}
  const aria: Record<string, string> = {}
  for (const { name, value } of part.attributes) {
    if (name === 'role' || name.startsWith('aria-')) aria[name] = value
    else if (name.startsWith('data-') && name !== 'data-part') {
      states[name] = value
    }
  }
  return {
    element: part,
    part: part.getAttribute('data-part') ?? '',
    scope: partScope(part),
    states,
    aria,
    ...readTokens(part),
    diagnostics: componentDiagnostics(partComponents(part)),
  }
}

/** The warnings raised in one of the components, newest first. */
export function componentDiagnostics(
  components: ReadonlySet<ComponentInternalInstance>,
): GhostDiagnostic[] {
  return (xrayBridge()?.diagnostics ?? [])
    .filter(({ instance }) => {
      const raisedIn = instance?.deref()
      return raisedIn !== undefined && components.has(raisedIn)
    })
    .map(({ diagnostic }) => diagnostic)
    .reverse()
}

/**
 * A token that a declaration reads, such as `var(--ghost-color-text`, and the
 * comma of its fallback.
 */
const TOKEN_USE = /var\(\s*(--ghost-[\w-]+)\s*(,?)/g
/** A comment, which a browser keeps next to `var()`, or a string to keep. */
const COMMENT_OR_STRING =
  /\/\*[^]*?\*\/|("(?:\\[^]|[^"\\])*"|'(?:\\[^]|[^'\\])*')/g
/** `::before`, and the one-colon spelling that CSS keeps for four of them. */
const PSEUDO_ELEMENT =
  /::[\w-]+(?:\([^)]*\))?|:(?:before|after|first-line|first-letter)\b/g

/** Where a rule stands: what its selector is relative to and depends on. */
interface RuleContext {
  /** Selector of the style rule around it, which `&` means. */
  readonly parent?: string
  /** The matching root of the `@scope` around it, which `:scope` means. */
  readonly scopeRoot?: Element
  /** `@container` conditions around it. */
  readonly container?: string
}

/** Lists the tokens in every rule that matches `element` or a pseudo of it. */
function readTokens(
  element: Element,
): Pick<GhostXrayPart, 'tokens' | 'unreadableSheets'> {
  const uses = new Map<
    string,
    Pick<GhostXrayToken, 'name' | 'rule'> & { matched: SelectorMatch }
  >()
  /** Tokens that are read without a fallback, by `useKeys`. */
  const gaps = new Set<string>()
  let unreadableSheets = 0

  function readSheet(sheet: CSSStyleSheet): void {
    if (sheet.disabled || !matchesMedia(sheet.media)) return
    let rules: CSSRuleList
    try {
      rules = sheet.cssRules
    } catch {
      // From another origin that sends no CORS header.
      unreadableSheets++
      return
    }
    readRules(rules, {})
  }

  function readRules(rules: CSSRuleList, context: RuleContext): void {
    for (const rule of rules) readRule(rule, context)
  }

  function readRule(rule: CSSRule, context: RuleContext): void {
    // By name, because an older browser has no global for a newer rule. What
    // is left out styles no element as it stands: `@keyframes`, `@font-face`,
    // `@starting-style` and the like.
    switch (rule.constructor.name) {
      case 'CSSStyleRule': {
        const { selectorText, style, cssRules } = rule as CSSStyleRule
        const selector = resolveNesting(selectorText, context)
        readDeclarations(style, selector, context)
        readRules(cssRules, { ...context, parent: selector })
        break
      }
      case 'CSSNestedDeclarations': {
        const selector = context.parent ?? ':scope'
        readDeclarations((rule as CSSStyleRule).style, selector, context)
        break
      }
      case 'CSSImportRule': {
        const { styleSheet } = rule as CSSImportRule
        if (styleSheet) readSheet(styleSheet)
        break
      }
      case 'CSSMediaRule': {
        const { media, cssRules } = rule as CSSMediaRule
        if (matchesMedia(media)) readRules(cssRules, context)
        break
      }
      case 'CSSSupportsRule': {
        const { conditionText, cssRules } = rule as CSSSupportsRule
        if (CSS.supports(conditionText)) readRules(cssRules, context)
        break
      }
      case 'CSSLayerBlockRule':
        readRules((rule as CSSLayerBlockRule).cssRules, context)
        break
      case 'CSSScopeRule': {
        const scopeRoot = findScopeRoot(element, rule as CSSScopeRule)
        if (scopeRoot) {
          const { container = '' } = context
          readRules((rule as CSSScopeRule).cssRules, { scopeRoot, container })
        }
        break
      }
      case 'CSSContainerRule': {
        // No browser tells whether a container query holds. The rule is listed
        // with its condition, and not left out or passed off as active.
        const { conditionText, cssRules } = rule as CSSContainerRule
        const container = `${context.container ?? ''}@container ${conditionText} `
        readRules(cssRules, { ...context, container })
        break
      }
    }
  }

  function readDeclarations(
    { cssText }: CSSStyleDeclaration,
    selector: string,
    { scopeRoot, container = '' }: RuleContext,
  ): void {
    if (!cssText.includes('--ghost-')) return
    const matched = matchSelector(element, selector, scopeRoot)
    if (matched.length === 0) return
    const rule = container + selector
    const declarations = cssText.replace(COMMENT_OR_STRING, '$1').split(';')
    for (const declaration of declarations) {
      // A theme that builds one token from another does not style the part.
      if (declaration.trimStart().startsWith('--ghost-')) continue
      for (const [, name = '', comma] of declaration.matchAll(TOKEN_USE)) {
        uses.set(`${name} ${rule}`, { name, rule, matched })
        if (comma) continue
        for (const key of useKeys(name, matched)) gaps.add(key)
      }
    }
  }

  const root = element.getRootNode()
  const { styleSheets, adoptedStyleSheets } =
    root instanceof ShadowRoot ? root : document
  for (const sheet of styleSheets) readSheet(sheet)
  for (const sheet of adoptedStyleSheets) readSheet(sheet)

  const tokens = [...uses.values()].map(({ name, rule, matched }) => {
    const read = (pseudo?: string) =>
      getComputedStyle(element, pseudo).getPropertyValue(name).trim()
    const pseudo = matched.find((name) => name !== '')
    // A browser gives no style for some pseudo-elements.
    const own = pseudo ? read(`::${pseudo}`) : ''
    const value = own === '' ? read() : own
    return {
      name,
      value: value === '' ? undefined : value,
      rule,
      hasFallback: !useKeys(name, matched).some((key) => gaps.has(key)),
    }
  })
  tokens.sort((a, b) => a.name.localeCompare(b.name))
  return { tokens, unreadableSheets }
}

/** Apart for each pseudo-element, which can have its own value for a token. */
function useKeys(name: string, matched: SelectorMatch): string[] {
  return matched.map((pseudo) => `${name} ${pseudo}`)
}

function matchesMedia({ mediaText }: MediaList): boolean {
  return mediaText === '' || matchMedia(mediaText).matches
}

/** Writes the selector around a nested rule out, so that it stands alone. */
function resolveNesting(
  selector: string,
  { parent, scopeRoot }: RuleContext,
): string {
  if (!selector.includes('&')) return selector
  if (parent === undefined) {
    return scopeRoot ? selector.replaceAll('&', ':scope') : selector
  }
  const isCompound = /^[.#:[][^\s,>+~]*$/.test(parent)
  return selector.replaceAll('&', isCompound ? parent : `:is(${parent})`)
}

/**
 * What the branches of a selector list match: the element, as `''`, and its
 * pseudo-elements, by their names without colons.
 */
type SelectorMatch = readonly string[]

/** Finds what `selector` matches of the element, or nothing. */
function matchSelector(
  element: Element,
  selector: string,
  scopeRoot: Element | undefined,
): SelectorMatch {
  const matched = new Set<string>()
  for (const branch of splitSelectorList(selector)) {
    // The snapshots of a view transition belong to no part.
    if (branch.includes('::view-transition')) continue
    let pseudo = ''
    // `matches()` is always false for a selector with a pseudo-element.
    const plain = branch.replace(PSEUDO_ELEMENT, (name, offset: number) => {
      pseudo = name.replace(/^:+/, '')
      return /(?:^|[\s,>+~(])$/.test(branch.slice(0, offset)) ? '*' : ''
    })
    // In `matches()`, `:scope` is the element that is asked.
    const matches = (text: string) =>
      scopeRoot && scopeRoot !== element && text.includes(':scope')
        ? [...scopeRoot.querySelectorAll(text)].includes(element)
        : element.matches(text)
    try {
      // A nested rule can name a pseudo-element in `:is()`, where it matches
      // nothing, next to a selector for the element.
      if (matches(branch)) matched.add('')
      else if (pseudo && matches(plain)) matched.add(pseudo)
    } catch {
      // Not a selector any more without its pseudo-element.
    }
  }
  return [...matched]
}

/** Splits at the commas that are not in brackets or in a string. */
function splitSelectorList(selector: string): string[] {
  const branches: string[] = []
  let branch = ''
  let depth = 0
  for (const [token] of selector.matchAll(
    /\\[^]|"(?:\\[^]|[^"\\])*"|'(?:\\[^]|[^'\\])*'|[^]/g,
  )) {
    if (token === '(' || token === '[') depth++
    if (token === ')' || token === ']') depth--
    if (token === ',' && depth === 0) {
      branches.push(branch)
      branch = ''
    } else {
      branch += token
    }
  }
  return [...branches, branch].map((text) => text.trim())
}

/** The nearest `@scope` root around the element that no limit cuts off. */
function findScopeRoot(
  element: Element,
  { start, end, parentStyleSheet }: CSSScopeRule,
): Element | undefined {
  const owner = parentStyleSheet?.ownerNode?.parentElement
  for (let node: Element | null = element; node; node = node.parentElement) {
    if (start === null ? node === owner : node.matches(start)) return node
    if (end !== null && node.matches(end)) return undefined
  }
  return undefined
}
