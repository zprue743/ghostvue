import { GhostButton, GhostDialog, GhostDialogClose, GhostDialogContent, GhostDialogDescription, GhostDialogOverlay, GhostDialogTitle, GhostDialogTrigger, } from '@ghostvue/themes';
// Deterministic release notes, long enough to overflow a phone viewport.
const changes = [
    {
        title: 'Shared reports',
        body: 'Reports can be shared with a link that expires after 30 days. Owners can revoke a link at any time from the report menu.',
    },
    {
        title: 'Faster search',
        body: 'Workspace search now indexes comments and attachments, and returns the first results while the rest are still loading.',
    },
    {
        title: 'Keyboard shortcuts',
        body: 'Press ? anywhere to list every shortcut. Shortcuts follow your keyboard layout, including right-to-left layouts.',
    },
    {
        title: 'Audit log export',
        body: 'Admins can export up to 12 months of audit events as CSV. Large exports are prepared in the background and emailed when ready.',
    },
    {
        title: 'Retired: legacy embeds',
        body: 'Embeds created before version 3 stop rendering next month. Replace them with the new embed code from the share menu.',
    },
];
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostDialog | typeof GhostDialog} */
    GhostDialog;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
    // @ts-ignore
    }));
    const __VLS_2 = __VLS_1({}, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    let __VLS_6;
    /** @ts-ignore @type { | typeof GhostDialogTrigger | typeof GhostDialogTrigger} */
    GhostDialogTrigger;
    // @ts-ignore
    const __VLS_7 = __VLS_asFunctionalComponent1(__VLS_6, new __VLS_6({
        // @ts-ignore
        as: (__VLS_unwrap(GhostButton, {})), variant: "outline",
    }));
    const __VLS_8 = __VLS_7({
        as: (__VLS_unwrap(GhostButton, {})),
        variant: "outline",
    }, ...__VLS_functionalComponentArgsRest(__VLS_7));
    var __VLS_9;
    const { default: __VLS_11 } = __VLS_nonNull(__VLS_9.slots);
    // @ts-ignore
    [GhostButton,];
    let __VLS_12;
    /** @ts-ignore @type { | typeof GhostDialogOverlay} */
    GhostDialogOverlay;
    // @ts-ignore
    const __VLS_13 = __VLS_asFunctionalComponent1(__VLS_12, new __VLS_12({
    // @ts-ignore
    }));
    const __VLS_14 = __VLS_13({}, ...__VLS_functionalComponentArgsRest(__VLS_13));
    let __VLS_17;
    /** @ts-ignore @type { | typeof GhostDialogContent | typeof GhostDialogContent} */
    GhostDialogContent;
    // @ts-ignore
    const __VLS_18 = __VLS_asFunctionalComponent1(__VLS_17, new __VLS_17({
        // @ts-ignore
        ...{ class: "notes-dialog" },
    }));
    const __VLS_19 = __VLS_18({
        ...{ class: "notes-dialog" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_18));
    /** @type {__VLS_StyleScopedClasses['notes-dialog']} */ ;
    var __VLS_20;
    const { default: __VLS_22 } = __VLS_nonNull(__VLS_20.slots);
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "notes-dialog__header" },
    });
    /** @type {__VLS_StyleScopedClasses['notes-dialog__header']} */ ;
    let __VLS_23;
    /** @ts-ignore @type { | typeof GhostDialogTitle | typeof GhostDialogTitle} */
    GhostDialogTitle;
    // @ts-ignore
    const __VLS_24 = __VLS_asFunctionalComponent1(__VLS_23, new __VLS_23({
    // @ts-ignore
    }));
    const __VLS_25 = __VLS_24({}, ...__VLS_functionalComponentArgsRest(__VLS_24));
    var __VLS_26;
    const { default: __VLS_28 } = __VLS_nonNull(__VLS_26.slots);
    // @ts-ignore
    [];
    let __VLS_29;
    /** @ts-ignore @type { | typeof GhostDialogDescription | typeof GhostDialogDescription} */
    GhostDialogDescription;
    // @ts-ignore
    const __VLS_30 = __VLS_asFunctionalComponent1(__VLS_29, new __VLS_29({
    // @ts-ignore
    }));
    const __VLS_31 = __VLS_30({}, ...__VLS_functionalComponentArgsRest(__VLS_30));
    var __VLS_32;
    const { default: __VLS_34 } = __VLS_nonNull(__VLS_32.slots);
    // @ts-ignore
    [];
    __VLS_asFunctionalElement1(__VLS_intrinsics.ul, __VLS_intrinsics.ul)({
        ...{ class: "notes-dialog__list" },
    });
    /** @type {__VLS_StyleScopedClasses['notes-dialog__list']} */ ;
    const __VLS_35 = __VLS_tryAsConstant((__VLS_unwrap(changes, {})));
    for (const [change] of __VLS_vFor(__VLS_nonNull(__VLS_35))) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.li, __VLS_intrinsics.li)({
            key: (change.title),
        });
        __VLS_asFunctionalElement1(__VLS_intrinsics.h3, __VLS_intrinsics.h3)({
            ...{ class: "notes-dialog__item-title" },
        });
        /** @type {__VLS_StyleScopedClasses['notes-dialog__item-title']} */ ;
        (change.title);
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            ...{ class: "notes-dialog__item-body" },
        });
        /** @type {__VLS_StyleScopedClasses['notes-dialog__item-body']} */ ;
        (change.body);
        // @ts-ignore
        [changes,];
    }
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "notes-dialog__actions" },
    });
    /** @type {__VLS_StyleScopedClasses['notes-dialog__actions']} */ ;
    let __VLS_36;
    /** @ts-ignore @type { | typeof GhostDialogClose | typeof GhostDialogClose} */
    GhostDialogClose;
    // @ts-ignore
    const __VLS_37 = __VLS_asFunctionalComponent1(__VLS_36, new __VLS_36({
        // @ts-ignore
        as: (__VLS_unwrap(GhostButton, {})),
    }));
    const __VLS_38 = __VLS_37({
        as: (__VLS_unwrap(GhostButton, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_37));
    var __VLS_39;
    const { default: __VLS_41 } = __VLS_nonNull(__VLS_39.slots);
    // @ts-ignore
    [GhostButton,];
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
