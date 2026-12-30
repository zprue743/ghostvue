import { ref } from 'vue';
import { GhostStepper } from '@ghostvue/themes';
const steps = [
    {
        value: 'profile',
        label: 'Complete your profile',
        description: 'Add a photo and a display name.',
        completed: true,
    },
    {
        value: 'calendar',
        label: 'Connect a calendar',
        description: 'Sync availability from Google or Outlook.',
    },
    {
        value: 'hours',
        label: 'Set working hours',
        description: 'Teammates only book you inside these hours.',
    },
    {
        value: 'billing',
        label: 'Add billing details',
        description: 'Only workspace owners can change billing.',
        disabled: true,
    },
];
const current = ref('calendar');
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "onboarding" },
    });
    /** @type {__VLS_StyleScopedClasses['onboarding']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostStepper} */
    GhostStepper;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        modelValue: (__VLS_unwrap(current, {})), steps: (__VLS_unwrap(steps, {})), navigation: "free", orientation: "vertical", 'aria-label': "Onboarding checklist",
    }));
    const __VLS_2 = __VLS_1({
        modelValue: (__VLS_unwrap(current, {})),
        steps: (__VLS_unwrap(steps, {})),
        navigation: "free",
        orientation: "vertical",
        'aria-label': "Onboarding checklist",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        ...{ class: "onboarding__status" },
    });
    /** @type {__VLS_StyleScopedClasses['onboarding__status']} */ ;
    (__VLS_unwrap(current, {}));
    // @ts-ignore
    [current, current, steps,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
