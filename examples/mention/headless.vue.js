import { computed, ref } from 'vue';
import { GhostInput, GhostMention, GhostMentionContent, GhostMentionInput, GhostMentionOption, } from '@ghostvue/vue';
const topics = ['design', 'docs', 'release', 'research'];
const title = ref('');
const query = ref('');
const matches = computed(() => topics.filter((topic) => topic.startsWith(query.value.toLowerCase())));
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
    /** @type {__VLS_StyleScopedClasses['field']} */ ;
    /** @type {__VLS_StyleScopedClasses['option']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostMention | typeof GhostMention} */
    GhostMention;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ...{ 'onSearch': {} }, modelValue: (__VLS_unwrap(title, {})), triggers: ([{ char: '#' }]),
    }));
    const __VLS_2 = __VLS_1({
        ...{ 'onSearch': {} },
        modelValue: (__VLS_unwrap(title, {})),
        triggers: ([{ char: '#' }]),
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
        as: (__VLS_unwrap(GhostInput, {})), 'aria-label': "Task title", ...{ class: "field" }, placeholder: "Type # to add a topic",
    }));
    const __VLS_10 = __VLS_9({
        as: (__VLS_unwrap(GhostInput, {})),
        'aria-label': "Task title",
        ...{ class: "field" },
        placeholder: "Type # to add a topic",
    }, ...__VLS_functionalComponentArgsRest(__VLS_9));
    /** @type {__VLS_StyleScopedClasses['field']} */ ;
    let __VLS_13;
    /** @ts-ignore @type { | typeof GhostMentionContent | typeof GhostMentionContent} */
    GhostMentionContent;
    // @ts-ignore
    const __VLS_14 = __VLS_asFunctionalComponent1(__VLS_13, new __VLS_13({
        // @ts-ignore
        ...{ class: "list" },
    }));
    const __VLS_15 = __VLS_14({
        ...{ class: "list" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_14));
    /** @type {__VLS_StyleScopedClasses['list']} */ ;
    var __VLS_16;
    const { default: __VLS_18 } = __VLS_nonNull(__VLS_16.slots);
    const __VLS_19 = __VLS_tryAsConstant((__VLS_unwrap(matches, {})));
    for (const [topic] of __VLS_vFor(__VLS_nonNull(__VLS_19))) {
        let __VLS_20;
        /** @ts-ignore @type { | typeof GhostMentionOption} */
        GhostMentionOption;
        // @ts-ignore
        const __VLS_21 = __VLS_asFunctionalComponent1(__VLS_20, new __VLS_20({
            // @ts-ignore
            key: (topic), ...{ class: "option" }, value: (topic), textValue: (topic),
        }));
        const __VLS_22 = __VLS_21({
            key: (topic),
            ...{ class: "option" },
            value: (topic),
            textValue: (topic),
        }, ...__VLS_functionalComponentArgsRest(__VLS_21));
        /** @type {__VLS_StyleScopedClasses['option']} */ ;
        // @ts-ignore
        [title, GhostInput, matches,];
    }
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
