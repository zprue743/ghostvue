import { computed, useAttrs, useTemplateRef } from 'vue';
import { injectCommandPaletteContext } from './command-palette-context';
import { createDialogPartExposed, resolveDialogHtmlElement, } from './dialog-shared';
import { isFocusable } from './get-tabbable-elements';
const { defineProps, defineExpose, withDefaults, defineOptions, } = {};
defineOptions({ inheritAttrs: false });
const __VLS_props = withDefaults(defineProps(), {
    as: 'div',
});
const context = injectCommandPaletteContext('GhostCommandPaletteList');
const attrs = useAttrs();
const hostRef = useTemplateRef({});
const element = computed(() => resolveDialogHtmlElement(hostRef.value));
/*
 * Same rule as GhostComboboxContent: an open list with nothing to choose from
 * (not loading, no registered items) drops the listbox role, because a
 * listbox must own options (axe aria-required-children) and the empty
 * message is plain text. The id stays so the input's `aria-controls` still
 * resolves. While loading, `aria-busy` lets an empty listbox stand.
 */
const presentsListbox = computed(() => context.loading.value || context.itemCount.value > 0);
const listAttrs = computed(() => {
    const rest = {};
    for (const [key, value] of Object.entries(attrs)) {
        if (key !== 'id' && key !== 'role' && key !== 'class') {
            rest[key] = value;
        }
    }
    return {
        ...rest,
        id: context.listId.value,
        role: presentsListbox.value ? 'listbox' : undefined,
        'aria-labelledby': presentsListbox.value
            ? context.inputId.value
            : undefined,
        'aria-busy': context.loading.value ? 'true' : undefined,
        'data-part': 'list',
        class: ['ghost-command-palette-list', attrs.class],
    };
});
/**
 * Keeps DOM focus on the input when the list chrome (padding, group labels,
 * items, separators) is pressed: the APG combobox never moves focus into the
 * listbox, and typing must keep working after a pointer press. Presses on
 * focusable consumer descendants keep their default.
 */
function handleMouseDown(event) {
    const root = element.value;
    let current = event.target instanceof Element ? event.target : null;
    while (current && root?.contains(current)) {
        if (current instanceof HTMLElement && isFocusable(current)) {
            return;
        }
        if (current === root) {
            break;
        }
        current = current.parentElement;
    }
    event.preventDefault();
}
let __VLS_exposed;
defineExpose(createDialogPartExposed(() => element.value));
const __VLS_defaults = {
    as: 'div',
};
void __VLS_defaults;
const __VLS_ctx = {
    ...{},
    ...{},
    ...{},
};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    const __VLS_0 = (__VLS_ctx.as);
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ...{ 'onMousedown': {} }, ref: "host", ...(__VLS_unwrap(listAttrs, {})),
    }));
    const __VLS_2 = __VLS_1({
        ...{ 'onMousedown': {} },
        ref: "host",
        ...(__VLS_unwrap(listAttrs, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    let __VLS_5;
    const __VLS_6 = {
        /** @type {typeof __VLS_5.mousedown} */
        onMousedown: (handleMouseDown),
    };
    void __VLS_6;
    var __VLS_7;
    var __VLS_3;
    var __VLS_4;
    const { default: __VLS_9 } = __VLS_nonNull(__VLS_3.slots);
    var __VLS_10 = {};
    // @ts-ignore
    [as, listAttrs,];
    var __VLS_8 = __VLS_7, __VLS_11 = __VLS_10;
    // @ts-ignore
    [];
    return {
        __VLS_Slots: {},
        __VLS_TemplateRefs: {},
    };
};
void [__VLS_template, {}];
const __VLS_base = (await import('vue')).defineComponent({
    setup: () => __VLS_exposed,
    __typeProps: {},
    props: {},
});
const __VLS_export = {};
export default {};
