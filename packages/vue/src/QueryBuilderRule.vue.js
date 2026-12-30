import { computed, inject, provide, watch } from 'vue';
import GhostSelect from './GhostSelect.vue';
import GhostSelectContent from './GhostSelectContent.vue';
import GhostSelectOption from './GhostSelectOption.vue';
import GhostSelectTrigger from './GhostSelectTrigger.vue';
import GhostSelectValue from './GhostSelectValue.vue';
import { queryBuilderDefaultEditor } from './query-builder-default-editor';
import { queryBuilderContextKey, queryBuilderRuleEditorKey, queryNodeDomIds, useQueryEditorSeed, } from './query-builder-context';
import { isOfferedQueryField, isValuelessQueryOperator, } from '@ghostvue/core/query';
const { defineProps, } = {};
const props = defineProps();
const injected = inject(queryBuilderContextKey);
if (!injected)
    throw new Error('QueryBuilderRule must be used inside GhostQueryBuilder');
const ctx = injected;
const ids = computed(() => queryNodeDomIds(ctx.baseId.value, props.rule.id));
const issues = computed(() => ctx.shownIssuesByNode.value.get(props.rule.id) ?? {});
const info = computed(() => props.rule.field === null
    ? undefined
    : ctx.schema.value.byId.get(props.rule.field));
const field = computed(() => props.rule.field === null
    ? undefined
    : ctx.fieldsById.value.get(props.rule.field));
/** The field is in the schema and usable, so the rule has editors. */
const usable = computed(() => isOfferedQueryField(info.value));
/** A stored field that is unknown, retired, duplicated or set up incorrectly. */
const unavailable = computed(() => props.rule.field !== null && !usable.value);
const editable = computed(() => !ctx.readonly.value);
const fieldIssue = computed(() => issues.value.field);
const operatorIssue = computed(() => issues.value.operator);
const valueIssue = computed(() => issues.value.value);
const fieldText = computed(() => props.rule.field === null ? '' : (field.value?.label ?? props.rule.field));
const operatorText = computed(() => props.rule.operator === null
    ? ''
    : ctx.operatorText(props.rule.operator, field.value?.type));
const valueText = computed(() => props.rule.value === undefined
    ? ''
    : ctx.valueText(props.rule.value, field.value));
const summary = computed(() => ctx.ruleSummary(props.rule));
/** In read-only mode the condition group itself references its shown issues. */
const readonlyDescribedBy = computed(() => {
    const refs = [
        fieldIssue.value ? ids.value.fieldIssue : '',
        operatorIssue.value ? ids.value.operatorIssue : '',
        valueIssue.value ? ids.value.valueIssue : '',
    ].filter((id) => id !== '');
    return refs.length > 0 ? refs.join(' ') : undefined;
});
/** Operators offered for the rule's field, plus a stored incompatible one so it stays visible. */
const operators = computed(() => {
    const offered = usable.value ? (info.value?.operators ?? []) : [];
    const current = props.rule.operator;
    return current === null || offered.includes(current)
        ? offered
        : [current, ...offered];
});
const takesValue = computed(() => usable.value &&
    props.rule.operator !== null &&
    !isValuelessQueryOperator(props.rule.operator));
/*
 * Editors remount when the field changes or the draft is replaced (restore,
 * reset, clear), so no editor keeps text the draft no longer reflects. An
 * operator change keeps the editor mounted (spec §Draft).
 */
const editorKey = computed(() => `${props.rule.field ?? ''}\u0000${String(ctx.generation.value)}`);
const controlProps = computed(() => ({
    id: ids.value.value,
    'aria-labelledby': ids.value.valueLabel,
    ...(valueIssue.value
        ? {
            'aria-describedby': ids.value.valueIssue,
            'aria-invalid': 'true',
        }
        : {}),
    disabled: ctx.disabled.value,
    readonly: ctx.readonly.value,
}));
provide(queryBuilderRuleEditorKey, {
    rule: computed(() => props.rule),
    field,
    controlProps,
    ids,
});
function setValue(value) {
    ctx.setValue(props.rule.id, value);
}
function setPending(message) {
    ctx.setPending(props.rule.id, message);
}
/*
 * Only a mounted editor can hold uncommitted text. Read-only rendering or a
 * field that becomes unavailable unmounts the editor, and a custom one may
 * not clear its message on the way out, so the rule does.
 */
watch(() => editable.value && takesValue.value, (hasEditor) => {
    if (!hasEditor)
        setPending(null);
});
/*
 * The `value` slot is the root's slot, rendered here per rule. Its bindings
 * are typed per field on the public slot type; at runtime they are the same
 * object for every field type.
 */
