import { inject, shallowRef, watch, } from 'vue';
import { parseIsoDate } from './date-picker-value';
import { describeQueryValue, isQueryListOperator, isQueryPeriod, QUERY_PERIODS, queryDataEqual, queryOperatorText, } from '@ghostvue/core/query';
/** Plural-aware "N conditions need attention." used by two announcements. */
function needAttention(count) {
    return count === 1
        ? '1 condition needs attention.'
        : `${String(count)} conditions need attention.`;
}
/*
 * Not `toLocaleLowerCase`: a Turkish or Lithuanian browser would render text
 * that differs from the server's and fail hydration.
 */
function lowerFirst(text) {
    return text.charAt(0).toLowerCase() + text.slice(1);
}
function rangeText(start, end) {
    const side = (value) => value === null ? '…' : String(value);
    return `${side(start)} to ${side(end)}`;
}
function itemKind(kind) {
    return kind === 'rule' ? 'Condition' : 'Group';
}
/** English defaults for every component-owned string (spec §Messages). */
export const defaultQueryBuilderMessages = {
    groupName: (path) => `Group ${path}`,
    groupHeading: (name, combinatorText, not) => not
        ? `${name}: NOT ${lowerFirst(combinatorText)}`
        : `${name}: ${combinatorText}`,
    combinatorLabel: 'Match',
    combinatorAnd: 'All conditions (AND)',
    combinatorOr: 'Any condition (OR)',
    connector: (combinator) => (combinator === 'and' ? 'AND' : 'OR'),
    notLabel: 'NOT: exclude records that match this group',
    ruleName: (index) => `Condition ${String(index)}`,
    fieldLabel: 'Field',
    operatorLabel: 'Operator',
    valueLabel: 'Value',
    rangeStart: 'From',
    rangeEnd: 'To',
    addRule: 'Add condition',
    addGroup: 'Add group',
    removeRule: (index, summary) => summary
        ? `Remove condition ${String(index)}: ${summary}`
        : `Remove condition ${String(index)}`,
    removeRuleLabel: 'Remove',
    removeGroup: (path) => `Remove group ${path}`,
    operator: (operator) => queryOperatorText(operator),
    value: (value, field) => {
        if (typeof value === 'boolean')
            return value ? 'Yes' : 'No';
        if (typeof value === 'string') {
            if (field?.type === 'choice') {
                return (field.options.find((option) => option.value === value)?.label ?? value);
            }
            if (field?.type === 'date' && isQueryPeriod(value))
                return QUERY_PERIODS[value];
            return value;
        }
        if (typeof value === 'number')
            return String(value);
        // A restored value of the wrong shape prints as stored.
        if ('kind' in value)
            return describeQueryValue(value.raw);
        if ('start' in value)
            return rangeText(value.start, value.end);
        if ('min' in value)
            return rangeText(value.min, value.max);
        const items = value;
        return items
            .map((item) => field?.type === 'choice'
            ? (field.options.find((option) => option.value === item)?.label ??
                item)
            : item)
            .join(', ');
    },
    issue: (issue) => issue.message,
    announceApplied: 'Filter applied.',
    announceBlocked: (count) => `Filter not applied. ${needAttention(count)}`,
    announceRestored: (count) => `Saved filter opened. ${needAttention(count)}`,
    announceAdded: 'Condition added.',
    announceRemoved: (index, kind, path) => kind === 'rule'
        ? `Condition ${String(index)} removed.`
        : `Group ${path} removed.`,
    announceDuplicated: (kind) => `${itemKind(kind)} duplicated.`,
    announceMoved: (kind, position, groupName) => `${itemKind(kind)} moved to position ${String(position)} in ${groupName}.`,
    rootName: 'Top level',
    emptyRoot: 'No conditions. All issues match.',
};
/*
 * Node ids come from saved expressions, so they can hold any character. DOM
 * ids are derived with an injective encoding (every character outside
 * [A-Za-z0-9-] becomes `_` plus its code point in hex and `_`), so two nodes
 * never share a DOM id and the server and client derive the same ids without
 * any render-order state.
 */
