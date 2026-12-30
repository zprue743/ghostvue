import { isQueryPeriod, QUERY_PERIODS } from './query-builder-period.js';
import { isIsoCalendarDate } from './query-builder-match.js';
/** Default operators of each type, in the order of the spec's operator table. */
const OPERATORS_BY_TYPE = {
    choice: ['is', 'isNot', 'isAnyOf', 'isNoneOf', 'isMissing', 'isPresent'],
    boolean: ['is', 'isMissing', 'isPresent'],
    date: ['on', 'before', 'after', 'between', 'isMissing', 'isPresent'],
    text: [
        'equals',
        'notEquals',
        'contains',
        'notContains',
        'startsWith',
        'isEmpty',
        'isNotEmpty',
        'isMissing',
        'isPresent',
    ],
    number: [
        'equals',
        'notEquals',
        'lessThan',
        'lessThanOrEqual',
        'greaterThan',
        'greaterThanOrEqual',
        'between',
        'isMissing',
        'isPresent',
    ],
};
/**
 * Operators that a field has only when its `operators` list names them, so an
 * upgrade never adds one to an existing schema (spec §New operators are never
 * on by default).
 */
const LISTED_OPERATORS = {
    choice: ['includesAny', 'includesAll', 'includesNone'],
    date: ['during'],
};
// Pure annotation: without it a consumer bundle that never uses the query
// builder still keeps this module-level call and the operator table.
const FIELD_TYPES = /* @__PURE__ */ new Set(Object.keys(OPERATORS_BY_TYPE));
/** Operators that never take a value, whatever the field's type. */
const VALUELESS_OPERATORS = new Set([
    'isMissing',
    'isPresent',
    'isEmpty',
    'isNotEmpty',
]);
/** `true` for operators whose rules never carry a `value` key. */
export function isValuelessQueryOperator(operator) {
    return VALUELESS_OPERATORS.has(operator);
}
/** `true` for the choice operators whose value is a list of options. */
export function isQueryListOperator(operator) {
    switch (operator) {
        case 'isAnyOf':
        case 'isNoneOf':
        case 'includesAny':
        case 'includesAll':
        case 'includesNone':
            return true;
        default:
            return false;
    }
}
/** Fixed id of the bootstrap root group, so server and client agree without `createId`. */
export const QUERY_ROOT_ID = 'root';
const UNUSABLE = 'It is not offered for new conditions, and conditions that use it cannot be applied';
function isRecord(value) {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}
/*
 * Reads a property of an object whose shape is not trusted (an untyped schema
 * or restore input). `Reflect.get` keeps the result `unknown` without a type
 * assertion.
 */
function read(value, key) {
    return Reflect.get(value, key);
}
/** Readable text for an untrusted value in a development warning. */
export function describeQueryValue(value) {
    if (typeof value === 'string')
        return `"${value}"`;
    try {
        // `JSON.stringify` returns undefined for functions and `undefined`,
        // which its lib type omits.
        const text = JSON.stringify(value);
        return text ?? typeof value;
    }
    catch {
        return typeof value;
    }
}
const describe = describeQueryValue;
/*
 * The model accepts exactly the dates the date editor can show: `YYYY-MM-DD`,
 * years 0001–9999, and a real calendar day (spec §Composition). The date
 * picker's `parseIsoDate` applies the same rule but needs the date library; a
 * test in `@ghostvue/vue` pins that both agree.
 */
function isIsoDate(value) {
    return typeof value === 'string' && isIsoCalendarDate(value);
}
/**
 * Reads a schema. Typed schemas are checked by the compiler, but schemas can
 * also come from untyped sources, so every rule in spec §Field schema is
 * enforced here as well. Never mutates `fields`.
 */
