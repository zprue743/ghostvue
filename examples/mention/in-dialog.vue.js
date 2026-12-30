import { computed, ref } from 'vue';
import { GhostButton, GhostDialog, GhostDialogClose, GhostDialogContent, GhostDialogOverlay, GhostDialogTitle, GhostDialogTrigger, GhostMention, GhostMentionContent, GhostMentionInput, GhostMentionOption, } from '@ghostvue/themes';
const people = ['mary', 'mark', 'jamal'];
const note = ref('');
const query = ref('');
const matches = computed(() => people.filter((handle) => handle.startsWith(query.value.toLowerCase())));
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
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostDialog | typeof GhostDialog} */
    GhostDialog;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
    // @ts-ignore
    }));
    const __VLS_2 = __VLS_1({}, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    let __VLS_6;
    /** @ts-ignore @type { | typeof GhostDialogTrigger | typeof GhostDialogTrigger} */
    GhostDialogTrigger;
    // @ts-ignore
    const __VLS_7 = __VLS_asFunctionalComponent1(__VLS_6, new __VLS_6({
        // @ts-ignore
        as: (__VLS_unwrap(GhostButton, {})),
    }));
    const __VLS_8 = __VLS_7({
        as: (__VLS_unwrap(GhostButton, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_7));
    var __VLS_9;
    const { default: __VLS_11 } = __VLS_nonNull(__VLS_9.slots);
    // @ts-ignore
    [GhostButton,];
    let __VLS_12;
    /** @ts-ignore @type { | typeof GhostDialogOverlay} */
    GhostDialogOverlay;
    // @ts-ignore
    const __VLS_13 = __VLS_asFunctionalComponent1(__VLS_12, new __VLS_12({
    // @ts-ignore
    }));
    const __VLS_14 = __VLS_13({}, ...__VLS_functionalComponentArgsRest(__VLS_13));
    let __VLS_17;
    /** @ts-ignore @type { | typeof GhostDialogContent | typeof GhostDialogContent} */
    GhostDialogContent;
    // @ts-ignore
    const __VLS_18 = __VLS_asFunctionalComponent1(__VLS_17, new __VLS_17({
        // @ts-ignore
        ...{ class: "note" },
    }));
    const __VLS_19 = __VLS_18({
        ...{ class: "note" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_18));
    /** @type {__VLS_StyleScopedClasses['note']} */ ;
    var __VLS_20;
    const { default: __VLS_22 } = __VLS_nonNull(__VLS_20.slots);
    let __VLS_23;
    /** @ts-ignore @type { | typeof GhostDialogTitle | typeof GhostDialogTitle} */
    GhostDialogTitle;
    // @ts-ignore
    const __VLS_24 = __VLS_asFunctionalComponent1(__VLS_23, new __VLS_23({
    // @ts-ignore
    }));
    const __VLS_25 = __VLS_24({}, ...__VLS_functionalComponentArgsRest(__VLS_24));
    var __VLS_26;
    const { default: __VLS_28 } = __VLS_nonNull(__VLS_26.slots);
    // @ts-ignore
    [];
    let __VLS_29;
    /** @ts-ignore @type { | typeof GhostMention | typeof GhostMention} */
    GhostMention;
    // @ts-ignore
    const __VLS_30 = __VLS_asFunctionalComponent1(__VLS_29, new __VLS_29({
        // @ts-ignore
        ...{ 'onSearch': {} }, modelValue: (__VLS_unwrap(note, {})),
    }));
    const __VLS_31 = __VLS_30({
        ...{ 'onSearch': {} },
        modelValue: (__VLS_unwrap(note, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_30));
    let __VLS_34;
    const __VLS_35 = {
        /** @type {typeof __VLS_34.search} */
        onSearch: (search),
    };
    void __VLS_35;
    var __VLS_32;
    var __VLS_33;
    const { default: __VLS_36 } = __VLS_nonNull(__VLS_32.slots);
    let __VLS_37;
    /** @ts-ignore @type { | typeof GhostMentionInput} */
    GhostMentionInput;
    // @ts-ignore
    const __VLS_38 = __VLS_asFunctionalComponent1(__VLS_37, new __VLS_37({
        // @ts-ignore
        'aria-label': "Note", placeholder: "Type @ to mention someone", rows: (3),
    }));
    const __VLS_39 = __VLS_38({
        'aria-label': "Note",
        placeholder: "Type @ to mention someone",
        rows: (3),
    }, ...__VLS_functionalComponentArgsRest(__VLS_38));
    let __VLS_42;
    /** @ts-ignore @type { | typeof GhostMentionContent | typeof GhostMentionContent} */
    GhostMentionContent;
    // @ts-ignore
    const __VLS_43 = __VLS_asFunctionalComponent1(__VLS_42, new __VLS_42({
    // @ts-ignore
    }));
    const __VLS_44 = __VLS_43({}, ...__VLS_functionalComponentArgsRest(__VLS_43));
    var __VLS_45;
    const { default: __VLS_47 } = __VLS_nonNull(__VLS_45.slots);
    const __VLS_48 = __VLS_tryAsConstant((__VLS_unwrap(matches, {})));
    for (const [handle] of __VLS_vFor(__VLS_nonNull(__VLS_48))) {
        let __VLS_49;
        /** @ts-ignore @type { | typeof GhostMentionOption} */
        GhostMentionOption;
        // @ts-ignore
        const __VLS_50 = __VLS_asFunctionalComponent1(__VLS_49, new __VLS_49({
            // @ts-ignore
            key: (handle), value: (handle), textValue: (handle),
        }));
        const __VLS_51 = __VLS_50({
            key: (handle),
            value: (handle),
            textValue: (handle),
        }, ...__VLS_functionalComponentArgsRest(__VLS_50));
        // @ts-ignore
        [note, matches,];
    }
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    let __VLS_54;
    /** @ts-ignore @type { | typeof GhostDialogClose | typeof GhostDialogClose} */
    GhostDialogClose;
    // @ts-ignore
    const __VLS_55 = __VLS_asFunctionalComponent1(__VLS_54, new __VLS_54({
        // @ts-ignore
        as: (__VLS_unwrap(GhostButton, {})),
    }));
    const __VLS_56 = __VLS_55({
        as: (__VLS_unwrap(GhostButton, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_55));
    var __VLS_57;
    const { default: __VLS_59 } = __VLS_nonNull(__VLS_57.slots);
    // @ts-ignore
    [GhostButton,];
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