export function queryDomKey(nodeId) {
    let key = '';
    for (const char of nodeId) {
        key += /[A-Za-z0-9-]/.test(char)
            ? char
            : `_${(char.codePointAt(0) ?? 0).toString(16)}_`;
    }
    return key;
}
/** Dotted 1-based position of a child: `2` in the root, `2.1` in group `2`. */
export function queryChildPath(path, index) {
    return path === '' ? String(index + 1) : `${path}.${String(index + 1)}`;
}
export function queryNodeDomIds(base, nodeId) {
    const prefix = `${base}-${queryDomKey(nodeId)}`;
    return {
        item: `${prefix}-item`,
        name: `${prefix}-name`,
        field: `${prefix}-field`,
        fieldLabel: `${prefix}-field-label`,
        fieldIssue: `${prefix}-field-issue`,
        operator: `${prefix}-operator`,
        operatorLabel: `${prefix}-operator-label`,
        operatorIssue: `${prefix}-operator-issue`,
        value: `${prefix}-value`,
        valueLabel: `${prefix}-value-label`,
        valueIssue: `${prefix}-value-issue`,
        valueStored: `${prefix}-value-stored`,
        valueEnd: `${prefix}-value-end`,
        valueStartLabel: `${prefix}-value-start-label`,
        valueEndLabel: `${prefix}-value-end-label`,
        actions: `${prefix}-actions`,
        remove: `${prefix}-remove`,
        addRule: `${prefix}-add-rule`,
        addGroup: `${prefix}-add-group`,
        groupIssue: `${prefix}-group-issue`,
        combinatorLabel: `${prefix}-combinator-label`,
    };
}
export const queryBuilderContextKey = Symbol('GhostQueryBuilder');
export const queryBuilderRuleEditorKey = Symbol('GhostQueryBuilderRuleEditor');
/**
 * Builder and rule context for a built-in value editor. The editors take no
 * props, so `<component :is="slot.DefaultEditor" />` works unchanged inside
 * the `value` slot.
 */
export function useQueryRuleEditor() {
    const ctx = inject(queryBuilderContextKey, null);
    const editor = inject(queryBuilderRuleEditorKey, null);
    if (!ctx || !editor) {
        throw new Error('The query builder DefaultEditor must be rendered by GhostQueryBuilder');
    }
    return { ctx, editor };
}
/**
 * Seed for a primitive used uncontrolled. GhostSelect (single) and
 * GhostRadioGroup treat an `undefined` model as uncontrolled and warn
 * (GHOST001) when a value they did not emit defines it later, but an empty
 * yes/no or choice rule has no value yet. Their editors therefore pass the draft value as
 * `defaultValue` and remount (through `key`) only when the draft changes
 * to something the editor did not propose itself, such as normalization.
 */
export function useQueryEditorSeed(read) {
    const seed = shallowRef(read());
    const key = shallowRef(0);
    watch(read, (next) => {
        if (queryDataEqual(next, seed.value))
            return;
        seed.value = next;
        key.value += 1;
    });
    return {
        seed,
        key,
        propose(next) {
            seed.value = next;
        },
    };
}
function isIsoDateOrNull(value) {
    return value === null || (typeof value === 'string' && !!parseIsoDate(value));
}
function isNumberOrNull(value) {
    return value === null || (typeof value === 'number' && Number.isFinite(value));
}
/**
 * Whether the built-in editor for `type` and `operator` can show `value` in
 * its control. A restored value of the wrong shape (an unparseable date, a
 * string on a number field, a stored value) or one kept across an operator
 * change cannot be shown there, so the editor prints it as text instead and
 * the user can see what they are repairing (spec §Draft: the value is kept
 * for display).
 */
export function queryEditorShowsValue(value, type, operator) {
    if (typeof value === 'object' && !Array.isArray(value) && 'kind' in value)
        return false;
    const range = operator === 'between';
    switch (type) {
        case 'text':
            return typeof value === 'string';
        case 'boolean':
            return typeof value === 'boolean';
        case 'choice':
            return isQueryListOperator(operator)
                ? Array.isArray(value) &&
                    value.every((item) => typeof item === 'string')
                : typeof value === 'string';
        case 'number':
            return range
                ? typeof value === 'object' &&
                    'min' in value &&
                    isNumberOrNull(value.min) &&
                    isNumberOrNull(value.max)
                : typeof value === 'number' && Number.isFinite(value);
        case 'date':
            if (operator === 'during')
                return isQueryPeriod(value);
            return range
                ? typeof value === 'object' &&
                    'start' in value &&
                    isIsoDateOrNull(value.start) &&
                    isIsoDateOrNull(value.end)
                : typeof value === 'string' && isIsoDateOrNull(value);
    }
}