export function analyzeQueryFields(fields) {
    const byId = new Map();
    const duplicates = new Set();
    const warnings = [];
    fields.forEach((entry, index) => {
        const id = isRecord(entry) ? read(entry, 'id') : undefined;
        if (!isRecord(entry) || typeof id !== 'string' || id === '') {
            warnings.push({
                field: `at index ${String(index)}`,
                problem: 'a field must be an object with a non-empty string id',
                consequence: 'It is ignored.',
            });
            return;
        }
        if (byId.has(id)) {
            duplicates.add(id);
            return;
        }
        byId.set(id, readField(entry, id, warnings));
    });
    for (const id of duplicates) {
        const info = byId.get(id);
        if (!info)
            continue;
        byId.set(id, { ...info, status: 'duplicate' });
        warnings.push({
            field: `"${id}"`,
            problem: 'the id is defined more than once',
            consequence: `${UNUSABLE}.`,
        });
    }
    return { byId, warnings };
}
function readField(entry, id, warnings) {
    const rawLabel = read(entry, 'label');
    const label = typeof rawLabel === 'string' && rawLabel !== '' ? rawLabel : id;
    const rawType = read(entry, 'type');
    const type = typeof rawType === 'string' && FIELD_TYPES.has(rawType)
        ? toFieldType(rawType)
        : undefined;
    const retired = read(entry, 'retired') === true;
    const rawValidate = read(entry, 'validate');
    const validate = typeof rawValidate === 'function'
        ? (value, operator) => Reflect.apply(rawValidate, entry, [value, operator])
        : undefined;
    const partialOptions = read(entry, 'partialOptions') === true;
    const problems = [];
    const options = new Map();
    let operators = [];
    let periods = [];
    let min;
    let max;
    if (type === undefined) {
        problems.push('type must be choice, boolean, date, text or number');
    }
    else {
        operators = readOperators(entry, type, id, warnings, problems);
        if (type === 'choice') {
            readOptions(entry, retired || partialOptions, options, problems);
        }
        if (type === 'number') {
            const step = read(entry, 'step');
            if (step !== undefined &&
                (typeof step !== 'number' || !Number.isFinite(step) || step <= 0)) {
                problems.push(`step ${describe(step)} must be a finite number above 0`);
            }
            const rawMin = read(entry, 'min');
            const rawMax = read(entry, 'max');
            min =
                typeof rawMin === 'number' && Number.isFinite(rawMin)
                    ? rawMin
                    : undefined;
            max =
                typeof rawMax === 'number' && Number.isFinite(rawMax)
                    ? rawMax
                    : undefined;
        }
        if (type === 'date') {
            periods = readPeriods(entry, id, warnings, problems);
            const rawMin = read(entry, 'min');
            const rawMax = read(entry, 'max');
            if (rawMin !== undefined && !isIsoDate(rawMin)) {
                problems.push(`min ${describe(rawMin)} is not a YYYY-MM-DD calendar date`);
            }
            else if (rawMax !== undefined && !isIsoDate(rawMax)) {
                problems.push(`max ${describe(rawMax)} is not a YYYY-MM-DD calendar date`);
            }
            else if (isIsoDate(rawMin) && isIsoDate(rawMax) && rawMin > rawMax) {
                problems.push(`min ${rawMin} is later than max ${rawMax}`);
            }
            min = isIsoDate(rawMin) ? rawMin : undefined;
            max = isIsoDate(rawMax) ? rawMax : undefined;
        }
    }
    // A retired field is never offered and already blocks Apply, so its
    // configuration problems are not reported separately.
    if (!retired) {
        for (const problem of problems) {
            warnings.push({ field: `"${id}"`, problem, consequence: `${UNUSABLE}.` });
        }
    }
    return {
        id,
        label,
        status: retired
            ? 'retired'
            : problems.length > 0
                ? 'misconfigured'
                : 'usable',
        type,
        operators,
        options,
        partialOptions,
        periods,
        min,
        max,
        validate: validate &&
            ((value, operator) => toValidateResult(validate(value, operator))),
    };
}
function toValidateResult(result) {
    return typeof result === 'string' ? result : null;
}
function toFieldType(value) {
    switch (value) {
        case 'choice':
        case 'boolean':
        case 'date':
        case 'text':
        case 'number':
            return value;
        default:
            return undefined;
    }
}
function readOperators(entry, type, id, warnings, problems) {
    const all = OPERATORS_BY_TYPE[type];
    const listed = read(entry, 'operators');
    if (listed === undefined)
        return all;
    if (!Array.isArray(listed)) {
        problems.push('operators must be a non-empty list');
        return [];
    }
    const known = [...all, ...(LISTED_OPERATORS[type] ?? [])];
    const kept = keepKnown(listed, known, (operator) => {
        warnings.push({
            field: `"${id}"`,
            problem: `operator ${describe(operator)} is unknown for a ${type} field or repeated`,
            consequence: 'It is dropped.',
        });
    });
    if (kept.length === 0)
        problems.push('operators has no valid operator');
    return kept;
}
function readPeriods(entry, id, warnings, problems) {
    const all = Object.keys(QUERY_PERIODS);
    const listed = read(entry, 'periods');
    if (listed === undefined)
        return all;
    if (!Array.isArray(listed)) {
        problems.push('periods must be a non-empty list');
        return [];
    }
    const kept = keepKnown(listed, all, (period) => {
        warnings.push({
            field: `"${id}"`,
            problem: `period ${describe(period)} is unknown or repeated`,
            consequence: 'It is dropped.',
        });
    });
    if (kept.length === 0)
        problems.push('periods has no valid period');
    return kept;
}
/** The entries of an untrusted list that are in `known`, each once, in order. */
function keepKnown(listed, known, onDropped) {
    const kept = [];
    for (const entry of listed) {
        if (typeof entry === 'string' &&
            known.includes(entry) &&
            !kept.includes(entry)) {
            kept.push(entry);
        }
        else {
            onDropped(entry);
        }
    }
    return kept;
}
function readOptions(entry, mayBeEmpty, options, problems) {
    const listed = read(entry, 'options');
    if (!Array.isArray(listed)) {
        problems.push('options must be a list');
        return;
    }
    for (const option of listed) {
        const value = isRecord(option) ? read(option, 'value') : undefined;
        if (typeof value !== 'string' || value === '') {
            problems.push('an option value is empty or not a string');
            continue;
        }
        if (options.has(value)) {
            problems.push(`option value "${value}" is repeated`);
            continue;
        }
        const label = isRecord(option) ? read(option, 'label') : undefined;
        options.set(value, {
            label: typeof label === 'string' && label !== '' ? label : value,
            retired: isRecord(option) && read(option, 'retired') === true,
        });
    }
    if (options.size === 0 && !mayBeEmpty && problems.length === 0) {
        problems.push('a choice field that is not retired needs at least one option');
    }
}
/** Fields offered for new rules, in schema order. */
export function isOfferedQueryField(info) {
    return info?.status === 'usable' && info.type !== undefined;
}
// ---------------------------------------------------------------------------
// Snapshots
// ---------------------------------------------------------------------------
/*
 * Copies a value of unknown shape into fresh frozen plain data. Used for
 * restored values that fit no shape (`{ kind: 'stored', raw }`) and for
 * `validate` arguments, so neither the consumer's object nor our snapshot can
 * be changed through the other. `seen` breaks cycles, which JSON cannot
 * contain but arbitrary restore input can.
 */