const slotProps = computed(() => {
    const current = field.value;
    if (!current || props.rule.field === null || props.rule.operator === null)
        return undefined;
    return {
        fieldId: props.rule.field,
        fieldType: current.type,
        field: current,
        rule: props.rule,
        operator: props.rule.operator,
        value: props.rule.value,
        setValue,
        setPending,
        controlProps: controlProps.value,
        DefaultEditor: queryBuilderDefaultEditor,
    };
});
const ValueSlotOutlet = () => {
    const bindings = slotProps.value;
    return bindings ? ctx.valueSlot()?.(bindings) : undefined;
};
/*
 * The Field and Operator selects are seeded rather than controlled (see
 * useQueryEditorSeed): a new condition has no field, and a GhostSelect bound
 * to `undefined` mounts uncontrolled, so binding `rule.field` would log
 * GHOST001 when the draft gets a field from anywhere but this select. A pick is proposed so it does not remount the
 * select (focus stays on its trigger); a change made elsewhere, such as a
 * field change resetting the operator, remounts it with the new seed.
 */
const fieldSeed = useQueryEditorSeed(() => props.rule.field ?? undefined);
const operatorSeed = useQueryEditorSeed(() => props.rule.operator ?? undefined);
function onField(value) {
    if (value === undefined)
        return;
    fieldSeed.propose(value);
    ctx.setField(props.rule.id, value);
}
function onOperator(value) {
    if (value === undefined)
        return;
    operatorSeed.propose(value);
    ctx.setOperator(props.rule.id, value);
}
const __VLS_ctx = {
    ...{},
    ...{},
    ...{},
};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(ctx, {});
    __VLS_withDotValue(fieldIssue, {});
    __VLS_withDotValue(operatorIssue, {});
    __VLS_withDotValue(valueIssue, {});
    __VLS_withDotValue(unavailable, {});
    __VLS_withDotValue(editable, {});
    __VLS_withDotValue(valueText, {});
    __VLS_withDotValue(ids, {});
    __VLS_withDotValue(fieldSeed, {});
    __VLS_withDotValue(usable, {});
    __VLS_withDotValue(operatorSeed, {});
    __VLS_withDotValue(info, {});
    __VLS_withDotValue(field, {});
    __VLS_withDotValue(takesValue, {});
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        role: "group",
        'data-part': "rule",
        'aria-label': (ctx.value.message('ruleName')(__VLS_ctx.index)),
        'data-depth': (__VLS_ctx.depth),
        'data-invalid': (fieldIssue.value || operatorIssue.value || valueIssue.value ? '' : undefined),
        'data-retired': (unavailable.value ? '' : undefined),
        'aria-describedby': (editable.value ? undefined : __VLS_unwrap(readonlyDescribedBy, {})),
    });
    if (!editable.value) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            'data-part': "field",
        });
        (__VLS_unwrap(fieldText, {}));
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            'data-part': "operator",
        });
        (__VLS_unwrap(operatorText, {}));
        if (valueText.value) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                'data-part': "value",
            });
            (valueText.value);
        }
        if (fieldIssue.value) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
                id: (ids.value.fieldIssue),
                'data-part': "issue",
            });
            (ctx.value.issueText(fieldIssue.value));
        }
        if (operatorIssue.value) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
                id: (ids.value.operatorIssue),
                'data-part': "issue",
            });
            (ctx.value.issueText(operatorIssue.value));
        }
        if (valueIssue.value) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
                id: (ids.value.valueIssue),
                'data-part': "issue",
            });
            (ctx.value.issueText(valueIssue.value));
        }
    }
    else {
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            'data-part': "field",
        });
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            id: (ids.value.fieldLabel),
            'data-part': "label",
        });
        (ctx.value.message('fieldLabel'));
        const __VLS_0 = GhostSelect || GhostSelect;
        // @ts-ignore
        const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
            // @ts-ignore
            ...{ 'onUpdate:modelValue': {} }, key: (`${String(ctx.value.generation.value)}:${String(fieldSeed.value.key.value)}`), defaultValue: (fieldSeed.value.seed.value), disabled: (ctx.value.disabled.value), invalid: (!!fieldIssue.value),
        }));
        const __VLS_2 = __VLS_1({
            ...{ 'onUpdate:modelValue': {} },
            key: (`${String(ctx.value.generation.value)}:${String(fieldSeed.value.key.value)}`),
            defaultValue: (fieldSeed.value.seed.value),
            disabled: (ctx.value.disabled.value),
            invalid: (!!fieldIssue.value),
        }, ...__VLS_functionalComponentArgsRest(__VLS_1));
        let __VLS_5;
        const __VLS_6 = {
            /** @type {typeof __VLS_5.'update:modelValue'} */
            'onUpdate:modelValue': (onField),
        };
        void __VLS_6;
        var __VLS_3;
        var __VLS_4;
        const { default: __VLS_7 } = __VLS_nonNull(__VLS_3.slots);
        const __VLS_8 = GhostSelectTrigger || GhostSelectTrigger;
        // @ts-ignore
        const __VLS_9 = __VLS_asFunctionalComponent1(__VLS_8, new __VLS_8({
            // @ts-ignore
            id: (ids.value.field), ...{ class: "ghost-select-trigger" }, 'aria-labelledby': (ids.value.fieldLabel), 'aria-describedby': (fieldIssue.value ? ids.value.fieldIssue : undefined),
        }));
        const __VLS_10 = __VLS_9({
            id: (ids.value.field),
            ...{ class: "ghost-select-trigger" },
            'aria-labelledby': (ids.value.fieldLabel),
            'aria-describedby': (fieldIssue.value ? ids.value.fieldIssue : undefined),
        }, ...__VLS_functionalComponentArgsRest(__VLS_9));
        /** @type {__VLS_StyleScopedClasses['ghost-select-trigger']} */ ;
        var __VLS_11;
        const { default: __VLS_13 } = __VLS_nonNull(__VLS_11.slots);
        const __VLS_14 = GhostSelectValue;
        // @ts-ignore
        const __VLS_15 = __VLS_asFunctionalComponent1(__VLS_14, new __VLS_14({
        // @ts-ignore
        }));
        const __VLS_16 = __VLS_15({}, ...__VLS_functionalComponentArgsRest(__VLS_15));
        // @ts-ignore
        [ctx, ctx, ctx, ctx, ctx, ctx, ctx, index, depth, fieldIssue, fieldIssue, fieldIssue, fieldIssue, fieldIssue, operatorIssue, operatorIssue, operatorIssue, valueIssue, valueIssue, valueIssue, unavailable, editable, editable, readonlyDescribedBy, fieldText, operatorText, valueText, valueText, ids, ids, ids, ids, ids, ids, ids, fieldSeed, fieldSeed,];
        const __VLS_19 = GhostSelectContent || GhostSelectContent;
        // @ts-ignore
        const __VLS_20 = __VLS_asFunctionalComponent1(__VLS_19, new __VLS_19({
            // @ts-ignore
            ...{ class: "ghost-query-builder-listbox" },
        }));
        const __VLS_21 = __VLS_20({
            ...{ class: "ghost-query-builder-listbox" },
        }, ...__VLS_functionalComponentArgsRest(__VLS_20));
        /** @type {__VLS_StyleScopedClasses['ghost-query-builder-listbox']} */ ;
        var __VLS_22;
        const { default: __VLS_24 } = __VLS_nonNull(__VLS_22.slots);
        if (unavailable.value && __VLS_ctx.rule.field !== null) {
            const __VLS_25 = GhostSelectOption || GhostSelectOption;
            // @ts-ignore
            const __VLS_26 = __VLS_asFunctionalComponent1(__VLS_25, new __VLS_25({
                // @ts-ignore
                value: (__VLS_ctx.rule.field), disabled: true,
            }));
            const __VLS_27 = __VLS_26({
                value: (__VLS_ctx.rule.field),
                disabled: true,
            }, ...__VLS_functionalComponentArgsRest(__VLS_26));
            var __VLS_28;
            const { default: __VLS_30 } = __VLS_nonNull(__VLS_28.slots);
            (__VLS_unwrap(fieldText, {}));
            // @ts-ignore
            [unavailable, fieldText, rule, rule,];
        }
        const __VLS_31 = __VLS_tryAsConstant((ctx.value.offeredFields.value));
        for (const [offered] of __VLS_vFor(__VLS_nonNull(__VLS_31))) {
            const __VLS_32 = GhostSelectOption || GhostSelectOption;
            // @ts-ignore
            const __VLS_33 = __VLS_asFunctionalComponent1(__VLS_32, new __VLS_32({
                // @ts-ignore
                key: (offered.id), value: (offered.id),
            }));
            const __VLS_34 = __VLS_33({
                key: (offered.id),
                value: (offered.id),
            }, ...__VLS_functionalComponentArgsRest(__VLS_33));
            var __VLS_35;
            const { default: __VLS_37 } = __VLS_nonNull(__VLS_35.slots);
            (offered.label);
            // @ts-ignore
            [ctx,];
            // @ts-ignore
            [];
        }
        // @ts-ignore
        [];
        // @ts-ignore
        [];
        if (fieldIssue.value) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
                id: (ids.value.fieldIssue),
                'data-part': "issue",
            });
            (ctx.value.issueText(fieldIssue.value));
        }
        if (unavailable.value) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                'data-part': "operator",
            });
            (__VLS_unwrap(operatorText, {}));
            if (valueText.value) {
                __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                    'data-part': "value",
                });
                (valueText.value);
            }
        }
        else if (usable.value) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                'data-part': "operator",
            });
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                id: (ids.value.operatorLabel),
                'data-part': "label",
            });
            (ctx.value.message('operatorLabel'));
            const __VLS_38 = GhostSelect || GhostSelect;
            // @ts-ignore
            const __VLS_39 = __VLS_asFunctionalComponent1(__VLS_38, new __VLS_38({
                // @ts-ignore
                ...{ 'onUpdate:modelValue': {} }, key: (`${String(ctx.value.generation.value)}:${String(operatorSeed.value.key.value)}`), defaultValue: (operatorSeed.value.seed.value), disabled: (ctx.value.disabled.value), invalid: (!!operatorIssue.value),
            }));
            const __VLS_40 = __VLS_39({
                ...{ 'onUpdate:modelValue': {} },
                key: (`${String(ctx.value.generation.value)}:${String(operatorSeed.value.key.value)}`),
                defaultValue: (operatorSeed.value.seed.value),
                disabled: (ctx.value.disabled.value),
                invalid: (!!operatorIssue.value),
            }, ...__VLS_functionalComponentArgsRest(__VLS_39));
            let __VLS_43;
            const __VLS_44 = {
                /** @type {typeof __VLS_43.'update:modelValue'} */
                'onUpdate:modelValue': (onOperator),
            };
            void __VLS_44;
            var __VLS_41;
            var __VLS_42;
            const { default: __VLS_45 } = __VLS_nonNull(__VLS_41.slots);
            const __VLS_46 = GhostSelectTrigger || GhostSelectTrigger;
            // @ts-ignore
            const __VLS_47 = __VLS_asFunctionalComponent1(__VLS_46, new __VLS_46({
                // @ts-ignore
                id: (ids.value.operator), ...{ class: "ghost-select-trigger" }, 'aria-labelledby': (ids.value.operatorLabel), 'aria-describedby': (operatorIssue.value ? ids.value.operatorIssue : undefined),
            }));
            const __VLS_48 = __VLS_47({
                id: (ids.value.operator),
                ...{ class: "ghost-select-trigger" },
                'aria-labelledby': (ids.value.operatorLabel),
                'aria-describedby': (operatorIssue.value ? ids.value.operatorIssue : undefined),
            }, ...__VLS_functionalComponentArgsRest(__VLS_47));
            /** @type {__VLS_StyleScopedClasses['ghost-select-trigger']} */ ;
            var __VLS_49;
            const { default: __VLS_51 } = __VLS_nonNull(__VLS_49.slots);
            const __VLS_52 = GhostSelectValue;
            // @ts-ignore
            const __VLS_53 = __VLS_asFunctionalComponent1(__VLS_52, new __VLS_52({
            // @ts-ignore
            }));
            const __VLS_54 = __VLS_53({}, ...__VLS_functionalComponentArgsRest(__VLS_53));
            // @ts-ignore
            [ctx, ctx, ctx, ctx, fieldIssue, fieldIssue, operatorIssue, operatorIssue, unavailable, operatorText, valueText, valueText, ids, ids, ids, ids, ids, usable, operatorSeed, operatorSeed,];
            const __VLS_57 = GhostSelectContent || GhostSelectContent;
            // @ts-ignore
            const __VLS_58 = __VLS_asFunctionalComponent1(__VLS_57, new __VLS_57({
                // @ts-ignore
                ...{ class: "ghost-query-builder-listbox" },
            }));
            const __VLS_59 = __VLS_58({
                ...{ class: "ghost-query-builder-listbox" },
            }, ...__VLS_functionalComponentArgsRest(__VLS_58));
            /** @type {__VLS_StyleScopedClasses['ghost-query-builder-listbox']} */ ;
            var __VLS_60;
            const { default: __VLS_62 } = __VLS_nonNull(__VLS_60.slots);
            const __VLS_63 = __VLS_tryAsConstant((__VLS_unwrap(operators, {})));
            for (const [operator] of __VLS_vFor(__VLS_nonNull(__VLS_63))) {
                const __VLS_64 = GhostSelectOption || GhostSelectOption;
                // @ts-ignore
                const __VLS_65 = __VLS_asFunctionalComponent1(__VLS_64, new __VLS_64({
                    // @ts-ignore
                    key: (operator), value: (operator), disabled: (!info.value?.operators.includes(operator)),
                }));
                const __VLS_66 = __VLS_65({
                    key: (operator),
                    value: (operator),
                    disabled: (!info.value?.operators.includes(operator)),
                }, ...__VLS_functionalComponentArgsRest(__VLS_65));
                var __VLS_67;
                const { default: __VLS_69 } = __VLS_nonNull(__VLS_67.slots);
                (ctx.value.operatorText(operator, field.value?.type));
                // @ts-ignore
                [ctx, operators, info, field,];
                // @ts-ignore
                [];
            }
            // @ts-ignore
            [];
            // @ts-ignore
            [];
            if (operatorIssue.value) {
                __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
                    id: (ids.value.operatorIssue),
                    'data-part': "issue",
                });
                (ctx.value.issueText(operatorIssue.value));
            }
            if (takesValue.value) {
                __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                    'data-part': "value",
                });
                __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                    id: (ids.value.valueLabel),
                    'data-part': "label",
                });
                (ctx.value.message('valueLabel'));
                if (ctx.value.valueSlot()) {
                    let __VLS_70;
                    /** @ts-ignore @type { | typeof ValueSlotOutlet} */
                    ValueSlotOutlet;
                    // @ts-ignore
                    const __VLS_71 = __VLS_asFunctionalComponent1(__VLS_70, new __VLS_70({
                        // @ts-ignore
                        key: (__VLS_unwrap(editorKey, {})),
                    }));
                    const __VLS_72 = __VLS_71({
                        key: (__VLS_unwrap(editorKey, {})),
                    }, ...__VLS_functionalComponentArgsRest(__VLS_71));
                }
                else {
                    const __VLS_75 = (__VLS_unwrap(queryBuilderDefaultEditor, {}));
                    // @ts-ignore
                    const __VLS_76 = __VLS_asFunctionalComponent1(__VLS_75, new __VLS_75({
                        // @ts-ignore
                        key: (__VLS_unwrap(editorKey, {})),
                    }));
                    const __VLS_77 = __VLS_76({
                        key: (__VLS_unwrap(editorKey, {})),
                    }, ...__VLS_functionalComponentArgsRest(__VLS_76));
                }
                if (valueIssue.value) {
                    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
                        id: (ids.value.valueIssue),
                        'data-part': "issue",
                    });
                    (ctx.value.issueText(valueIssue.value));
                }
            }
        }
        if (ctx.value.itemActions()) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                id: (ids.value.actions),
                'data-part': "item-actions",
            });
            const __VLS_80 = (ctx.value.itemActions());
            // @ts-ignore
            const __VLS_81 = __VLS_asFunctionalComponent1(__VLS_80, new __VLS_80({
                // @ts-ignore
                node: (__VLS_ctx.rule), name: (ctx.value.message('ruleName')(__VLS_ctx.index)), summary: (__VLS_unwrap(summary, {})),
            }));
            const __VLS_82 = __VLS_81({
                node: (__VLS_ctx.rule),
                name: (ctx.value.message('ruleName')(__VLS_ctx.index)),
                summary: (__VLS_unwrap(summary, {})),
            }, ...__VLS_functionalComponentArgsRest(__VLS_81));
        }
        __VLS_asFunctionalElement1(__VLS_intrinsics.button, __VLS_intrinsics.button)({
            ...{ onClick: (...[$event]) => {
                    void $event;
                    if (!!(!editable.value))
                        throw 0;
                    return (ctx.value.removeNode(__VLS_ctx.rule.id));
                    // @ts-ignore
                    [ctx, ctx, ctx, ctx, ctx, ctx, ctx, ctx, index, operatorIssue, operatorIssue, valueIssue, valueIssue, ids, ids, ids, ids, rule, rule, takesValue, editorKey, editorKey, queryBuilderDefaultEditor, summary,];
                } },
            id: (ids.value.remove),
            type: "button",
            ...{ class: "ghost-button" },
            'data-part': "remove",
            'data-tone': "neutral",
            'aria-label': (ctx.value.message('removeRule')(__VLS_ctx.index, __VLS_unwrap(summary, {}))),
            disabled: (ctx.value.disabled.value),
        });
        /** @type {__VLS_StyleScopedClasses['ghost-button']} */ ;
        (ctx.value.message('removeRuleLabel'));
    }
    // @ts-ignore
    [ctx, ctx, ctx, index, ids, summary,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({
    __typeProps: {},
});
export default {};
