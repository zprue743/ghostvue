/*
 * Each adapter is written with `satisfies` against the precise type and only
 * then widened into the erased map, so the precise check cannot be skipped
 * and no assertion is needed. Defaults repeat the SFC's destructure defaults;
 * a unit test mounts each example and compares them.
 */
const buttonThemed = {
    component: 'GhostButton',
    controls: [
        {
            kind: 'choice',
            prop: 'size',
            label: 'Size',
            options: ['sm', 'md', 'lg'],
            default: 'md',
        },
        {
            kind: 'choice',
            prop: 'tone',
            label: 'Tone',
            options: ['accent', 'neutral', 'danger'],
            default: 'danger',
        },
        {
            kind: 'choice',
            prop: 'variant',
            label: 'Variant',
            options: ['solid', 'soft', 'outline', 'ghost'],
            default: 'outline',
        },
    ],
};
/*
 * The hero action bar sets one size on every action and can preview the
 * pending publish. Tone and variant stay fixed there because they carry the
 * primary / secondary / destructive hierarchy; `button/themed` explores them.
 */
const buttonActionBar = {
    component: 'GhostButton',
    controls: [
        {
            kind: 'choice',
            prop: 'size',
            label: 'Size',
            options: ['sm', 'md', 'lg'],
            default: 'md',
        },
        { kind: 'switch', prop: 'loading', label: 'Publishing', default: false },
    ],
};
const inputSearch = {
    component: 'GhostInput',
    controls: [
        {
            kind: 'choice',
            prop: 'size',
            label: 'Size',
            options: ['sm', 'md', 'lg'],
            default: 'md',
        },
        { kind: 'switch', prop: 'disabled', label: 'Disabled', default: false },
        { kind: 'switch', prop: 'invalid', label: 'Invalid', default: false },
    ],
};
const dataTableThemed = {
    component: 'GhostDataTable',
    controls: [
        {
            kind: 'choice',
            prop: 'size',
            label: 'Density',
            options: ['sm', 'md'],
            default: 'sm',
        },
        {
            kind: 'choice',
            prop: 'variant',
            label: 'Variant',
            options: ['plain', 'card'],
            default: 'card',
        },
    ],
};
const meterStorageQuota = {
    component: 'GhostMeter',
    controls: [
        {
            kind: 'choice',
            prop: 'size',
            label: 'Size',
            options: ['sm', 'md', 'lg'],
            default: 'lg',
        },
    ],
};
const numberInputThemed = {
    component: 'GhostNumberInput',
    controls: [
        {
            kind: 'choice',
            prop: 'size',
            label: 'Size',
            options: ['sm', 'md', 'lg'],
            default: 'lg',
        },
        { kind: 'switch', prop: 'disabled', label: 'Disabled', default: false },
        { kind: 'switch', prop: 'invalid', label: 'Invalid', default: false },
    ],
};
const paginationThemed = {
    component: 'GhostPagination',
    controls: [
        {
            kind: 'choice',
            prop: 'size',
            label: 'Size',
            options: ['sm', 'md', 'lg'],
            default: 'sm',
        },
        { kind: 'switch', prop: 'disabled', label: 'Disabled', default: false },
    ],
};
const radioGroupThemed = {
    component: 'GhostRadioGroup',
    controls: [
        {
            kind: 'choice',
            prop: 'orientation',
            label: 'Orientation',
            options: ['horizontal', 'vertical'],
            default: 'horizontal',
        },
        { kind: 'switch', prop: 'disabled', label: 'Disabled', default: false },
    ],
};
const ratingClearable = {
    component: 'GhostRating',
    controls: [
        {
            kind: 'choice',
            prop: 'size',
            label: 'Size',
            options: ['sm', 'md', 'lg'],
            default: 'sm',
        },
        { kind: 'switch', prop: 'disabled', label: 'Disabled', default: false },
        { kind: 'switch', prop: 'readonly', label: 'Read-only', default: false },
    ],
};
const spinnerTableRefresh = {
    component: 'GhostSpinner',
    controls: [
        {
            kind: 'choice',
            prop: 'size',
            label: 'Size',
            options: ['sm', 'md', 'lg'],
            default: 'md',
        },
        {
            kind: 'choice',
            prop: 'tone',
            label: 'Tone',
            options: ['accent', 'neutral', 'danger'],
            default: 'accent',
        },
    ],
};
const switchForm = {
    component: 'GhostSwitch',
    controls: [
        {
            kind: 'choice',
            prop: 'size',
            label: 'Size',
            options: ['sm', 'md', 'lg'],
            default: 'md',
        },
        {
            kind: 'choice',
            prop: 'tone',
            label: 'Tone',
            options: ['accent', 'neutral', 'danger'],
            default: 'accent',
        },
        { kind: 'switch', prop: 'disabled', label: 'Disabled', default: false },
    ],
};
const tabsThemed = {
    component: 'GhostTabsList',
    controls: [
        {
            kind: 'choice',
            prop: 'size',
            label: 'Size',
            options: ['sm', 'md', 'lg'],
            default: 'md',
        },
    ],
};
const textareaThemed = {
    component: 'GhostTextarea',
    controls: [
        {
            kind: 'choice',
            prop: 'size',
            label: 'Size',
            options: ['sm', 'md', 'lg'],
            default: 'lg',
        },
        { kind: 'switch', prop: 'disabled', label: 'Disabled', default: false },
        { kind: 'switch', prop: 'invalid', label: 'Invalid', default: false },
    ],
};
const demoPlaygrounds = {
    'button/action-bar': buttonActionBar,
    'button/themed': buttonThemed,
    'data-table/themed-invoices': dataTableThemed,
    'input/search': inputSearch,
    'meter/storage-quota': meterStorageQuota,
    'number-input/themed': numberInputThemed,
    'pagination/themed': paginationThemed,
    'radio-group/themed': radioGroupThemed,
    'rating/clearable': ratingClearable,
    'spinner/table-refresh': spinnerTableRefresh,
    'switch/form': switchForm,
    'tabs/themed': tabsThemed,
    'textarea/themed': textareaThemed,
};
/** The playground registered for an example id, if it opted in. */
export function demoPlaygroundFor(id) {
    return Object.hasOwn(demoPlaygrounds, id) ? demoPlaygrounds[id] : undefined;
}
/** Every opted-in example id, for tests and docs tooling. */
export function demoPlaygroundIds() {
    return Object.keys(demoPlaygrounds);
}
/** Current value of a control: the override if set, else the SFC default. */
export function demoPlaygroundValue(control, overrides) {
    return overrides[control.prop] ?? control.default;
}
/**
 * Record a change. Choosing the declared default drops the override instead
 * of storing it, so the summary lists only real differences from the
 * original example and returning to every default equals a reset.
 */