function frozenCopy(value, seen = new Set()) {
    if (typeof value !== 'object' || value === null)
        return value;
    if (seen.has(value))
        return null;
    seen.add(value);
    const copy = Array.isArray(value)
        ? value.map((item) => frozenCopy(item, seen))
        : Object.fromEntries(Object.keys(value).map((key) => [
            key,
            frozenCopy(read(value, key), seen),
        ]));
    seen.delete(value);
    return Object.freeze(copy);
}
function freezeRule(rule) {
    return Object.freeze(rule);
}
function freezeGroup(id, combinator, not, children) {
    return Object.freeze({
        kind: 'group',
        id,
        combinator,
        not,
        children: Object.freeze([...children]),
    });
}
function freezeDraft(root) {
    return Object.freeze({ version: 1, root });
}
/** An empty root group, valid and applying "no conditions". */
export function createEmptyQueryDraft(rootId = QUERY_ROOT_ID) {
    return freezeDraft(freezeGroup(rootId, 'and', false, []));
}
/**
 * Builds a draft rule with the fixed key order. `value` is omitted rather
 * than set to `undefined` so an absent value stays absent through
 * `JSON.stringify` and `'value' in rule`.
 */
function makeRule(id, field, operator, value) {
    return freezeRule(value === undefined
        ? { kind: 'rule', id, field, operator }
        : { kind: 'rule', id, field, operator, value });
}
/**
 * Fresh frozen copy of a draft value an editor proposes. Only the keys of the
 * documented shapes are copied for ranges; anything else is copied verbatim.
 */
