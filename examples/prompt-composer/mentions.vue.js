import { ref, shallowRef } from 'vue';
import { GhostFileUploadItem, GhostFileUploadItemRemove, GhostFileUploadList, GhostFileUploadTrigger, GhostMention, GhostMentionContent, GhostMentionEmpty, GhostMentionInput, GhostMentionOption, GhostPromptComposer, GhostPromptComposerInput, GhostPromptComposerSubmit, GhostSelect, GhostSelectContent, GhostSelectOption, GhostSelectTrigger, GhostSelectValue, useGhostComboboxAsyncSearch, } from '@ghostvue/themes';
const triggers = [
    { char: '@' },
    { char: '/', at: 'line' },
];
const documents = [
    { id: 'doc-1', name: 'tide-table' },
    { id: 'doc-2', name: 'timetable' },
    { id: 'doc-3', name: 'ferry-fares' },
];
const commands = [
    { id: 'table', name: 'table', insertText: 'Answer as a table.' },
    { id: 'clear', name: 'clear', insertText: '' },
];
const models = [
    { value: 'quick', label: 'Quick' },
    { value: 'careful', label: 'Careful' },
];
const draft = ref('');
const model = ref('quick');
const mentioned = ref([]);
const suggestions = shallowRef([]);
const loading = ref(false);
const latest = useGhostComboboxAsyncSearch();
const sent = ref([]);
/** Documents stand in for a request. Commands are there at once. */
async function search(event) {
    const { trigger, query, requestId } = event;
    latest.begin(requestId);
    if (trigger === '@') {
        loading.value = true;
        await new Promise((resolve) => setTimeout(resolve, 500));
        if (!latest.isLatest(requestId))
            return;
    }
    loading.value = false;
    suggestions.value = (trigger === '@' ? documents : commands).filter(({ name }) => name.startsWith(query.toLowerCase()));
}
function choose(selection) {
    if (selection.trigger === '@')
        mentioned.value.push(selection);
    else if (selection.value === 'clear')
        draft.value = '';
}
function send({ text, files }) {
    // The draft holds text only. A mention may have been deleted since, so the
    // sent text decides which documents count.
    const words = new Set(text.match(/@[\w-]+/g) ?? []);
    const ids = mentioned.value
        .filter((selection) => words.has(selection.text))
        .map(({ value }) => value);
    sent.value.push({
        text: text.trim(),
        details: [
            model.value,
            ...new Set(ids),
            ...files.map(({ name }) => name),
        ].join(', '),
    });
    mentioned.value = [];
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(sent, {});
    __VLS_withDotValue(loading, {});
    void {};
    /** @type {__VLS_StyleScopedClasses['composer-mentions__sent']} */ ;
    /** @type {__VLS_StyleScopedClasses['composer-mentions__loading']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "composer-mentions" },
    });
    /** @type {__VLS_StyleScopedClasses['composer-mentions']} */ ;
    if (sent.value.length) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.ol, __VLS_intrinsics.ol)({
            ...{ class: "composer-mentions__sent" },
            'aria-label': "Sent",
        });
        /** @type {__VLS_StyleScopedClasses['composer-mentions__sent']} */ ;
        const __VLS_0 = __VLS_tryAsConstant((sent.value));
        for (const [message, index] of __VLS_vFor(__VLS_nonNull(__VLS_0))) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.li, __VLS_intrinsics.li)({
                key: (index),
            });
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                ...{ class: "composer-mentions__text" },
            });
            /** @type {__VLS_StyleScopedClasses['composer-mentions__text']} */ ;
            (message.text);
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                ...{ class: "composer-mentions__details" },
            });
            /** @type {__VLS_StyleScopedClasses['composer-mentions__details']} */ ;
            (message.details);
            // @ts-ignore
            [sent, sent,];
        }
    }
    let __VLS_1;
    /** @ts-ignore @type { | typeof GhostPromptComposer | typeof GhostPromptComposer} */
    GhostPromptComposer;
    // @ts-ignore
    const __VLS_2 = __VLS_asFunctionalComponent1(__VLS_1, new __VLS_1({
        // @ts-ignore
        ...{ 'onSend': {} }, modelValue: (__VLS_unwrap(draft, {})), attachments: true,
    }));
    const __VLS_3 = __VLS_2({
        ...{ 'onSend': {} },
        modelValue: (__VLS_unwrap(draft, {})),
        attachments: true,
    }, ...__VLS_functionalComponentArgsRest(__VLS_2));
    let __VLS_6;
    const __VLS_7 = {
        /** @type {typeof __VLS_6.send} */
        onSend: (send),
    };
    void __VLS_7;
    var __VLS_4;
    var __VLS_5;
    {
        const { default: __VLS_8 } = __VLS_nonNull(__VLS_4.slots);
        const [{ entries }] = __VLS_vSlot(__VLS_nonNull(__VLS_8));
        let __VLS_9;
        /** @ts-ignore @type { | typeof GhostFileUploadList | typeof GhostFileUploadList} */
        GhostFileUploadList;
        // @ts-ignore
        const __VLS_10 = __VLS_asFunctionalComponent1(__VLS_9, new __VLS_9({
            // @ts-ignore
            'aria-label': "Attachments",
        }));
        const __VLS_11 = __VLS_10({
            'aria-label': "Attachments",
        }, ...__VLS_functionalComponentArgsRest(__VLS_10));
        var __VLS_12;
        const { default: __VLS_14 } = __VLS_nonNull(__VLS_12.slots);
        const __VLS_15 = __VLS_tryAsConstant((entries));
        for (const [entry] of __VLS_vFor(__VLS_nonNull(__VLS_15))) {
            let __VLS_16;
            /** @ts-ignore @type { | typeof GhostFileUploadItem | typeof GhostFileUploadItem} */
            GhostFileUploadItem;
            // @ts-ignore
            const __VLS_17 = __VLS_asFunctionalComponent1(__VLS_16, new __VLS_16({
                // @ts-ignore
                key: (entry.id), file: (entry.file),
            }));
            const __VLS_18 = __VLS_17({
                key: (entry.id),
                file: (entry.file),
            }, ...__VLS_functionalComponentArgsRest(__VLS_17));
            var __VLS_19;
            const { default: __VLS_21 } = __VLS_nonNull(__VLS_19.slots);
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({});
            (entry.file.name);
            let __VLS_22;
            /** @ts-ignore @type { | typeof GhostFileUploadItemRemove | typeof GhostFileUploadItemRemove} */
            GhostFileUploadItemRemove;
            // @ts-ignore
            const __VLS_23 = __VLS_asFunctionalComponent1(__VLS_22, new __VLS_22({
            // @ts-ignore
            }));
            const __VLS_24 = __VLS_23({}, ...__VLS_functionalComponentArgsRest(__VLS_23));
            var __VLS_25;
            const { default: __VLS_27 } = __VLS_nonNull(__VLS_25.slots);
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                'aria-hidden': "true",
            });
            // @ts-ignore
            [draft,];
            // @ts-ignore
            [];
            // @ts-ignore
            [];
        }
        // @ts-ignore
        [];
        let __VLS_28;
        /** @ts-ignore @type { | typeof GhostMention | typeof GhostMention} */
        GhostMention;
        // @ts-ignore
        const __VLS_29 = __VLS_asFunctionalComponent1(__VLS_28, new __VLS_28({
            // @ts-ignore
            ...{ 'onSearch': {} }, ...{ 'onSelect': {} }, modelValue: (__VLS_unwrap(draft, {})), triggers: (__VLS_unwrap(triggers, {})), loading: (loading.value),
        }));
        const __VLS_30 = __VLS_29({
            ...{ 'onSearch': {} },
            ...{ 'onSelect': {} },
            modelValue: (__VLS_unwrap(draft, {})),
            triggers: (__VLS_unwrap(triggers, {})),
            loading: (loading.value),
        }, ...__VLS_functionalComponentArgsRest(__VLS_29));
        let __VLS_33;
        const __VLS_34 = {
            /** @type {typeof __VLS_33.search} */
            onSearch: (search),
        };
        void __VLS_34;
        const __VLS_35 = {
            /** @type {typeof __VLS_33.select} */
            onSelect: (choose),
        };
        void __VLS_35;
        var __VLS_31;
        var __VLS_32;
        const { default: __VLS_36 } = __VLS_nonNull(__VLS_31.slots);
        let __VLS_37;
        /** @ts-ignore @type { | typeof GhostMentionInput} */
        GhostMentionInput;
        // @ts-ignore
        const __VLS_38 = __VLS_asFunctionalComponent1(__VLS_37, new __VLS_37({
            // @ts-ignore
            as: (__VLS_unwrap(GhostPromptComposerInput, {})), 'aria-label': "Message", placeholder: "@ for a document, / for a command", enterkeyhint: "send",
        }));
        const __VLS_39 = __VLS_38({
            as: (__VLS_unwrap(GhostPromptComposerInput, {})),
            'aria-label': "Message",
            placeholder: "@ for a document, / for a command",
            enterkeyhint: "send",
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
        if (loading.value) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
                ...{ class: "composer-mentions__loading" },
            });
            /** @type {__VLS_StyleScopedClasses['composer-mentions__loading']} */ ;
        }
        const __VLS_48 = __VLS_tryAsConstant((__VLS_unwrap(suggestions, {})));
        for (const [{ id, name, insertText }] of __VLS_vFor(__VLS_nonNull(__VLS_48))) {
            let __VLS_49;
            /** @ts-ignore @type { | typeof GhostMentionOption} */
            GhostMentionOption;
            // @ts-ignore
            const __VLS_50 = __VLS_asFunctionalComponent1(__VLS_49, new __VLS_49({
                // @ts-ignore
                key: (id), value: (id), textValue: (name), insertText: (insertText),
            }));
            const __VLS_51 = __VLS_50({
                key: (id),
                value: (id),
                textValue: (name),
                insertText: (insertText),
            }, ...__VLS_functionalComponentArgsRest(__VLS_50));
            // @ts-ignore
            [draft, triggers, loading, loading, GhostPromptComposerInput, suggestions,];
        }
        let __VLS_54;
        /** @ts-ignore @type { | typeof GhostMentionEmpty | typeof GhostMentionEmpty} */
        GhostMentionEmpty;
        // @ts-ignore
        const __VLS_55 = __VLS_asFunctionalComponent1(__VLS_54, new __VLS_54({
        // @ts-ignore
        }));
        const __VLS_56 = __VLS_55({}, ...__VLS_functionalComponentArgsRest(__VLS_55));
        var __VLS_57;
        const { default: __VLS_59 } = __VLS_nonNull(__VLS_57.slots);
        // @ts-ignore
        [];
        // @ts-ignore
        [];
        // @ts-ignore
        [];
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "composer-mentions__tools" },
        });
        /** @type {__VLS_StyleScopedClasses['composer-mentions__tools']} */ ;
        let __VLS_60;
        /** @ts-ignore @type { | typeof GhostFileUploadTrigger | typeof GhostFileUploadTrigger} */
        GhostFileUploadTrigger;
        // @ts-ignore
        const __VLS_61 = __VLS_asFunctionalComponent1(__VLS_60, new __VLS_60({
        // @ts-ignore
        }));
        const __VLS_62 = __VLS_61({}, ...__VLS_functionalComponentArgsRest(__VLS_61));
        var __VLS_63;
        const { default: __VLS_65 } = __VLS_nonNull(__VLS_63.slots);
        // @ts-ignore
        [];
        let __VLS_66;
        /** @ts-ignore @type { | typeof GhostSelect | typeof GhostSelect} */
        GhostSelect;
        // @ts-ignore
        const __VLS_67 = __VLS_asFunctionalComponent1(__VLS_66, new __VLS_66({
            // @ts-ignore
            modelValue: (__VLS_unwrap(model, {})),
        }));
        const __VLS_68 = __VLS_67({
            modelValue: (__VLS_unwrap(model, {})),
        }, ...__VLS_functionalComponentArgsRest(__VLS_67));
        var __VLS_69;
        const { default: __VLS_71 } = __VLS_nonNull(__VLS_69.slots);
        let __VLS_72;
        /** @ts-ignore @type { | typeof GhostSelectTrigger | typeof GhostSelectTrigger} */
        GhostSelectTrigger;
        // @ts-ignore
        const __VLS_73 = __VLS_asFunctionalComponent1(__VLS_72, new __VLS_72({
            // @ts-ignore
            'aria-label': "Model", ...{ class: "composer-mentions__model" },
        }));
        const __VLS_74 = __VLS_73({
            'aria-label': "Model",
            ...{ class: "composer-mentions__model" },
        }, ...__VLS_functionalComponentArgsRest(__VLS_73));
        /** @type {__VLS_StyleScopedClasses['composer-mentions__model']} */ ;
        var __VLS_75;
        const { default: __VLS_77 } = __VLS_nonNull(__VLS_75.slots);
        let __VLS_78;
        /** @ts-ignore @type { | typeof GhostSelectValue} */
        GhostSelectValue;
        // @ts-ignore
        const __VLS_79 = __VLS_asFunctionalComponent1(__VLS_78, new __VLS_78({
        // @ts-ignore
        }));
        const __VLS_80 = __VLS_79({}, ...__VLS_functionalComponentArgsRest(__VLS_79));
        // @ts-ignore
        [model,];
        let __VLS_83;
        /** @ts-ignore @type { | typeof GhostSelectContent | typeof GhostSelectContent} */
        GhostSelectContent;
        // @ts-ignore
        const __VLS_84 = __VLS_asFunctionalComponent1(__VLS_83, new __VLS_83({
            // @ts-ignore
            offset: (6),
        }));
        const __VLS_85 = __VLS_84({
            offset: (6),
        }, ...__VLS_functionalComponentArgsRest(__VLS_84));
        var __VLS_86;
        const { default: __VLS_88 } = __VLS_nonNull(__VLS_86.slots);
        const __VLS_89 = __VLS_tryAsConstant((__VLS_unwrap(models, {})));
        for (const [option] of __VLS_vFor(__VLS_nonNull(__VLS_89))) {
            let __VLS_90;
            /** @ts-ignore @type { | typeof GhostSelectOption | typeof GhostSelectOption} */
            GhostSelectOption;
            // @ts-ignore
            const __VLS_91 = __VLS_asFunctionalComponent1(__VLS_90, new __VLS_90({
                // @ts-ignore
                key: (option.value), value: (option.value),
            }));
            const __VLS_92 = __VLS_91({
                key: (option.value),
                value: (option.value),
            }, ...__VLS_functionalComponentArgsRest(__VLS_91));
            var __VLS_93;
            const { default: __VLS_95 } = __VLS_nonNull(__VLS_93.slots);
            (option.label);
            // @ts-ignore
            [models,];
            // @ts-ignore
            [];
        }
        // @ts-ignore
        [];
        // @ts-ignore
        [];
        let __VLS_96;
        /** @ts-ignore @type { | typeof GhostPromptComposerSubmit} */
        GhostPromptComposerSubmit;
        // @ts-ignore
        const __VLS_97 = __VLS_asFunctionalComponent1(__VLS_96, new __VLS_96({
            // @ts-ignore
            ...{ class: "composer-mentions__send" },
        }));
        const __VLS_98 = __VLS_97({
            ...{ class: "composer-mentions__send" },
        }, ...__VLS_functionalComponentArgsRest(__VLS_97));
        /** @type {__VLS_StyleScopedClasses['composer-mentions__send']} */ ;
        // @ts-ignore
        [];
    }
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
