import { ref } from 'vue';
import { GhostTransfer } from '@ghostvue/themes';
const people = [
    { value: 'u1', label: 'Amara Okafor', role: 'Design' },
    { value: 'u2', label: 'Ben Carter', role: 'Engineering' },
    { value: 'u3', label: 'Chloe Martin', role: 'Engineering' },
    { value: 'u4', label: 'Daniel Reyes', role: 'Support' },
    { value: 'u5', label: 'Emma Novak', role: 'Design' },
    { value: 'u6', label: 'Farah Aziz', role: 'Engineering' },
    { value: 'u7', label: 'George Lin', role: 'Sales' },
];
const team = ref(['u5']);
const matches = (person, query) => `${person.label} ${person.role}`.toLowerCase().includes(query.toLowerCase());
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostTransfer | typeof GhostTransfer} */
    GhostTransfer;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        modelValue: (__VLS_unwrap(team, {})), items: (__VLS_unwrap(people, {})), sourceLabel: "Everyone", targetLabel: "Launch team", 'aria-label': "Launch team members", filterable: true, filter: (__VLS_unwrap(matches, {})),
    }));
    const __VLS_2 = __VLS_1({
        modelValue: (__VLS_unwrap(team, {})),
        items: (__VLS_unwrap(people, {})),
        sourceLabel: "Everyone",
        targetLabel: "Launch team",
        'aria-label': "Launch team members",
        filterable: true,
        filter: (__VLS_unwrap(matches, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    {
        const { item: __VLS_6 } = __VLS_nonNull(__VLS_3.slots);
        const [{ item }] = __VLS_vSlot(__VLS_nonNull(__VLS_6));
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "person" },
        });
        /** @type {__VLS_StyleScopedClasses['person']} */ ;
        (item.label);
        __VLS_asFunctionalElement1(__VLS_intrinsics.small, __VLS_intrinsics.small)({});
        (item.role);
        // @ts-ignore
        [team, people, matches,];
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
