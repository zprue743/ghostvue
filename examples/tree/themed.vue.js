import { ref } from 'vue';
import { GhostButton, GhostCard, GhostTree, GhostTreeGroup, GhostTreeItem, GhostTreeTrigger, } from '@ghostvue/themes';
const selected = ref('components/tree');
const direction = ref('ltr');
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(direction, {});
    __VLS_withDotValue(selected, {});
    void {};
    /** @type {__VLS_StyleScopedClasses['folder-toggle']} */ ;
    /** @type {__VLS_StyleScopedClasses['themed-tree']} */ ;
    /** @type {__VLS_StyleScopedClasses['chevron']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostCard | typeof GhostCard} */
    GhostCard;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ...{ class: "explorer-card" }, dir: (direction.value),
    }));
    const __VLS_2 = __VLS_1({
        ...{ class: "explorer-card" },
        dir: (direction.value),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    /** @type {__VLS_StyleScopedClasses['explorer-card']} */ ;
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    {
        const { header: __VLS_6 } = __VLS_nonNull(__VLS_3.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "explorer-card__header" },
        });
        /** @type {__VLS_StyleScopedClasses['explorer-card__header']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "explorer-card__title" },
        });
        /** @type {__VLS_StyleScopedClasses['explorer-card__title']} */ ;
        let __VLS_7;
        /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
        GhostButton;
        // @ts-ignore
        const __VLS_8 = __VLS_asFunctionalComponent1(__VLS_7, new __VLS_7({
            // @ts-ignore
            ...{ 'onClick': {} }, type: "button", variant: "ghost", size: "sm", 'aria-pressed': (direction.value === 'rtl'),
        }));
        const __VLS_9 = __VLS_8({
            ...{ 'onClick': {} },
            type: "button",
            variant: "ghost",
            size: "sm",
            'aria-pressed': (direction.value === 'rtl'),
        }, ...__VLS_functionalComponentArgsRest(__VLS_8));
        let __VLS_12;
        const __VLS_13 = {
            /** @type {typeof __VLS_12.click} */
            onClick: (...[$event]) => {
                void $event;
                return (direction.value = direction.value === 'ltr' ? 'rtl' : 'ltr');
                // @ts-ignore
                [direction, direction, direction, direction,];
            },
        };
        void __VLS_13;
        var __VLS_10;
        var __VLS_11;
        const { default: __VLS_14 } = __VLS_nonNull(__VLS_10.slots);
        // @ts-ignore
        [];
        // @ts-ignore
        [];
    }
    let __VLS_15;
    /** @ts-ignore @type { | typeof GhostTree | typeof GhostTree} */
    GhostTree;
    // @ts-ignore
    const __VLS_16 = __VLS_asFunctionalComponent1(__VLS_15, new __VLS_15({
        // @ts-ignore
        modelValue: (selected.value), ...{ class: "themed-tree" }, 'aria-label': "Library", dir: (direction.value), expandOnClick: (false), defaultExpanded: (['components']),
    }));
    const __VLS_17 = __VLS_16({
        modelValue: (selected.value),
        ...{ class: "themed-tree" },
        'aria-label': "Library",
        dir: (direction.value),
        expandOnClick: (false),
        defaultExpanded: (['components']),
    }, ...__VLS_functionalComponentArgsRest(__VLS_16));
    /** @type {__VLS_StyleScopedClasses['themed-tree']} */ ;
    var __VLS_18;
    const { default: __VLS_20 } = __VLS_nonNull(__VLS_18.slots);
    let __VLS_21;
    /** @ts-ignore @type { | typeof GhostTreeItem | typeof GhostTreeItem} */
    GhostTreeItem;
    // @ts-ignore
    const __VLS_22 = __VLS_asFunctionalComponent1(__VLS_21, new __VLS_21({
        // @ts-ignore
        value: "components",
    }));
    const __VLS_23 = __VLS_22({
        value: "components",
    }, ...__VLS_functionalComponentArgsRest(__VLS_22));
    var __VLS_24;
    const { default: __VLS_26 } = __VLS_nonNull(__VLS_24.slots);
    {
        const { default: __VLS_27 } = __VLS_nonNull(__VLS_24.slots);
        const [{ expanded }] = __VLS_vSlot(__VLS_nonNull(__VLS_27));
        let __VLS_28;
        /** @ts-ignore @type { | typeof GhostTreeTrigger | typeof GhostTreeTrigger} */
        GhostTreeTrigger;
        // @ts-ignore
        const __VLS_29 = __VLS_asFunctionalComponent1(__VLS_28, new __VLS_28({
            // @ts-ignore
            action: "select",
        }));
        const __VLS_30 = __VLS_29({
            action: "select",
        }, ...__VLS_functionalComponentArgsRest(__VLS_29));
        var __VLS_31;
        const { default: __VLS_33 } = __VLS_nonNull(__VLS_31.slots);
        let __VLS_34;
        /** @ts-ignore @type { | typeof GhostTreeTrigger | typeof GhostTreeTrigger} */
        GhostTreeTrigger;
        // @ts-ignore
        const __VLS_35 = __VLS_asFunctionalComponent1(__VLS_34, new __VLS_34({
            // @ts-ignore
            ...{ 'onClick': {} }, ...{ class: "folder-toggle" }, action: "toggle", 'aria-hidden': "true", dataTestid: "components-chevron",
        }));
        const __VLS_36 = __VLS_35({
            ...{ 'onClick': {} },
            ...{ class: "folder-toggle" },
            action: "toggle",
            'aria-hidden': "true",
            dataTestid: "components-chevron",
        }, ...__VLS_functionalComponentArgsRest(__VLS_35));
        let __VLS_39;
        const __VLS_40 = {
            /** @type {typeof __VLS_39.click} */
            onClick: () => { },
        };
        void __VLS_40;
        /** @type {__VLS_StyleScopedClasses['folder-toggle']} */ ;
        var __VLS_37;
        var __VLS_38;
        const { default: __VLS_41 } = __VLS_nonNull(__VLS_37.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "chevron" },
            'data-open': (expanded),
        });
        /** @type {__VLS_StyleScopedClasses['chevron']} */ ;
        // @ts-ignore
        [direction, selected,];
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({});
        // @ts-ignore
        [];
        let __VLS_42;
        /** @ts-ignore @type { | typeof GhostTreeGroup | typeof GhostTreeGroup} */
        GhostTreeGroup;
        // @ts-ignore
        const __VLS_43 = __VLS_asFunctionalComponent1(__VLS_42, new __VLS_42({
        // @ts-ignore
        }));
        const __VLS_44 = __VLS_43({}, ...__VLS_functionalComponentArgsRest(__VLS_43));
        var __VLS_45;
        const { default: __VLS_47 } = __VLS_nonNull(__VLS_45.slots);
        let __VLS_48;
        /** @ts-ignore @type { | typeof GhostTreeItem | typeof GhostTreeItem} */
        GhostTreeItem;
        // @ts-ignore
        const __VLS_49 = __VLS_asFunctionalComponent1(__VLS_48, new __VLS_48({
            // @ts-ignore
            value: "components/button",
        }));
        const __VLS_50 = __VLS_49({
            value: "components/button",
        }, ...__VLS_functionalComponentArgsRest(__VLS_49));
        var __VLS_51;
        const { default: __VLS_53 } = __VLS_nonNull(__VLS_51.slots);
        let __VLS_54;
        /** @ts-ignore @type { | typeof GhostTreeTrigger | typeof GhostTreeTrigger} */
        GhostTreeTrigger;
        // @ts-ignore
        const __VLS_55 = __VLS_asFunctionalComponent1(__VLS_54, new __VLS_54({
        // @ts-ignore
        }));
        const __VLS_56 = __VLS_55({}, ...__VLS_functionalComponentArgsRest(__VLS_55));
        var __VLS_57;
        const { default: __VLS_59 } = __VLS_nonNull(__VLS_57.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "chevron-spacer" },
            'aria-hidden': "true",
        });
        /** @type {__VLS_StyleScopedClasses['chevron-spacer']} */ ;
        // @ts-ignore
        [];
        // @ts-ignore
        [];
        let __VLS_60;
        /** @ts-ignore @type { | typeof GhostTreeItem | typeof GhostTreeItem} */
        GhostTreeItem;
        // @ts-ignore
        const __VLS_61 = __VLS_asFunctionalComponent1(__VLS_60, new __VLS_60({
            // @ts-ignore
            value: "components/tree",
        }));
        const __VLS_62 = __VLS_61({
            value: "components/tree",
        }, ...__VLS_functionalComponentArgsRest(__VLS_61));
        var __VLS_63;
        const { default: __VLS_65 } = __VLS_nonNull(__VLS_63.slots);
        let __VLS_66;
        /** @ts-ignore @type { | typeof GhostTreeTrigger | typeof GhostTreeTrigger} */
        GhostTreeTrigger;
        // @ts-ignore
        const __VLS_67 = __VLS_asFunctionalComponent1(__VLS_66, new __VLS_66({
        // @ts-ignore
        }));
        const __VLS_68 = __VLS_67({}, ...__VLS_functionalComponentArgsRest(__VLS_67));
        var __VLS_69;
        const { default: __VLS_71 } = __VLS_nonNull(__VLS_69.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "chevron-spacer" },
            'aria-hidden': "true",
        });
        /** @type {__VLS_StyleScopedClasses['chevron-spacer']} */ ;
        // @ts-ignore
        [];
        // @ts-ignore
        [];
        let __VLS_72;
        /** @ts-ignore @type { | typeof GhostTreeItem | typeof GhostTreeItem} */
        GhostTreeItem;
        // @ts-ignore
        const __VLS_73 = __VLS_asFunctionalComponent1(__VLS_72, new __VLS_72({
            // @ts-ignore
            value: "components/forms",
        }));
        const __VLS_74 = __VLS_73({
            value: "components/forms",
        }, ...__VLS_functionalComponentArgsRest(__VLS_73));
        var __VLS_75;
        const { default: __VLS_77 } = __VLS_nonNull(__VLS_75.slots);
        {
            const { default: __VLS_78 } = __VLS_nonNull(__VLS_75.slots);
            const [{ expanded: formsExpanded }] = __VLS_vSlot(__VLS_nonNull(__VLS_78));
            let __VLS_79;
            /** @ts-ignore @type { | typeof GhostTreeTrigger | typeof GhostTreeTrigger} */
            GhostTreeTrigger;
            // @ts-ignore
            const __VLS_80 = __VLS_asFunctionalComponent1(__VLS_79, new __VLS_79({
                // @ts-ignore
                action: "select",
            }));
            const __VLS_81 = __VLS_80({
                action: "select",
            }, ...__VLS_functionalComponentArgsRest(__VLS_80));
            var __VLS_82;
            const { default: __VLS_84 } = __VLS_nonNull(__VLS_82.slots);
            let __VLS_85;
            /** @ts-ignore @type { | typeof GhostTreeTrigger | typeof GhostTreeTrigger} */
            GhostTreeTrigger;
            // @ts-ignore
            const __VLS_86 = __VLS_asFunctionalComponent1(__VLS_85, new __VLS_85({
                // @ts-ignore
                ...{ 'onClick': {} }, ...{ class: "folder-toggle" }, action: "toggle", 'aria-hidden': "true",
            }));
            const __VLS_87 = __VLS_86({
                ...{ 'onClick': {} },
                ...{ class: "folder-toggle" },
                action: "toggle",
                'aria-hidden': "true",
            }, ...__VLS_functionalComponentArgsRest(__VLS_86));
            let __VLS_90;
            const __VLS_91 = {
                /** @type {typeof __VLS_90.click} */
                onClick: () => { },
            };
            void __VLS_91;
            /** @type {__VLS_StyleScopedClasses['folder-toggle']} */ ;
            var __VLS_88;
            var __VLS_89;
            const { default: __VLS_92 } = __VLS_nonNull(__VLS_88.slots);
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                ...{ class: "chevron" },
                'data-open': (formsExpanded),
            });
            /** @type {__VLS_StyleScopedClasses['chevron']} */ ;
            // @ts-ignore
            [];
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({});
            // @ts-ignore
            [];
            let __VLS_93;
            /** @ts-ignore @type { | typeof GhostTreeGroup | typeof GhostTreeGroup} */
            GhostTreeGroup;
            // @ts-ignore
            const __VLS_94 = __VLS_asFunctionalComponent1(__VLS_93, new __VLS_93({
            // @ts-ignore
            }));
            const __VLS_95 = __VLS_94({}, ...__VLS_functionalComponentArgsRest(__VLS_94));
            var __VLS_96;
            const { default: __VLS_98 } = __VLS_nonNull(__VLS_96.slots);
            let __VLS_99;
            /** @ts-ignore @type { | typeof GhostTreeItem | typeof GhostTreeItem} */
            GhostTreeItem;
            // @ts-ignore
            const __VLS_100 = __VLS_asFunctionalComponent1(__VLS_99, new __VLS_99({
                // @ts-ignore
                value: "components/forms/input",
            }));
            const __VLS_101 = __VLS_100({
                value: "components/forms/input",
            }, ...__VLS_functionalComponentArgsRest(__VLS_100));
            var __VLS_102;
            const { default: __VLS_104 } = __VLS_nonNull(__VLS_102.slots);
            let __VLS_105;
            /** @ts-ignore @type { | typeof GhostTreeTrigger | typeof GhostTreeTrigger} */
            GhostTreeTrigger;
            // @ts-ignore
            const __VLS_106 = __VLS_asFunctionalComponent1(__VLS_105, new __VLS_105({
            // @ts-ignore
            }));
            const __VLS_107 = __VLS_106({}, ...__VLS_functionalComponentArgsRest(__VLS_106));
            var __VLS_108;
            const { default: __VLS_110 } = __VLS_nonNull(__VLS_108.slots);
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                ...{ class: "chevron-spacer" },
                'aria-hidden': "true",
            });
            /** @type {__VLS_StyleScopedClasses['chevron-spacer']} */ ;
            // @ts-ignore
            [];
            // @ts-ignore
            [];
            let __VLS_111;
            /** @ts-ignore @type { | typeof GhostTreeItem | typeof GhostTreeItem} */
            GhostTreeItem;
            // @ts-ignore
            const __VLS_112 = __VLS_asFunctionalComponent1(__VLS_111, new __VLS_111({
                // @ts-ignore
                value: "components/forms/select", disabled: true,
            }));
            const __VLS_113 = __VLS_112({
                value: "components/forms/select",
                disabled: true,
            }, ...__VLS_functionalComponentArgsRest(__VLS_112));
            var __VLS_114;
            const { default: __VLS_116 } = __VLS_nonNull(__VLS_114.slots);
            let __VLS_117;
            /** @ts-ignore @type { | typeof GhostTreeTrigger | typeof GhostTreeTrigger} */
            GhostTreeTrigger;
            // @ts-ignore
            const __VLS_118 = __VLS_asFunctionalComponent1(__VLS_117, new __VLS_117({
            // @ts-ignore
            }));
            const __VLS_119 = __VLS_118({}, ...__VLS_functionalComponentArgsRest(__VLS_118));
            var __VLS_120;
            const { default: __VLS_122 } = __VLS_nonNull(__VLS_120.slots);
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                ...{ class: "chevron-spacer" },
                'aria-hidden': "true",
            });
            /** @type {__VLS_StyleScopedClasses['chevron-spacer']} */ ;
            // @ts-ignore
            [];
            // @ts-ignore
            [];
            let __VLS_123;
            /** @ts-ignore @type { | typeof GhostTreeItem | typeof GhostTreeItem} */
            GhostTreeItem;
            // @ts-ignore
            const __VLS_124 = __VLS_asFunctionalComponent1(__VLS_123, new __VLS_123({
                // @ts-ignore
                value: "components/forms/accessibility-checklist",
            }));
            const __VLS_125 = __VLS_124({
                value: "components/forms/accessibility-checklist",
            }, ...__VLS_functionalComponentArgsRest(__VLS_124));
            var __VLS_126;
            const { default: __VLS_128 } = __VLS_nonNull(__VLS_126.slots);
            let __VLS_129;
            /** @ts-ignore @type { | typeof GhostTreeTrigger | typeof GhostTreeTrigger} */
            GhostTreeTrigger;
            // @ts-ignore
            const __VLS_130 = __VLS_asFunctionalComponent1(__VLS_129, new __VLS_129({
            // @ts-ignore
            }));
            const __VLS_131 = __VLS_130({}, ...__VLS_functionalComponentArgsRest(__VLS_130));
            var __VLS_132;
            const { default: __VLS_134 } = __VLS_nonNull(__VLS_132.slots);
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                ...{ class: "chevron-spacer" },
                'aria-hidden': "true",
            });
            /** @type {__VLS_StyleScopedClasses['chevron-spacer']} */ ;
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                ...{ class: "filename" },
            });
            /** @type {__VLS_StyleScopedClasses['filename']} */ ;
            // @ts-ignore
            [];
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
        // @ts-ignore
        [];
    }
    // @ts-ignore
    [];
    let __VLS_135;
    /** @ts-ignore @type { | typeof GhostTreeItem | typeof GhostTreeItem} */
    GhostTreeItem;
    // @ts-ignore
    const __VLS_136 = __VLS_asFunctionalComponent1(__VLS_135, new __VLS_135({
        // @ts-ignore
        value: "tokens",
    }));
    const __VLS_137 = __VLS_136({
        value: "tokens",
    }, ...__VLS_functionalComponentArgsRest(__VLS_136));
    var __VLS_138;
    const { default: __VLS_140 } = __VLS_nonNull(__VLS_138.slots);
    let __VLS_141;
    /** @ts-ignore @type { | typeof GhostTreeTrigger | typeof GhostTreeTrigger} */
    GhostTreeTrigger;
    // @ts-ignore
    const __VLS_142 = __VLS_asFunctionalComponent1(__VLS_141, new __VLS_141({
    // @ts-ignore
    }));
    const __VLS_143 = __VLS_142({}, ...__VLS_functionalComponentArgsRest(__VLS_142));
    var __VLS_144;
    const { default: __VLS_146 } = __VLS_nonNull(__VLS_144.slots);
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
        ...{ class: "chevron-spacer" },
        'aria-hidden': "true",
    });
    /** @type {__VLS_StyleScopedClasses['chevron-spacer']} */ ;
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    {
        const { footer: __VLS_147 } = __VLS_nonNull(__VLS_3.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "explorer-card__status" },
            role: "status",
            'aria-live': "polite",
        });
        /** @type {__VLS_StyleScopedClasses['explorer-card__status']} */ ;
        (selected.value ?? 'none');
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
