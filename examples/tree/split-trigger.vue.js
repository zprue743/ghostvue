import { GhostTree, GhostTreeGroup, GhostTreeItem, GhostTreeTrigger, } from '@ghostvue/vue';
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostTree | typeof GhostTree} */
    GhostTree;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        'aria-label': "Workspace", expandOnClick: (false), defaultExpanded: (['team']),
    }));
    const __VLS_2 = __VLS_1({
        'aria-label': "Workspace",
        expandOnClick: (false),
        defaultExpanded: (['team']),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    let __VLS_6;
    /** @ts-ignore @type { | typeof GhostTreeItem | typeof GhostTreeItem} */
    GhostTreeItem;
    // @ts-ignore
    const __VLS_7 = __VLS_asFunctionalComponent1(__VLS_6, new __VLS_6({
        // @ts-ignore
        value: "team",
    }));
    const __VLS_8 = __VLS_7({
        value: "team",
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
            action: "toggle", dataTestid: "team-chevron",
        }));
        const __VLS_15 = __VLS_14({
            action: "toggle",
            dataTestid: "team-chevron",
        }, ...__VLS_functionalComponentArgsRest(__VLS_14));
        var __VLS_16;
        const { default: __VLS_18 } = __VLS_nonNull(__VLS_16.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            'aria-hidden': "true",
        });
        (expanded ? '▾' : '▸');
        let __VLS_19;
        /** @ts-ignore @type { | typeof GhostTreeTrigger | typeof GhostTreeTrigger} */
        GhostTreeTrigger;
        // @ts-ignore
        const __VLS_20 = __VLS_asFunctionalComponent1(__VLS_19, new __VLS_19({
            // @ts-ignore
            action: "select",
        }));
        const __VLS_21 = __VLS_20({
            action: "select",
        }, ...__VLS_functionalComponentArgsRest(__VLS_20));
        var __VLS_22;
        const { default: __VLS_24 } = __VLS_nonNull(__VLS_22.slots);
        let __VLS_25;
        /** @ts-ignore @type { | typeof GhostTreeGroup | typeof GhostTreeGroup} */
        GhostTreeGroup;
        // @ts-ignore
        const __VLS_26 = __VLS_asFunctionalComponent1(__VLS_25, new __VLS_25({
        // @ts-ignore
        }));
        const __VLS_27 = __VLS_26({}, ...__VLS_functionalComponentArgsRest(__VLS_26));
        var __VLS_28;
        const { default: __VLS_30 } = __VLS_nonNull(__VLS_28.slots);
        let __VLS_31;
        /** @ts-ignore @type { | typeof GhostTreeItem | typeof GhostTreeItem} */
        GhostTreeItem;
        // @ts-ignore
        const __VLS_32 = __VLS_asFunctionalComponent1(__VLS_31, new __VLS_31({
            // @ts-ignore
            value: "roadmap",
        }));
        const __VLS_33 = __VLS_32({
            value: "roadmap",
        }, ...__VLS_functionalComponentArgsRest(__VLS_32));
        var __VLS_34;
        const { default: __VLS_36 } = __VLS_nonNull(__VLS_34.slots);
        let __VLS_37;
        /** @ts-ignore @type { | typeof GhostTreeTrigger | typeof GhostTreeTrigger} */
        GhostTreeTrigger;
        // @ts-ignore
        const __VLS_38 = __VLS_asFunctionalComponent1(__VLS_37, new __VLS_37({
            // @ts-ignore
            action: "select",
        }));
        const __VLS_39 = __VLS_38({
            action: "select",
        }, ...__VLS_functionalComponentArgsRest(__VLS_38));
        var __VLS_40;
        const { default: __VLS_42 } = __VLS_nonNull(__VLS_40.slots);
        let __VLS_43;
        /** @ts-ignore @type { | typeof GhostTreeItem | typeof GhostTreeItem} */
        GhostTreeItem;
        // @ts-ignore
        const __VLS_44 = __VLS_asFunctionalComponent1(__VLS_43, new __VLS_43({
            // @ts-ignore
            value: "retro",
        }));
        const __VLS_45 = __VLS_44({
            value: "retro",
        }, ...__VLS_functionalComponentArgsRest(__VLS_44));
        var __VLS_46;
        const { default: __VLS_48 } = __VLS_nonNull(__VLS_46.slots);
        let __VLS_49;
        /** @ts-ignore @type { | typeof GhostTreeTrigger | typeof GhostTreeTrigger} */
        GhostTreeTrigger;
        // @ts-ignore
        const __VLS_50 = __VLS_asFunctionalComponent1(__VLS_49, new __VLS_49({
            // @ts-ignore
            action: "select",
        }));
        const __VLS_51 = __VLS_50({
            action: "select",
        }, ...__VLS_functionalComponentArgsRest(__VLS_50));
        var __VLS_52;
        const { default: __VLS_54 } = __VLS_nonNull(__VLS_52.slots);
    }
    let __VLS_55;
    /** @ts-ignore @type { | typeof GhostTreeItem | typeof GhostTreeItem} */
    GhostTreeItem;
    // @ts-ignore
    const __VLS_56 = __VLS_asFunctionalComponent1(__VLS_55, new __VLS_55({
        // @ts-ignore
        value: "personal",
    }));
    const __VLS_57 = __VLS_56({
        value: "personal",
    }, ...__VLS_functionalComponentArgsRest(__VLS_56));
    var __VLS_58;
    const { default: __VLS_60 } = __VLS_nonNull(__VLS_58.slots);
    {
        const { default: __VLS_61 } = __VLS_nonNull(__VLS_58.slots);
        const [{ expanded }] = __VLS_vSlot(__VLS_nonNull(__VLS_61));
        let __VLS_62;
        /** @ts-ignore @type { | typeof GhostTreeTrigger | typeof GhostTreeTrigger} */
        GhostTreeTrigger;
        // @ts-ignore
        const __VLS_63 = __VLS_asFunctionalComponent1(__VLS_62, new __VLS_62({
            // @ts-ignore
            action: "toggle", dataTestid: "personal-chevron",
        }));
        const __VLS_64 = __VLS_63({
            action: "toggle",
            dataTestid: "personal-chevron",
        }, ...__VLS_functionalComponentArgsRest(__VLS_63));
        var __VLS_65;
        const { default: __VLS_67 } = __VLS_nonNull(__VLS_65.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            'aria-hidden': "true",
        });
        (expanded ? '▾' : '▸');
        let __VLS_68;
        /** @ts-ignore @type { | typeof GhostTreeTrigger | typeof GhostTreeTrigger} */
        GhostTreeTrigger;
        // @ts-ignore
        const __VLS_69 = __VLS_asFunctionalComponent1(__VLS_68, new __VLS_68({
            // @ts-ignore
            action: "select",
        }));
        const __VLS_70 = __VLS_69({
            action: "select",
        }, ...__VLS_functionalComponentArgsRest(__VLS_69));
        var __VLS_71;
        const { default: __VLS_73 } = __VLS_nonNull(__VLS_71.slots);
        let __VLS_74;
        /** @ts-ignore @type { | typeof GhostTreeGroup | typeof GhostTreeGroup} */
        GhostTreeGroup;
        // @ts-ignore
        const __VLS_75 = __VLS_asFunctionalComponent1(__VLS_74, new __VLS_74({
        // @ts-ignore
        }));
        const __VLS_76 = __VLS_75({}, ...__VLS_functionalComponentArgsRest(__VLS_75));
        var __VLS_77;
        const { default: __VLS_79 } = __VLS_nonNull(__VLS_77.slots);
        let __VLS_80;
        /** @ts-ignore @type { | typeof GhostTreeItem | typeof GhostTreeItem} */
        GhostTreeItem;
        // @ts-ignore
        const __VLS_81 = __VLS_asFunctionalComponent1(__VLS_80, new __VLS_80({
            // @ts-ignore
            value: "drafts",
        }));
        const __VLS_82 = __VLS_81({
            value: "drafts",
        }, ...__VLS_functionalComponentArgsRest(__VLS_81));
        var __VLS_83;
        const { default: __VLS_85 } = __VLS_nonNull(__VLS_83.slots);
        let __VLS_86;
        /** @ts-ignore @type { | typeof GhostTreeTrigger | typeof GhostTreeTrigger} */
        GhostTreeTrigger;
        // @ts-ignore
        const __VLS_87 = __VLS_asFunctionalComponent1(__VLS_86, new __VLS_86({
            // @ts-ignore
            action: "select",
        }));
        const __VLS_88 = __VLS_87({
            action: "select",
        }, ...__VLS_functionalComponentArgsRest(__VLS_87));
        var __VLS_89;
        const { default: __VLS_91 } = __VLS_nonNull(__VLS_89.slots);
    }
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
