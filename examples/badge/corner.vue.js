import { computed, ref } from 'vue';
import { GhostBadge, GhostButton, GhostIcon } from '@ghostvue/themes';
import '@ghostvue/themes/recipes/layout.css';
const bell = [
    'M18 9a6 6 0 1 0-12 0c0 6-2.5 7-2.5 7h17S18 15 18 9Z',
    'M10 20a2.2 2.2 0 0 0 4 0',
];
const unread = ref(3);
// The button says the count, so the badge is hidden from assistive technology.
// Otherwise a screen reader would read "3" twice.
const label = computed(() => unread.value > 0
    ? `Notifications, ${String(unread.value)} unread`
    : 'Notifications');
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(unread, {});
    void {};
    /** @type {__VLS_StyleScopedClasses['corner-demo']} */ ;
    /** @type {__VLS_StyleScopedClasses['corner-demo__build']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "corner-demo" },
    });
    /** @type {__VLS_StyleScopedClasses['corner-demo']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
        'data-layout': "corner",
    });
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ...{ 'onClick': {} }, iconOnly: true, variant: "outline", tone: "neutral", 'aria-label': (__VLS_unwrap(label, {})),
    }));
    const __VLS_2 = __VLS_1({
        ...{ 'onClick': {} },
        iconOnly: true,
        variant: "outline",
        tone: "neutral",
        'aria-label': (__VLS_unwrap(label, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    let __VLS_5;
    const __VLS_6 = {
        /** @type {typeof __VLS_5.click} */
        onClick: (...[$event]) => {
            void $event;
            return (unread.value = 0);
            // @ts-ignore
            [label, unread,];
        },
    };
    void __VLS_6;
    var __VLS_3;
    var __VLS_4;
    const { default: __VLS_7 } = __VLS_nonNull(__VLS_3.slots);
    let __VLS_8;
    /** @ts-ignore @type { | typeof GhostIcon} */
    GhostIcon;
    // @ts-ignore
    const __VLS_9 = __VLS_asFunctionalComponent1(__VLS_8, new __VLS_8({
        // @ts-ignore
        path: (__VLS_unwrap(bell, {})),
    }));
    const __VLS_10 = __VLS_9({
        path: (__VLS_unwrap(bell, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_9));
    // @ts-ignore
    [bell,];
    if (unread.value > 0) {
        let __VLS_13;
        /** @ts-ignore @type { | typeof GhostBadge | typeof GhostBadge} */
        GhostBadge;
        // @ts-ignore
        const __VLS_14 = __VLS_asFunctionalComponent1(__VLS_13, new __VLS_13({
            // @ts-ignore
            tone: "danger", variant: "solid", 'aria-hidden': "true",
        }));
        const __VLS_15 = __VLS_14({
            tone: "danger",
            variant: "solid",
            'aria-hidden': "true",
        }, ...__VLS_functionalComponentArgsRest(__VLS_14));
        var __VLS_16;
        const { default: __VLS_18 } = __VLS_nonNull(__VLS_16.slots);
        (unread.value);
        // @ts-ignore
        [unread, unread,];
    }
    let __VLS_19;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_20 = __VLS_asFunctionalComponent1(__VLS_19, new __VLS_19({
        // @ts-ignore
        ...{ 'onClick': {} }, size: "sm", variant: "ghost", tone: "neutral",
    }));
    const __VLS_21 = __VLS_20({
        ...{ 'onClick': {} },
        size: "sm",
        variant: "ghost",
        tone: "neutral",
    }, ...__VLS_functionalComponentArgsRest(__VLS_20));
    let __VLS_24;
    const __VLS_25 = {
        /** @type {typeof __VLS_24.click} */
        onClick: (...[$event]) => {
            void $event;
            return (unread.value += 1);
            // @ts-ignore
            [unread,];
        },
    };
    void __VLS_25;
    var __VLS_22;
    var __VLS_23;
    const { default: __VLS_26 } = __VLS_nonNull(__VLS_22.slots);
    // @ts-ignore
    [];
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
        ...{ class: "corner-demo__build" },
    });
    /** @type {__VLS_StyleScopedClasses['corner-demo__build']} */ ;
    let __VLS_27;
    /** @ts-ignore @type { | typeof GhostBadge | typeof GhostBadge} */
    GhostBadge;
    // @ts-ignore
    const __VLS_28 = __VLS_asFunctionalComponent1(__VLS_27, new __VLS_27({
        // @ts-ignore
        dot: true, tone: "success",
    }));
    const __VLS_29 = __VLS_28({
        dot: true,
        tone: "success",
    }, ...__VLS_functionalComponentArgsRest(__VLS_28));
    var __VLS_30;
    const { default: __VLS_32 } = __VLS_nonNull(__VLS_30.slots);
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
