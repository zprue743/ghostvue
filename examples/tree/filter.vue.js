import { computed, ref, watch } from 'vue';
import { GhostCard, GhostInput, GhostTree, GhostTreeGroup, GhostTreeItem, GhostTreeTrigger, } from '@ghostvue/themes';
const pages = [
    {
        value: 'account',
        label: 'Account',
        children: [
            {
                value: 'account/security',
                label: 'Security',
                children: [
                    { value: 'account/security/passkeys', label: 'Passkeys' },
                    { value: 'account/security/sessions', label: 'Active sessions' },
                ],
            },
            { value: 'account/profile', label: 'Profile' },
        ],
    },
    {
        value: 'workspace',
        label: 'Workspace',
        children: [
            {
                value: 'workspace/access',
                label: 'Access',
                children: [
                    { value: 'workspace/access/roles', label: 'Roles' },
                    { value: 'workspace/access/keys', label: 'API keys' },
                ],
            },
            { value: 'workspace/billing', label: 'Billing' },
        ],
    },
];
const query = ref('');
const needle = computed(() => query.value.trim().toLowerCase());
const selected = ref('account/profile');
function matches(page) {
    return page.label.toLowerCase().includes(needle.value);
}
/** The matching pages and the ones above them. */
function onlyMatches(list) {
    return list.flatMap(({ children, ...page }) => {
        const below = onlyMatches(children ?? []);
        if (below.length > 0) {
            return [{ ...page, children: below }];
        }
        return matches(page) ? [page] : [];
    });
}
function flat(list) {
    return list.flatMap((page) => [page, ...flat(page.children ?? [])]);
}
const visible = computed(() => (needle.value ? onlyMatches(pages) : pages));
const count = computed(() => flat(visible.value).filter(matches).length);
// Two lists. A query opens and closes only the second one, so clearing it
// brings back the branches as they were.
const expanded = ref(['account']);
const expandedMatches = ref([]);
watch(needle, () => {
    expandedMatches.value = flat(visible.value)
        .filter(({ children }) => children)
        .map(({ value }) => value);
});
const open = computed({
    get: () => (needle.value ? expandedMatches.value : expanded.value),
    set: (values) => {
        if (needle.value) {
            expandedMatches.value = values;
        }
        else {
            expanded.value = values;
        }
    },
});
const status = computed(() => {
    if (!needle.value) {
        return '';
    }
    return count.value === 1
        ? '1 page found'
        : `${String(count.value)} pages found`;
});
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(visible, {});
    void {};
    /** @type {__VLS_StyleScopedClasses['settings-pages__mark']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostCard | typeof GhostCard} */
    GhostCard;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ...{ class: "settings-pages" },
    }));
    const __VLS_2 = __VLS_1({
        ...{ class: "settings-pages" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    /** @type {__VLS_StyleScopedClasses['settings-pages']} */ ;
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    {
        const { header: __VLS_6 } = __VLS_nonNull(__VLS_3.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({
            ...{ class: "settings-pages__field" },
        });
        /** @type {__VLS_StyleScopedClasses['settings-pages__field']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({});
        let __VLS_7;
        /** @ts-ignore @type { | typeof GhostInput} */
        GhostInput;
        // @ts-ignore
        const __VLS_8 = __VLS_asFunctionalComponent1(__VLS_7, new __VLS_7({
            // @ts-ignore
            modelValue: (__VLS_unwrap(query, {})), type: "search", block: true,
        }));
        const __VLS_9 = __VLS_8({
            modelValue: (__VLS_unwrap(query, {})),
            type: "search",
            block: true,
        }, ...__VLS_functionalComponentArgsRest(__VLS_8));
        // @ts-ignore
        [query,];
    }
    if (visible.value.length > 0) {
        let __VLS_12;
        /** @ts-ignore @type { | typeof GhostTree | typeof GhostTree} */
        GhostTree;
        // @ts-ignore
        const __VLS_13 = __VLS_asFunctionalComponent1(__VLS_12, new __VLS_12({
            // @ts-ignore
            modelValue: (__VLS_unwrap(selected, {})), expanded: (__VLS_unwrap(open, {})), 'aria-label': "Settings",
        }));
        const __VLS_14 = __VLS_13({
            modelValue: (__VLS_unwrap(selected, {})),
            expanded: (__VLS_unwrap(open, {})),
            'aria-label': "Settings",
        }, ...__VLS_functionalComponentArgsRest(__VLS_13));
        var __VLS_15;
        const { default: __VLS_17 } = __VLS_nonNull(__VLS_15.slots);
        const __VLS_18 = __VLS_tryAsConstant((visible.value));
        for (const [area] of __VLS_vFor(__VLS_nonNull(__VLS_18))) {
            let __VLS_19;
            /** @ts-ignore @type { | typeof GhostTreeItem | typeof GhostTreeItem} */
            GhostTreeItem;
            // @ts-ignore
            const __VLS_20 = __VLS_asFunctionalComponent1(__VLS_19, new __VLS_19({
                // @ts-ignore
                key: (area.value), value: (area.value),
            }));
            const __VLS_21 = __VLS_20({
                key: (area.value),
                value: (area.value),
            }, ...__VLS_functionalComponentArgsRest(__VLS_20));
            var __VLS_22;
            {
                const { default: __VLS_24 } = __VLS_nonNull(__VLS_22.slots);
                const [{ expanded: areaOpen }] = __VLS_vSlot(__VLS_nonNull(__VLS_24));
                let __VLS_25;
                /** @ts-ignore @type { | typeof GhostTreeTrigger | typeof GhostTreeTrigger} */
                GhostTreeTrigger;
                // @ts-ignore
                const __VLS_26 = __VLS_asFunctionalComponent1(__VLS_25, new __VLS_25({
                // @ts-ignore
                }));
                const __VLS_27 = __VLS_26({}, ...__VLS_functionalComponentArgsRest(__VLS_26));
                var __VLS_28;
                const { default: __VLS_30 } = __VLS_nonNull(__VLS_28.slots);
                __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                    ...{ class: "settings-pages__mark" },
                    'aria-hidden': "true",
                    'data-open': (areaOpen),
                });
                /** @type {__VLS_StyleScopedClasses['settings-pages__mark']} */ ;
                (area.children ? '›' : '');
                (area.label);
                // @ts-ignore
                [visible, visible, selected, open,];
                if (area.children) {
                    let __VLS_31;
                    /** @ts-ignore @type { | typeof GhostTreeGroup | typeof GhostTreeGroup} */
                    GhostTreeGroup;
                    // @ts-ignore
                    const __VLS_32 = __VLS_asFunctionalComponent1(__VLS_31, new __VLS_31({
                    // @ts-ignore
                    }));
                    const __VLS_33 = __VLS_32({}, ...__VLS_functionalComponentArgsRest(__VLS_32));
                    var __VLS_34;
                    const { default: __VLS_36 } = __VLS_nonNull(__VLS_34.slots);
                    const __VLS_37 = __VLS_tryAsConstant((area.children));
                    for (const [topic] of __VLS_vFor(__VLS_nonNull(__VLS_37))) {
                        let __VLS_38;
                        /** @ts-ignore @type { | typeof GhostTreeItem | typeof GhostTreeItem} */
                        GhostTreeItem;
                        // @ts-ignore
                        const __VLS_39 = __VLS_asFunctionalComponent1(__VLS_38, new __VLS_38({
                            // @ts-ignore
                            key: (topic.value), value: (topic.value),
                        }));
                        const __VLS_40 = __VLS_39({
                            key: (topic.value),
                            value: (topic.value),
                        }, ...__VLS_functionalComponentArgsRest(__VLS_39));
                        var __VLS_41;
                        {
                            const { default: __VLS_43 } = __VLS_nonNull(__VLS_41.slots);
                            const [{ expanded: topicOpen }] = __VLS_vSlot(__VLS_nonNull(__VLS_43));
                            let __VLS_44;
                            /** @ts-ignore @type { | typeof GhostTreeTrigger | typeof GhostTreeTrigger} */
                            GhostTreeTrigger;
                            // @ts-ignore
                            const __VLS_45 = __VLS_asFunctionalComponent1(__VLS_44, new __VLS_44({
                            // @ts-ignore
                            }));
                            const __VLS_46 = __VLS_45({}, ...__VLS_functionalComponentArgsRest(__VLS_45));
                            var __VLS_47;
                            const { default: __VLS_49 } = __VLS_nonNull(__VLS_47.slots);
                            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                                ...{ class: "settings-pages__mark" },
                                'aria-hidden': "true",
                                'data-open': (topicOpen),
                            });
                            /** @type {__VLS_StyleScopedClasses['settings-pages__mark']} */ ;
                            (topic.children ? '›' : '');
                            (topic.label);
                            // @ts-ignore
                            [];
                            if (topic.children) {
                                let __VLS_50;
                                /** @ts-ignore @type { | typeof GhostTreeGroup | typeof GhostTreeGroup} */
                                GhostTreeGroup;
                                // @ts-ignore
                                const __VLS_51 = __VLS_asFunctionalComponent1(__VLS_50, new __VLS_50({
                                // @ts-ignore
                                }));
                                const __VLS_52 = __VLS_51({}, ...__VLS_functionalComponentArgsRest(__VLS_51));
                                var __VLS_53;
                                const { default: __VLS_55 } = __VLS_nonNull(__VLS_53.slots);
                                const __VLS_56 = __VLS_tryAsConstant((topic.children));
                                for (const [page] of __VLS_vFor(__VLS_nonNull(__VLS_56))) {
                                    let __VLS_57;
                                    /** @ts-ignore @type { | typeof GhostTreeItem | typeof GhostTreeItem} */
                                    GhostTreeItem;
                                    // @ts-ignore
                                    const __VLS_58 = __VLS_asFunctionalComponent1(__VLS_57, new __VLS_57({
                                        // @ts-ignore
                                        key: (page.value), value: (page.value),
                                    }));
                                    const __VLS_59 = __VLS_58({
                                        key: (page.value),
                                        value: (page.value),
                                    }, ...__VLS_functionalComponentArgsRest(__VLS_58));
                                    var __VLS_60;
                                    const { default: __VLS_62 } = __VLS_nonNull(__VLS_60.slots);
                                    let __VLS_63;
                                    /** @ts-ignore @type { | typeof GhostTreeTrigger | typeof GhostTreeTrigger} */
                                    GhostTreeTrigger;
                                    // @ts-ignore
                                    const __VLS_64 = __VLS_asFunctionalComponent1(__VLS_63, new __VLS_63({
                                    // @ts-ignore
                                    }));
                                    const __VLS_65 = __VLS_64({}, ...__VLS_functionalComponentArgsRest(__VLS_64));
                                    var __VLS_66;
                                    const { default: __VLS_68 } = __VLS_nonNull(__VLS_66.slots);
                                    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                                        ...{ class: "settings-pages__mark" },
                                        'aria-hidden': "true",
                                    });
                                    /** @type {__VLS_StyleScopedClasses['settings-pages__mark']} */ ;
                                    (page.label);
                                    // @ts-ignore
                                    [];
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
                        }
                        // @ts-ignore
                        [];
                    }
                    // @ts-ignore
                    [];
                }
                // @ts-ignore
                [];
            }
            // @ts-ignore
            [];
        }
        // @ts-ignore
        [];
    }
    {
        const { footer: __VLS_69 } = __VLS_nonNull(__VLS_3.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            ...{ class: "settings-pages__status" },
            role: "status",
        });
        /** @type {__VLS_StyleScopedClasses['settings-pages__status']} */ ;
        (__VLS_unwrap(status, {}));
        // @ts-ignore
        [status,];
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
