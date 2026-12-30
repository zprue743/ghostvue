/**
 * Rewrites the selectors of the published recipes so that a browser can sort
 * their rules. The rules match the same elements with the same specificity.
 *
 * A browser looks up rules by a class or attribute of the element. It finds one
 * in `.a`, `:where(.a)` and `:where(.b .a)`, but not in a list such as
 * `:where(.ghost-theme .a, .ghost-themed-scope .a, .a[data-themed])`, the usual
 * form in the recipes. It then tries the rule on every element of the page. The
 * same goes for ancestors: only one it can read lets it skip a rule at once.
 *
 *   :where(.t .a, .s .a, .a[data-themed])  →  :where(.a):where(.t *, .s *, [data-themed])
 *   :where(.t .a > [x], .s .a > [x])       →  :where(.a):where(.t *, .s *) > :where([x])
 *   :where(.t .a, .s .a, .t .b, .s .b)     →  the first form, once for `.a` and once for `.b`
 *   :where(.a > [x])                       →  :where(.a) > :where([x])
 */

/** At-rules in which a selector means something else. */
const SKIPPED = /^(?:keyframes|scope)$/u

/** @typedef {{ combinator: string, parts: string[] }} Compound */

/**
 * The characters of a selector with the bracket depth around each. An opening
 * bracket and its closing one have the same depth.
 *
 * @param {string} text
 * @returns {Generator<{ token: string, depth: number }>}
 */
function* tokens(text) {
  let depth = 0
  for (const [token] of text.matchAll(/\\.|"[^"]*"|'[^']*'|./gsu)) {
    if (token === ')' || token === ']') depth--
    yield { token, depth }
    if (token === '(' || token === '[') depth++
  }
}

/** @param {string} text */
function splitList(text) {
  const items = ['']
  for (const { token, depth } of tokens(text)) {
    if (token === ',' && depth === 0) items.push('')
    else items[items.length - 1] += token
  }
  return items.map((item) => item.trim())
}

/**
 * `.a > .b:hover` as compounds, each with the combinator in front of it.
 *
 * @param {string} selector
 * @returns {Compound[]}
 */
