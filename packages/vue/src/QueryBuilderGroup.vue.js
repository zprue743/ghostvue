import { computed, inject } from 'vue';
import GhostCheckbox from './GhostCheckbox.vue';
import GhostRadioGroup from './GhostRadioGroup.vue';
import GhostRadioGroupItem from './GhostRadioGroupItem.vue';
import QueryBuilderRule from './QueryBuilderRule.vue';
import { queryBuilderContextKey, queryChildPath, queryNodeDomIds, } from './query-builder-context';
const { defineProps, } = {};
const props = defineProps();
const injected = inject(queryBuilderContextKey);
if (!injected)
    throw new Error('QueryBuilderGroup must be used inside GhostQueryBuilder');
const ctx = injected;
const isRoot = computed(() => props.depth === 1);
const ids = computed(() => queryNodeDomIds(ctx.baseId.value, props.group.id));
const issue = computed(() => ctx.shownIssuesByNode.value.get(props.group.id)?.group);
const empty = computed(() => props.group.children.length === 0);
const combinatorText = computed(() => props.group.combinator === 'and'
    ? ctx.message('combinatorAnd')
    : ctx.message('combinatorOr'));
const heading = computed(() => ctx.groupNames.value.get(props.group.id));
const connector = computed(() => ctx.message('connector')(props.group.combinator));
/*
 * NOT is disabled while the group is empty (NOT on an empty group would match
 * nothing). A restored empty negated group keeps it enabled so the user can
 * turn NOT off, as its `group-empty` message asks.
 */
