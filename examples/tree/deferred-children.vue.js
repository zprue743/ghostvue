import { ref } from 'vue';
import { GhostCard, GhostTree, GhostTreeGroup, GhostTreeItem, GhostTreeTrigger, } from '@ghostvue/themes';
const months = ['January', 'February', 'March', 'April', 'May', 'June'];
const days = Array.from({ length: 28 }, (_, index) => String(index + 1));
const selected = ref('February/14');
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(selected, {});
    void {};
    /** @type {__VLS_StyleScopedClasses['backups__mark']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostCard | typeof GhostCard} */
    GhostCard;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ...{ class: "backups" },
    }));
    const __VLS_2 = __VLS_1({
        ...{ class: "backups" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    /** @type {__VLS_StyleScopedClasses['backups']} */ ;
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    {
        const { header: __VLS_6 } = __VLS_nonNull(__VLS_3.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.h2, __VLS_intrinsics.h2)({
            ...{ class: "backups__title" },
        });
        /** @type {__VLS_StyleScopedClasses['backups__title']} */ ;
    }
    let __VLS_7;
    /** @ts-ignore @type { | typeof GhostTree | typeof GhostTree} */
    GhostTree;
    // @ts-ignore
    const __VLS_8 = __VLS_asFunctionalComponent1(__VLS_7, new __VLS_7({
        // @ts-ignore
        modelValue: (selected.value), 'aria-label': "Backups",
    }));
    const __VLS_9 = __VLS_8({
        modelValue: (selected.value),
        'aria-label': "Backups",
    }, ...__VLS_functionalComponentArgsRest(__VLS_8));
    var __VLS_10;
    const { default: __VLS_12 } = __VLS_nonNull(__VLS_10.slots);
    const __VLS_13 = __VLS_tryAsConstant((__VLS_unwrap(months, {})));
    for (const [month] of __VLS_vFor(__VLS_nonNull(__VLS_13))) {
        let __VLS_14;
        /** @ts-ignore @type { | typeof GhostTreeItem | typeof GhostTreeItem} */
        GhostTreeItem;
        // @ts-ignore
        const __VLS_15 = __VLS_asFunctionalComponent1(__VLS_14, new __VLS_14({
            // @ts-ignore
            key: (month), value: (month),
        }));
        const __VLS_16 = __VLS_15({
            key: (month),
            value: (month),
        }, ...__VLS_functionalComponentArgsRest(__VLS_15));
        var __VLS_17;
        {
            const { default: __VLS_19 } = __VLS_nonNull(__VLS_17.slots);
            const [{ expanded }] = __VLS_vSlot(__VLS_nonNull(__VLS_19));
            let __VLS_20;
            /** @ts-ignore @type { | typeof GhostTreeTrigger | typeof GhostTreeTrigger} */
            GhostTreeTrigger;
            // @ts-ignore
            const __VLS_21 = __VLS_asFunctionalComponent1(__VLS_20, new __VLS_20({
            // @ts-ignore
            }));
            const __VLS_22 = __VLS_21({}, ...__VLS_functionalComponentArgsRest(__VLS_21));
            var __VLS_23;
            const { default: __VLS_25 } = __VLS_nonNull(__VLS_23.slots);
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                ...{ class: "backups__mark" },
                'aria-hidden': "true",
                'data-open': (expanded),
            });
            /** @type {__VLS_StyleScopedClasses['backups__mark']} */ ;
            (month);
            // @ts-ignore
            [selected, months,];
            let __VLS_26;
            /** @ts-ignore @type { | typeof GhostTreeGroup | typeof GhostTreeGroup} */
            GhostTreeGroup;
            // @ts-ignore
            const __VLS_27 = __VLS_asFunctionalComponent1(__VLS_26, new __VLS_26({
                // @ts-ignore
                disableAnimation: true,
            }));
            const __VLS_28 = __VLS_27({
                disableAnimation: true,
            }, ...__VLS_functionalComponentArgsRest(__VLS_27));
            var __VLS_29;
            const { default: __VLS_31 } = __VLS_nonNull(__VLS_29.slots);
            if (expanded) {
                const __VLS_32 = __VLS_tryAsConstant((__VLS_unwrap(days, {})));
                for (const [day] of __VLS_vFor(__VLS_nonNull(__VLS_32))) {
                    let __VLS_33;
                    /** @ts-ignore @type { | typeof GhostTreeItem | typeof GhostTreeItem} */
                    GhostTreeItem;
                    // @ts-ignore
                    const __VLS_34 = __VLS_asFunctionalComponent1(__VLS_33, new __VLS_33({
                        // @ts-ignore
                        key: (day), value: (`${month}/${day}`),
                    }));
                    const __VLS_35 = __VLS_34({
                        key: (day),
                        value: (`${month}/${day}`),
                    }, ...__VLS_functionalComponentArgsRest(__VLS_34));
                    var __VLS_36;
                    const { default: __VLS_38 } = __VLS_nonNull(__VLS_36.slots);
                    let __VLS_39;
                    /** @ts-ignore @type { | typeof GhostTreeTrigger | typeof GhostTreeTrigger} */
                    GhostTreeTrigger;
                    // @ts-ignore
                    const __VLS_40 = __VLS_asFunctionalComponent1(__VLS_39, new __VLS_39({
                    // @ts-ignore
                    }));
                    const __VLS_41 = __VLS_40({}, ...__VLS_functionalComponentArgsRest(__VLS_40));
                    var __VLS_42;
                    const { default: __VLS_44 } = __VLS_nonNull(__VLS_42.slots);
                    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                        ...{ class: "backups__mark" },
                        'aria-hidden': "true",
                    });
                    /** @type {__VLS_StyleScopedClasses['backups__mark']} */ ;
                    (month);
                    (day);
                    // @ts-ignore
                    [days,];
                    // @ts-ignore
                    [];
                    // @ts-ignore
                    [];
                }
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
        const { footer: __VLS_45 } = __VLS_nonNull(__VLS_3.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            ...{ class: "backups__status" },
            role: "status",
        });
        /** @type {__VLS_StyleScopedClasses['backups__status']} */ ;
        (selected.value.replace('/', ' '));
        // @ts-ignore
        [selected,];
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
