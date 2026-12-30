import { setupDevtoolsPlugin } from '@vue/devtools-api';
import { componentDiagnostics, describePart, tokenText, } from './xray-describe';
import { findParts, partComponents, partLabel } from './xray-measure';
const GROUP = 'GhostVue';
/**
 * Adds a "GhostVue" group to the state that Vue DevTools shows for a component
 * of `app`: its parts, their theme tokens, and its warnings. For development;
 * a production build and a page without Vue DevTools do nothing.
 *
 * Needs `@vue/devtools-api` in the application.
 *
 * @experimental
 */
export function connectGhostDevtools(app) {
    if (process.env.NODE_ENV !== 'production') {
        if (typeof document === 'undefined')
            return;
        setupDevtoolsPlugin({ id: 'ghostvue', label: GROUP, app }, (api) => {
            api.on.inspectComponent((payload) => {
                // DevTools asks the plugins of every application on the page.
                if (payload.app !== app)
                    return;
                const { state } = payload.instanceData;
                // DevTools can run this setup again when it is opened, and keeps both.
                if (state.some(({ type }) => type === GROUP))
                    return;
                const component = payload.componentInstance;
                const group = describeComponent(component);
                for (const [key, value] of Object.entries(group)) {
                    state.push({ type: GROUP, key, value, editable: false });
                }
            });
        });
    }
}
function describeComponent(component) {
    // A list renders one part many times, and reading the tokens takes a while.
    const parts = new Map();
    const owners = new Set([component]);
    for (const element of findParts().parts) {
        const components = partComponents(element);
        if (!components.has(component))
            continue;
        for (const owner of components)
            owners.add(owner);
        const label = partLabel(element);
        const { first = element, count = 0 } = parts.get(label) ?? {};
        parts.set(label, { first, count: count + 1 });
    }
    const group = {};
    for (const [label, { first, count }] of parts) {
        const part = describePart(first);
        if (part)
            group[label] = partState(part, count);
    }
    const warnings = componentDiagnostics(owners);
    if (warnings.length > 0)
        group['warnings'] = warnings;
    return group;
}
function partState({ element, states, aria, tokens, unreadableSheets }, count) {
    const values = {};
    const rules = {};
    for (const token of tokens) {
        const { name, rule } = token;
        const value = tokenText(token);
        // A pseudo-element can have its own value for a token.
        const key = name in values && values[name] !== value ? `${name} (${rule})` : name;
        values[key] = value;
        (rules[key] ??= []).push(rule);
    }
    return {
        element,
        ...(count > 1 && { count }),
        states,
        aria,
        tokens: values,
        rules,
        ...(unreadableSheets > 0 && { unreadableSheets }),
    };
}
