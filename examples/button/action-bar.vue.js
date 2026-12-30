import { onBeforeUnmount, ref } from 'vue';
import { GhostButton } from '@ghostvue/themes';
const { defineProps, } = {};
const __VLS_props = defineProps();
const { size = 'md', loading } = __VLS_props;
const publishing = ref(false);
const status = ref('Draft saved at 10:42');
let publishTimer;
function saveDraft() {
    status.value = 'Draft saved at 10:43';
}
function discardDraft() {
    status.value = 'Changes discarded';
}
// Stands in for a request. The app owns the pending state and the result.
function publish() {
    publishing.value = true;
    status.value = 'Publishing to 3 channels…';
    publishTimer = setTimeout(() => {
        publishing.value = false;
        status.value = 'Published to 3 channels';
    }, 1500);
}
onBeforeUnmount(() => {
    clearTimeout(publishTimer);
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
    void {};
    /** @type {__VLS_StyleScopedClasses['publish-bar__actions']} */ ;
    /** @type {__VLS_StyleScopedClasses['publish-bar__commit']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "publish-bar" },
    });
    /** @type {__VLS_StyleScopedClasses['publish-bar']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "publish-bar__summary" },
    });
    /** @type {__VLS_StyleScopedClasses['publish-bar__summary']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
        ...{ class: "publish-bar__title" },
    });
    /** @type {__VLS_StyleScopedClasses['publish-bar__title']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
        ...{ class: "publish-bar__status" },
        role: "status",
    });
    /** @type {__VLS_StyleScopedClasses['publish-bar__status']} */ ;
    (__VLS_unwrap(status, {}));
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "publish-bar__actions" },
    });
    /** @type {__VLS_StyleScopedClasses['publish-bar__actions']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "publish-bar__discard" },
    });
    /** @type {__VLS_StyleScopedClasses['publish-bar__discard']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ...{ 'onClick': {} }, variant: "ghost", tone: "danger", size: size,
    }));
    const __VLS_2 = __VLS_1({
        ...{ 'onClick': {} },
        variant: "ghost",
        tone: "danger",
        size: size,
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    let __VLS_5;
    const __VLS_6 = {
        /** @type {typeof __VLS_5.click} */
        onClick: (discardDraft),
    };
    void __VLS_6;
    var __VLS_3;
    var __VLS_4;
    const { default: __VLS_7 } = __VLS_nonNull(__VLS_3.slots);
    // @ts-ignore
    [status,];
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "publish-bar__commit" },
    });
    /** @type {__VLS_StyleScopedClasses['publish-bar__commit']} */ ;
    let __VLS_8;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_9 = __VLS_asFunctionalComponent1(__VLS_8, new __VLS_8({
        // @ts-ignore
        ...{ 'onClick': {} }, variant: "outline", tone: "neutral", size: size,
    }));
    const __VLS_10 = __VLS_9({
        ...{ 'onClick': {} },
        variant: "outline",
        tone: "neutral",
        size: size,
    }, ...__VLS_functionalComponentArgsRest(__VLS_9));
    let __VLS_13;
    const __VLS_14 = {
        /** @type {typeof __VLS_13.click} */
        onClick: (saveDraft),
    };
    void __VLS_14;
    var __VLS_11;
    var __VLS_12;
    const { default: __VLS_15 } = __VLS_nonNull(__VLS_11.slots);
    // @ts-ignore
    [];
    let __VLS_16;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_17 = __VLS_asFunctionalComponent1(__VLS_16, new __VLS_16({
        // @ts-ignore
        ...{ 'onClick': {} }, size: size, loading: (loading || __VLS_unwrap(publishing, {})),
    }));
    const __VLS_18 = __VLS_17({
        ...{ 'onClick': {} },
        size: size,
        loading: (loading || __VLS_unwrap(publishing, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_17));
    let __VLS_21;
    const __VLS_22 = {
        /** @type {typeof __VLS_21.click} */
        onClick: (publish),
    };
    void __VLS_22;
    var __VLS_19;
    var __VLS_20;
    const { default: __VLS_23 } = __VLS_nonNull(__VLS_19.slots);
    // @ts-ignore
    [publishing,];
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({
    __typeProps: {},
});
export default {};
