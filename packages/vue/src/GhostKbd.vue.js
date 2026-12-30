import { useSlots } from 'vue';
import { useGhostKbd } from './use-ghost-kbd';
const { defineProps, withDefaults, } = {};
const props = withDefaults(defineProps(), {
    keys: () => [],
    platform: 'auto',
});
const { rootProps, keyItems } = useGhostKbd({
    keys: () => props.keys,
    platform: () => props.platform,
});
const slots = useSlots();
const __VLS_defaults = {
    keys: () => [],
    platform: 'auto',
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
    __VLS_withDotValue(keyItems, {});
    __VLS_withDotValue(slots, {});
    __VLS_asFunctionalElement1(__VLS_intrinsics.kbd, __VLS_intrinsics.kbd)({
        ...(__VLS_unwrap(rootProps, {})),
    });
    if (keyItems.value.length) {
        const __VLS_0 = __VLS_tryAsConstant((keyItems.value));
        for (const [item, index] of __VLS_vFor(__VLS_nonNull(__VLS_0))) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.template)({
                key: (index),
            });
            if (index > 0) {
                __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                    'data-part': "separator",
                });
            }
            __VLS_asFunctionalElement1(__VLS_intrinsics.kbd, __VLS_intrinsics.kbd)({
                'data-part': "key",
            });
            if (item.abbrTitle) {
                __VLS_asFunctionalElement1(__VLS_intrinsics.abbr, __VLS_intrinsics.abbr)({
                    title: (item.abbrTitle),
                });
                (item.label);
            }
            else {
                (item.label);
            }
            // @ts-ignore
            [rootProps, keyItems, keyItems,];
        }
        if (slots.value['default']) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                'data-part': "separator",
            });
            var __VLS_1 = {};
        }
    }
    else {
        var __VLS_3 = {};
    }
    var __VLS_2 = __VLS_1, __VLS_4 = __VLS_3;
    // @ts-ignore
    [slots,];
    return {
        __VLS_Slots: {},
    };
};
void [__VLS_template, {}];
const __VLS_base = (await import('vue')).defineComponent({
    __typeProps: {},
    props: {},
});
const __VLS_export = {};
export default {};
