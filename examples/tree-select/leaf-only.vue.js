import { ref } from 'vue';
import { GhostTreeSelect, GhostTreeSelectContent, GhostTreeSelectTrigger, GhostTreeSelectValue, } from '@ghostvue/themes';
const units = [
    {
        value: 'product',
        label: 'Product',
        children: [
            {
                value: 'engineering',
                label: 'Engineering',
                children: [
                    { value: 'platform', label: 'Platform team' },
                    { value: 'web', label: 'Web team' },
                ],
            },
            { value: 'design', label: 'Design team' },
        ],
    },
    {
        value: 'operations',
        label: 'Operations',
        children: [
            { value: 'support', label: 'Support team' },
            { value: 'facilities', label: 'Facilities team' },
        ],
    },
];
const team = ref();
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "assign" },
    });
    /** @type {__VLS_StyleScopedClasses['assign']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
        id: "team-label",
    });
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostTreeSelect | typeof GhostTreeSelect} */
    GhostTreeSelect;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        modelValue: (__VLS_unwrap(team, {})), items: (__VLS_unwrap(units, {})), leafOnly: true, placeholder: "Choose a team", searchable: (false),
    }));
    const __VLS_2 = __VLS_1({
        modelValue: (__VLS_unwrap(team, {})),
        items: (__VLS_unwrap(units, {})),
        leafOnly: true,
        placeholder: "Choose a team",
        searchable: (false),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    let __VLS_6;
    /** @ts-ignore @type { | typeof GhostTreeSelectTrigger | typeof GhostTreeSelectTrigger} */
    GhostTreeSelectTrigger;
    // @ts-ignore
    const __VLS_7 = __VLS_asFunctionalComponent1(__VLS_6, new __VLS_6({
        // @ts-ignore
        'aria-labelledby': "team-label", block: true,
    }));
    const __VLS_8 = __VLS_7({
        'aria-labelledby': "team-label",
        block: true,
    }, ...__VLS_functionalComponentArgsRest(__VLS_7));
    var __VLS_9;
    const { default: __VLS_11 } = __VLS_nonNull(__VLS_9.slots);
    let __VLS_12;
    /** @ts-ignore @type { | typeof GhostTreeSelectValue} */
    GhostTreeSelectValue;
    // @ts-ignore
    const __VLS_13 = __VLS_asFunctionalComponent1(__VLS_12, new __VLS_12({
    // @ts-ignore
    }));
    const __VLS_14 = __VLS_13({}, ...__VLS_functionalComponentArgsRest(__VLS_13));
    // @ts-ignore
    [team, units,];
    let __VLS_17;
    /** @ts-ignore @type { | typeof GhostTreeSelectContent} */
    GhostTreeSelectContent;
    // @ts-ignore
    const __VLS_18 = __VLS_asFunctionalComponent1(__VLS_17, new __VLS_17({
    // @ts-ignore
    }));
    const __VLS_19 = __VLS_18({}, ...__VLS_functionalComponentArgsRest(__VLS_18));
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
