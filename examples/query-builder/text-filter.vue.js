import { shallowRef, useTemplateRef } from 'vue';
import { defineQueryFields, GhostQueryBuilder, } from '@ghostvue/vue';
const fields = defineQueryFields([
    { id: 'title', label: 'Title', type: 'text' },
    { id: 'assignee', label: 'Assignee', type: 'text' },
    { id: 'reporter', label: 'Reporter', type: 'text' },
]);
// Title contains "crash" AND (Assignee is missing OR Reporter equals "ana").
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
                id: 'r-title',
                field: 'title',
                operator: 'contains',
                value: 'crash',
            },
            {
                kind: 'group',
                id: 'g-owner',
                combinator: 'or',
                not: false,
                children: [
                    {
                        kind: 'rule',
                        id: 'r-assignee',
                        field: 'assignee',
                        operator: 'isMissing',
                    },
                    {
                        kind: 'rule',
                        id: 'r-reporter',
                        field: 'reporter',
                        operator: 'equals',
                        value: 'ana',
                    },
                ],
            },
        ],
    },
};
const builder = useTemplateRef('builder');
const applied = shallowRef(null);
function onApply(event) {
    applied.value = event;
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(builder, {});
    __VLS_withDotValue(applied, {});
    __VLS_asFunctionalElement1(__VLS_intrinsics.form, __VLS_intrinsics.form)({
        ...{ onSubmit: (...[$event]) => {
                void $event;
                return (builder.value?.apply());
                // @ts-ignore
                [builder,];
            } },
        ...{ class: "qb-text-filter" },
    });
    /** @type {__VLS_StyleScopedClasses['qb-text-filter']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.h2, __VLS_intrinsics.h2)({
        id: "qb-text-filter-heading",
    });
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostQueryBuilder | typeof GhostQueryBuilder} */
    GhostQueryBuilder;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ...{ 'onApply': {} }, ref: "builder", 'aria-labelledby': "qb-text-filter-heading", fields: (__VLS_unwrap(fields, {})), defaultExpression: (__VLS_unwrap(saved, {})),
    }));
    const __VLS_2 = __VLS_1({
        ...{ 'onApply': {} },
        ref: "builder",
        'aria-labelledby': "qb-text-filter-heading",
        fields: (__VLS_unwrap(fields, {})),
        defaultExpression: (__VLS_unwrap(saved, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    let __VLS_5;
    const __VLS_6 = {
        /** @type {typeof __VLS_5.apply} */
        onApply: (onApply),
    };
    void __VLS_6;
    var __VLS_3;
    var __VLS_4;
    const { default: __VLS_7 } = __VLS_nonNull(__VLS_3.slots);
    {
        const { actions: __VLS_8 } = __VLS_nonNull(__VLS_3.slots);
        const [{ reset, dirty }] = __VLS_vSlot(__VLS_nonNull(__VLS_8));
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "qb-text-filter__actions" },
        });
        /** @type {__VLS_StyleScopedClasses['qb-text-filter__actions']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.button, __VLS_intrinsics.button)({
            type: "submit",
        });
        __VLS_asFunctionalElement1(__VLS_intrinsics.button, __VLS_intrinsics.button)({
            ...{ onClick: (...[$event]) => {
                    void $event;
                    return (dirty && reset());
                    // @ts-ignore
                    [fields, saved,];
                } },
            type: "button",
            'aria-disabled': (dirty ? undefined : 'true'),
        });
        // @ts-ignore
        [];
    }
    // @ts-ignore
    [];
    __VLS_asFunctionalElement1(__VLS_intrinsics.section, __VLS_intrinsics.section)({
        'aria-labelledby': "qb-text-filter-applied",
    });
    __VLS_asFunctionalElement1(__VLS_intrinsics.h3, __VLS_intrinsics.h3)({
        id: "qb-text-filter-applied",
    });
    (applied.value?.revision ?? 0);
    __VLS_asFunctionalElement1(__VLS_intrinsics.pre, __VLS_intrinsics.pre)({
        'data-testid': "applied-expression",
    });
    (applied.value
        ? JSON.stringify(applied.value.expression, null, 2)
        : 'Nothing applied yet.');
    // @ts-ignore
    [applied, applied, applied,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