function parse(selector) {
  /** @type {Compound} */
  let compound = { combinator: '', parts: [] }
  const compounds = [compound]
  let previous = ''
  for (const { token, depth } of tokens(selector.trim())) {
    if (depth === 0 && /^[\s>+~]$/u.test(token)) {
      if (compound.parts.length > 0) {
        compound = { combinator: ' ', parts: [] }
        compounds.push(compound)
      }
      if (token.trim()) compound.combinator = token
    } else if (
      compound.parts.length === 0 ||
      // A part starts here, unless this is the second colon of `::before`.
      (depth === 0 && /^[.#[:]$/u.test(token) && previous + token !== '::')
    ) {
      compound.parts.push(token)
    } else {
      compound.parts[compound.parts.length - 1] += token
    }
    previous = token
  }
  return compounds
}

/** @param {readonly Compound[]} compounds */
function print(compounds) {
  return compounds
    .map(({ combinator, parts }, index) => {
      const before =
        combinator.trim() && index > 0 ? ` ${combinator} ` : combinator
      return before + parts.join('')
    })
    .join('')
}

/** @param {string} part A class or an attribute: what a browser sorts by. */
const isKey = (part) => /^[.[]/u.test(part)

/**
 * Whether a browser can read a class or an attribute in the part.
 *
 * @param {string} part
 * @returns {boolean}
 */
function hasKey(part) {
  const [, content] = /^:where\((.*)\)$/su.exec(part) ?? []
  if (content === undefined) return isKey(part)
  return (
    splitList(content).length === 1 &&
    parse(content).some(({ parts }) => parts.some(hasKey))
  )
}

/** @param {readonly Compound[]} compounds */
const lastParts = (compounds) => compounds.at(-1)?.parts ?? []

/**
 * `:where()` around a list of selectors, with what they share in front.
 *
 * @param {readonly string[]} selectors
 * @param {boolean} first Whether nothing stands before it in its selector.
 * @returns {string}
 */
function where(selectors, first) {
  const list = selectors.map(parse)
  const plain = `:where(${selectors.join(', ')})`
  if (list.length < 2 || selectors.some((item) => item.includes('::'))) {
    return plain
  }

  // All end the same way, below ancestors that share a class or an attribute.
  const [ending] = selectors.map((_, index) =>
    print(list[index]?.slice(-1) ?? []),
  )
  const parents = list.map((compounds) => compounds.slice(0, -1))
  if (
    first &&
    !lastParts(list[0] ?? []).some((part) => part.startsWith('.')) &&
    list.every((compounds) => print(compounds.slice(-1)) === ending) &&
    parents.every((compounds) => compounds.length > 0) &&
    sharedParts(parents).length > 0
  ) {
    const { combinator = ' ', parts = [] } = list[0]?.at(-1) ?? {}
    const above = where([...new Set(parents.map(print))], true)
    return `${above}${print([
      { combinator: '', parts: [] },
      { combinator, parts: [`:where(${parts.join('')})`] },
    ])}`
  }

  const shared = sharedParts(list)
  if (shared.length === 0) return plain
  const rest = list.map((compounds) => {
    const parts = lastParts(compounds).filter((part) => !shared.includes(part))
    return print([
      ...compounds.slice(0, -1),
      {
        combinator: compounds.at(-1)?.combinator ?? '',
        parts: parts.length > 0 ? parts : ['*'],
      },
    ])
  })
  const key = `:where(${shared.join('')})`
  return rest.includes('*')
    ? key
    : `${key}:where(${[...new Set(rest)].join(', ')})`
}

/**
 * The parts that all selectors have at their end, if one of them is a key.
 *
 * @param {readonly (readonly Compound[])[]} list
 */
function sharedParts(list) {
  const shared = lastParts(list[0] ?? []).filter((part) =>
    list.every((compounds) => lastParts(compounds).includes(part)),
  )
  return shared.some(isKey) ? shared : []
}

/**
 * @param {string} selector
 * @param {boolean} zero Whether it is inside a `:where()`, where `:is()` counts
 *   as little as `:where()`.
 * @param {boolean} relative Whether it is an argument of `:has()`.
 * @returns {string}
 */
function rewrite(selector, zero = false, relative = false) {
  return print(
    parse(selector).map(({ combinator, parts }, compoundIndex) => ({
      combinator,
      parts: parts.map((part, partIndex) => {
        const [, name, content] =
          /^:(where|is|not|has)\((.*)\)$/su.exec(part) ?? []
        if (!name || content === undefined) return part
        const items = splitList(content).map((item) =>
          rewrite(item, zero || name === 'where', name === 'has'),
        )
        return name === 'where' || (name === 'is' && zero)
          ? where(items, !relative && compoundIndex === 0 && partIndex === 0)
          : `:${name}(${items.join(', ')})`
      }),
    })),
  )
}

/**
 * `.t :is(.a, .b):hover` as `.t .a:hover` and `.t .b:hover`.
 *
 * @param {string} selector
 * @returns {string[]}
 */
function unfold(selector) {
  const compounds = parse(selector)
  const { combinator = '', parts = [] } = compounds.at(-1) ?? {}
  const index = parts.findIndex((part) => /^:(?:is|where)\(/u.test(part))
  const items = splitList(parts[index]?.replace(/^:\w+\(|\)$/gu, '') ?? '')
  if (
    !items.every((item) => /^\.[\w-]+/u.test(item) && parse(item).length === 1)
  ) {
    return [selector]
  }
  return items.map((item) =>
    print([
      ...compounds.slice(0, -1),
      { combinator, parts: parts.with(index, item) },
    ]),
  )
}

/**
 * One selector for each class or attribute that the list at the end has.
 *
 * @param {string} selector
 * @returns {string[]}
 */
function separate(selector) {
  const compounds = parse(selector)
  const parts = lastParts(compounds)
  const index = parts.findIndex((part) => part.startsWith(':where('))
  const list = parts[index]
  if (!list || parts.some((part) => part.startsWith('.'))) return [selector]

  /** @type {Map<string, string[]>} */
  const groups = new Map()
  for (const item of splitList(list.slice(':where('.length, -1)).flatMap(
    unfold,
  )) {
    const keys = lastParts(parse(item))
    const key = keys.find((part) => part.startsWith('.')) ?? keys.find(isKey)
    if (!key) return [selector]
    groups.set(key, [...(groups.get(key) ?? []), item])
  }
  return [...groups.values()].map((items) =>
    print([
      ...compounds.slice(0, -1),
      {
        combinator: compounds.at(-1)?.combinator ?? '',
        parts: parts.with(index, `:where(${items.join(', ')})`),
      },
    ]),
  )
}

/**
 * `:where(.a > [x])` as `:where(.a) > :where([x])`: a browser reads the ancestors
 * in front of an element, but not those inside its own `:where()`.
 *
 * @param {string} selector
 */
function showAncestors(selector) {
  const [compound, ...others] = parse(selector)
  const [, content] = /^:where\((.*)\)$/su.exec(compound?.parts[0] ?? '') ?? []
  if (!compound || !content || splitList(content).length > 1) return selector
  const inner = parse(content)
  const ending = inner.at(-1)
  if (
    !ending ||
    // Few elements have the class, so the rule is seldom tried.
    ending.parts.some((part) => part.startsWith('.')) ||
    !inner.slice(0, -1).some(({ parts }) => parts.some(hasKey))
  ) {
    return selector
  }
  return print([
    { combinator: '', parts: [`:where(${print(inner.slice(0, -1))})`] },
    {
      combinator: ending.combinator,
      parts: [`:where(${ending.parts.join('')})`, ...compound.parts.slice(1)],
    },
    ...others,
  ])
}

/**
 * @param {string} list The selectors of one rule.
 * @param {boolean} hasNested Whether the rule has others inside.
 */
export function sortedSelectors(list, hasNested = false) {
  return (
    splitList(list)
      // Nested rules start with all selectors of the rule at once. A browser reads
      // the ancestors of one, but not those of several.
      .flatMap((selector) =>
        hasNested &&
        parse(selector)
          .slice(0, -1)
          .some(({ parts }) => parts.some(hasKey))
          ? selector
          : separate(selector),
      )
      .map((selector) => showAncestors(rewrite(selector)))
  )
}

/** Comments, strings and what starts or ends a declaration or a block. */
const TOKENS = /\/\*.*?\*\/|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|[{};]/gsu

/**
 * Whether the block that starts here has another one inside.
 *
 * @param {string} css
 * @param {number} start
 */
function hasNested(css, start) {
  const tokens = new RegExp(TOKENS)
  tokens.lastIndex = start
  for (let match = tokens.exec(css); match; match = tokens.exec(css)) {
    if (match[0] === '{') return true
    if (match[0] === '}') return false
  }
  return false
}

/**
 * Applies {@link sortedSelectors} to the rules of a stylesheet, except to nested
 * rules and inside {@link SKIPPED}.
 *
 * @param {string} css
 */
export function sortStylesheet(css) {
  /** @type {boolean[]} */
  const blocks = []
  let start = 0
  let out = ''
  for (const match of css.matchAll(TOKENS)) {
    const [token] = match
    if (token.length > 1) continue
    const text = css.slice(start, match.index)
    start = match.index + 1
    if (token === '{') {
      // Comments in front of a rule stay, those inside its selector don't.
      const [before = ''] = /^(?:\s|\/\*.*?\*\/)*/su.exec(text) ?? []
      const prelude = text.slice(before.length)
      const skipped = blocks.at(-1) ?? false
      const isRule = !prelude.startsWith('@')
      out +=
        isRule && !skipped
          ? `${before}${sortedSelectors(
              prelude.replace(/\/\*.*?\*\//gsu, ''),
              hasNested(css, start),
            ).join(',\n  ')} `
          : text
      blocks.push(
        skipped ||
          isRule ||
          SKIPPED.test(/^@([\w-]+)/u.exec(prelude)?.[1] ?? ''),
      )
    } else {
      out += text
      if (token === '}') blocks.pop()
    }
    out += token
  }
  return out + css.slice(start)
}

/**
 * {@link sortStylesheet} for a Vite app that loads the sources, as a PostCSS
 * plugin. The playground uses it, so the browser tests see what is published.
 */
export const sortedSelectorsPlugin = {
  postcssPlugin: 'ghostvue-sorted-selectors',
  /** @param {import('./sorted-selectors.js').PostcssRoot} root */
  Once(root) {
    root.walk((node) => {
      if (node.type !== 'rule' || !node.selector) return
      for (let parent = node.parent; parent; parent = parent.parent) {
        if (parent.type === 'rule' || SKIPPED.test(parent.name ?? '')) return
      }
      node.selector = sortedSelectors(
        node.selector,
        node.nodes?.some(({ type }) => type === 'rule' || type === 'atrule'),
      ).join(',\n')
    })
  },
}
