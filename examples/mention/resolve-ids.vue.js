import { computed, ref } from 'vue';
import { GhostButton, GhostMention, GhostMentionContent, GhostMentionInput, GhostMentionOption, } from '@ghostvue/themes';
const people = [
    { id: 'u1', handle: 'mary' },
    { id: 'u2', handle: 'mark' },
    { id: 'u3', handle: 'jamal' },
];
const review = ref('');
const query = ref('');
const chosen = ref([]);
const result = ref('');
const matches = computed(() => people.filter(({ handle }) => handle.startsWith(query.value.toLowerCase())));
function search(event) {
    query.value = event.query;
}
function remember(selection) {
    chosen.value = [...chosen.value, selection];
}
function submit() {
    // A mention may have been deleted since, so the final text decides.
    const words = new Set(review.value.match(/@[\w-]+/g) ?? []);
    const ids = new Set(chosen.value
        .filter(({ text }) => words.has(text))
        .map(({ value }) => value));
    result.value = ids.size === 0 ? 'No one is named.' : [...ids].join(', ');
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    __VLS_asFunctionalElement1(__VLS_intrinsics.form, __VLS_intrinsics.form)({
        ...{ onSubmit: (submit) },
        ...{ class: "review" },
    });
    /** @type {__VLS_StyleScopedClasses['review']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostMention | typeof GhostMention} */
    GhostMention;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ...{ 'onSearch': {} }, ...{ 'onSelect': {} }, modelValue: (__VLS_unwrap(review, {})),
    }));
    const __VLS_2 = __VLS_1({
        ...{ 'onSearch': {} },
        ...{ 'onSelect': {} },
        modelValue: (__VLS_unwrap(review, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    let __VLS_5;
    const __VLS_6 = {
        /** @type {typeof __VLS_5.search} */
        onSearch: (search),
    };
    void __VLS_6;
    const __VLS_7 = {
        /** @type {typeof __VLS_5.select} */
        onSelect: (remember),
    };
    void __VLS_7;
    var __VLS_3;
    var __VLS_4;
    const { default: __VLS_8 } = __VLS_nonNull(__VLS_3.slots);
    let __VLS_9;
    /** @ts-ignore @type { | typeof GhostMentionInput} */
    GhostMentionInput;
    // @ts-ignore
    const __VLS_10 = __VLS_asFunctionalComponent1(__VLS_9, new __VLS_9({
        // @ts-ignore
        'aria-label': "Review request", placeholder: "Who should review this?", rows: (2),
    }));
    const __VLS_11 = __VLS_10({
        'aria-label': "Review request",
        placeholder: "Who should review this?",
        rows: (2),
    }, ...__VLS_functionalComponentArgsRest(__VLS_10));
    let __VLS_14;
    /** @ts-ignore @type { | typeof GhostMentionContent | typeof GhostMentionContent} */
    GhostMentionContent;
    // @ts-ignore
    const __VLS_15 = __VLS_asFunctionalComponent1(__VLS_14, new __VLS_14({
    // @ts-ignore
    }));
    const __VLS_16 = __VLS_15({}, ...__VLS_functionalComponentArgsRest(__VLS_15));
    var __VLS_17;
    const { default: __VLS_19 } = __VLS_nonNull(__VLS_17.slots);
    const __VLS_20 = __VLS_tryAsConstant((__VLS_unwrap(matches, {})));
    for (const [person] of __VLS_vFor(__VLS_nonNull(__VLS_20))) {
        let __VLS_21;
        /** @ts-ignore @type { | typeof GhostMentionOption} */
        GhostMentionOption;
        // @ts-ignore
        const __VLS_22 = __VLS_asFunctionalComponent1(__VLS_21, new __VLS_21({
            // @ts-ignore
            key: (person.id), value: (person.id), textValue: (person.handle),
        }));
        const __VLS_23 = __VLS_22({
            key: (person.id),
            value: (person.id),
            textValue: (person.handle),
        }, ...__VLS_functionalComponentArgsRest(__VLS_22));
        // @ts-ignore
        [review, matches,];
    }
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "actions" },
    });
    /** @type {__VLS_StyleScopedClasses['actions']} */ ;
    let __VLS_26;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_27 = __VLS_asFunctionalComponent1(__VLS_26, new __VLS_26({
        // @ts-ignore
        type: "submit",
    }));
    const __VLS_28 = __VLS_27({
        type: "submit",
    }, ...__VLS_functionalComponentArgsRest(__VLS_27));
    var __VLS_29;
    const { default: __VLS_31 } = __VLS_nonNull(__VLS_29.slots);
    // @ts-ignore
    [];
    __VLS_asFunctionalElement1(__VLS_intrinsics.output, __VLS_intrinsics.output)({});
    (__VLS_unwrap(result, {}));
    // @ts-ignore
    [result,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