const notDisabled = computed(() => ctx.disabled.value || (empty.value && !props.group.not));
const canAddGroup = computed(() => props.depth < ctx.maxDepth.value);
function onCombinator(value) {
    if (value === 'and' || value === 'or')
        ctx.setCombinator(props.group.id, value);
}
function onNot(value) {
    ctx.setNot(props.group.id, value);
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
    __VLS_withDotValue(isRoot, {});
    __VLS_withDotValue(ids, {});
    __VLS_withDotValue(issue, {});
    __VLS_withDotValue(ctx, {});
    __VLS_withDotValue(empty, {});
    __VLS_withDotValue(canAddGroup, {});
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        'data-part': "group",
        role: (isRoot.value ? undefined : 'group'),
        'aria-labelledby': (isRoot.value ? undefined : ids.value.name),
        'aria-describedby': (!isRoot.value && issue.value ? ids.value.groupIssue : undefined),
        'data-combinator': (__VLS_ctx.group.combinator),
        'data-negated': (__VLS_ctx.group.not ? '' : undefined),
        'data-depth': (__VLS_ctx.depth),
        'data-invalid': (issue.value ? '' : undefined),
    });
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        'data-part': "group-header",
    });
    if (!isRoot.value) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            id: (ids.value.name),
            'data-part': "group-name",
        });
        (__VLS_unwrap(heading, {}));
    }
    if (ctx.value.readonly.value) {
        if (isRoot.value) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                'data-part': "combinator",
            });
            (__VLS_unwrap(combinatorText, {}));
        }
        if (isRoot.value && __VLS_ctx.group.not) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                'data-part': "not",
            });
            (ctx.value.message('notLabel'));
        }
    }
    else {
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            'data-part': "combinator",
        });
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            id: (ids.value.combinatorLabel),
        });
        (ctx.value.message('combinatorLabel'));
        const __VLS_0 = GhostRadioGroup || GhostRadioGroup;
        // @ts-ignore
        const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
            // @ts-ignore
            ...{ 'onUpdate:modelValue': {} }, as: "div", orientation: "horizontal", name: (`${ids.value.combinatorLabel}-input`), modelValue: (__VLS_ctx.group.combinator), disabled: (ctx.value.disabled.value), 'aria-labelledby': (ids.value.combinatorLabel),
        }));
        const __VLS_2 = __VLS_1({
            ...{ 'onUpdate:modelValue': {} },
            as: "div",
            orientation: "horizontal",
            name: (`${ids.value.combinatorLabel}-input`),
            modelValue: (__VLS_ctx.group.combinator),
            disabled: (ctx.value.disabled.value),
            'aria-labelledby': (ids.value.combinatorLabel),
        }, ...__VLS_functionalComponentArgsRest(__VLS_1));
        let __VLS_5;
        const __VLS_6 = {
            /** @type {typeof __VLS_5.'update:modelValue'} */
            'onUpdate:modelValue': (onCombinator),
        };
        void __VLS_6;
        var __VLS_3;
        var __VLS_4;
        const { default: __VLS_7 } = __VLS_nonNull(__VLS_3.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({});
        const __VLS_8 = GhostRadioGroupItem;
        // @ts-ignore
        const __VLS_9 = __VLS_asFunctionalComponent1(__VLS_8, new __VLS_8({
            // @ts-ignore
            value: "and",
        }));
        const __VLS_10 = __VLS_9({
            value: "and",
        }, ...__VLS_functionalComponentArgsRest(__VLS_9));
        (ctx.value.message('combinatorAnd'));
        __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({});
        const __VLS_13 = GhostRadioGroupItem;
        // @ts-ignore
        const __VLS_14 = __VLS_asFunctionalComponent1(__VLS_13, new __VLS_13({
            // @ts-ignore
            value: "or",
        }));
        const __VLS_15 = __VLS_14({
            value: "or",
        }, ...__VLS_functionalComponentArgsRest(__VLS_14));
        (ctx.value.message('combinatorOr'));
        // @ts-ignore
        [isRoot, isRoot, isRoot, isRoot, isRoot, isRoot, ids, ids, ids, ids, ids, ids, issue, issue, group, group, group, group, depth, heading, ctx, ctx, ctx, ctx, ctx, ctx, combinatorText,];
        __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({
            'data-part': "not",
        });
        const __VLS_18 = GhostCheckbox;
        // @ts-ignore
        const __VLS_19 = __VLS_asFunctionalComponent1(__VLS_18, new __VLS_18({
            // @ts-ignore
            ...{ 'onUpdate:modelValue': {} }, modelValue: (__VLS_ctx.group.not), disabled: (__VLS_unwrap(notDisabled, {})),
        }));
        const __VLS_20 = __VLS_19({
            ...{ 'onUpdate:modelValue': {} },
            modelValue: (__VLS_ctx.group.not),
            disabled: (__VLS_unwrap(notDisabled, {})),
        }, ...__VLS_functionalComponentArgsRest(__VLS_19));
        let __VLS_23;
        const __VLS_24 = {
            /** @type {typeof __VLS_23.'update:modelValue'} */
            'onUpdate:modelValue': (onNot),
        };
        void __VLS_24;
        var __VLS_21;
        var __VLS_22;
        (ctx.value.message('notLabel'));
        if (!isRoot.value && ctx.value.itemActions()) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                id: (ids.value.actions),
                'data-part': "item-actions",
            });
            const __VLS_25 = (ctx.value.itemActions());
            // @ts-ignore
            const __VLS_26 = __VLS_asFunctionalComponent1(__VLS_25, new __VLS_25({
                // @ts-ignore
                node: (__VLS_ctx.group), name: (ctx.value.message('groupName')(__VLS_ctx.path)), summary: (__VLS_unwrap(combinatorText, {})),
            }));
            const __VLS_27 = __VLS_26({
                node: (__VLS_ctx.group),
                name: (ctx.value.message('groupName')(__VLS_ctx.path)),
                summary: (__VLS_unwrap(combinatorText, {})),
            }, ...__VLS_functionalComponentArgsRest(__VLS_26));
        }
        if (!isRoot.value) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.button, __VLS_intrinsics.button)({
                ...{ onClick: (...[$event]) => {
                        void $event;
                        if (!!(ctx.value.readonly.value))
                            throw 0;
                        if (!(!isRoot.value))
                            throw 0;
                        return (ctx.value.removeNode(__VLS_ctx.group.id));
                        // @ts-ignore
                        [isRoot, isRoot, ids, group, group, group, ctx, ctx, ctx, ctx, ctx, combinatorText, notDisabled, path,];
                    } },
                id: (ids.value.remove),
                type: "button",
                ...{ class: "ghost-button" },
                'data-part': "remove",
                'data-tone': "neutral",
                disabled: (ctx.value.disabled.value),
            });
            /** @type {__VLS_StyleScopedClasses['ghost-button']} */ ;
            (ctx.value.message('removeGroup')(__VLS_ctx.path));
        }
    }
    if (!empty.value) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.ul, __VLS_intrinsics.ul)({
            'data-part': "children",
        });
        const __VLS_30 = __VLS_tryAsConstant((__VLS_ctx.group.children));
        for (const [child, index] of __VLS_vFor(__VLS_nonNull(__VLS_30))) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.li, __VLS_intrinsics.li)({
                id: (__VLS_unwrap(queryNodeDomIds, {})(ctx.value.baseId.value, child.id).item),
                key: (child.id),
            });
            if (index > 0) {
                __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                    'data-part': "connector",
                    'aria-hidden': "true",
                });
                (__VLS_unwrap(connector, {}));
            }
            if (child.kind === 'group') {
                let __VLS_31;
                /** @ts-ignore @type { | typeof __VLS_components.QueryBuilderGroup} */
                QueryBuilderGroup;
                // @ts-ignore
                const __VLS_32 = __VLS_asFunctionalComponent1(__VLS_31, new __VLS_31({
                    // @ts-ignore
                    group: (child), depth: (__VLS_ctx.depth + 1), path: (__VLS_unwrap(queryChildPath, {})(__VLS_ctx.path, index)),
                }));
                const __VLS_33 = __VLS_32({
                    group: (child),
                    depth: (__VLS_ctx.depth + 1),
                    path: (__VLS_unwrap(queryChildPath, {})(__VLS_ctx.path, index)),
                }, ...__VLS_functionalComponentArgsRest(__VLS_32));
            }
            else {
                const __VLS_36 = QueryBuilderRule;
                // @ts-ignore
                const __VLS_37 = __VLS_asFunctionalComponent1(__VLS_36, new __VLS_36({
                    // @ts-ignore
                    rule: (child), depth: (__VLS_ctx.depth + 1), index: (index + 1),
                }));
                const __VLS_38 = __VLS_37({
                    rule: (child),
                    depth: (__VLS_ctx.depth + 1),
                    index: (index + 1),
                }, ...__VLS_functionalComponentArgsRest(__VLS_37));
            }
            // @ts-ignore
            [ids, group, depth, depth, ctx, ctx, ctx, path, path, empty, queryNodeDomIds, connector, queryChildPath,];
        }
    }
    if (isRoot.value && empty.value) {
        if (ctx.value.emptySlot()) {
            const __VLS_41 = (ctx.value.emptySlot());
            // @ts-ignore
            const __VLS_42 = __VLS_asFunctionalComponent1(__VLS_41, new __VLS_41({
            // @ts-ignore
            }));
            const __VLS_43 = __VLS_42({}, ...__VLS_functionalComponentArgsRest(__VLS_42));
        }
        else {
            __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
                'data-part': "empty",
            });
            (ctx.value.message('emptyRoot'));
        }
    }
    if (issue.value) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            id: (ids.value.groupIssue),
            'data-part': "issue",
        });
        (ctx.value.issueText(issue.value));
    }
    if (!ctx.value.readonly.value) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.button, __VLS_intrinsics.button)({
            ...{ onClick: (...[$event]) => {
                    void $event;
                    if (!(!ctx.value.readonly.value))
                        throw 0;
                    return (ctx.value.addRule(__VLS_ctx.group.id));
                    // @ts-ignore
                    [isRoot, ids, issue, issue, group, ctx, ctx, ctx, ctx, ctx, ctx, empty,];
                } },
            id: (ids.value.addRule),
            type: "button",
            ...{ class: "ghost-button" },
            'data-part': "add-rule",
            'data-tone': "neutral",
            disabled: (ctx.value.disabled.value),
            'aria-describedby': (issue.value ? ids.value.groupIssue : undefined),
        });
        /** @type {__VLS_StyleScopedClasses['ghost-button']} */ ;
        (ctx.value.message('addRule'));
        if (canAddGroup.value) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.button, __VLS_intrinsics.button)({
                ...{ onClick: (...[$event]) => {
                        void $event;
                        if (!(!ctx.value.readonly.value))
                            throw 0;
                        if (!(canAddGroup.value))
                            throw 0;
                        return (ctx.value.addGroup(__VLS_ctx.group.id));
                        // @ts-ignore
                        [ids, ids, issue, group, ctx, ctx, ctx, canAddGroup,];
                    } },
                id: (ids.value.addGroup),
                type: "button",
                ...{ class: "ghost-button" },
                'data-part': "add-group",
                'data-tone': "neutral",
                disabled: (ctx.value.disabled.value),
            });
            /** @type {__VLS_StyleScopedClasses['ghost-button']} */ ;
            (ctx.value.message('addGroup'));
        }
    }
    // @ts-ignore
    [ids, ctx, ctx,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({
    __typeProps: {},
});
export default {};
