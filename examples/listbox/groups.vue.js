import { ref } from 'vue';
import { GhostListbox, GhostListboxGroup, GhostListboxLabel, GhostListboxOption, } from '@ghostvue/themes';
const groups = [
    {
        label: 'Pinned',
        views: [
            { value: 'my-issues', label: 'My open issues' },
            { value: 'review', label: 'Waiting for my review' },
        ],
    },
    {
        label: 'Team',
        views: [
            { value: 'triage', label: 'Needs triage' },
            { value: 'archived', label: 'Archived board', disabled: true },
            { value: 'release', label: 'Release blockers' },
        ],
    },
];
const view = ref('review');
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "listbox-groups-example" },
    });
    /** @type {__VLS_StyleScopedClasses['listbox-groups-example']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostListbox | typeof GhostListbox} */
    GhostListbox;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        modelValue: (__VLS_unwrap(view, {})), 'aria-label': "Saved views",
    }));
    const __VLS_2 = __VLS_1({
        modelValue: (__VLS_unwrap(view, {})),
        'aria-label': "Saved views",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    const __VLS_6 = __VLS_tryAsConstant((__VLS_unwrap(groups, {})));
    for (const [group] of __VLS_vFor(__VLS_nonNull(__VLS_6))) {
        let __VLS_7;
        /** @ts-ignore @type { | typeof GhostListboxGroup | typeof GhostListboxGroup} */
        GhostListboxGroup;
        // @ts-ignore
        const __VLS_8 = __VLS_asFunctionalComponent1(__VLS_7, new __VLS_7({
            // @ts-ignore
            key: (group.label),
        }));
        const __VLS_9 = __VLS_8({
            key: (group.label),
        }, ...__VLS_functionalComponentArgsRest(__VLS_8));
        var __VLS_10;
        const { default: __VLS_12 } = __VLS_nonNull(__VLS_10.slots);
        let __VLS_13;
        /** @ts-ignore @type { | typeof GhostListboxLabel | typeof GhostListboxLabel} */
        GhostListboxLabel;
        // @ts-ignore
        const __VLS_14 = __VLS_asFunctionalComponent1(__VLS_13, new __VLS_13({
        // @ts-ignore
        }));
        const __VLS_15 = __VLS_14({}, ...__VLS_functionalComponentArgsRest(__VLS_14));
        var __VLS_16;
        const { default: __VLS_18 } = __VLS_nonNull(__VLS_16.slots);
        (group.label);
        // @ts-ignore
        [view, groups,];
        const __VLS_19 = __VLS_tryAsConstant((group.views));
        for (const [item] of __VLS_vFor(__VLS_nonNull(__VLS_19))) {
            let __VLS_20;
            /** @ts-ignore @type { | typeof GhostListboxOption | typeof GhostListboxOption} */
            GhostListboxOption;
            // @ts-ignore
            const __VLS_21 = __VLS_asFunctionalComponent1(__VLS_20, new __VLS_20({
                // @ts-ignore
                key: (item.value), value: (item.value), disabled: (item.disabled ?? false),
            }));
            const __VLS_22 = __VLS_21({
                key: (item.value),
                value: (item.value),
                disabled: (item.disabled ?? false),
            }, ...__VLS_functionalComponentArgsRest(__VLS_21));
            var __VLS_23;
            const { default: __VLS_25 } = __VLS_nonNull(__VLS_23.slots);
            (item.label);
            // @ts-ignore
            [];
            // @ts-ignore
            [];
        }
        // @ts-ignore
        [];
        // @ts-ignore
        [];
    }
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