export function freezeQueryDraftValue(value) {
    if (typeof value !== 'object')
        return value;
    if (Array.isArray(value))
        return Object.freeze([...value]);
    const shaped = toDraftShape(value);
    if (shaped !== undefined)
        return shaped;
    return Object.freeze({
        kind: 'stored',
        raw: frozenCopy(read(value, 'raw')),
    });
}
// ---------------------------------------------------------------------------
// Parsing (validation stage 1: structure)
// ---------------------------------------------------------------------------
class MalformedInput extends Error {
    reason;
    constructor(reason) {
        super(reason);
        this.reason = reason;
    }
}
/** Parses untrusted input into a frozen draft, or reports why it cannot. */
export function parseQueryExpression(input, schema) {
    try {
        if (!isRecord(input))
            return { ok: false, reason: 'malformed' };
        const version = read(input, 'version');
        if (version !== 1) {
            // A newer version may change the structure, so it is reported before
            // any structural check rather than guessed at.
            return typeof version === 'number' &&
                Number.isInteger(version) &&
                version > 1
                ? { ok: false, reason: 'unsupported-version' }
                : { ok: false, reason: 'malformed' };
        }
        const root = parseNode(read(input, 'root'), schema, new Set(), new Set());
        if (root.kind !== 'group')
            return { ok: false, reason: 'malformed' };
        return { ok: true, draft: freezeDraft(root) };
    }
    catch (error) {
        // Getters that throw, proxies and very deep nesting (stack overflow) are
        // all treated as unreadable input: validation never throws.
        return {
            ok: false,
            reason: error instanceof MalformedInput ? error.reason : 'malformed',
        };
    }
}
function parseNode(raw, schema, ids, ancestors) {
    if (!isRecord(raw) || ancestors.has(raw))
        throw new MalformedInput('malformed');
    const kind = read(raw, 'kind');
    const id = read(raw, 'id');
    if ((kind !== 'group' && kind !== 'rule') ||
        typeof id !== 'string' ||
        id === '') {
        throw new MalformedInput('malformed');
    }
    if (ids.has(id))
        throw new MalformedInput('duplicate-id');
    ids.add(id);
    if (kind === 'rule') {
        const field = read(raw, 'field');
        const operator = read(raw, 'operator');
        if (typeof field !== 'string' || typeof operator !== 'string') {
            throw new MalformedInput('malformed');
        }
        return makeRule(id, field, operator, parseValue(read(raw, 'value'), schema.byId.get(field), operator));
    }
    const combinator = read(raw, 'combinator');
    const not = read(raw, 'not');
    const children = read(raw, 'children');
    if ((combinator !== 'and' && combinator !== 'or') ||
        typeof not !== 'boolean' ||
        !Array.isArray(children)) {
        throw new MalformedInput('malformed');
    }
    ancestors.add(raw);
    const parsed = [];
    for (let index = 0; index < children.length; index += 1) {
        parsed.push(parseNode(children[index], schema, ids, ancestors));
    }
    ancestors.delete(raw);
    return freezeGroup(id, combinator, not, parsed);
}
/*
 * A restored value is kept when it has a documented draft shape that fits
 * the field's type (or any shape when the field is unknown, so the rule can
 * still be shown). Anything else becomes `{ kind: 'stored', raw }`, kept
 * verbatim for display and reported as `value-invalid`. A valueless
 * operator's `value` is an extra property and is dropped.
 */
function parseValue(raw, info, operator) {
    if (raw === undefined || VALUELESS_OPERATORS.has(operator))
        return undefined;
    const shaped = toDraftShape(raw);
    if (shaped !== undefined &&
        (info?.type === undefined || fitsFieldType(shaped, info.type))) {
        return shaped;
    }
    return Object.freeze({ kind: 'stored', raw: frozenCopy(raw) });
}
function toDraftShape(raw) {
    if (typeof raw === 'string' || typeof raw === 'boolean')
        return raw;
    if (typeof raw === 'number')
        return Number.isFinite(raw) ? raw : undefined;
    if (Array.isArray(raw)) {
        const items = raw;
        return items.every((item) => typeof item === 'string')
            ? Object.freeze(items.filter((item) => typeof item === 'string'))
            : undefined;
    }
    if (!isRecord(raw))
        return undefined;
    const keys = Object.keys(raw);
    if (keys.includes('start') && keys.includes('end')) {
        const start = read(raw, 'start');
        const end = read(raw, 'end');
        if (isNullableString(start) && isNullableString(end))
            return Object.freeze({ start, end });
    }
    if (keys.includes('min') && keys.includes('max')) {
        const min = read(raw, 'min');
        const max = read(raw, 'max');
        if (isNullableFinite(min) && isNullableFinite(max))
            return Object.freeze({ min, max });
    }
    return undefined;
}
function isNullableString(value) {
    return value === null || typeof value === 'string';
}
function isNullableFinite(value) {
    return value === null || (typeof value === 'number' && Number.isFinite(value));
}
function isDateRange(value) {
    return typeof value === 'object' && !Array.isArray(value) && 'start' in value;
}
function isNumberRange(value) {
    return typeof value === 'object' && !Array.isArray(value) && 'min' in value;
}
function isStored(value) {
    return typeof value === 'object' && !Array.isArray(value) && 'kind' in value;
}
function isStringList(value) {
    return Array.isArray(value);
}
/** Whether a value has one of the draft shapes an editor of this field type proposes. */
function fitsFieldType(value, type) {
    switch (type) {
        case 'choice':
            return typeof value === 'string' || isStringList(value);
        case 'boolean':
            return typeof value === 'boolean';
        case 'date':
            return typeof value === 'string' || isDateRange(value);
        case 'number':
            return typeof value === 'number' || isNumberRange(value);
        case 'text':
            return typeof value === 'string';
    }
}
// ---------------------------------------------------------------------------
// Validation (stage 2: meaning)
// ---------------------------------------------------------------------------
const OPERATOR_TEXT = {
    is: 'is',
    isNot: 'is not',
    isAnyOf: 'is any of',
    isNoneOf: 'is none of',
    includesAny: 'includes any of',
    includesAll: 'includes all of',
    includesNone: 'includes none of',
    isMissing: 'is missing',
    isPresent: 'is present',
    during: 'is within',
    on: 'is on',
    before: 'is before',
    after: 'is after',
    between: 'is between',
    equals: 'equals',
    notEquals: 'does not equal',
    contains: 'contains',
    notContains: 'does not contain',
    startsWith: 'starts with',
    isEmpty: 'is empty text',
    isNotEmpty: 'is not empty text',
    lessThan: 'is less than',
    lessThanOrEqual: 'is at most',
    greaterThan: 'is greater than',
    greaterThanOrEqual: 'is at least',
};
/** English operator text, as in the spec's messages table. Unknown operators print as stored. */
export function queryOperatorText(operator) {
    return Object.hasOwn(OPERATOR_TEXT, operator)
        ? (OPERATOR_TEXT[operator] ?? operator)
        : operator;
}
const TYPE_TEXT = {
    choice: 'option',
    boolean: 'yes or no value',
    date: 'date',
    text: 'text',
    number: 'number',
};
const TARGET_BY_CODE = {
    'field-required': 'field',
    'field-unknown': 'field',
    'field-retired': 'field',
    'field-duplicate': 'field',
    'field-misconfigured': 'field',
    'operator-incompatible': 'operator',
    'value-required': 'value',
    'value-incomplete': 'value',
    'value-pending': 'value',
    'value-invalid': 'value',
    'value-out-of-range': 'value',
    'range-order': 'value',
    'option-retired': 'value',
    'value-rejected': 'value',
    'group-empty': 'group',
};
function issue(nodeId, code, message) {
    return Object.freeze({ nodeId, code, target: TARGET_BY_CODE[code], message });
}
const FIELD_UNAVAILABLE = 'Choose another field or remove this condition.';
/**
 * Every blocking issue of a draft, in document order. `pending` holds the
 * messages of editors with uncommitted text; only a mounted editor can
 * report one, so `validateQueryExpression` passes none.
 */
