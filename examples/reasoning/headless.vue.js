import { ref } from 'vue';
import { GhostReasoning } from '@ghostvue/vue';
const status = ref('streaming');
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    /** @type {__VLS_StyleScopedClasses['reasoning-headless__root']} */ ;
    /** @type {__VLS_StyleScopedClasses['reasoning-headless__root']} */ ;
    /** @type {__VLS_StyleScopedClasses['reasoning-headless__root']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "reasoning-headless" },
    });
    /** @type {__VLS_StyleScopedClasses['reasoning-headless']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostReasoning | typeof GhostReasoning} */
    GhostReasoning;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ...{ class: "reasoning-headless__root" }, status: (__VLS_unwrap(status, {})), messages: ({ streaming: 'Working on it', complete: 'How I got there' }),
    }));
    const __VLS_2 = __VLS_1({
        ...{ class: "reasoning-headless__root" },
        status: (__VLS_unwrap(status, {})),
        messages: ({ streaming: 'Working on it', complete: 'How I got there' }),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    /** @type {__VLS_StyleScopedClasses['reasoning-headless__root']} */ ;
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    // @ts-ignore
    [status,];
    __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({
        ...{ class: "reasoning-headless__option" },
    });
    /** @type {__VLS_StyleScopedClasses['reasoning-headless__option']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.input)({
        type: "checkbox",
        'true-value': "complete",
        'false-value': "streaming",
    });
    (__VLS_unwrap(status, {}));
    // @ts-ignore
    [status,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
