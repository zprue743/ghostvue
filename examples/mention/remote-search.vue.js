import { ref } from 'vue';
import { GhostMention, GhostMentionContent, GhostMentionEmpty, GhostMentionInput, GhostMentionOption, useGhostComboboxAsyncSearch, } from '@ghostvue/themes';
const directory = [
    { id: 'u1', handle: 'mary' },
    { id: 'u2', handle: 'mark' },
    { id: 'u3', handle: 'marta' },
    { id: 'u4', handle: 'jamal' },
];
const note = ref('');
const people = ref([]);
const loading = ref(false);
const latest = useGhostComboboxAsyncSearch();
// Stands in for a request. Short queries match more people and take longer, so
// answers can arrive in the wrong order.
async function findPeople(query) {
    await new Promise((resolve) => {
        setTimeout(resolve, query.length < 2 ? 900 : 400);
    });
    return directory.filter((person) => person.handle.startsWith(query));
}
async function search({ query, requestId }) {
    latest.begin(requestId);
    loading.value = true;
    const found = await findPeople(query.toLowerCase());
    if (!latest.isLatest(requestId))
        return;
    people.value = found;
    loading.value = false;
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(loading, {});
    void {};
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "note" },
    });
    /** @type {__VLS_StyleScopedClasses['note']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostMention | typeof GhostMention} */
    GhostMention;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ...{ 'onSearch': {} }, modelValue: (__VLS_unwrap(note, {})), loading: (loading.value),
    }));
    const __VLS_2 = __VLS_1({
        ...{ 'onSearch': {} },
        modelValue: (__VLS_unwrap(note, {})),
        loading: (loading.value),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    let __VLS_5;
    const __VLS_6 = {
        /** @type {typeof __VLS_5.search} */
        onSearch: (search),
    };
    void __VLS_6;
    var __VLS_3;
    var __VLS_4;
    const { default: __VLS_7 } = __VLS_nonNull(__VLS_3.slots);
    let __VLS_8;
    /** @ts-ignore @type { | typeof GhostMentionInput} */
    GhostMentionInput;
    // @ts-ignore
    const __VLS_9 = __VLS_asFunctionalComponent1(__VLS_8, new __VLS_8({
        // @ts-ignore
        'aria-label': "Note", placeholder: "Type @m to search", rows: (3),
    }));
    const __VLS_10 = __VLS_9({
        'aria-label': "Note",
        placeholder: "Type @m to search",
        rows: (3),
    }, ...__VLS_functionalComponentArgsRest(__VLS_9));
    let __VLS_13;
    /** @ts-ignore @type { | typeof GhostMentionContent | typeof GhostMentionContent} */
    GhostMentionContent;
    // @ts-ignore
    const __VLS_14 = __VLS_asFunctionalComponent1(__VLS_13, new __VLS_13({
    // @ts-ignore
    }));
    const __VLS_15 = __VLS_14({}, ...__VLS_functionalComponentArgsRest(__VLS_14));
    var __VLS_16;
    const { default: __VLS_18 } = __VLS_nonNull(__VLS_16.slots);
    if (loading.value) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            ...{ class: "loading" },
        });
        /** @type {__VLS_StyleScopedClasses['loading']} */ ;
    }
    const __VLS_19 = __VLS_tryAsConstant((__VLS_unwrap(people, {})));
    for (const [person] of __VLS_vFor(__VLS_nonNull(__VLS_19))) {
        let __VLS_20;
        /** @ts-ignore @type { | typeof GhostMentionOption} */
        GhostMentionOption;
        // @ts-ignore
        const __VLS_21 = __VLS_asFunctionalComponent1(__VLS_20, new __VLS_20({
            // @ts-ignore
            key: (person.id), value: (person.id), textValue: (person.handle),
        }));
        const __VLS_22 = __VLS_21({
            key: (person.id),
            value: (person.id),
            textValue: (person.handle),
        }, ...__VLS_functionalComponentArgsRest(__VLS_21));
        // @ts-ignore
        [note, loading, loading, people,];
    }
    let __VLS_25;
    /** @ts-ignore @type { | typeof GhostMentionEmpty | typeof GhostMentionEmpty} */
    GhostMentionEmpty;
    // @ts-ignore
    const __VLS_26 = __VLS_asFunctionalComponent1(__VLS_25, new __VLS_25({
    // @ts-ignore
    }));
    const __VLS_27 = __VLS_26({}, ...__VLS_functionalComponentArgsRest(__VLS_26));
    var __VLS_28;
    const { default: __VLS_30 } = __VLS_nonNull(__VLS_28.slots);
    // @ts-ignore
    [];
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
