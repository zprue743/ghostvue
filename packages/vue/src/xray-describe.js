import { xrayBridge } from './xray-bridge';
import { closestPart, partComponents, partScope } from './xray-measure';
/** The value of a token, or what it means that there is none. */
export function tokenText({ value, hasFallback }) {
    return value ?? (hasFallback ? 'not set' : 'missing');
}
/** The part around `element`, or `undefined` when it is in none. */
export function describePart(element) {
    const part = closestPart(element);
    if (!part)
        return undefined;
    const states = {};
    const aria = {};
    for (const { name, value } of part.attributes) {
        if (name === 'role' || name.startsWith('aria-'))
            aria[name] = value;
        else if (name.startsWith('data-') && name !== 'data-part') {
            states[name] = value;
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
    };
}
/** The warnings raised in one of the components, newest first. */
export function componentDiagnostics(components) {
    return (xrayBridge()?.diagnostics ?? [])
        .filter(({ instance }) => {
        const raisedIn = instance?.deref();
        return raisedIn !== undefined && components.has(raisedIn);
    })
        .map(({ diagnostic }) => diagnostic)
        .reverse();
}
/**
 * A token that a declaration reads, such as `var(--ghost-color-text`, and the
 * comma of its fallback.
 */
const TOKEN_USE = /var\(\s*(--ghost-[\w-]+)\s*(,?)/g;
/** A comment, which a browser keeps next to `var()`, or a string to keep. */
const COMMENT_OR_STRING = /\/\*[^]*?\*\/|("(?:\\[^]|[^"\\])*"|'(?:\\[^]|[^'\\])*')/g;
/** `::before`, and the one-colon spelling that CSS keeps for four of them. */
const PSEUDO_ELEMENT = /::[\w-]+(?:\([^)]*\))?|:(?:before|after|first-line|first-letter)\b/g;
/** Lists the tokens in every rule that matches `element` or a pseudo of it. */
function readTokens(element) {
    const uses = new Map();
    /** Tokens that are read without a fallback, by `useKeys`. */
    const gaps = new Set();
    let unreadableSheets = 0;
    function readSheet(sheet) {
        if (sheet.disabled || !matchesMedia(sheet.media))
            return;
        let rules;
        try {
            rules = sheet.cssRules;
        }
        catch {
            // From another origin that sends no CORS header.
            unreadableSheets++;
            return;
        }
        readRules(rules, {});
    }
    function readRules(rules, context) {
        for (const rule of rules)
            readRule(rule, context);
    }
    function readRule(rule, context) {
        // By name, because an older browser has no global for a newer rule. What
        // is left out styles no element as it stands: `@keyframes`, `@font-face`,
        // `@starting-style` and the like.
        switch (rule.constructor.name) {
            case 'CSSStyleRule': {
                const { selectorText, style, cssRules } = rule;
                const selector = resolveNesting(selectorText, context);
                readDeclarations(style, selector, context);
                readRules(cssRules, { ...context, parent: selector });
                break;
            }
            case 'CSSNestedDeclarations': {
                const selector = context.parent ?? ':scope';
                readDeclarations(rule.style, selector, context);
                break;
            }
            case 'CSSImportRule': {
                const { styleSheet } = rule;
                if (styleSheet)
                    readSheet(styleSheet);
                break;
            }
            case 'CSSMediaRule': {
                const { media, cssRules } = rule;
                if (matchesMedia(media))
                    readRules(cssRules, context);
                break;
            }
            case 'CSSSupportsRule': {
                const { conditionText, cssRules } = rule;
                if (CSS.supports(conditionText))
                    readRules(cssRules, context);
                break;
            }
            case 'CSSLayerBlockRule':
                readRules(rule.cssRules, context);
                break;
            case 'CSSScopeRule': {
                const scopeRoot = findScopeRoot(element, rule);
                if (scopeRoot) {
                    const { container = '' } = context;
                    readRules(rule.cssRules, { scopeRoot, container });
                }
                break;
            }
            case 'CSSContainerRule': {
                // No browser tells whether a container query holds. The rule is listed
                // with its condition, and not left out or passed off as active.
                const { conditionText, cssRules } = rule;
                const container = `${context.container ?? ''}@container ${conditionText} `;
                readRules(cssRules, { ...context, container });
                break;
            }
        }
    }
    function readDeclarations({ cssText }, selector, { scopeRoot, container = '' }) {
        if (!cssText.includes('--ghost-'))
            return;
        const matched = matchSelector(element, selector, scopeRoot);
        if (matched.length === 0)
            return;
        const rule = container + selector;
        const declarations = cssText.replace(COMMENT_OR_STRING, '$1').split(';');
        for (const declaration of declarations) {
            // A theme that builds one token from another does not style the part.
            if (declaration.trimStart().startsWith('--ghost-'))
                continue;
            for (const [, name = '', comma] of declaration.matchAll(TOKEN_USE)) {
                uses.set(`${name} ${rule}`, { name, rule, matched });
                if (comma)
                    continue;
                for (const key of useKeys(name, matched))
                    gaps.add(key);
            }
        }
    }
    const root = element.getRootNode();
    const { styleSheets, adoptedStyleSheets } = root instanceof ShadowRoot ? root : document;
    for (const sheet of styleSheets)
        readSheet(sheet);
    for (const sheet of adoptedStyleSheets)
        readSheet(sheet);
    const tokens = [...uses.values()].map(({ name, rule, matched }) => {
        const read = (pseudo) => getComputedStyle(element, pseudo).getPropertyValue(name).trim();
        const pseudo = matched.find((name) => name !== '');
        // A browser gives no style for some pseudo-elements.
        const own = pseudo ? read(`::${pseudo}`) : '';
        const value = own === '' ? read() : own;
        return {
            name,
            value: value === '' ? undefined : value,
            rule,
            hasFallback: !useKeys(name, matched).some((key) => gaps.has(key)),
        };
    });
    tokens.sort((a, b) => a.name.localeCompare(b.name));
    return { tokens, unreadableSheets };
}
/** Apart for each pseudo-element, which can have its own value for a token. */
function useKeys(name, matched) {
    return matched.map((pseudo) => `${name} ${pseudo}`);
}
function matchesMedia({ mediaText }) {
    return mediaText === '' || matchMedia(mediaText).matches;
}
/** Writes the selector around a nested rule out, so that it stands alone. */
function resolveNesting(selector, { parent, scopeRoot }) {
    if (!selector.includes('&'))
        return selector;
    if (parent === undefined) {
        return scopeRoot ? selector.replaceAll('&', ':scope') : selector;
    }
    const isCompound = /^[.#:[][^\s,>+~]*$/.test(parent);
    return selector.replaceAll('&', isCompound ? parent : `:is(${parent})`);
}
/** Finds what `selector` matches of the element, or nothing. */
function matchSelector(element, selector, scopeRoot) {
    const matched = new Set();
    for (const branch of splitSelectorList(selector)) {
        // The snapshots of a view transition belong to no part.
        if (branch.includes('::view-transition'))
            continue;
        let pseudo = '';
        // `matches()` is always false for a selector with a pseudo-element.
        const plain = branch.replace(PSEUDO_ELEMENT, (name, offset) => {
            pseudo = name.replace(/^:+/, '');
            return /(?:^|[\s,>+~(])$/.test(branch.slice(0, offset)) ? '*' : '';
        });
        // In `matches()`, `:scope` is the element that is asked.
        const matches = (text) => scopeRoot && scopeRoot !== element && text.includes(':scope')
            ? [...scopeRoot.querySelectorAll(text)].includes(element)
            : element.matches(text);
        try {
            // A nested rule can name a pseudo-element in `:is()`, where it matches
            // nothing, next to a selector for the element.
            if (matches(branch))
                matched.add('');
            else if (pseudo && matches(plain))
                matched.add(pseudo);
        }
        catch {
            // Not a selector any more without its pseudo-element.
        }
    }
    return [...matched];
}
/** Splits at the commas that are not in brackets or in a string. */
function splitSelectorList(selector) {
    const branches = [];
    let branch = '';
    let depth = 0;
    for (const [token] of selector.matchAll(/\\[^]|"(?:\\[^]|[^"\\])*"|'(?:\\[^]|[^'\\])*'|[^]/g)) {
        if (token === '(' || token === '[')
            depth++;
        if (token === ')' || token === ']')
            depth--;
        if (token === ',' && depth === 0) {
            branches.push(branch);
            branch = '';
        }
        else {
            branch += token;
        }
    }
    return [...branches, branch].map((text) => text.trim());
}
/** The nearest `@scope` root around the element that no limit cuts off. */
function findScopeRoot(element, { start, end, parentStyleSheet }) {
    const owner = parentStyleSheet?.ownerNode?.parentElement;
    for (let node = element; node; node = node.parentElement) {
        if (start === null ? node === owner : node.matches(start))
            return node;
        if (end !== null && node.matches(end))
            return undefined;
    }
    return undefined;
}