export function collectQueryDraftIssues(draft, schema, pending) {
    const issues = [];
    visitGroup(draft.root, true, schema, pending, issues);
    return issues;
}
function visitGroup(group, isRoot, schema, pending, issues) {
    // Only the root may be empty, and never with NOT: an empty group matches
    // every record, so NOT on it would silently match none.
    if (group.children.length === 0 && (!isRoot || group.not)) {
        issues.push(issue(group.id, 'group-empty', group.not
            ? 'Add a condition to this group or turn off NOT.'
            : 'Add a condition to this group or remove it.'));
    }
    for (const child of group.children) {
        if (child.kind === 'group')
            visitGroup(child, false, schema, pending, issues);
        else
            issues.push(...checkRule(child, schema, pending));
    }
}
/*
 * A rule carries at most one field or operator issue plus one value issue
 * (spec §Loading, empty, disabled, read-only, and error states). Value checks
 * need a known field and a compatible operator, so they stop at the first
 * field or operator issue.
 */
function checkRule(rule, schema, pending) {
    if (rule.field === null)
        return [issue(rule.id, 'field-required', 'Choose a field.')];
    const info = schema.byId.get(rule.field);
    if (!info) {
        return [
            issue(rule.id, 'field-unknown', `${rule.field} is no longer available. ${FIELD_UNAVAILABLE}`),
        ];
    }
    if (info.status === 'duplicate') {
        return [
            issue(rule.id, 'field-duplicate', `${info.label} is defined more than once, so it cannot be used. ${FIELD_UNAVAILABLE}`),
        ];
    }
    if (info.status === 'retired') {
        return [
            issue(rule.id, 'field-retired', `${info.label} is no longer available. ${FIELD_UNAVAILABLE}`),
        ];
    }
    if (info.status === 'misconfigured' || info.type === undefined) {
        return [
            issue(rule.id, 'field-misconfigured', `${info.label} is set up incorrectly and cannot be used. ${FIELD_UNAVAILABLE}`),
        ];
    }
    if (rule.operator === null || !info.operators.includes(rule.operator)) {
        const operator = rule.operator === null
            ? 'This operator'
            : queryOperatorText(rule.operator);
        return [
            issue(rule.id, 'operator-incompatible', `${operator} does not work with ${info.label}. Choose another operator.`),
        ];
    }
    if (VALUELESS_OPERATORS.has(rule.operator))
        return [];
    const pendingMessage = pending?.get(rule.id);
    if (pendingMessage !== undefined) {
        return [
            issue(rule.id, 'value-pending', pendingMessage === '' ? 'Finish entering this value.' : pendingMessage),
        ];
    }
    const checked = checkValue(rule.value, info, info.type, rule.operator);
    if ('code' in checked)
        return [issue(rule.id, checked.code, checked.message)];
    const message = runValidate(info, checked.value, rule.operator);
    return message === null ? [] : [issue(rule.id, 'value-rejected', message)];
}
/*
 * The field's own `validate` runs last, on the normalized complete value, as
 * a frozen copy so it cannot change the draft. It must be pure; one that
 * throws blocks Apply rather than letting validation throw.
 */
