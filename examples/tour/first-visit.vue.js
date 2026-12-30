import { GhostButton, GhostInput, GhostTour } from '@ghostvue/themes';
import { onMounted, shallowRef } from 'vue';
const STORAGE_KEY = 'harbor-tour-seen';
const open = shallowRef(false);
const step = shallowRef('welcome');
const seen = shallowRef(false);
const steps = [
    {
        value: 'welcome',
        title: 'Welcome to Harbor',
        description: 'A short look at where things are. It takes half a minute.',
    },
    {
        value: 'search',
        title: 'Search',
        description: 'The search field above the list finds projects by name, and by the people in them.',
        target: '#harbor-search',
    },
    {
        value: 'create',
        title: 'New project',
        description: 'The New project button next to it starts one from a template, or empty.',
        target: '#harbor-create',
    },
];
// The browser is enough for a demo. An app that knows its users stores this with
// their account. To greet new users, set `open` here when nothing is stored.
onMounted(() => {
    seen.value = localStorage.getItem(STORAGE_KEY) !== null;
});
function markSeen() {
    seen.value = true;
    localStorage.setItem(STORAGE_KEY, 'yes');
}
function start() {
    step.value = 'welcome';
    open.value = true;
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(seen, {});
    void {};
    /** @type {__VLS_StyleScopedClasses['harbor__list']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.section, __VLS_intrinsics.section)({
        ...{ class: "harbor" },
        'aria-labelledby': "harbor-title",
    });
    /** @type {__VLS_StyleScopedClasses['harbor']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.header, __VLS_intrinsics.header)({
        ...{ class: "harbor__header" },
    });
    /** @type {__VLS_StyleScopedClasses['harbor__header']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        id: "harbor-title",
        ...{ class: "harbor__title" },
    });
    /** @type {__VLS_StyleScopedClasses['harbor__title']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ...{ 'onClick': {} }, variant: "ghost",
    }));
    const __VLS_2 = __VLS_1({
        ...{ 'onClick': {} },
        variant: "ghost",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    let __VLS_5;
    const __VLS_6 = {
        /** @type {typeof __VLS_5.click} */
        onClick: (start),
    };
    void __VLS_6;
    var __VLS_3;
    var __VLS_4;
    const { default: __VLS_7 } = __VLS_nonNull(__VLS_3.slots);
    (seen.value ? 'Take the tour again' : 'Take the tour');
    // @ts-ignore
    [seen,];
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "harbor__tools" },
    });
    /** @type {__VLS_StyleScopedClasses['harbor__tools']} */ ;
    let __VLS_8;
    /** @ts-ignore @type { | typeof GhostInput} */
    GhostInput;
    // @ts-ignore
    const __VLS_9 = __VLS_asFunctionalComponent1(__VLS_8, new __VLS_8({
        // @ts-ignore
        id: "harbor-search", 'aria-label': "Search projects", placeholder: "Search projects", type: "search",
    }));
    const __VLS_10 = __VLS_9({
        id: "harbor-search",
        'aria-label': "Search projects",
        placeholder: "Search projects",
        type: "search",
    }, ...__VLS_functionalComponentArgsRest(__VLS_9));
    let __VLS_13;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_14 = __VLS_asFunctionalComponent1(__VLS_13, new __VLS_13({
        // @ts-ignore
        id: "harbor-create",
    }));
    const __VLS_15 = __VLS_14({
        id: "harbor-create",
    }, ...__VLS_functionalComponentArgsRest(__VLS_14));
    var __VLS_16;
    const { default: __VLS_18 } = __VLS_nonNull(__VLS_16.slots);
    // @ts-ignore
    [];
    __VLS_asFunctionalElement1(__VLS_intrinsics.ul, __VLS_intrinsics.ul)({
        ...{ class: "harbor__list" },
    });
    /** @type {__VLS_StyleScopedClasses['harbor__list']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.li, __VLS_intrinsics.li)({});
    __VLS_asFunctionalElement1(__VLS_intrinsics.li, __VLS_intrinsics.li)({});
    __VLS_asFunctionalElement1(__VLS_intrinsics.li, __VLS_intrinsics.li)({});
    let __VLS_19;
    /** @ts-ignore @type { | typeof GhostTour} */
    GhostTour;
    // @ts-ignore
    const __VLS_20 = __VLS_asFunctionalComponent1(__VLS_19, new __VLS_19({
        // @ts-ignore
        ...{ 'onFinish': {} }, ...{ 'onDismiss': {} }, modelValue: (__VLS_unwrap(step, {})), open: (__VLS_unwrap(open, {})), steps: (__VLS_unwrap(steps, {})),
    }));
    const __VLS_21 = __VLS_20({
        ...{ 'onFinish': {} },
        ...{ 'onDismiss': {} },
        modelValue: (__VLS_unwrap(step, {})),
        open: (__VLS_unwrap(open, {})),
        steps: (__VLS_unwrap(steps, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_20));
    let __VLS_24;
    const __VLS_25 = {
        /** @type {typeof __VLS_24.finish} */
        onFinish: (markSeen),
    };
    void __VLS_25;
    const __VLS_26 = {
        /** @type {typeof __VLS_24.dismiss} */
        onDismiss: (markSeen),
    };
    void __VLS_26;
    var __VLS_22;
    var __VLS_23;
    // @ts-ignore
    [step, open, steps,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
