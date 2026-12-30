import { computed, onBeforeUnmount, ref } from 'vue';
import { GhostCard, GhostTree, GhostTreeGroup, GhostTreeItem, GhostTreeTrigger, } from '@ghostvue/themes';
const permissions = ref([
    {
        value: 'billing',
        label: 'Billing',
        children: [
            { value: 'billing/view', label: 'View invoices' },
            { value: 'billing/pay', label: 'Pay invoices' },
            { value: 'billing/close', label: 'Close the account', disabled: true },
        ],
    },
    {
        value: 'members',
        label: 'Members',
        children: [
            { value: 'members/invite', label: 'Invite people' },
            { value: 'members/remove', label: 'Remove people' },
        ],
    },
    { value: 'reports', label: 'Reports', loads: true },
]);
const open = ref(['billing']);
const isLoading = (node) => open.value.includes(node.value) && node.loads === true && !node.children;
// Only the ends of the tree are stored. A parent is what its children say, so
// the two can never disagree. A branch that has not loaded is an end for now.
const granted = ref(['billing/view', 'members/invite', 'members/remove']);
function ends(node) {
    return node.children ? node.children.flatMap(ends) : [node];
}
function find(value, nodes) {
    for (const node of nodes) {
        const found = node.value === value ? node : find(value, node.children ?? []);
        if (found) {
            return found;
        }
    }
    return undefined;
}
function stateOf(node) {
    const all = ends(node);
    const count = all.filter(({ value }) => granted.value.includes(value)).length;
    return count === 0 ? 'none' : count === all.length ? 'all' : 'some';
}
/** What is granted after a check on one row, which covers all rows below it. */
function cascade(value, selected) {
    const node = find(value, permissions.value);
    // A disabled permission keeps its state.
    const own = (node ? ends(node) : [])
        .filter(({ disabled }) => !disabled)
        .map((end) => end.value);
    // With a disabled permission off, its parent stays partly checked and always
    // asks to be checked. Once nothing is left to check, clear the rest instead.
    const check = selected && own.some((end) => !granted.value.includes(end));
    const others = granted.value.filter((end) => !own.includes(end));
    return check ? [...others, ...own] : others;
}
const checked = computed(() => {
    const list = (nodes) => nodes.flatMap((node) => [
        ...(stateOf(node) === 'all' ? [node.value] : []),
        ...list(node.children ?? []),
    ]);
    return list(permissions.value);
});
let timer;
onBeforeUnmount(() => {
    clearTimeout(timer);
});
/** Stands in for a request that starts when the branch is first opened. */
function load(value) {
    const node = find(value, permissions.value);
    if (!node?.loads || node.children || timer !== undefined) {
        return;
    }
    timer = setTimeout(() => {
        node.children = [
            { value: 'reports/view', label: 'View reports' },
            { value: 'reports/export', label: 'Export reports' },
        ];
        // Children that load under a checked parent start checked.
        if (granted.value.includes(value)) {
            granted.value = [
                ...granted.value.filter((end) => end !== value),
                ...ends(node).map((end) => end.value),
            ];
        }
    }, 600);
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(granted, {});
    void {};
    /** @type {__VLS_StyleScopedClasses['role-permissions__chevron']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostCard | typeof GhostCard} */
    GhostCard;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ...{ class: "role-permissions" },
    }));
    const __VLS_2 = __VLS_1({
        ...{ class: "role-permissions" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    /** @type {__VLS_StyleScopedClasses['role-permissions']} */ ;
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    {
        const { header: __VLS_6 } = __VLS_nonNull(__VLS_3.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.h2, __VLS_intrinsics.h2)({
            ...{ class: "role-permissions__title" },
        });
        /** @type {__VLS_StyleScopedClasses['role-permissions__title']} */ ;
    }
    let __VLS_7;
    /** @ts-ignore @type { | typeof GhostTree | typeof GhostTree} */
    GhostTree;
    // @ts-ignore
    const __VLS_8 = __VLS_asFunctionalComponent1(__VLS_7, new __VLS_7({
        // @ts-ignore
        ...{ 'onSelect': {} }, ...{ 'onToggle': {} }, expanded: (__VLS_unwrap(open, {})), modelValue: (__VLS_unwrap(checked, {})), selectionMode: "multiple", checkable: true, expandOnClick: (false), 'aria-label': "Permissions", ...{ class: "role-permissions__tree" },
    }));
    const __VLS_9 = __VLS_8({
        ...{ 'onSelect': {} },
        ...{ 'onToggle': {} },
        expanded: (__VLS_unwrap(open, {})),
        modelValue: (__VLS_unwrap(checked, {})),
        selectionMode: "multiple",
        checkable: true,
        expandOnClick: (false),
        'aria-label': "Permissions",
        ...{ class: "role-permissions__tree" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_8));
    let __VLS_12;
    const __VLS_13 = {
        /** @type {typeof __VLS_12.select} */
        onSelect: (({ value, selected }) => (granted.value = cascade(value, selected))),
    };
    void __VLS_13;
    const __VLS_14 = {
        /** @type {typeof __VLS_12.toggle} */
        onToggle: (({ value }) => load(value)),
    };
    void __VLS_14;
    /** @type {__VLS_StyleScopedClasses['role-permissions__tree']} */ ;
    var __VLS_10;
    var __VLS_11;
    const { default: __VLS_15 } = __VLS_nonNull(__VLS_10.slots);
    const __VLS_16 = __VLS_tryAsConstant((__VLS_unwrap(permissions, {})));
    for (const [group] of __VLS_vFor(__VLS_nonNull(__VLS_16))) {
        let __VLS_17;
        /** @ts-ignore @type { | typeof GhostTreeItem | typeof GhostTreeItem} */
        GhostTreeItem;
        // @ts-ignore
        const __VLS_18 = __VLS_asFunctionalComponent1(__VLS_17, new __VLS_17({
            // @ts-ignore
            key: (group.value), value: (group.value), indeterminate: (stateOf(group) === 'some'), 'aria-busy': (__VLS_unwrap(isLoading, {})(group) ? 'true' : undefined),
        }));
        const __VLS_19 = __VLS_18({
            key: (group.value),
            value: (group.value),
            indeterminate: (stateOf(group) === 'some'),
            'aria-busy': (__VLS_unwrap(isLoading, {})(group) ? 'true' : undefined),
        }, ...__VLS_functionalComponentArgsRest(__VLS_18));
        var __VLS_20;
        {
            const { default: __VLS_22 } = __VLS_nonNull(__VLS_20.slots);
            const [{ expanded }] = __VLS_vSlot(__VLS_nonNull(__VLS_22));
            let __VLS_23;
            /** @ts-ignore @type { | typeof GhostTreeTrigger | typeof GhostTreeTrigger} */
            GhostTreeTrigger;
            // @ts-ignore
            const __VLS_24 = __VLS_asFunctionalComponent1(__VLS_23, new __VLS_23({
                // @ts-ignore
                action: "select",
            }));
            const __VLS_25 = __VLS_24({
                action: "select",
            }, ...__VLS_functionalComponentArgsRest(__VLS_24));
            var __VLS_26;
            const { default: __VLS_28 } = __VLS_nonNull(__VLS_26.slots);
            let __VLS_29;
            /** @ts-ignore @type { | typeof GhostTreeTrigger | typeof GhostTreeTrigger} */
            GhostTreeTrigger;
            // @ts-ignore
            const __VLS_30 = __VLS_asFunctionalComponent1(__VLS_29, new __VLS_29({
                // @ts-ignore
                ...{ 'onClick': {} }, action: "toggle", 'aria-hidden': "true", ...{ class: "role-permissions__chevron" },
            }));
            const __VLS_31 = __VLS_30({
                ...{ 'onClick': {} },
                action: "toggle",
                'aria-hidden': "true",
                ...{ class: "role-permissions__chevron" },
            }, ...__VLS_functionalComponentArgsRest(__VLS_30));
            let __VLS_34;
            const __VLS_35 = {
                /** @type {typeof __VLS_34.click} */
                onClick: () => { },
            };
            void __VLS_35;
            /** @type {__VLS_StyleScopedClasses['role-permissions__chevron']} */ ;
            var __VLS_32;
            var __VLS_33;
            const { default: __VLS_36 } = __VLS_nonNull(__VLS_32.slots);
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                'data-open': (expanded),
            });
            // @ts-ignore
            [open, checked, granted, permissions, isLoading,];
            (group.label);
            if (__VLS_unwrap(isLoading, {})(group)) {
            }
            // @ts-ignore
            [isLoading,];
            let __VLS_37;
            /** @ts-ignore @type { | typeof GhostTreeGroup | typeof GhostTreeGroup} */
            GhostTreeGroup;
            // @ts-ignore
            const __VLS_38 = __VLS_asFunctionalComponent1(__VLS_37, new __VLS_37({
            // @ts-ignore
            }));
            const __VLS_39 = __VLS_38({}, ...__VLS_functionalComponentArgsRest(__VLS_38));
            var __VLS_40;
            const { default: __VLS_42 } = __VLS_nonNull(__VLS_40.slots);
            const __VLS_43 = __VLS_tryAsConstant((group.children));
            for (const [permission] of __VLS_vFor(__VLS_nonNull(__VLS_43))) {
                let __VLS_44;
                /** @ts-ignore @type { | typeof GhostTreeItem | typeof GhostTreeItem} */
                GhostTreeItem;
                // @ts-ignore
                const __VLS_45 = __VLS_asFunctionalComponent1(__VLS_44, new __VLS_44({
                    // @ts-ignore
                    key: (permission.value), value: (permission.value), disabled: (permission.disabled ?? false),
                }));
                const __VLS_46 = __VLS_45({
                    key: (permission.value),
                    value: (permission.value),
                    disabled: (permission.disabled ?? false),
                }, ...__VLS_functionalComponentArgsRest(__VLS_45));
                var __VLS_47;
                const { default: __VLS_49 } = __VLS_nonNull(__VLS_47.slots);
                let __VLS_50;
                /** @ts-ignore @type { | typeof GhostTreeTrigger | typeof GhostTreeTrigger} */
                GhostTreeTrigger;
                // @ts-ignore
                const __VLS_51 = __VLS_asFunctionalComponent1(__VLS_50, new __VLS_50({
                    // @ts-ignore
                    ...{ class: "role-permissions__leaf" },
                }));
                const __VLS_52 = __VLS_51({
                    ...{ class: "role-permissions__leaf" },
                }, ...__VLS_functionalComponentArgsRest(__VLS_51));
                /** @type {__VLS_StyleScopedClasses['role-permissions__leaf']} */ ;
                var __VLS_53;
                const { default: __VLS_55 } = __VLS_nonNull(__VLS_53.slots);
                (permission.label);
                // @ts-ignore
                [];
                // @ts-ignore
                [];
                // @ts-ignore
                [];
            }
            // @ts-ignore
            [];
            // @ts-ignore
            [];
        }
        // @ts-ignore
        [];
    }
    // @ts-ignore
    [];
    {
        const { footer: __VLS_56 } = __VLS_nonNull(__VLS_3.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            ...{ class: "role-permissions__summary" },
            role: "status",
        });
        /** @type {__VLS_StyleScopedClasses['role-permissions__summary']} */ ;
        (granted.value.length);
        // @ts-ignore
        [granted,];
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