function runValidate(info, value, operator) {
    if (!info.validate)
        return null;
    try {
        return info.validate(frozenCopy(value), operator);
    }
    catch {
        return 'This value could not be checked.';
    }
}
const REQUIRED = {
    code: 'value-required',
    message: 'Enter a value. To match an empty value, choose "is empty text" or "is missing".',
};
function invalid(type) {
    return { code: 'value-invalid', message: `Enter a valid ${TYPE_TEXT[type]}.` };
}
function outOfRange(values, min, max) {
    if (values.every((value) => (min === undefined || value >= min) &&
        (max === undefined || value <= max))) {
        return undefined;
    }
    const message = min !== undefined && max !== undefined
        ? `Enter a value between ${String(min)} and ${String(max)}.`
        : min !== undefined
            ? `Enter a value of ${String(min)} or more.`
            : `Enter a value of ${String(max)} or less.`;
    return { code: 'value-out-of-range', message };
}
/** `-0` is stored as `0` (spec §Operators and values). */
function normalizeNumber(value) {
    return value === 0 ? 0 : value;
}
/** Checks a value for one operator and returns its normalized complete form. */
function checkValue(value, info, type, operator) {
    if (value === undefined)
        return REQUIRED;
    if (isStored(value))
        return invalid(type);
    switch (type) {
        case 'choice': {
            const many = isQueryListOperator(operator);
            if (many ? !isStringList(value) : typeof value !== 'string')
                return invalid(type);
            const selected = typeof value === 'string' ? [value] : isStringList(value) ? value : [];
            if (selected.length === 0)
                return REQUIRED;
            // De-duplicated in order on Apply (spec §Operators and values).
            const unique = [...new Set(selected)];
            for (const choice of unique) {
                const option = info.options.get(choice);
                if (!option) {
                    if (info.partialOptions && choice !== '')
                        continue;
                    return invalid(type);
                }
                if (option.retired) {
                    return {
                        code: 'option-retired',
                        message: `${option.label} is no longer an option. Choose another value or remove this condition.`,
                    };
                }
            }
            return { value: many ? Object.freeze(unique) : (unique[0] ?? '') };
        }
        case 'boolean':
            return typeof value === 'boolean' ? { value } : invalid(type);
        case 'text':
            if (typeof value !== 'string')
                return invalid(type);
            // `""` is never an `equals` value: "is empty text" matches it.
            return value === '' ? REQUIRED : { value };
        case 'date': {
            // `min` and `max` limit the dates a user types, not the periods.
            if (operator === 'during') {
                return isQueryPeriod(value)
                    ? { value }
                    : { code: 'value-invalid', message: 'Choose a period from the list.' };
            }
            const min = typeof info.min === 'string' ? info.min : undefined;
            const max = typeof info.max === 'string' ? info.max : undefined;
            if (operator !== 'between') {
                if (!isIsoDate(value))
                    return invalid(type);
                return outOfRange([value], min, max) ?? { value };
            }
            if (!isDateRange(value))
                return invalid(type);
            if (value.start === null && value.end === null)
                return REQUIRED;
            if (value.start === null || value.end === null) {
                return { code: 'value-incomplete', message: 'Enter both dates.' };
            }
            if (!isIsoDate(value.start) || !isIsoDate(value.end))
                return invalid(type);
            if (value.start > value.end) {
                return {
                    code: 'range-order',
                    message: 'The start must be on or before the end.',
                };
            }
            return (outOfRange([value.start, value.end], min, max) ?? {
                value: Object.freeze({ start: value.start, end: value.end }),
            });
        }
        case 'number': {
            const min = typeof info.min === 'number' ? info.min : undefined;
            const max = typeof info.max === 'number' ? info.max : undefined;
            if (operator !== 'between') {
                if (typeof value !== 'number' || !Number.isFinite(value))
                    return invalid(type);
                return (outOfRange([value], min, max) ?? { value: normalizeNumber(value) });
            }
            if (!isNumberRange(value))
                return invalid(type);
            if (value.min === null && value.max === null)
                return REQUIRED;
            if (value.min === null || value.max === null) {
                return { code: 'value-incomplete', message: 'Enter both numbers.' };
            }
            if (!Number.isFinite(value.min) || !Number.isFinite(value.max))
                return invalid(type);
            if (value.min > value.max) {
                return {
                    code: 'range-order',
                    message: 'The start must be on or before the end.',
                };
            }
            return (outOfRange([value.min, value.max], min, max) ?? {
                value: Object.freeze({
                    min: normalizeNumber(value.min),
                    max: normalizeNumber(value.max),
                }),
            });
        }
    }
}
/**
 * Converts a draft with no issues into a fresh frozen expression: `field` and
 * `operator` become strings, values keep only normalized complete shapes,
 * and nothing else changes. Returns `undefined` if the draft has an issue,
 * so a caller can never emit an unvalidated expression.
 */
