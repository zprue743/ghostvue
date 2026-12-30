import { GhostButton, GhostSkeleton, GhostTour } from '@ghostvue/themes';
import { shallowRef, watch } from 'vue';
const page = shallowRef('Team');
const loading = shallowRef(false);
const open = shallowRef(false);
const step = shallowRef('invite');
const steps = [
    {
        value: 'invite',
        title: 'Invite your team',
        description: 'The Invite button on the Team page sends a link by email.',
        target: '#tour-invite',
        page: 'Team',
    },
    {
        value: 'plan',
        title: 'Pick a plan',
        description: 'The Change plan button on the Billing page compares the plans side by side.',
        target: '#tour-plan',
        page: 'Billing',
    },
];
// Stands in for `router.push()`. The tour waits for the target in the middle of
// the screen, and moves next to it when the page is there.
async function go(next) {
    if (next === page.value)
        return;
    page.value = next;
    loading.value = true;
    await new Promise((resolve) => setTimeout(resolve, 800));
    loading.value = false;
}
watch([open, step], () => {
    const current = steps.find(({ value }) => value === step.value);
    if (open.value && current)
        void go(current.page);
});
function start() {
    step.value = 'invite';
    open.value = true;
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(page, {});
    __VLS_withDotValue(loading, {});
    void {};
    /** @type {__VLS_StyleScopedClasses['two-pages__page']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "two-pages" },
    });
    /** @type {__VLS_StyleScopedClasses['two-pages']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.nav, __VLS_intrinsics.nav)({
        ...{ class: "two-pages__nav" },
        'aria-label': "Settings",
    });
    /** @type {__VLS_StyleScopedClasses['two-pages__nav']} */ ;
    const __VLS_0 = __VLS_tryAsConstant(['Team', 'Billing']);
    for (const [name] of __VLS_vFor(__VLS_nonNull(__VLS_0))) {
        let __VLS_1;
        /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
        GhostButton;
        // @ts-ignore
        const __VLS_2 = __VLS_asFunctionalComponent1(__VLS_1, new __VLS_1({
            // @ts-ignore
            ...{ 'onClick': {} }, key: (name), variant: (page.value === name ? 'outline' : 'ghost'), 'aria-current': (page.value === name ? 'page' : undefined),
        }));
        const __VLS_3 = __VLS_2({
            ...{ 'onClick': {} },
            key: (name),
            variant: (page.value === name ? 'outline' : 'ghost'),
            'aria-current': (page.value === name ? 'page' : undefined),
        }, ...__VLS_functionalComponentArgsRest(__VLS_2));
        let __VLS_6;
        const __VLS_7 = {
            /** @type {typeof __VLS_6.click} */
            onClick: (...[$event]) => {
                void $event;
                return (go(name));
                // @ts-ignore
                [page, page,];
            },
        };
        void __VLS_7;
        var __VLS_4;
        var __VLS_5;
        const { default: __VLS_8 } = __VLS_nonNull(__VLS_4.slots);
        (name);
        // @ts-ignore
        [];
        // @ts-ignore
        [];
    }
    __VLS_asFunctionalElement1(__VLS_intrinsics.section, __VLS_intrinsics.section)({
        ...{ class: "two-pages__page" },
        'aria-label': (page.value),
    });
    /** @type {__VLS_StyleScopedClasses['two-pages__page']} */ ;
    if (loading.value) {
        let __VLS_9;
        /** @ts-ignore @type { | typeof GhostSkeleton} */
        GhostSkeleton;
        // @ts-ignore
        const __VLS_10 = __VLS_asFunctionalComponent1(__VLS_9, new __VLS_9({
            // @ts-ignore
            ...{ class: "two-pages__loading" },
        }));
        const __VLS_11 = __VLS_10({
            ...{ class: "two-pages__loading" },
        }, ...__VLS_functionalComponentArgsRest(__VLS_10));
        /** @type {__VLS_StyleScopedClasses['two-pages__loading']} */ ;
    }
    else if (page.value === 'Team') {
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({});
        let __VLS_14;
        /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
        GhostButton;
        // @ts-ignore
        const __VLS_15 = __VLS_asFunctionalComponent1(__VLS_14, new __VLS_14({
            // @ts-ignore
            id: "tour-invite", variant: "outline",
        }));
        const __VLS_16 = __VLS_15({
            id: "tour-invite",
            variant: "outline",
        }, ...__VLS_functionalComponentArgsRest(__VLS_15));
        var __VLS_17;
        const { default: __VLS_19 } = __VLS_nonNull(__VLS_17.slots);
        // @ts-ignore
        [page, page, loading,];
    }
    else {
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({});
        let __VLS_20;
        /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
        GhostButton;
        // @ts-ignore
        const __VLS_21 = __VLS_asFunctionalComponent1(__VLS_20, new __VLS_20({
            // @ts-ignore
            id: "tour-plan", variant: "outline",
        }));
        const __VLS_22 = __VLS_21({
            id: "tour-plan",
            variant: "outline",
        }, ...__VLS_functionalComponentArgsRest(__VLS_21));
        var __VLS_23;
        const { default: __VLS_25 } = __VLS_nonNull(__VLS_23.slots);
        // @ts-ignore
        [];
    }
    let __VLS_26;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_27 = __VLS_asFunctionalComponent1(__VLS_26, new __VLS_26({
        // @ts-ignore
        ...{ 'onClick': {} },
    }));
    const __VLS_28 = __VLS_27({
        ...{ 'onClick': {} },
    }, ...__VLS_functionalComponentArgsRest(__VLS_27));
    let __VLS_31;
    const __VLS_32 = {
        /** @type {typeof __VLS_31.click} */
        onClick: (start),
    };
    void __VLS_32;
    var __VLS_29;
    var __VLS_30;
    const { default: __VLS_33 } = __VLS_nonNull(__VLS_29.slots);
    // @ts-ignore
    [];
    let __VLS_34;
    /** @ts-ignore @type { | typeof GhostTour} */
    GhostTour;
    // @ts-ignore
    const __VLS_35 = __VLS_asFunctionalComponent1(__VLS_34, new __VLS_34({
        // @ts-ignore
        modelValue: (__VLS_unwrap(step, {})), open: (__VLS_unwrap(open, {})), steps: (__VLS_unwrap(steps, {})),
    }));
    const __VLS_36 = __VLS_35({
        modelValue: (__VLS_unwrap(step, {})),
        open: (__VLS_unwrap(open, {})),
        steps: (__VLS_unwrap(steps, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_35));
    // @ts-ignore
    [step, open, steps,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
