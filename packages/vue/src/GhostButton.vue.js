import { nextTick, onMounted, onUpdated, useAttrs, useTemplateRef } from 'vue';
import { warnLinkAttributes } from './button-link-diagnostic';
import { warnUnnamedButton } from './button-name-diagnostic';
import { useGhostButton } from './use-ghost-button';
const { defineProps, defineExpose, withDefaults, } = {};
const props = withDefaults(defineProps(), {
    disabled: false,
    loading: false,
    type: 'button',
});
const { rootProps } = useGhostButton({
    disabled: () => props.disabled,
    loading: () => props.loading,
    type: () => props.type,
});
const element = useTemplateRef('element');
if (process.env.NODE_ENV !== 'production') {
    const attrs = useAttrs();
    let warnedAsLink = false;
    // Also on update, because an href can arrive after the first render.
    const checkLinkAttributes = () => {
        warnedAsLink ||= warnLinkAttributes(attrs);
    };
    onMounted(checkLinkAttributes);
    onUpdated(checkLinkAttributes);
    onMounted(async () => {
        // A parent can add the name from its own mounted hook, for example a label
        // that depends on client-only state. The first tick lets those hooks run
        // and the second waits for the update they queue.
        await nextTick();
        await nextTick();
        if (element.value)
            warnUnnamedButton(element.value);
    });
}
let __VLS_exposed;
defineExpose({
    get element() {
        return element.value;
    },
    focus(options) {
        element.value?.focus(options);
    },
    blur() {
        element.value?.blur();
    },
});
const __VLS_defaults = {
    disabled: false,
    loading: false,
    type: 'button',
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
    __VLS_asFunctionalElement1(__VLS_intrinsics.button, __VLS_intrinsics.button)({
        ref: "element",
        ...(__VLS_unwrap(rootProps, {})),
    });
    var __VLS_0 = {};
    var __VLS_1 = __VLS_0;
    // @ts-ignore
    [rootProps,];
    return {
        __VLS_Slots: {},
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
