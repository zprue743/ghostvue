import { onBeforeUnmount, onMounted, ref, shallowRef } from 'vue';
import { GhostSplitter, GhostSplitterHandle, GhostSplitterPanel, } from '@ghostvue/themes';
const size = ref(55);
const isNarrow = shallowRef(false);
let query;
function update() {
    isNarrow.value = query?.matches ?? false;
}
onMounted(() => {
    query = window.matchMedia('(max-width: 40rem)');
    query.addEventListener('change', update);
    update();
});
onBeforeUnmount(() => {
    query?.removeEventListener('change', update);
});
const draft = ref('Pack light. The trail starts behind the station, and the first hut is two hours up.');
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(isNarrow, {});
    void {};
    /** @type {__VLS_StyleScopedClasses['editor']} */ ;
    /** @type {__VLS_StyleScopedClasses['editor']} */ ;
    /** @type {__VLS_StyleScopedClasses['editor']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostSplitter | typeof GhostSplitter} */
    GhostSplitter;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        size: (__VLS_unwrap(size, {})), ...{ class: "editor" }, orientation: (isNarrow.value ? 'vertical' : 'horizontal'), min: (25), secondaryMin: (25),
    }));
    const __VLS_2 = __VLS_1({
        size: (__VLS_unwrap(size, {})),
        ...{ class: "editor" },
        orientation: (isNarrow.value ? 'vertical' : 'horizontal'),
        min: (25),
        secondaryMin: (25),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    /** @type {__VLS_StyleScopedClasses['editor']} */ ;
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    let __VLS_6;
    /** @ts-ignore @type { | typeof GhostSplitterPanel | typeof GhostSplitterPanel} */
    GhostSplitterPanel;
    // @ts-ignore
    const __VLS_7 = __VLS_asFunctionalComponent1(__VLS_6, new __VLS_6({
        // @ts-ignore
        side: "start",
    }));
    const __VLS_8 = __VLS_7({
        side: "start",
    }, ...__VLS_functionalComponentArgsRest(__VLS_7));
    var __VLS_9;
    const { default: __VLS_11 } = __VLS_nonNull(__VLS_9.slots);
    __VLS_asFunctionalElement1(__VLS_intrinsics.textarea)({
        value: (__VLS_unwrap(draft, {})),
        'aria-label': "Draft",
    });
    // @ts-ignore
    [size, isNarrow, draft,];
    let __VLS_12;
    /** @ts-ignore @type { | typeof GhostSplitterHandle} */
    GhostSplitterHandle;
    // @ts-ignore
    const __VLS_13 = __VLS_asFunctionalComponent1(__VLS_12, new __VLS_12({
        // @ts-ignore
        'aria-label': "Draft size",
    }));
    const __VLS_14 = __VLS_13({
        'aria-label': "Draft size",
    }, ...__VLS_functionalComponentArgsRest(__VLS_13));
    let __VLS_17;
    /** @ts-ignore @type { | typeof GhostSplitterPanel | typeof GhostSplitterPanel} */
    GhostSplitterPanel;
    // @ts-ignore
    const __VLS_18 = __VLS_asFunctionalComponent1(__VLS_17, new __VLS_17({
        // @ts-ignore
        side: "end",
    }));
    const __VLS_19 = __VLS_18({
        side: "end",
    }, ...__VLS_functionalComponentArgsRest(__VLS_18));
    var __VLS_20;
    const { default: __VLS_22 } = __VLS_nonNull(__VLS_20.slots);
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({});
    (__VLS_unwrap(draft, {}));
    // @ts-ignore
    [draft,];
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
