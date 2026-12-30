import { GhostScrollSpy, GhostScrollSpyItem, GhostScrollSpyLink, GhostScrollSpyList, } from '@ghostvue/vue';
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    /** @type {__VLS_StyleScopedClasses['scroll-spy-composable']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "scroll-spy-composable-frame" },
    });
    /** @type {__VLS_StyleScopedClasses['scroll-spy-composable-frame']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "scroll-spy-composable" },
        'data-testid': "scroll-spy-composable",
    });
    /** @type {__VLS_StyleScopedClasses['scroll-spy-composable']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostScrollSpy | typeof GhostScrollSpy} */
    GhostScrollSpy;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        label: "Custom layout", ...{ class: "vp-raw" },
    }));
    const __VLS_2 = __VLS_1({
        label: "Custom layout",
        ...{ class: "vp-raw" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    /** @type {__VLS_StyleScopedClasses['vp-raw']} */ ;
    var __VLS_3;
    {
        const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
        const [{ activeId, scrollTo }] = __VLS_vSlot(__VLS_nonNull(__VLS_5));
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            ...{ class: "scroll-spy-composable__status" },
        });
        /** @type {__VLS_StyleScopedClasses['scroll-spy-composable__status']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.strong, __VLS_intrinsics.strong)({});
        (activeId ?? '—');
        let __VLS_6;
        /** @ts-ignore @type { | typeof GhostScrollSpyList | typeof GhostScrollSpyList} */
        GhostScrollSpyList;
        // @ts-ignore
        const __VLS_7 = __VLS_asFunctionalComponent1(__VLS_6, new __VLS_6({
            // @ts-ignore
            ...{ class: "scroll-spy-composable__list" },
        }));
        const __VLS_8 = __VLS_7({
            ...{ class: "scroll-spy-composable__list" },
        }, ...__VLS_functionalComponentArgsRest(__VLS_7));
        /** @type {__VLS_StyleScopedClasses['scroll-spy-composable__list']} */ ;
        var __VLS_9;
        const { default: __VLS_11 } = __VLS_nonNull(__VLS_9.slots);
        const __VLS_12 = __VLS_tryAsConstant((['custom-a', 'custom-b']));
        for (const [id] of __VLS_vFor(__VLS_nonNull(__VLS_12))) {
            let __VLS_13;
            /** @ts-ignore @type { | typeof GhostScrollSpyItem | typeof GhostScrollSpyItem} */
            GhostScrollSpyItem;
            // @ts-ignore
            const __VLS_14 = __VLS_asFunctionalComponent1(__VLS_13, new __VLS_13({
                // @ts-ignore
                key: (id),
            }));
            const __VLS_15 = __VLS_14({
                key: (id),
            }, ...__VLS_functionalComponentArgsRest(__VLS_14));
            var __VLS_16;
            const { default: __VLS_18 } = __VLS_nonNull(__VLS_16.slots);
            let __VLS_19;
            /** @ts-ignore @type { | typeof GhostScrollSpyLink | typeof GhostScrollSpyLink} */
            GhostScrollSpyLink;
            // @ts-ignore
            const __VLS_20 = __VLS_asFunctionalComponent1(__VLS_19, new __VLS_19({
                // @ts-ignore
                target: (id),
            }));
            const __VLS_21 = __VLS_20({
                target: (id),
            }, ...__VLS_functionalComponentArgsRest(__VLS_20));
            var __VLS_22;
            const { default: __VLS_24 } = __VLS_nonNull(__VLS_22.slots);
            (id);
            __VLS_asFunctionalElement1(__VLS_intrinsics.button, __VLS_intrinsics.button)({
                ...{ onClick: (...[$event]) => {
                        void $event;
                        return (scrollTo(id, { focus: true }));
                    } },
                type: "button",
            });
        }
    }
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "scroll-spy-composable__main" },
    });
    /** @type {__VLS_StyleScopedClasses['scroll-spy-composable__main']} */ ;
    const __VLS_25 = __VLS_tryAsConstant((['custom-a', 'custom-b']));
    for (const [id] of __VLS_vFor(__VLS_nonNull(__VLS_25))) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.section, __VLS_intrinsics.section)({
            id: (id),
            key: (id),
            tabindex: "-1",
            ...{ class: "scroll-spy-composable__section" },
        });
        /** @type {__VLS_StyleScopedClasses['scroll-spy-composable__section']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.h2, __VLS_intrinsics.h2)({});
        (id);
        const __VLS_26 = __VLS_tryAsConstant((8));
        for (const [index] of __VLS_vFor(__VLS_nonNull(__VLS_26))) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
                key: (index),
            });
            (index);
        }
    }
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
