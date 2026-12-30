import { computed, onMounted, ref, shallowRef, useTemplateRef } from 'vue';
import { GhostBadge, GhostButton, GhostCard, GhostInput, } from '@ghostvue/themes';
import { defineQueryFields, GhostQueryBuilder, matchQueryExpression, validateQueryExpression, } from '@ghostvue/vue';
// The recipe loads after the themed components, which bring their own styles.
import '@ghostvue/themes/recipes/query-builder.css';
/*
 * A model turns a sentence into a filter. Its answer is only a suggestion: the
 * page checks it, shows it, and changes nothing until the user takes it.
 */
const fields = defineQueryFields([
    {
        id: 'status',
        label: 'Status',
        type: 'choice',
        options: [
            { value: 'paid', label: 'Paid' },
            { value: 'shipped', label: 'Shipped' },
            { value: 'returned', label: 'Returned' },
        ],
        operators: ['is', 'isNot'],
    },
    {
        id: 'total',
        label: 'Total ($)',
        type: 'number',
        min: 0,
        operators: ['greaterThan', 'lessThan'],
    },
    { id: 'gift', label: 'Gift', type: 'boolean', operators: ['is'] },
]);
const orders = [
    { key: '#1041', item: 'Oak desk', status: 'paid', total: 420, gift: false },
    { key: '#1042', item: 'Desk lamp', status: 'paid', total: 65, gift: true },
    {
        key: '#1043',
        item: 'Bookshelf',
        status: 'shipped',
        total: 230,
        gift: false,
    },
    {
        key: '#1044',
        item: 'Wool rug',
        status: 'returned',
        total: 180,
        gift: true,
    },
];
const samples = [
    'Paid orders over 200',
    'Gifts that were returned',
    'Orders from unhappy customers',
];
/* ---------------------------------------------------------------------------
 * The app's own service. This stand-in looks for a few words, and takes longer
 * for a longer sentence, so answers can arrive in another order.
 * ------------------------------------------------------------------------- */
async function askModel(text) {
    await new Promise((resolve) => {
        setTimeout(resolve, text.length * 40);
    });
    const words = text.toLowerCase();
    const children = [];
    const add = (field, operator, value) => {
        const id = `s-${String(children.length + 1)}`;
        children.push({ kind: 'rule', id, field, operator, value });
    };
    for (const status of ['paid', 'shipped', 'returned']) {
        if (words.includes(status))
            add('status', 'is', status);
    }
    const amount = /over (\d+)/.exec(words)?.[1];
    if (amount !== undefined)
        add('total', 'greaterThan', Number(amount));
    if (words.includes('gift'))
        add('gift', 'is', true);
    // A model can name things that this list does not have.
    if (words.includes('unhappy'))
        add('mood', 'is', 'unhappy');
    if (children.length === 0)
        return null;
    return {
        version: 1,
        root: {
            kind: 'group',
            id: 's-root',
            combinator: 'and',
            not: false,
            children,
        },
    };
}
/* ---------------------------------------------------------------------------
 * The suggestion
 * ------------------------------------------------------------------------- */
const sentence = ref('');
const message = ref('');
const suggestion = shallowRef(null);
let lastRequest = 0;
function unknownFields(node) {
    if (node.kind === 'group')
        return node.children.flatMap(unknownFields);
    const { field } = node;
    return field === null || fields.some(({ id }) => id === field) ? [] : [field];
}
async function suggest(text = sentence.value.trim()) {
    if (text === '')
        return;
    sentence.value = text;
    suggestion.value = null;
    message.value = 'Looking for a filter…';
    const request = ++lastRequest;
    let answer;
    try {
        answer = await askModel(text);
    }
    catch {
        if (request === lastRequest)
            message.value = 'No answer arrived. Try again.';
        return;
    }
    // The user has asked something else since, or left this suggestion.
    if (request !== lastRequest)
        return;
    const result = validateQueryExpression(answer, fields);
    if (result.status === 'valid') {
        suggestion.value = {
            request,
            sentence: text,
            expression: result.expression,
        };
        message.value = 'A filter is ready. Check it before you use it.';
        return;
    }
    const unknown = result.status === 'needs-repair' ? unknownFields(result.draft.root) : [];
    message.value =
        unknown.length > 0
            ? `Orders have no field called ${unknown.map((id) => `“${id}”`).join(' or ')}. Your filter did not change.`
            : 'No filter fits this sentence. Your filter did not change.';
}
const input = useTemplateRef('input');
/** The buttons go away with the suggestion, so focus returns to the sentence. */
function closeSuggestion(text) {
    suggestion.value = null;
    message.value = text;
    input.value?.focus();
}
function useSuggestion(expression) {
    builder.value?.restore(expression, { apply: true });
    closeSuggestion('');
}
/* ---------------------------------------------------------------------------
 * The filter
 * ------------------------------------------------------------------------- */