export function queryDraftToExpression(draft, schema) {
    const root = convertGroup(draft.root, schema);
    return root && Object.freeze({ version: 1, root });
}
function convertGroup(group, schema) {
    const children = [];
    for (const child of group.children) {
        const converted = child.kind === 'group'
            ? convertGroup(child, schema)
            : convertRule(child, schema);
        if (!converted)
            return undefined;
        children.push(converted);
    }
    return Object.freeze({
        kind: 'group',
        id: group.id,
        combinator: group.combinator,
        not: group.not,
        children: Object.freeze(children),
    });
}
function convertRule(rule, schema) {
    if (checkRule(rule, schema, undefined).length > 0)
        return undefined;
    const info = rule.field === null ? undefined : schema.byId.get(rule.field);
    if (!info?.type || rule.field === null || rule.operator === null)
        return undefined;
    if (VALUELESS_OPERATORS.has(rule.operator)) {
        return Object.freeze({
            kind: 'rule',
            id: rule.id,
            field: rule.field,
            operator: rule.operator,
        });
    }
    const checked = checkValue(rule.value, info, info.type, rule.operator);
    if (!('value' in checked))
        return undefined;
    return Object.freeze({
        kind: 'rule',
        id: rule.id,
        field: rule.field,
        operator: rule.operator,
        value: checked.value,
    });
}
/** The draft of an expression: same nodes, ids, order and values. */
export function queryExpressionToDraft(expression) {
    return freezeDraft(expressionGroupToDraft(expression.root));
}
function expressionGroupToDraft(group) {
    return freezeGroup(group.id, group.combinator, group.not, group.children.map((child) => child.kind === 'group'
        ? expressionGroupToDraft(child)
        : makeRule(child.id, child.field, child.operator, 'value' in child ? child.value : undefined)));
}
/** Structural equality of plain JSON-like data. `-0` equals `0`. */
export function queryDataEqual(left, right) {
    if (left === right)
        return true;
    if (typeof left !== 'object' ||
        typeof right !== 'object' ||
        left === null ||
        right === null) {
        return false;
    }
    if (Array.isArray(left) !== Array.isArray(right))
        return false;
    const leftKeys = Object.keys(left);
    const rightKeys = Object.keys(right);
    return (leftKeys.length === rightKeys.length &&
        leftKeys.every((key) => Object.hasOwn(right, key) &&
            queryDataEqual(read(left, key), read(right, key))));
}
/*
 * The single place where a runtime-validated expression takes the schema's
 * narrowed type. `queryDraftToExpression` has just checked every rule against
 * the same schema, which is what the narrowed type promises; the compiler
 * cannot follow that proof, so the assertion is documented here once.
 */
export function asValidatedQueryExpression(expression) {
    return expression;
}
/**
 * Validation against an analyzed schema. `validateQueryExpression` and the
 * composable share it so restore, Apply and a server agree.
 */
export function validateQueryInput(input, schema) {
    const parsed = parseQueryExpression(input, schema);
    if (!parsed.ok)
        return { status: 'malformed', reason: parsed.reason };
    return validateQueryDraft(parsed.draft, schema);
}
/** Stage 2 on an already parsed draft. */
export function validateQueryDraft(draft, schema) {
    const [first, ...rest] = collectQueryDraftIssues(draft, schema);
    if (first) {
        return {
            status: 'needs-repair',
            draft,
            issues: Object.freeze([first, ...rest]),
        };
    }
    const expression = queryDraftToExpression(draft, schema);
    if (!expression) {
        // Unreachable: a draft without issues always converts. Kept so a future
        // mismatch between the two walks fails closed instead of emitting.
        return {
            status: 'needs-repair',
            draft,
            issues: Object.freeze([
                issue(draft.root.id, 'group-empty', 'This filter could not be read.'),
            ]),
        };
    }
    const normalized = queryExpressionToDraft(expression);
    return {
        status: 'valid',
        expression: asValidatedQueryExpression(expression),
        // When normalization changed nothing, the caller's draft object is kept.
        draft: queryDataEqual(normalized, draft) ? draft : normalized,
        issues: Object.freeze([]),
    };
}
/**
 * Parses and validates untrusted input against a field schema. Pure and
 * synchronous: it never throws, never mutates `input` or `fields`, and logs
 * nothing, so a server or loader can call it to decide whether a saved
 * filter is executable before rendering.
 *
 * - `malformed`: not a version 1 expression (`reason` says why). No draft.
 * - `needs-repair`: structurally sound, with a non-empty issue list in
 *   document order and the draft keeping every node in place.
 * - `valid`: a frozen, normalized expression and its draft.
 */
