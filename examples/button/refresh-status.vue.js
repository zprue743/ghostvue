import { onBeforeUnmount, ref } from 'vue';
import { GhostButton } from '@ghostvue/themes';
const result = ref('idle');
const attempts = ref(0);
let requestTimer;
const messages = {
    idle: 'Last checked 5 minutes ago.',
    pending: 'Checking 3 deployments…',
    failed: 'Could not reach the build server. Try again.',
    updated: 'All 3 deployments are healthy.',
};
/*
 * The application owns the request. `loading` only blocks activation while
 * it runs: the button stays focused and keeps its name, so a keyboard user
 * can retry from where they are once the failure clears the pending state.
 * The first attempt fails so the example shows that recovery path.
 */
function refresh() {
    attempts.value += 1;
    const fails = attempts.value === 1;
    result.value = 'pending';
    requestTimer = setTimeout(() => {
        result.value = fails ? 'failed' : 'updated';
    }, 900);
}
onBeforeUnmount(() => {
    clearTimeout(requestTimer);
});
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(messages, {});
    __VLS_withDotValue(result, {});
    void {};
    /** @type {__VLS_StyleScopedClasses['refresh-status__message']} */ ;
    /** @type {__VLS_StyleScopedClasses['refresh-status']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "refresh-status-frame" },
    });
    /** @type {__VLS_StyleScopedClasses['refresh-status-frame']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "refresh-status" },
    });
    /** @type {__VLS_StyleScopedClasses['refresh-status']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "refresh-status__summary" },
    });
    /** @type {__VLS_StyleScopedClasses['refresh-status__summary']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
        ...{ class: "refresh-status__title" },
    });
    /** @type {__VLS_StyleScopedClasses['refresh-status__title']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
        ...{ class: "refresh-status__message" },
        'data-result': (result.value),
        role: "status",
    });
    /** @type {__VLS_StyleScopedClasses['refresh-status__message']} */ ;
    (messages.value[result.value]);
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ...{ 'onClick': {} }, variant: "outline", tone: "neutral", loading: (result.value === 'pending'),
    }));
    const __VLS_2 = __VLS_1({
        ...{ 'onClick': {} },
        variant: "outline",
        tone: "neutral",
        loading: (result.value === 'pending'),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    let __VLS_5;
    const __VLS_6 = {
        /** @type {typeof __VLS_5.click} */
        onClick: (refresh),
    };
    void __VLS_6;
    var __VLS_3;
    var __VLS_4;
    const { default: __VLS_7 } = __VLS_nonNull(__VLS_3.slots);
    // @ts-ignore
    [result, result, result, messages,];
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
