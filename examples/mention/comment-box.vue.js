import { computed, ref } from 'vue';
import { GhostField, GhostFieldControl, GhostFieldDescription, GhostFieldLabel, GhostMention, GhostMentionContent, GhostMentionEmpty, GhostMentionInput, GhostMentionOption, } from '@ghostvue/themes';
const people = [
    { id: 'u1', handle: 'mary', name: 'Mary Hughes' },
    { id: 'u2', handle: 'mark', name: 'Mark Olsen' },
    { id: 'u3', handle: 'jamal', name: 'Jamal Reed' },
    { id: 'u4', handle: 'priya', name: 'Priya Nair' },
    { id: 'u5', handle: 'sam', name: 'Sam Ortiz', hasAccess: false },
];
const comment = ref('');
const query = ref('');
const matches = computed(() => people.filter((person) => `${person.handle} ${person.name}`
    .toLowerCase()
    .includes(query.value.toLowerCase())));
function search(event) {
    query.value = event.query;
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "comment-box" },
    });
    /** @type {__VLS_StyleScopedClasses['comment-box']} */ ;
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
    /** @ts-ignore @type { | typeof GhostFieldControl | typeof GhostFieldControl} */
    GhostFieldControl;
    // @ts-ignore
    const __VLS_13 = __VLS_asFunctionalComponent1(__VLS_12, new __VLS_12({
    // @ts-ignore
    }));
    const __VLS_14 = __VLS_13({}, ...__VLS_functionalComponentArgsRest(__VLS_13));
    var __VLS_15;
    {
        const { default: __VLS_17 } = __VLS_nonNull(__VLS_15.slots);
        const [field] = __VLS_vSlot(__VLS_nonNull(__VLS_17));
        let __VLS_18;
        /** @ts-ignore @type { | typeof GhostMention | typeof GhostMention} */
        GhostMention;
        // @ts-ignore
        const __VLS_19 = __VLS_asFunctionalComponent1(__VLS_18, new __VLS_18({
            // @ts-ignore
            ...{ 'onSearch': {} }, modelValue: (__VLS_unwrap(comment, {})),
        }));
        const __VLS_20 = __VLS_19({
            ...{ 'onSearch': {} },
            modelValue: (__VLS_unwrap(comment, {})),
        }, ...__VLS_functionalComponentArgsRest(__VLS_19));
        let __VLS_23;
        const __VLS_24 = {
            /** @type {typeof __VLS_23.search} */
            onSearch: (search),
        };
        void __VLS_24;
        var __VLS_21;
        var __VLS_22;
        const { default: __VLS_25 } = __VLS_nonNull(__VLS_21.slots);
        let __VLS_26;
        /** @ts-ignore @type { | typeof GhostMentionInput} */
        GhostMentionInput;
        // @ts-ignore
        const __VLS_27 = __VLS_asFunctionalComponent1(__VLS_26, new __VLS_26({
            // @ts-ignore
            ...(field), rows: (3),
        }));
        const __VLS_28 = __VLS_27({
            ...(field),
            rows: (3),
        }, ...__VLS_functionalComponentArgsRest(__VLS_27));
        let __VLS_31;
        /** @ts-ignore @type { | typeof GhostMentionContent | typeof GhostMentionContent} */
        GhostMentionContent;
        // @ts-ignore
        const __VLS_32 = __VLS_asFunctionalComponent1(__VLS_31, new __VLS_31({
        // @ts-ignore
        }));
        const __VLS_33 = __VLS_32({}, ...__VLS_functionalComponentArgsRest(__VLS_32));
        var __VLS_34;
        const { default: __VLS_36 } = __VLS_nonNull(__VLS_34.slots);
        const __VLS_37 = __VLS_tryAsConstant((__VLS_unwrap(matches, {})));
        for (const [person] of __VLS_vFor(__VLS_nonNull(__VLS_37))) {
            let __VLS_38;
            /** @ts-ignore @type { | typeof GhostMentionOption | typeof GhostMentionOption} */
            GhostMentionOption;
            // @ts-ignore
            const __VLS_39 = __VLS_asFunctionalComponent1(__VLS_38, new __VLS_38({
                // @ts-ignore
                key: (person.id), value: (person.id), textValue: (person.handle), disabled: (person.hasAccess === false),
            }));
            const __VLS_40 = __VLS_39({
                key: (person.id),
                value: (person.id),
                textValue: (person.handle),
                disabled: (person.hasAccess === false),
            }, ...__VLS_functionalComponentArgsRest(__VLS_39));
            var __VLS_41;
            const { default: __VLS_43 } = __VLS_nonNull(__VLS_41.slots);
            (person.name);
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                ...{ class: "handle" },
            });
            /** @type {__VLS_StyleScopedClasses['handle']} */ ;
            (person.hasAccess === false ? 'No access' : `@${person.handle}`);
            // @ts-ignore
            [comment, matches,];
            // @ts-ignore
            [];
        }
        let __VLS_44;
        /** @ts-ignore @type { | typeof GhostMentionEmpty | typeof GhostMentionEmpty} */
        GhostMentionEmpty;
        // @ts-ignore
        const __VLS_45 = __VLS_asFunctionalComponent1(__VLS_44, new __VLS_44({
        // @ts-ignore
        }));
        const __VLS_46 = __VLS_45({}, ...__VLS_functionalComponentArgsRest(__VLS_45));
        var __VLS_47;
        const { default: __VLS_49 } = __VLS_nonNull(__VLS_47.slots);
        // @ts-ignore
        [];
        // @ts-ignore
        [];
        // @ts-ignore
        [];
        // @ts-ignore
        [];
    }
    let __VLS_50;
    /** @ts-ignore @type { | typeof GhostFieldDescription | typeof GhostFieldDescription} */
    GhostFieldDescription;
    // @ts-ignore
    const __VLS_51 = __VLS_asFunctionalComponent1(__VLS_50, new __VLS_50({
    // @ts-ignore
    }));
    const __VLS_52 = __VLS_51({}, ...__VLS_functionalComponentArgsRest(__VLS_51));
    var __VLS_53;
    const { default: __VLS_55 } = __VLS_nonNull(__VLS_53.slots);
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