export function validateQueryExpression(input, fields) {
    return validateQueryInput(input, analyzeQueryFields(fields));
}
/**
 * Identity helper that keeps literal field ids, types and option values so
 * expressions and editors narrow by field. Returns `fields` unchanged; it
 * holds no state and never copies or freezes the schema.
 */
export function defineQueryFields(fields) {
    return fields;
}
/** Finds a node by id, depth first in document order. */
export function findQueryNode(draft, id) {
    const visit = (group, parent, depth) => {
        if (group.id === id)
            return { node: group, parent, depth };
        for (const child of group.children) {
            if (child.kind === 'group') {
                const found = visit(child, group, depth + 1);
                if (found)
                    return found;
            }
            else if (child.id === id) {
                return { node: child, parent: group, depth: depth + 1 };
            }
        }
        return undefined;
    };
    return visit(draft.root, undefined, 1);
}
/** Every node id in the draft. */
export function collectQueryNodeIds(draft) {
    const ids = new Set();
    const visit = (node) => {
        ids.add(node.id);
        if (node.kind === 'group')
            node.children.forEach(visit);
    };
    visit(draft.root);
    return ids;
}
/**
 * Replaces the node `id` with `update(node)` (`null` removes it) and copies
 * only the path from the root, sharing every untouched node. Returns the same
 * draft when nothing changed.
 */
export function updateQueryNode(draft, id, update) {
    const visit = (group) => {
        if (group.id === id) {
            const next = update(group);
            return next?.kind === 'group' ? next : null;
        }
        let changed = false;
        const children = [];
        for (const child of group.children) {
            let next = child;
            if (child.kind === 'group')
                next = visit(child);
            else if (child.id === id)
                next = update(child);
            if (next !== child)
                changed = true;
            if (next)
                children.push(next);
        }
        if (!changed)
            return group;
        // Removing the last child of a negated group turns NOT off, so an
        // applied expression never holds an empty negated group.
        const not = group.not && children.length > 0;
        return freezeGroup(group.id, group.combinator, not, children);
    };
    const root = visit(draft.root);
    if (!root || root === draft.root)
        return draft;
    return freezeDraft(root);
}
/** Appends a child to a group. */
export function appendQueryChild(group, child) {
    return freezeGroup(group.id, group.combinator, group.not, [
        ...group.children,
        child,
    ]);
}
/** Copy of a group with new combinator or NOT. */
export function withQueryGroupFlags(group, combinator, not) {
    return freezeGroup(group.id, combinator, not, group.children);
}
/** A new rule without a field. */
export function createQueryRule(id) {
    return makeRule(id, null, null, undefined);
}
/** A new group holding one empty rule (spec: Add group adds one empty condition). */
export function createQueryGroup(id, ruleId) {
    return freezeGroup(id, 'and', false, [createQueryRule(ruleId)]);
}
/** Copy of a rule with new field, operator and value. */
export function withQueryRule(rule, field, operator, value) {
    return makeRule(rule.id, field, operator, value);
}
/**
 * Whether a value can stay on a rule after its field changes to `info` with
 * `operator` (spec §Retired field and repair: the value `critical` is not a
 * priority option, so it is cleared). The value must have the operator's
 * shape, and choice values must be active options of the new field, also with
 * `partialOptions`: a priority `high` is not a person called `high`.
 * Incomplete shapes (a half-entered range, an empty list) carry over.
 */
export function queryValueFitsField(value, info, operator) {
    if (VALUELESS_OPERATORS.has(operator) || isStored(value))
        return false;
    const isActiveOption = (choice) => info.options.get(choice)?.retired === false;
    switch (info.type) {
        case 'choice':
            if (isQueryListOperator(operator)) {
                return isStringList(value) && value.every(isActiveOption);
            }
            return typeof value === 'string' && isActiveOption(value);
        case 'boolean':
            return typeof value === 'boolean';
        case 'text':
            return typeof value === 'string';
        case 'date':
            if (operator === 'during')
                return isQueryPeriod(value);
            return operator === 'between'
                ? isDateRange(value)
                : typeof value === 'string';
        case 'number':
            return operator === 'between'
                ? isNumberRange(value)
                : typeof value === 'number';
    }
}