const startFilter = {
    version: 1,
    root: {
        kind: 'group',
        id: 'g-root',
        combinator: 'and',
        not: false,
        children: [
            {
                kind: 'rule',
                id: 'r-status',
                field: 'status',
                operator: 'isNot',
                value: 'returned',
            },
        ],
    },
};
const messages = { emptyRoot: 'No conditions. All orders match.' };
const builder = useTemplateRef('builder');
const applied = shallowRef(null);
onMounted(() => {
    applied.value = builder.value?.applied ?? null;
});
function onApply({ expression }) {
    applied.value = expression;
}
const matches = computed(() => orders.filter((order) => matchQueryExpression(applied.value, order)));
const summary = computed(() => {
    const count = matches.value.length;
    return count === 1 ? '1 order matches.' : `${String(count)} orders match.`;
});
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(suggestion, {});
    __VLS_withDotValue(builder, {});
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "qb-suggest ghost-themed-scope" },
    });
    /** @type {__VLS_StyleScopedClasses['qb-suggest']} */ ;
    /** @type {__VLS_StyleScopedClasses['ghost-themed-scope']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostCard | typeof GhostCard} */
    GhostCard;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        as: "section", 'aria-labelledby': "qb-suggest-ask",
    }));
    const __VLS_2 = __VLS_1({
        as: "section",
        'aria-labelledby': "qb-suggest-ask",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "qb-suggest__stack" },
    });
    /** @type {__VLS_StyleScopedClasses['qb-suggest__stack']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.form, __VLS_intrinsics.form)({
        ...{ onSubmit: (...[$event]) => {
                void $event;
                return (suggest());
            } },
        ...{ class: "qb-suggest__stack" },
    });
    /** @type {__VLS_StyleScopedClasses['qb-suggest__stack']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({
        id: "qb-suggest-ask",
        for: "qb-suggest-sentence",
    });
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "qb-suggest__row" },
    });
    /** @type {__VLS_StyleScopedClasses['qb-suggest__row']} */ ;
    let __VLS_6;
    /** @ts-ignore @type { | typeof GhostInput} */
    GhostInput;
    // @ts-ignore
    const __VLS_7 = __VLS_asFunctionalComponent1(__VLS_6, new __VLS_6({
        // @ts-ignore
        id: "qb-suggest-sentence", ref: "input", modelValue: (__VLS_unwrap(sentence, {})), ...{ class: "qb-suggest__input" },
    }));
    const __VLS_8 = __VLS_7({
        id: "qb-suggest-sentence",
        ref: "input",
        modelValue: (__VLS_unwrap(sentence, {})),
        ...{ class: "qb-suggest__input" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_7));
    /** @type {__VLS_StyleScopedClasses['qb-suggest__input']} */ ;
    let __VLS_11;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_12 = __VLS_asFunctionalComponent1(__VLS_11, new __VLS_11({
        // @ts-ignore
        type: "submit",
    }));
    const __VLS_13 = __VLS_12({
        type: "submit",
    }, ...__VLS_functionalComponentArgsRest(__VLS_12));
    var __VLS_14;
    const { default: __VLS_16 } = __VLS_nonNull(__VLS_14.slots);
    // @ts-ignore
    [sentence,];
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "qb-suggest__row" },
        role: "group",
        'aria-label': "Examples",
    });
    /** @type {__VLS_StyleScopedClasses['qb-suggest__row']} */ ;
    const __VLS_17 = __VLS_tryAsConstant((__VLS_unwrap(samples, {})));
    for (const [sample] of __VLS_vFor(__VLS_nonNull(__VLS_17))) {
        let __VLS_18;
        /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
        GhostButton;
        // @ts-ignore
        const __VLS_19 = __VLS_asFunctionalComponent1(__VLS_18, new __VLS_18({
            // @ts-ignore
            ...{ 'onClick': {} }, key: (sample), size: "sm", variant: "soft", tone: "neutral",
        }));
        const __VLS_20 = __VLS_19({
            ...{ 'onClick': {} },
            key: (sample),
            size: "sm",
            variant: "soft",
            tone: "neutral",
        }, ...__VLS_functionalComponentArgsRest(__VLS_19));
        let __VLS_23;
        const __VLS_24 = {
            /** @type {typeof __VLS_23.click} */
            onClick: (...[$event]) => {
                void $event;
                return (suggest(sample));
                // @ts-ignore
                [samples,];
            },
        };
        void __VLS_24;
        var __VLS_21;
        var __VLS_22;
        const { default: __VLS_25 } = __VLS_nonNull(__VLS_21.slots);
        (sample);
        // @ts-ignore
        [];
        // @ts-ignore
        [];
    }
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        ...{ class: "qb-suggest__note" },
        role: "status",
    });
    /** @type {__VLS_StyleScopedClasses['qb-suggest__note']} */ ;
    (__VLS_unwrap(message, {}));
    if (suggestion.value) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.section, __VLS_intrinsics.section)({
            ...{ class: "qb-suggest__stack" },
            'aria-labelledby': "qb-suggest-preview",
        });
        /** @type {__VLS_StyleScopedClasses['qb-suggest__stack']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.h2, __VLS_intrinsics.h2)({
            id: "qb-suggest-preview",
            ...{ class: "qb-suggest__title" },
        });
        /** @type {__VLS_StyleScopedClasses['qb-suggest__title']} */ ;
        (suggestion.value.sentence);
        let __VLS_26;
        /** @ts-ignore @type { | typeof GhostQueryBuilder} */
        GhostQueryBuilder;
        // @ts-ignore
        const __VLS_27 = __VLS_asFunctionalComponent1(__VLS_26, new __VLS_26({
            // @ts-ignore
            key: (suggestion.value.request), readonly: true, 'aria-label': "Suggested filter", fields: (__VLS_unwrap(fields, {})), defaultExpression: (suggestion.value.expression),
        }));
        const __VLS_28 = __VLS_27({
            key: (suggestion.value.request),
            readonly: true,
            'aria-label': "Suggested filter",
            fields: (__VLS_unwrap(fields, {})),
            defaultExpression: (suggestion.value.expression),
        }, ...__VLS_functionalComponentArgsRest(__VLS_27));
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "qb-suggest__row" },
        });
        /** @type {__VLS_StyleScopedClasses['qb-suggest__row']} */ ;
        let __VLS_31;
        /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
        GhostButton;
        // @ts-ignore
        const __VLS_32 = __VLS_asFunctionalComponent1(__VLS_31, new __VLS_31({
            // @ts-ignore
            ...{ 'onClick': {} },
        }));
        const __VLS_33 = __VLS_32({
            ...{ 'onClick': {} },
        }, ...__VLS_functionalComponentArgsRest(__VLS_32));
        let __VLS_36;
        const __VLS_37 = {
            /** @type {typeof __VLS_36.click} */
            onClick: (...[$event]) => {
                void $event;
                if (!(suggestion.value))
                    throw 0;
                return (useSuggestion(suggestion.value.expression));
                // @ts-ignore
                [message, suggestion, suggestion, suggestion, suggestion, suggestion, fields,];
            },
        };
        void __VLS_37;
        var __VLS_34;
        var __VLS_35;
        const { default: __VLS_38 } = __VLS_nonNull(__VLS_34.slots);
        // @ts-ignore
        [];
        let __VLS_39;
        /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
        GhostButton;
        // @ts-ignore
        const __VLS_40 = __VLS_asFunctionalComponent1(__VLS_39, new __VLS_39({
            // @ts-ignore
            ...{ 'onClick': {} }, variant: "ghost", tone: "neutral",
        }));
        const __VLS_41 = __VLS_40({
            ...{ 'onClick': {} },
            variant: "ghost",
            tone: "neutral",
        }, ...__VLS_functionalComponentArgsRest(__VLS_40));
        let __VLS_44;
        const __VLS_45 = {
            /** @type {typeof __VLS_44.click} */
            onClick: (...[$event]) => {
                void $event;
                if (!(suggestion.value))
                    throw 0;
                return (closeSuggestion(''));
                // @ts-ignore
                [];
            },
        };
        void __VLS_45;
        var __VLS_42;
        var __VLS_43;
        const { default: __VLS_46 } = __VLS_nonNull(__VLS_42.slots);
        // @ts-ignore
        [];
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "qb-suggest__note" },
        });
        /** @type {__VLS_StyleScopedClasses['qb-suggest__note']} */ ;
    }
    // @ts-ignore
    [];
    let __VLS_47;
    /** @ts-ignore @type { | typeof GhostCard | typeof GhostCard} */
    GhostCard;
    // @ts-ignore
    const __VLS_48 = __VLS_asFunctionalComponent1(__VLS_47, new __VLS_47({
        // @ts-ignore
        as: "section", 'aria-labelledby': "qb-suggest-heading",
    }));
    const __VLS_49 = __VLS_48({
        as: "section",
        'aria-labelledby': "qb-suggest-heading",
    }, ...__VLS_functionalComponentArgsRest(__VLS_48));
    var __VLS_50;
    const { default: __VLS_52 } = __VLS_nonNull(__VLS_50.slots);
    {
        const { header: __VLS_53 } = __VLS_nonNull(__VLS_50.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.h2, __VLS_intrinsics.h2)({
            id: "qb-suggest-heading",
            ...{ class: "qb-suggest__title" },
        });
        /** @type {__VLS_StyleScopedClasses['qb-suggest__title']} */ ;
        // @ts-ignore
        [];
    }
    __VLS_asFunctionalElement1(__VLS_intrinsics.form, __VLS_intrinsics.form)({
        ...{ onSubmit: (...[$event]) => {
                void $event;
                return (builder.value?.apply());
                // @ts-ignore
                [builder,];
            } },
    });
    let __VLS_54;
    /** @ts-ignore @type { | typeof GhostQueryBuilder | typeof GhostQueryBuilder} */
    GhostQueryBuilder;
    // @ts-ignore
    const __VLS_55 = __VLS_asFunctionalComponent1(__VLS_54, new __VLS_54({
        // @ts-ignore
        ...{ 'onApply': {} }, ref: "builder", 'aria-labelledby': "qb-suggest-heading", fields: (__VLS_unwrap(fields, {})), defaultExpression: (__VLS_unwrap(startFilter, {})), messages: (__VLS_unwrap(messages, {})), applyDefault: true,
    }));
    const __VLS_56 = __VLS_55({
        ...{ 'onApply': {} },
        ref: "builder",
        'aria-labelledby': "qb-suggest-heading",
        fields: (__VLS_unwrap(fields, {})),
        defaultExpression: (__VLS_unwrap(startFilter, {})),
        messages: (__VLS_unwrap(messages, {})),
        applyDefault: true,
    }, ...__VLS_functionalComponentArgsRest(__VLS_55));
    let __VLS_59;
    const __VLS_60 = {
        /** @type {typeof __VLS_59.apply} */
        onApply: (onApply),
    };
    void __VLS_60;
    var __VLS_57;
    var __VLS_58;
    const { default: __VLS_61 } = __VLS_nonNull(__VLS_57.slots);
    {
        const { actions: __VLS_62 } = __VLS_nonNull(__VLS_57.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "qb-suggest__row" },
        });
        /** @type {__VLS_StyleScopedClasses['qb-suggest__row']} */ ;
        let __VLS_63;
        /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
        GhostButton;
        // @ts-ignore
        const __VLS_64 = __VLS_asFunctionalComponent1(__VLS_63, new __VLS_63({
            // @ts-ignore
            type: "submit", variant: "outline", tone: "neutral",
        }));
        const __VLS_65 = __VLS_64({
            type: "submit",
            variant: "outline",
            tone: "neutral",
        }, ...__VLS_functionalComponentArgsRest(__VLS_64));
        var __VLS_66;
        const { default: __VLS_68 } = __VLS_nonNull(__VLS_66.slots);
        // @ts-ignore
        [fields, startFilter, messages,];
        // @ts-ignore
        [];
    }
    // @ts-ignore
    [];
    {
        const { footer: __VLS_69 } = __VLS_nonNull(__VLS_50.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "qb-suggest__stack" },
        });
        /** @type {__VLS_StyleScopedClasses['qb-suggest__stack']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            ...{ class: "qb-suggest__note" },
            role: "status",
        });
        /** @type {__VLS_StyleScopedClasses['qb-suggest__note']} */ ;
        (__VLS_unwrap(summary, {}));
        __VLS_asFunctionalElement1(__VLS_intrinsics.ul, __VLS_intrinsics.ul)({
            ...{ class: "qb-suggest__list" },
        });
        /** @type {__VLS_StyleScopedClasses['qb-suggest__list']} */ ;
        const __VLS_70 = __VLS_tryAsConstant((__VLS_unwrap(matches, {})));
        for (const [order] of __VLS_vFor(__VLS_nonNull(__VLS_70))) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.li, __VLS_intrinsics.li)({
                key: (order.key),
            });
            let __VLS_71;
            /** @ts-ignore @type { | typeof GhostBadge | typeof GhostBadge} */
            GhostBadge;
            // @ts-ignore
            const __VLS_72 = __VLS_asFunctionalComponent1(__VLS_71, new __VLS_71({
                // @ts-ignore
                tone: "neutral", variant: "outline",
            }));
            const __VLS_73 = __VLS_72({
                tone: "neutral",
                variant: "outline",
            }, ...__VLS_functionalComponentArgsRest(__VLS_72));
            var __VLS_74;
            const { default: __VLS_76 } = __VLS_nonNull(__VLS_74.slots);
            (order.key);
            // @ts-ignore
            [summary, matches,];
            (order.item);
            (order.total);
            // @ts-ignore
            [];
        }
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
