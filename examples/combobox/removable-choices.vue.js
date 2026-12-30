import { computed, ref } from 'vue';
import { GhostCombobox, GhostComboboxContent, GhostComboboxEmpty, GhostComboboxInput, GhostComboboxOption, GhostField, GhostFieldControl, GhostFieldDescription, GhostFieldLabel, GhostTag, GhostTagGroup, } from '@ghostvue/themes';
const people = [
    { id: 'maya-chen', name: 'Maya Chen' },
    { id: 'marcus-reed', name: 'Marcus Reed' },
    { id: 'priya-natarajan', name: 'Priya Natarajan' },
    { id: 'jonas-weber', name: 'Jonas Weber' },
    { id: 'amara-okafor', name: 'Amara Okafor' },
];
const byId = new Map(people.map((person) => [person.id, person]));
const reviewerIds = ref(['maya-chen', 'jonas-weber']);
const query = ref('');
const matches = computed(() => people.filter(({ name }) => name.toLowerCase().includes(query.value.trim().toLowerCase())));
const reviewers = computed(() => reviewerIds.value.flatMap((id) => byId.get(id) ?? []));
function remove(id) {
    reviewerIds.value = reviewerIds.value.filter((other) => other !== id);
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(reviewers, {});
    void {};
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "reviewers-field" },
    });
    /** @type {__VLS_StyleScopedClasses['reviewers-field']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostField | typeof GhostField} */
    GhostField;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
    // @ts-ignore
    }));
    const __VLS_2 = __VLS_1({}, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    let __VLS_6;
    /** @ts-ignore @type { | typeof GhostFieldLabel | typeof GhostFieldLabel} */
    GhostFieldLabel;
    // @ts-ignore
    const __VLS_7 = __VLS_asFunctionalComponent1(__VLS_6, new __VLS_6({
    // @ts-ignore
    }));
    const __VLS_8 = __VLS_7({}, ...__VLS_functionalComponentArgsRest(__VLS_7));
    var __VLS_9;
    const { default: __VLS_11 } = __VLS_nonNull(__VLS_9.slots);
    let __VLS_12;
    /** @ts-ignore @type { | typeof GhostFieldDescription | typeof GhostFieldDescription} */
    GhostFieldDescription;
    // @ts-ignore
    const __VLS_13 = __VLS_asFunctionalComponent1(__VLS_12, new __VLS_12({
    // @ts-ignore
    }));
    const __VLS_14 = __VLS_13({}, ...__VLS_functionalComponentArgsRest(__VLS_13));
    var __VLS_15;
    const { default: __VLS_17 } = __VLS_nonNull(__VLS_15.slots);
    let __VLS_18;
    /** @ts-ignore @type { | typeof GhostFieldControl | typeof GhostFieldControl} */
    GhostFieldControl;
    // @ts-ignore
    const __VLS_19 = __VLS_asFunctionalComponent1(__VLS_18, new __VLS_18({
    // @ts-ignore
    }));
    const __VLS_20 = __VLS_19({}, ...__VLS_functionalComponentArgsRest(__VLS_19));
    var __VLS_21;
    {
        const { default: __VLS_23 } = __VLS_nonNull(__VLS_21.slots);
        const [field] = __VLS_vSlot(__VLS_nonNull(__VLS_23));
        let __VLS_24;
        /** @ts-ignore @type { | typeof GhostCombobox | typeof GhostCombobox} */
        GhostCombobox;
        // @ts-ignore
        const __VLS_25 = __VLS_asFunctionalComponent1(__VLS_24, new __VLS_24({
            // @ts-ignore
            modelValue: (__VLS_unwrap(reviewerIds, {})), search: (__VLS_unwrap(query, {})), multiple: true,
        }));
        const __VLS_26 = __VLS_25({
            modelValue: (__VLS_unwrap(reviewerIds, {})),
            search: (__VLS_unwrap(query, {})),
            multiple: true,
        }, ...__VLS_functionalComponentArgsRest(__VLS_25));
        var __VLS_27;
        const { default: __VLS_29 } = __VLS_nonNull(__VLS_27.slots);
        let __VLS_30;
        /** @ts-ignore @type { | typeof GhostComboboxInput} */
        GhostComboboxInput;
        // @ts-ignore
        const __VLS_31 = __VLS_asFunctionalComponent1(__VLS_30, new __VLS_30({
            // @ts-ignore
            ...(field), placeholder: "Search people", spellcheck: "false",
        }));
        const __VLS_32 = __VLS_31({
            ...(field),
            placeholder: "Search people",
            spellcheck: "false",
        }, ...__VLS_functionalComponentArgsRest(__VLS_31));
        let __VLS_35;
        /** @ts-ignore @type { | typeof GhostComboboxContent | typeof GhostComboboxContent} */
        GhostComboboxContent;
        // @ts-ignore
        const __VLS_36 = __VLS_asFunctionalComponent1(__VLS_35, new __VLS_35({
            // @ts-ignore
            offset: (6),
        }));
        const __VLS_37 = __VLS_36({
            offset: (6),
        }, ...__VLS_functionalComponentArgsRest(__VLS_36));
        var __VLS_38;
        const { default: __VLS_40 } = __VLS_nonNull(__VLS_38.slots);
        const __VLS_41 = __VLS_tryAsConstant((__VLS_unwrap(matches, {})));
        for (const [person] of __VLS_vFor(__VLS_nonNull(__VLS_41))) {
            let __VLS_42;
            /** @ts-ignore @type { | typeof GhostComboboxOption | typeof GhostComboboxOption} */
            GhostComboboxOption;
            // @ts-ignore
            const __VLS_43 = __VLS_asFunctionalComponent1(__VLS_42, new __VLS_42({
                // @ts-ignore
                key: (person.id), value: (person.id), textValue: (person.name),
            }));
            const __VLS_44 = __VLS_43({
                key: (person.id),
                value: (person.id),
                textValue: (person.name),
            }, ...__VLS_functionalComponentArgsRest(__VLS_43));
            var __VLS_45;
            const { default: __VLS_47 } = __VLS_nonNull(__VLS_45.slots);
            (person.name);
            // @ts-ignore
            [reviewerIds, query, matches,];
            // @ts-ignore
            [];
        }
        let __VLS_48;
        /** @ts-ignore @type { | typeof GhostComboboxEmpty | typeof GhostComboboxEmpty} */
        GhostComboboxEmpty;
        // @ts-ignore
        const __VLS_49 = __VLS_asFunctionalComponent1(__VLS_48, new __VLS_48({
        // @ts-ignore
        }));
        const __VLS_50 = __VLS_49({}, ...__VLS_functionalComponentArgsRest(__VLS_49));
        var __VLS_51;
        const { default: __VLS_53 } = __VLS_nonNull(__VLS_51.slots);
        // @ts-ignore
        [];
        // @ts-ignore
        [];
        // @ts-ignore
        [];
        // @ts-ignore
        [];
    }
    // @ts-ignore
    [];
    let __VLS_54;
    /** @ts-ignore @type { | typeof GhostTagGroup | typeof GhostTagGroup} */
    GhostTagGroup;
    // @ts-ignore
    const __VLS_55 = __VLS_asFunctionalComponent1(__VLS_54, new __VLS_54({
        // @ts-ignore
        'aria-label': "Selected reviewers",
    }));
    const __VLS_56 = __VLS_55({
        'aria-label': "Selected reviewers",
    }, ...__VLS_functionalComponentArgsRest(__VLS_55));
    var __VLS_57;
    const { default: __VLS_59 } = __VLS_nonNull(__VLS_57.slots);
    const __VLS_60 = __VLS_tryAsConstant((reviewers.value));
    for (const [person] of __VLS_vFor(__VLS_nonNull(__VLS_60))) {
        let __VLS_61;
        /** @ts-ignore @type { | typeof GhostTag | typeof GhostTag} */
        GhostTag;
        // @ts-ignore
        const __VLS_62 = __VLS_asFunctionalComponent1(__VLS_61, new __VLS_61({
            // @ts-ignore
            ...{ 'onRemove': {} }, key: (person.id), removable: true,
        }));
        const __VLS_63 = __VLS_62({
            ...{ 'onRemove': {} },
            key: (person.id),
            removable: true,
        }, ...__VLS_functionalComponentArgsRest(__VLS_62));
        let __VLS_66;
        const __VLS_67 = {
            /** @type {typeof __VLS_66.remove} */
            onRemove: (...[$event]) => {
                void $event;
                return (remove(person.id));
                // @ts-ignore
                [reviewers,];
            },
        };
        void __VLS_67;
        var __VLS_64;
        var __VLS_65;
        const { default: __VLS_68 } = __VLS_nonNull(__VLS_64.slots);
        (person.name);
        // @ts-ignore
        [];
        // @ts-ignore
        [];
    }
    // @ts-ignore
    [];
    if (reviewers.value.length === 0) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            ...{ class: "reviewers-field__empty" },
        });
        /** @type {__VLS_StyleScopedClasses['reviewers-field__empty']} */ ;
    }
    // @ts-ignore
    [reviewers,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
