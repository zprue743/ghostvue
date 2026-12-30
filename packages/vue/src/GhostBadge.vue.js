import { useTemplateRef } from 'vue';
import { useGhostBadge } from './use-ghost-badge';
const { defineProps, defineExpose, } = {};
const __VLS_props = defineProps();
// Native span with no role: slot text is the name. role=status is a live
// region; role=img would hide the text. Template comments become nodes and
// would sit beside the root, so this stays in script.
const { rootProps } = useGhostBadge();
const element = useTemplateRef('element');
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
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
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
});
const __VLS_export = {};
export default {};
