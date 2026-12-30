import { ref } from 'vue';
import { GhostTree, GhostTreeGroup, GhostTreeItem, GhostTreeTrigger, } from '@ghostvue/vue';
const selected = ref('src/main.ts');
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(selected, {});
    void {};
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({});
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostTree | typeof GhostTree} */
    GhostTree;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        modelValue: (selected.value), 'aria-label': "Project files", defaultExpanded: (['src']),
    }));
    const __VLS_2 = __VLS_1({
        modelValue: (selected.value),
        'aria-label': "Project files",
        defaultExpanded: (['src']),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    let __VLS_6;
    /** @ts-ignore @type { | typeof GhostTreeItem | typeof GhostTreeItem} */
    GhostTreeItem;
    // @ts-ignore
    const __VLS_7 = __VLS_asFunctionalComponent1(__VLS_6, new __VLS_6({
        // @ts-ignore
        value: "docs",
    }));
    const __VLS_8 = __VLS_7({
        value: "docs",
    }, ...__VLS_functionalComponentArgsRest(__VLS_7));
    var __VLS_9;
    const { default: __VLS_11 } = __VLS_nonNull(__VLS_9.slots);
    {
        const { default: __VLS_12 } = __VLS_nonNull(__VLS_9.slots);
        const [{ expanded }] = __VLS_vSlot(__VLS_nonNull(__VLS_12));
        let __VLS_13;
        /** @ts-ignore @type { | typeof GhostTreeTrigger | typeof GhostTreeTrigger} */
        GhostTreeTrigger;
        // @ts-ignore
        const __VLS_14 = __VLS_asFunctionalComponent1(__VLS_13, new __VLS_13({
        // @ts-ignore
        }));
        const __VLS_15 = __VLS_14({}, ...__VLS_functionalComponentArgsRest(__VLS_14));
        var __VLS_16;
        const { default: __VLS_18 } = __VLS_nonNull(__VLS_16.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            'aria-hidden': "true",
        });
        (expanded ? '▾' : '▸');
        // @ts-ignore
        [selected,];
        let __VLS_19;
        /** @ts-ignore @type { | typeof GhostTreeGroup | typeof GhostTreeGroup} */
        GhostTreeGroup;
        // @ts-ignore
        const __VLS_20 = __VLS_asFunctionalComponent1(__VLS_19, new __VLS_19({
        // @ts-ignore
        }));
        const __VLS_21 = __VLS_20({}, ...__VLS_functionalComponentArgsRest(__VLS_20));
        var __VLS_22;
        const { default: __VLS_24 } = __VLS_nonNull(__VLS_22.slots);
        let __VLS_25;
        /** @ts-ignore @type { | typeof GhostTreeItem | typeof GhostTreeItem} */
        GhostTreeItem;
        // @ts-ignore
        const __VLS_26 = __VLS_asFunctionalComponent1(__VLS_25, new __VLS_25({
            // @ts-ignore
            value: "docs/readme.md",
        }));
        const __VLS_27 = __VLS_26({
            value: "docs/readme.md",
        }, ...__VLS_functionalComponentArgsRest(__VLS_26));
        var __VLS_28;
        const { default: __VLS_30 } = __VLS_nonNull(__VLS_28.slots);
        let __VLS_31;
        /** @ts-ignore @type { | typeof GhostTreeTrigger | typeof GhostTreeTrigger} */
        GhostTreeTrigger;
        // @ts-ignore
        const __VLS_32 = __VLS_asFunctionalComponent1(__VLS_31, new __VLS_31({
        // @ts-ignore
        }));
        const __VLS_33 = __VLS_32({}, ...__VLS_functionalComponentArgsRest(__VLS_32));
        var __VLS_34;
        const { default: __VLS_36 } = __VLS_nonNull(__VLS_34.slots);
        // @ts-ignore
        [];
        // @ts-ignore
        [];
        let __VLS_37;
        /** @ts-ignore @type { | typeof GhostTreeItem | typeof GhostTreeItem} */
        GhostTreeItem;
        // @ts-ignore
        const __VLS_38 = __VLS_asFunctionalComponent1(__VLS_37, new __VLS_37({
            // @ts-ignore
            value: "docs/guides",
        }));
        const __VLS_39 = __VLS_38({
            value: "docs/guides",
        }, ...__VLS_functionalComponentArgsRest(__VLS_38));
        var __VLS_40;
        const { default: __VLS_42 } = __VLS_nonNull(__VLS_40.slots);
        {
            const { default: __VLS_43 } = __VLS_nonNull(__VLS_40.slots);
            const [{ expanded: guidesExpanded }] = __VLS_vSlot(__VLS_nonNull(__VLS_43));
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
                'aria-hidden': "true",
            });
            (guidesExpanded ? '▾' : '▸');
            // @ts-ignore
            [];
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
            let __VLS_56;
            /** @ts-ignore @type { | typeof GhostTreeItem | typeof GhostTreeItem} */
            GhostTreeItem;
            // @ts-ignore
            const __VLS_57 = __VLS_asFunctionalComponent1(__VLS_56, new __VLS_56({
                // @ts-ignore
                value: "docs/guides/install.md",
            }));
            const __VLS_58 = __VLS_57({
                value: "docs/guides/install.md",
            }, ...__VLS_functionalComponentArgsRest(__VLS_57));
            var __VLS_59;
            const { default: __VLS_61 } = __VLS_nonNull(__VLS_59.slots);
            let __VLS_62;
            /** @ts-ignore @type { | typeof GhostTreeTrigger | typeof GhostTreeTrigger} */
            GhostTreeTrigger;
            // @ts-ignore
            const __VLS_63 = __VLS_asFunctionalComponent1(__VLS_62, new __VLS_62({
            // @ts-ignore
            }));
            const __VLS_64 = __VLS_63({}, ...__VLS_functionalComponentArgsRest(__VLS_63));
            var __VLS_65;
            const { default: __VLS_67 } = __VLS_nonNull(__VLS_65.slots);
            // @ts-ignore
            [];
            // @ts-ignore
            [];
            let __VLS_68;
            /** @ts-ignore @type { | typeof GhostTreeItem | typeof GhostTreeItem} */
            GhostTreeItem;
            // @ts-ignore
            const __VLS_69 = __VLS_asFunctionalComponent1(__VLS_68, new __VLS_68({
                // @ts-ignore
                value: "docs/guides/theming.md",
            }));
            const __VLS_70 = __VLS_69({
                value: "docs/guides/theming.md",
            }, ...__VLS_functionalComponentArgsRest(__VLS_69));
            var __VLS_71;
            const { default: __VLS_73 } = __VLS_nonNull(__VLS_71.slots);
            let __VLS_74;
            /** @ts-ignore @type { | typeof GhostTreeTrigger | typeof GhostTreeTrigger} */
            GhostTreeTrigger;
            // @ts-ignore
            const __VLS_75 = __VLS_asFunctionalComponent1(__VLS_74, new __VLS_74({
            // @ts-ignore
            }));
            const __VLS_76 = __VLS_75({}, ...__VLS_functionalComponentArgsRest(__VLS_75));
            var __VLS_77;
            const { default: __VLS_79 } = __VLS_nonNull(__VLS_77.slots);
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
    let __VLS_80;
    /** @ts-ignore @type { | typeof GhostTreeItem | typeof GhostTreeItem} */
    GhostTreeItem;
    // @ts-ignore
    const __VLS_81 = __VLS_asFunctionalComponent1(__VLS_80, new __VLS_80({
        // @ts-ignore
        value: "src",
    }));
    const __VLS_82 = __VLS_81({
        value: "src",
    }, ...__VLS_functionalComponentArgsRest(__VLS_81));
    var __VLS_83;
    const { default: __VLS_85 } = __VLS_nonNull(__VLS_83.slots);
    {
        const { default: __VLS_86 } = __VLS_nonNull(__VLS_83.slots);
        const [{ expanded }] = __VLS_vSlot(__VLS_nonNull(__VLS_86));
        let __VLS_87;
        /** @ts-ignore @type { | typeof GhostTreeTrigger | typeof GhostTreeTrigger} */
        GhostTreeTrigger;
        // @ts-ignore
        const __VLS_88 = __VLS_asFunctionalComponent1(__VLS_87, new __VLS_87({
        // @ts-ignore
        }));
        const __VLS_89 = __VLS_88({}, ...__VLS_functionalComponentArgsRest(__VLS_88));
        var __VLS_90;
        const { default: __VLS_92 } = __VLS_nonNull(__VLS_90.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            'aria-hidden': "true",
        });
        (expanded ? '▾' : '▸');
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
            value: "src/main.ts",
        }));
        const __VLS_101 = __VLS_100({
            value: "src/main.ts",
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
            value: "src/router.ts",
        }));
        const __VLS_113 = __VLS_112({
            value: "src/router.ts",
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
    let __VLS_123;
    /** @ts-ignore @type { | typeof GhostTreeItem | typeof GhostTreeItem} */
    GhostTreeItem;
    // @ts-ignore
    const __VLS_124 = __VLS_asFunctionalComponent1(__VLS_123, new __VLS_123({
        // @ts-ignore
        value: "package.json",
    }));
    const __VLS_125 = __VLS_124({
        value: "package.json",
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
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        ...{ class: "tree-status" },
    });
    /** @type {__VLS_StyleScopedClasses['tree-status']} */ ;
    (selected.value ?? 'none');
    // @ts-ignore
    [selected,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
