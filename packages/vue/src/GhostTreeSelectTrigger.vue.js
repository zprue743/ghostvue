import { inject, useTemplateRef } from 'vue';
import { ghostTreeSelectContextKey, } from './ghost-tree-select';
import { useComboboxDialogTrigger } from './use-combobox-dialog-trigger';
const { defineProps, defineSlots, defineExpose, defineOptions, } = {};
const __VLS_export = ((__VLS_props, __VLS_ctx, __VLS_exposed, __VLS_setup = (async () => {
    defineOptions({ inheritAttrs: false });
    const __VLS_props = defineProps();
    const { as = 'button', disabled = false } = __VLS_props;
    const __VLS_slots = defineSlots();
    void __VLS_slots;
    const context = inject(ghostTreeSelectContextKey);
    if (!context) {
        throw new Error('GhostTreeSelectTrigger must be used inside GhostTreeSelect');
    }
    const host = useTemplateRef({});
    const { element, triggerAttrs, handleClick, handleKeydown } = useComboboxDialogTrigger(context, {
        host,
        as: () => as,
        disabled: () => disabled,
    });
    let __VLS_exposed;
    defineExpose({
        get element() {
            return element.value;
        },
    });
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
        const __VLS_0 = (as);
        // @ts-ignore
        const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
            // @ts-ignore
            ...{ 'onClick': {} }, ...{ 'onKeydown': {} }, ref: "host", ...{ class: "ghost-tree-select-trigger" }, ...(__VLS_unwrap(triggerAttrs, {})()),
        }));
        const __VLS_2 = __VLS_1({
            ...{ 'onClick': {} },
            ...{ 'onKeydown': {} },
            ref: "host",
            ...{ class: "ghost-tree-select-trigger" },
            ...(__VLS_unwrap(triggerAttrs, {})()),
        }, ...__VLS_functionalComponentArgsRest(__VLS_1));
        let __VLS_5;
        const __VLS_6 = {
            /** @type {typeof __VLS_5.click} */
            onClick: (__VLS_unwrap(handleClick, {})),
        };
        void __VLS_6;
        const __VLS_7 = {
            /** @type {typeof __VLS_5.keydown} */
            onKeydown: (__VLS_unwrap(handleKeydown, {})),
        };
        void __VLS_7;
        var __VLS_8;
        /** @type {__VLS_StyleScopedClasses['ghost-tree-select-trigger']} */ ;
        var __VLS_3;
        var __VLS_4;
        const { default: __VLS_10 } = __VLS_nonNull(__VLS_3.slots);
        const __VLS_12 = __VLS_asFunctionalSlot(__VLS_slots['default']);
        __VLS_12({});
        // @ts-ignore
        [triggerAttrs, handleClick, handleKeydown,];
        var __VLS_9 = __VLS_8;
        // @ts-ignore
        [];
        return {
            __VLS_TemplateRefs: {},
        };
    };
    void [__VLS_template, {}];
    return {};
})()) => ({}));
export default {};