export function withDemoPlaygroundValue(overrides, control, value) {
    const next = Object.fromEntries(Object.entries(overrides).filter(([prop]) => prop !== control.prop));
    if (value !== control.default)
        next[control.prop] = value;
    return next;
}
function formatAttribute(prop, value) {
    if (value === true)
        return prop;
    if (value === false)
        return `:${prop}="false"`;
    return `${prop}="${value}"`;
}
/**
 * Human summary of what differs from the original example, in control
 * order, for example `size="lg", disabled`. Empty when nothing is overridden.
 */
export function summarizeDemoPlayground(playground, overrides) {
    return playground.controls
        .filter((control) => Object.hasOwn(overrides, control.prop))
        .map((control) => formatAttribute(control.prop, demoPlaygroundValue(control, overrides)))
        .join(', ');
}
/**
 * Template binding for the current settings, for example
 * `<GhostButton size="lg" tone="danger" variant="outline" />`.
 *
 * It names every controlled prop (not only overrides) so the copy is
 * complete on its own. String values become static attributes, which vue-tsc
 * checks against the prop's union type in the consumer's template; `true`
 * becomes a bare boolean attribute; `false` is left out because an absent
 * Boolean prop is `false` in Vue.
 */
export function formatDemoPlaygroundBinding(playground, overrides) {
    const attributes = playground.controls.flatMap((control) => {
        const value = demoPlaygroundValue(control, overrides);
        return value === false ? [] : [formatAttribute(control.prop, value)];
    });
    return `<${[playground.component, ...attributes].join(' ')} />`;
}
