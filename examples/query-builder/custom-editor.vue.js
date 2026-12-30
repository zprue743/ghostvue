import { reactive, shallowRef, useTemplateRef } from 'vue';
import { defineQueryFields, GhostQueryBuilder, } from '@ghostvue/vue';
const fields = defineQueryFields([
    { id: 'title', label: 'Title', type: 'text' },
    { id: 'assignee', label: 'Assignee', type: 'text', editor: 'person' },
]);
const people = ['ana', 'ben', 'cy'];
const saved = {
    version: 1,
    root: {
        kind: 'group',
        id: 'root',
        combinator: 'and',
        not: false,
        children: [
            {
                kind: 'rule',
                id: 'r-assignee',
                field: 'assignee',
                operator: 'equals',
                value: 'ben',
            },
        ],
    },
};
const builder = useTemplateRef('builder');
const applied = shallowRef(null);
/*
 * The person editor commits only a known person. Other text stays in the
 * input and is reported with setPending, so Apply cannot silently use the
 * previous value.
 */
/*
 * Uncommitted text per rule id. The input shows it rather than the draft
 * value, so a re-render (for example when a failed Apply shows the pending
 * issue) never replaces what the user is still typing. The entry lives only
 * as long as the input: the builder remounts editors on a field change,
 * restore, reset and clear, and unmounting drops the text.
 */
const typed = reactive(new Map());
function personText(slot) {
    return (typed.get(slot.rule.id) ??
        (typeof slot.value === 'string' ? slot.value : ''));
}
function onPersonInput(slot, event) {
    if (!(event.target instanceof HTMLInputElement))
        return;
    const raw = event.target.value;
    const text = raw.trim().toLowerCase();
    if (text === '') {
        typed.delete(slot.rule.id);
        slot.setPending(null);
        slot.setValue(undefined);
    }
    else if (people.includes(text)) {
        typed.delete(slot.rule.id);
        slot.setPending(null);
        slot.setValue(text);
    }
    else {
        typed.set(slot.rule.id, raw);
        slot.setPending(`Pick one of: ${people.join(', ')}.`);
    }
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(builder, {});
    __VLS_withDotValue(applied, {});
    __VLS_withDotValue(typed, {});
    __VLS_asFunctionalElement1(__VLS_intrinsics.form, __VLS_intrinsics.form)({
        ...{ onSubmit: (...[$event]) => {
                void $event;
                return (builder.value?.apply());
                // @ts-ignore
                [builder,];
            } },
        ...{ class: "qb-person-filter" },
    });
    /** @type {__VLS_StyleScopedClasses['qb-person-filter']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.h2, __VLS_intrinsics.h2)({
        id: "qb-person-filter-heading",
    });
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostQueryBuilder | typeof GhostQueryBuilder} */
    GhostQueryBuilder;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ...{ 'onApply': {} }, ref: "builder", 'aria-labelledby': "qb-person-filter-heading", fields: (__VLS_unwrap(fields, {})), defaultExpression: (__VLS_unwrap(saved, {})),
    }));
    const __VLS_2 = __VLS_1({
        ...{ 'onApply': {} },
        ref: "builder",
        'aria-labelledby': "qb-person-filter-heading",
        fields: (__VLS_unwrap(fields, {})),
        defaultExpression: (__VLS_unwrap(saved, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    let __VLS_5;
    const __VLS_6 = {
        /** @type {typeof __VLS_5.apply} */
        onApply: (...[$event]) => {
            void $event;
            return (applied.value = $event);
            // @ts-ignore
            [fields, saved, applied,];
        },
    };
    void __VLS_6;
    var __VLS_3;
    var __VLS_4;
    const { default: __VLS_7 } = __VLS_nonNull(__VLS_3.slots);
    {
        const { value: __VLS_8 } = __VLS_nonNull(__VLS_3.slots);
        const [slot] = __VLS_vSlot(__VLS_nonNull(__VLS_8));
        if (slot.fieldId === 'assignee') {
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                ...{ class: "qb-person-filter__picker" },
            });
            /** @type {__VLS_StyleScopedClasses['qb-person-filter__picker']} */ ;
            __VLS_asFunctionalElement1(__VLS_intrinsics.input)({
                ...{ onInput: (...[$event]) => {
                        void $event;
                        if (!(slot.fieldId === 'assignee'))
                            throw 0;
                        return (onPersonInput(slot, $event));
                        // @ts-ignore
                        [];
                    } },
                ...{ 'onVue:unmounted': (...[$event]) => {
                        void $event;
                        if (!(slot.fieldId === 'assignee'))
                            throw 0;
                        return (typed.value.delete(slot.rule.id));
                        // @ts-ignore
                        [typed,];
                    } },
                ...(slot.controlProps),
                list: "qb-person-filter-people",
                autocomplete: "off",
                value: (personText(slot)),
            });
            __VLS_asFunctionalElement1(__VLS_intrinsics.datalist, __VLS_intrinsics.datalist)({
                id: "qb-person-filter-people",
            });
            const __VLS_9 = __VLS_tryAsConstant((__VLS_unwrap(people, {})));
            for (const [person] of __VLS_vFor(__VLS_nonNull(__VLS_9))) {
                __VLS_asFunctionalElement1(__VLS_intrinsics.option)({
                    key: (person),
                    value: (person),
                });
                // @ts-ignore
                [people,];
            }
        }
        else {
            const __VLS_10 = (slot.DefaultEditor);
            // @ts-ignore
            const __VLS_11 = __VLS_asFunctionalComponent1(__VLS_10, new __VLS_10({
            // @ts-ignore
            }));
            const __VLS_12 = __VLS_11({}, ...__VLS_functionalComponentArgsRest(__VLS_11));
        }
        // @ts-ignore
        [];
    }
    {
        const { actions: __VLS_15 } = __VLS_nonNull(__VLS_3.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.button, __VLS_intrinsics.button)({
            type: "submit",
        });
        // @ts-ignore
        [];
    }
    // @ts-ignore
    [];
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        ...{ class: "qb-person-filter__summary" },
        'data-testid': "applied-summary",
    });
    /** @type {__VLS_StyleScopedClasses['qb-person-filter__summary']} */ ;
    (applied.value
        ? `Applied revision ${String(applied.value.revision)}: ${JSON.stringify(applied.value.expression.root.children)}`
        : 'Nothing applied yet.');
    // @ts-ignore
    [applied, applied, applied,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
