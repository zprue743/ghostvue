import { computed, ref } from 'vue';
import { GhostAvatar, GhostBadge, GhostSegmentedControl, GhostSegmentedControlItem, GhostTabs, GhostTabsContent, GhostTabsList, GhostTabsTrigger, } from '@ghostvue/themes';
/*
 * Deterministic local copy, all in English. The layout switch stresses the
 * strip without translations: "Long" uses wordy tab names so the
 * strip wraps, and "RTL" sets `dir="rtl"` on the example, where
 * ArrowLeft moves to the next tab. Names, emails, and dates stay fixed so
 * screenshots and tests never depend on the clock or the network.
 */
const shortTabs = {
    overview: 'Overview',
    members: 'Members',
    activity: 'Activity',
    billing: 'Billing',
};
const layouts = {
    short: { dir: 'ltr', tabs: shortTabs },
    long: {
        dir: 'ltr',
        tabs: {
            overview: 'Overview and plan',
            members: 'Members and permissions',
            activity: 'Activity log',
            billing: 'Billing and invoices',
        },
    },
    rtl: { dir: 'rtl', tabs: shortTabs },
};
const stats = [
    { label: 'Members', value: '4 of 10 seats' },
    { label: 'Projects', value: '14 active' },
    { label: 'Storage', value: '18.4 GB of 50 GB' },
];
const roles = {
    owner: 'Owner',
    admin: 'Admin',
    editor: 'Editor',
    viewer: 'Viewer',
};
const events = [
    { text: 'Ada Lovelace published Tokens v4.2', date: '2026-11-18' },
    { text: 'Grace Hopper invited Alan Turing', date: '2026-11-17' },
    { text: 'Katherine Johnson archived Legacy icons', date: '2026-11-14' },
];
const members = [
    { name: 'Ada Lovelace', email: 'ada@northwind.example', role: 'owner' },
    { name: 'Grace Hopper', email: 'grace@northwind.example', role: 'admin' },
    {
        name: 'Katherine Johnson',
        email: 'katherine.johnson@northwind.example',
        role: 'editor',
    },
    { name: 'Alan Turing', email: 'alan@northwind.example', role: 'viewer' },
];
const layout = ref('short');
const section = ref('overview');
const current = computed(() => layouts[layout.value]);
function isLayout(value) {
    return value === 'short' || value === 'long' || value === 'rtl';
}
function setLayout(value) {
    if (isLayout(value))
        layout.value = value;
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(current, {});
    __VLS_withDotValue(members, {});
    __VLS_withDotValue(roles, {});
    void {};
    /** @type {__VLS_StyleScopedClasses['workspace__header']} */ ;
    /** @type {__VLS_StyleScopedClasses['workspace__panel']} */ ;
    /** @type {__VLS_StyleScopedClasses['workspace__member']} */ ;
    /** @type {__VLS_StyleScopedClasses['workspace__member']} */ ;
    /** @type {__VLS_StyleScopedClasses['workspace__member']} */ ;
    /** @type {__VLS_StyleScopedClasses['workspace__event']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.section, __VLS_intrinsics.section)({
        ...{ class: "workspace" },
        dir: (current.value.dir),
        'data-layout': (__VLS_unwrap(layout, {})),
        'aria-labelledby': "workspace-title",
    });
    /** @type {__VLS_StyleScopedClasses['workspace']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.header, __VLS_intrinsics.header)({
        ...{ class: "workspace__header" },
    });
    /** @type {__VLS_StyleScopedClasses['workspace__header']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "workspace__heading" },
    });
    /** @type {__VLS_StyleScopedClasses['workspace__heading']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.h2, __VLS_intrinsics.h2)({
        id: "workspace-title",
        ...{ class: "workspace__title" },
    });
    /** @type {__VLS_StyleScopedClasses['workspace__title']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        ...{ class: "workspace__lead" },
    });
    /** @type {__VLS_StyleScopedClasses['workspace__lead']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.bdi, __VLS_intrinsics.bdi)({});
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostSegmentedControl | typeof GhostSegmentedControl} */
    GhostSegmentedControl;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ...{ 'onUpdate:modelValue': {} }, modelValue: (__VLS_unwrap(layout, {})), 'aria-label': "Tab layout", ...{ class: "workspace__layout" },
    }));
    const __VLS_2 = __VLS_1({
        ...{ 'onUpdate:modelValue': {} },
        modelValue: (__VLS_unwrap(layout, {})),
        'aria-label': "Tab layout",
        ...{ class: "workspace__layout" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    let __VLS_5;
    const __VLS_6 = {
        /** @type {typeof __VLS_5.'update:modelValue'} */
        'onUpdate:modelValue': (setLayout),
    };
    void __VLS_6;
    /** @type {__VLS_StyleScopedClasses['workspace__layout']} */ ;
    var __VLS_3;
    var __VLS_4;
    const { default: __VLS_7 } = __VLS_nonNull(__VLS_3.slots);
    let __VLS_8;
    /** @ts-ignore @type { | typeof GhostSegmentedControlItem | typeof GhostSegmentedControlItem} */
    GhostSegmentedControlItem;
    // @ts-ignore
    const __VLS_9 = __VLS_asFunctionalComponent1(__VLS_8, new __VLS_8({
        // @ts-ignore
        value: "short",
    }));
    const __VLS_10 = __VLS_9({
        value: "short",
    }, ...__VLS_functionalComponentArgsRest(__VLS_9));
    var __VLS_11;
    const { default: __VLS_13 } = __VLS_nonNull(__VLS_11.slots);
    // @ts-ignore
    [current, layout, layout,];
    let __VLS_14;
    /** @ts-ignore @type { | typeof GhostSegmentedControlItem | typeof GhostSegmentedControlItem} */
    GhostSegmentedControlItem;
    // @ts-ignore
    const __VLS_15 = __VLS_asFunctionalComponent1(__VLS_14, new __VLS_14({
        // @ts-ignore
        value: "long",
    }));
    const __VLS_16 = __VLS_15({
        value: "long",
    }, ...__VLS_functionalComponentArgsRest(__VLS_15));
    var __VLS_17;
    const { default: __VLS_19 } = __VLS_nonNull(__VLS_17.slots);
    // @ts-ignore
    [];
    let __VLS_20;
    /** @ts-ignore @type { | typeof GhostSegmentedControlItem | typeof GhostSegmentedControlItem} */
    GhostSegmentedControlItem;
    // @ts-ignore
    const __VLS_21 = __VLS_asFunctionalComponent1(__VLS_20, new __VLS_20({
        // @ts-ignore
        value: "rtl",
    }));
    const __VLS_22 = __VLS_21({
        value: "rtl",
    }, ...__VLS_functionalComponentArgsRest(__VLS_21));
    var __VLS_23;
    const { default: __VLS_25 } = __VLS_nonNull(__VLS_23.slots);
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    let __VLS_26;
    /** @ts-ignore @type { | typeof GhostTabs | typeof GhostTabs} */
    GhostTabs;
    // @ts-ignore
    const __VLS_27 = __VLS_asFunctionalComponent1(__VLS_26, new __VLS_26({
        // @ts-ignore
        modelValue: (__VLS_unwrap(section, {})),
    }));
    const __VLS_28 = __VLS_27({
        modelValue: (__VLS_unwrap(section, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_27));
    var __VLS_29;
    const { default: __VLS_31 } = __VLS_nonNull(__VLS_29.slots);
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "workspace__tabs" },
    });
    /** @type {__VLS_StyleScopedClasses['workspace__tabs']} */ ;
    let __VLS_32;
    /** @ts-ignore @type { | typeof GhostTabsList | typeof GhostTabsList} */
    GhostTabsList;
    // @ts-ignore
    const __VLS_33 = __VLS_asFunctionalComponent1(__VLS_32, new __VLS_32({
        // @ts-ignore
        'aria-label': "Workspace sections", ...{ class: "workspace__strip" },
    }));
    const __VLS_34 = __VLS_33({
        'aria-label': "Workspace sections",
        ...{ class: "workspace__strip" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_33));
    /** @type {__VLS_StyleScopedClasses['workspace__strip']} */ ;
    var __VLS_35;
    const { default: __VLS_37 } = __VLS_nonNull(__VLS_35.slots);
    let __VLS_38;
    /** @ts-ignore @type { | typeof GhostTabsTrigger | typeof GhostTabsTrigger} */
    GhostTabsTrigger;
    // @ts-ignore
    const __VLS_39 = __VLS_asFunctionalComponent1(__VLS_38, new __VLS_38({
        // @ts-ignore
        value: "overview", ...{ class: "workspace__tab" },
    }));
    const __VLS_40 = __VLS_39({
        value: "overview",
        ...{ class: "workspace__tab" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_39));
    /** @type {__VLS_StyleScopedClasses['workspace__tab']} */ ;
    var __VLS_41;
    const { default: __VLS_43 } = __VLS_nonNull(__VLS_41.slots);
    (current.value.tabs.overview);
    // @ts-ignore
    [current, section,];
    let __VLS_44;
    /** @ts-ignore @type { | typeof GhostTabsTrigger | typeof GhostTabsTrigger} */
    GhostTabsTrigger;
    // @ts-ignore
    const __VLS_45 = __VLS_asFunctionalComponent1(__VLS_44, new __VLS_44({
        // @ts-ignore
        value: "members", ...{ class: "workspace__tab" },
    }));
    const __VLS_46 = __VLS_45({
        value: "members",
        ...{ class: "workspace__tab" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_45));
    /** @type {__VLS_StyleScopedClasses['workspace__tab']} */ ;
    var __VLS_47;
    const { default: __VLS_49 } = __VLS_nonNull(__VLS_47.slots);
    (current.value.tabs.members);
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
        ...{ class: "workspace__count" },
    });
    /** @type {__VLS_StyleScopedClasses['workspace__count']} */ ;
    (members.value.length);
    // @ts-ignore
    [current, members,];
    let __VLS_50;
    /** @ts-ignore @type { | typeof GhostTabsTrigger | typeof GhostTabsTrigger} */
    GhostTabsTrigger;
    // @ts-ignore
    const __VLS_51 = __VLS_asFunctionalComponent1(__VLS_50, new __VLS_50({
        // @ts-ignore
        value: "activity", ...{ class: "workspace__tab" },
    }));
    const __VLS_52 = __VLS_51({
        value: "activity",
        ...{ class: "workspace__tab" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_51));
    /** @type {__VLS_StyleScopedClasses['workspace__tab']} */ ;
    var __VLS_53;
    const { default: __VLS_55 } = __VLS_nonNull(__VLS_53.slots);
    (current.value.tabs.activity);
    // @ts-ignore
    [current,];
    let __VLS_56;
    /** @ts-ignore @type { | typeof GhostTabsTrigger | typeof GhostTabsTrigger} */
    GhostTabsTrigger;
    // @ts-ignore
    const __VLS_57 = __VLS_asFunctionalComponent1(__VLS_56, new __VLS_56({
        // @ts-ignore
        value: "billing", ...{ class: "workspace__tab" }, disabled: true,
    }));
    const __VLS_58 = __VLS_57({
        value: "billing",
        ...{ class: "workspace__tab" },
        disabled: true,
    }, ...__VLS_functionalComponentArgsRest(__VLS_57));
    /** @type {__VLS_StyleScopedClasses['workspace__tab']} */ ;
    var __VLS_59;
    const { default: __VLS_61 } = __VLS_nonNull(__VLS_59.slots);
    (current.value.tabs.billing);
    // @ts-ignore
    [current,];
    // @ts-ignore
    [];
    let __VLS_62;
    /** @ts-ignore @type { | typeof GhostTabsContent | typeof GhostTabsContent} */
    GhostTabsContent;
    // @ts-ignore
    const __VLS_63 = __VLS_asFunctionalComponent1(__VLS_62, new __VLS_62({
        // @ts-ignore
        value: "overview", ...{ class: "workspace__panel" },
    }));
    const __VLS_64 = __VLS_63({
        value: "overview",
        ...{ class: "workspace__panel" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_63));
    /** @type {__VLS_StyleScopedClasses['workspace__panel']} */ ;
    var __VLS_65;
    const { default: __VLS_67 } = __VLS_nonNull(__VLS_65.slots);
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        ...{ class: "workspace__intro" },
    });
    /** @type {__VLS_StyleScopedClasses['workspace__intro']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.bdi, __VLS_intrinsics.bdi)({});
    __VLS_asFunctionalElement1(__VLS_intrinsics.dl, __VLS_intrinsics.dl)({
        ...{ class: "workspace__stats" },
    });
    /** @type {__VLS_StyleScopedClasses['workspace__stats']} */ ;
    const __VLS_68 = __VLS_tryAsConstant((__VLS_unwrap(stats, {})));
    for (const [stat] of __VLS_vFor(__VLS_nonNull(__VLS_68))) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            key: (stat.label),
            ...{ class: "workspace__stat" },
        });
        /** @type {__VLS_StyleScopedClasses['workspace__stat']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.dt, __VLS_intrinsics.dt)({
            ...{ class: "workspace__stat-label" },
        });
        /** @type {__VLS_StyleScopedClasses['workspace__stat-label']} */ ;
        (stat.label);
        __VLS_asFunctionalElement1(__VLS_intrinsics.dd, __VLS_intrinsics.dd)({
            ...{ class: "workspace__stat-value" },
        });
        /** @type {__VLS_StyleScopedClasses['workspace__stat-value']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.bdi, __VLS_intrinsics.bdi)({});
        (stat.value);
        // @ts-ignore
        [stats,];
    }
    // @ts-ignore
    [];
    let __VLS_69;
    /** @ts-ignore @type { | typeof GhostTabsContent | typeof GhostTabsContent} */
    GhostTabsContent;
    // @ts-ignore
    const __VLS_70 = __VLS_asFunctionalComponent1(__VLS_69, new __VLS_69({
        // @ts-ignore
        value: "members", ...{ class: "workspace__panel" },
    }));
    const __VLS_71 = __VLS_70({
        value: "members",
        ...{ class: "workspace__panel" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_70));
    /** @type {__VLS_StyleScopedClasses['workspace__panel']} */ ;
    var __VLS_72;
    const { default: __VLS_74 } = __VLS_nonNull(__VLS_72.slots);
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        ...{ class: "workspace__intro" },
    });
    /** @type {__VLS_StyleScopedClasses['workspace__intro']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.bdi, __VLS_intrinsics.bdi)({});
    __VLS_asFunctionalElement1(__VLS_intrinsics.ul, __VLS_intrinsics.ul)({
        ...{ class: "workspace__list" },
    });
    /** @type {__VLS_StyleScopedClasses['workspace__list']} */ ;
    const __VLS_75 = __VLS_tryAsConstant((members.value));
    for (const [member] of __VLS_vFor(__VLS_nonNull(__VLS_75))) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.li, __VLS_intrinsics.li)({
            key: (member.email),
            ...{ class: "workspace__member" },
        });
        /** @type {__VLS_StyleScopedClasses['workspace__member']} */ ;
        let __VLS_76;
        /** @ts-ignore @type { | typeof GhostAvatar} */
        GhostAvatar;
        // @ts-ignore
        const __VLS_77 = __VLS_asFunctionalComponent1(__VLS_76, new __VLS_76({
            // @ts-ignore
            name: (member.name), size: "sm",
        }));
        const __VLS_78 = __VLS_77({
            name: (member.name),
            size: "sm",
        }, ...__VLS_functionalComponentArgsRest(__VLS_77));
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "workspace__person" },
        });
        /** @type {__VLS_StyleScopedClasses['workspace__person']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "workspace__name" },
        });
        /** @type {__VLS_StyleScopedClasses['workspace__name']} */ ;
        (member.name);
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "workspace__meta" },
            dir: "ltr",
        });
        /** @type {__VLS_StyleScopedClasses['workspace__meta']} */ ;
        (member.email);
        let __VLS_81;
        /** @ts-ignore @type { | typeof GhostBadge | typeof GhostBadge} */
        GhostBadge;
        // @ts-ignore
        const __VLS_82 = __VLS_asFunctionalComponent1(__VLS_81, new __VLS_81({
            // @ts-ignore
            tone: (member.role === 'owner' ? 'accent' : 'neutral'), variant: (member.role === 'owner' ? 'soft' : 'outline'), ...{ class: "workspace__role" },
        }));
        const __VLS_83 = __VLS_82({
            tone: (member.role === 'owner' ? 'accent' : 'neutral'),
            variant: (member.role === 'owner' ? 'soft' : 'outline'),
            ...{ class: "workspace__role" },
        }, ...__VLS_functionalComponentArgsRest(__VLS_82));
        /** @type {__VLS_StyleScopedClasses['workspace__role']} */ ;
        var __VLS_84;
        const { default: __VLS_86 } = __VLS_nonNull(__VLS_84.slots);
        (roles.value[member.role]);
        // @ts-ignore
        [members, roles,];
        // @ts-ignore
        [];
    }
    // @ts-ignore
    [];
    let __VLS_87;
    /** @ts-ignore @type { | typeof GhostTabsContent | typeof GhostTabsContent} */
    GhostTabsContent;
    // @ts-ignore
    const __VLS_88 = __VLS_asFunctionalComponent1(__VLS_87, new __VLS_87({
        // @ts-ignore
        value: "activity", ...{ class: "workspace__panel" },
    }));
    const __VLS_89 = __VLS_88({
        value: "activity",
        ...{ class: "workspace__panel" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_88));
    /** @type {__VLS_StyleScopedClasses['workspace__panel']} */ ;
    var __VLS_90;
    const { default: __VLS_92 } = __VLS_nonNull(__VLS_90.slots);
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        ...{ class: "workspace__intro" },
    });
    /** @type {__VLS_StyleScopedClasses['workspace__intro']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.bdi, __VLS_intrinsics.bdi)({});
    __VLS_asFunctionalElement1(__VLS_intrinsics.ol, __VLS_intrinsics.ol)({
        ...{ class: "workspace__list" },
    });
    /** @type {__VLS_StyleScopedClasses['workspace__list']} */ ;
    const __VLS_93 = __VLS_tryAsConstant((__VLS_unwrap(events, {})));
    for (const [event] of __VLS_vFor(__VLS_nonNull(__VLS_93))) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.li, __VLS_intrinsics.li)({
            key: (event.date),
            ...{ class: "workspace__event" },
        });
        /** @type {__VLS_StyleScopedClasses['workspace__event']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "workspace__name" },
        });
        /** @type {__VLS_StyleScopedClasses['workspace__name']} */ ;
        (event.text);
        __VLS_asFunctionalElement1(__VLS_intrinsics.time, __VLS_intrinsics.time)({
            ...{ class: "workspace__meta" },
            datetime: (event.date),
        });
        /** @type {__VLS_StyleScopedClasses['workspace__meta']} */ ;
        (event.date);
        // @ts-ignore
        [events,];
    }
    // @ts-ignore
    [];
    let __VLS_94;
    /** @ts-ignore @type { | typeof GhostTabsContent | typeof GhostTabsContent} */
    GhostTabsContent;
    // @ts-ignore
    const __VLS_95 = __VLS_asFunctionalComponent1(__VLS_94, new __VLS_94({
        // @ts-ignore
        value: "billing", ...{ class: "workspace__panel" },
    }));
    const __VLS_96 = __VLS_95({
        value: "billing",
        ...{ class: "workspace__panel" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_95));
    /** @type {__VLS_StyleScopedClasses['workspace__panel']} */ ;
    var __VLS_97;
    const { default: __VLS_99 } = __VLS_nonNull(__VLS_97.slots);
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        ...{ class: "workspace__intro" },
    });
    /** @type {__VLS_StyleScopedClasses['workspace__intro']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.bdi, __VLS_intrinsics.bdi)({});
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
