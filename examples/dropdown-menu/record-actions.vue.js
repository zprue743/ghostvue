import { computed, nextTick, ref, useId, useTemplateRef } from 'vue';
import { GhostBadge, GhostButton, GhostCard, GhostDropdownMenu, GhostDropdownMenuContent, GhostDropdownMenuGroup, GhostDropdownMenuItem, GhostDropdownMenuSeparator, GhostDropdownMenuTrigger, GhostInput, } from '@ghostvue/themes';
// Deterministic seed data: no clocks or random ids, so every render matches.
const records = ref([
    {
        id: 'spring-launch',
        title: 'Spring launch brief',
        owner: 'Maya Chen',
        updated: 'Nov 12',
        status: 'published',
    },
    {
        id: 'pricing-refresh',
        title: 'Pricing page refresh',
        owner: 'Jonas Weber',
        updated: 'Nov 14',
        status: 'draft',
    },
    {
        id: 'onboarding-emails',
        title: 'Onboarding email series',
        owner: 'Priya Natarajan',
        updated: 'Nov 18',
        status: 'draft',
    },
]);
const root = useTemplateRef('root');
const status = ref('');
const prefix = useId();
const editingId = ref(null);
const draftTitle = ref('');
// Only the latest archive can be undone, at the position it left.
const lastArchived = ref(null);
let copies = 0;
const summary = computed(() => {
    const count = records.value.length;
    const published = records.value.filter((record) => record.status === 'published').length;
    return `${String(count)} active · ${String(published)} published`;
});
/*
 * A menu item closes the menu, and the menu returns focus to its trigger in
 * the same update. Waiting one tick lets that finish before focus moves to the
 * target the action calls for (the title field, or a neighbouring row when
 * the row that owned the trigger is gone).
 */
async function focusAfterUpdate(selector) {
    await nextTick();
    root.value?.querySelector(selector)?.focus();
}
function triggerSelector(id) {
    return `[data-record-trigger="${id}"]`;
}
function startEdit(record) {
    editingId.value = record.id;
    draftTitle.value = record.title;
    status.value = '';
    void focusAfterUpdate('[data-record-title-input]');
}
function finishEdit(record, save) {
    const title = draftTitle.value.trim();
    if (save && title !== '' && title !== record.title) {
        record.title = title;
        record.updated = 'Just now';
        status.value = `Renamed to “${title}”.`;
    }
    else if (save && title === '') {
        // An empty title is not saved; keep editing so the user can fix it.
        status.value = 'Enter a title to save.';
        return;
    }
    editingId.value = null;
    void focusAfterUpdate(triggerSelector(record.id));
}
function duplicate(record) {
    copies += 1;
    const index = records.value.indexOf(record);
    records.value.splice(index + 1, 0, {
        ...record,
        id: `${record.id}-copy-${String(copies)}`,
        title: `${record.title} (copy)`,
        updated: 'Just now',
        status: 'draft',
    });
    status.value = `Duplicated “${record.title}” as a draft.`;
}
function toggleStatus(record) {
    record.status = record.status === 'draft' ? 'published' : 'draft';
    record.updated = 'Just now';
    status.value =
        record.status === 'published'
            ? `Published “${record.title}”.`
            : `Moved “${record.title}” back to drafts.`;
}
function archive(record) {
    const index = records.value.indexOf(record);
    if (index === -1)
        return;
    records.value.splice(index, 1);
    lastArchived.value = { record, index };
    if (editingId.value === record.id)
        editingId.value = null;
    status.value = `Archived “${record.title}”.`;
    // The trigger left with its row: focus the row that took its place, the one
    // before it, or Undo when the list is empty.
    const next = records.value[index] ?? records.value[index - 1];
    void focusAfterUpdate(next ? triggerSelector(next.id) : '[data-record-undo]');
}
function undoArchive() {
    const archived = lastArchived.value;
    if (!archived)
        return;
    records.value.splice(Math.min(archived.index, records.value.length), 0, archived.record);
    lastArchived.value = null;
    status.value = `Restored “${archived.record.title}”.`;
    void focusAfterUpdate(triggerSelector(archived.record.id));
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(records, {});
    __VLS_withDotValue(editingId, {});
    __VLS_withDotValue(lastArchived, {});
    void {};
    /** @type {__VLS_StyleScopedClasses['briefs__row']} */ ;
    /** @type {__VLS_StyleScopedClasses['briefs__row']} */ ;
    /** @type {__VLS_StyleScopedClasses['briefs__row']} */ ;
    /** @type {__VLS_StyleScopedClasses['briefs__badge']} */ ;
    /** @type {__VLS_StyleScopedClasses['briefs__status']} */ ;
    /** @type {__VLS_StyleScopedClasses['record-menu__shortcut']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ref: "root",
        ...{ class: "briefs" },
    });
    /** @type {__VLS_StyleScopedClasses['briefs']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostCard | typeof GhostCard} */
    GhostCard;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
    // @ts-ignore
    }));
    const __VLS_2 = __VLS_1({}, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    {
        const { header: __VLS_6 } = __VLS_nonNull(__VLS_3.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "briefs__header" },
        });
        /** @type {__VLS_StyleScopedClasses['briefs__header']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.h2, __VLS_intrinsics.h2)({
            ...{ class: "briefs__title" },
        });
        /** @type {__VLS_StyleScopedClasses['briefs__title']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            ...{ class: "briefs__summary" },
        });
        /** @type {__VLS_StyleScopedClasses['briefs__summary']} */ ;
        (__VLS_unwrap(summary, {}));
        // @ts-ignore
        [summary,];
    }
    if (records.value.length > 0) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.ul, __VLS_intrinsics.ul)({
            ...{ class: "briefs__list" },
            'aria-label': "Launch briefs",
        });
        /** @type {__VLS_StyleScopedClasses['briefs__list']} */ ;
        const __VLS_7 = __VLS_tryAsConstant((records.value));
        for (const [record] of __VLS_vFor(__VLS_nonNull(__VLS_7))) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.li, __VLS_intrinsics.li)({
                key: (record.id),
                ...{ class: "briefs__row" },
            });
            /** @type {__VLS_StyleScopedClasses['briefs__row']} */ ;
            if (editingId.value === record.id) {
                __VLS_asFunctionalElement1(__VLS_intrinsics.form, __VLS_intrinsics.form)({
                    ...{ onSubmit: (...[$event]) => {
                            void $event;
                            if (!(records.value.length > 0))
                                throw 0;
                            if (!(editingId.value === record.id))
                                throw 0;
                            return (finishEdit(record, true));
                            // @ts-ignore
                            [records, records, editingId,];
                        } },
                    ...{ onKeydown: (...[$event]) => {
                            void $event;
                            if (!(records.value.length > 0))
                                throw 0;
                            if (!(editingId.value === record.id))
                                throw 0;
                            return (finishEdit(record, false));
                            // @ts-ignore
                            [];
                        } },
                    ...{ class: "briefs__edit" },
                });
                /** @type {__VLS_StyleScopedClasses['briefs__edit']} */ ;
                __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                    ...{ class: "briefs__edit-field" },
                });
                /** @type {__VLS_StyleScopedClasses['briefs__edit-field']} */ ;
                let __VLS_8;
                /** @ts-ignore @type { | typeof GhostInput} */
                GhostInput;
                // @ts-ignore
                const __VLS_9 = __VLS_asFunctionalComponent1(__VLS_8, new __VLS_8({
                    // @ts-ignore
                    modelValue: (__VLS_unwrap(draftTitle, {})), 'aria-label': "Brief title", name: "title", autocomplete: "off", size: "sm", block: true, dataRecordTitleInput: true,
                }));
                const __VLS_10 = __VLS_9({
                    modelValue: (__VLS_unwrap(draftTitle, {})),
                    'aria-label': "Brief title",
                    name: "title",
                    autocomplete: "off",
                    size: "sm",
                    block: true,
                    dataRecordTitleInput: true,
                }, ...__VLS_functionalComponentArgsRest(__VLS_9));
                __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                    ...{ class: "briefs__edit-actions" },
                });
                /** @type {__VLS_StyleScopedClasses['briefs__edit-actions']} */ ;
                let __VLS_13;
                /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
                GhostButton;
                // @ts-ignore
                const __VLS_14 = __VLS_asFunctionalComponent1(__VLS_13, new __VLS_13({
                    // @ts-ignore
                    ...{ 'onClick': {} }, variant: "ghost", tone: "neutral", size: "sm",
                }));
                const __VLS_15 = __VLS_14({
                    ...{ 'onClick': {} },
                    variant: "ghost",
                    tone: "neutral",
                    size: "sm",
                }, ...__VLS_functionalComponentArgsRest(__VLS_14));
                let __VLS_18;
                const __VLS_19 = {
                    /** @type {typeof __VLS_18.click} */
                    onClick: (...[$event]) => {
                        void $event;
                        if (!(records.value.length > 0))
                            throw 0;
                        if (!(editingId.value === record.id))
                            throw 0;
                        return (finishEdit(record, false));
                        // @ts-ignore
                        [draftTitle,];
                    },
                };
                void __VLS_19;
                var __VLS_16;
                var __VLS_17;
                const { default: __VLS_20 } = __VLS_nonNull(__VLS_16.slots);
                // @ts-ignore
                [];
                let __VLS_21;
                /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
                GhostButton;
                // @ts-ignore
                const __VLS_22 = __VLS_asFunctionalComponent1(__VLS_21, new __VLS_21({
                    // @ts-ignore
                    type: "submit", size: "sm",
                }));
                const __VLS_23 = __VLS_22({
                    type: "submit",
                    size: "sm",
                }, ...__VLS_functionalComponentArgsRest(__VLS_22));
                var __VLS_24;
                const { default: __VLS_26 } = __VLS_nonNull(__VLS_24.slots);
                // @ts-ignore
                [];
            }
            else {
                __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                    ...{ class: "briefs__record" },
                });
                /** @type {__VLS_StyleScopedClasses['briefs__record']} */ ;
                __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                    ...{ class: "briefs__name" },
                });
                /** @type {__VLS_StyleScopedClasses['briefs__name']} */ ;
                (record.title);
                __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                    ...{ class: "briefs__meta" },
                });
                /** @type {__VLS_StyleScopedClasses['briefs__meta']} */ ;
                (record.owner);
                (record.updated);
                __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                    ...{ class: "briefs__badge" },
                });
                /** @type {__VLS_StyleScopedClasses['briefs__badge']} */ ;
                let __VLS_27;
                /** @ts-ignore @type { | typeof GhostBadge | typeof GhostBadge} */
                GhostBadge;
                // @ts-ignore
                const __VLS_28 = __VLS_asFunctionalComponent1(__VLS_27, new __VLS_27({
                    // @ts-ignore
                    tone: (record.status === 'published' ? 'accent' : 'neutral'),
                }));
                const __VLS_29 = __VLS_28({
                    tone: (record.status === 'published' ? 'accent' : 'neutral'),
                }, ...__VLS_functionalComponentArgsRest(__VLS_28));
                var __VLS_30;
                const { default: __VLS_32 } = __VLS_nonNull(__VLS_30.slots);
                (record.status === 'published' ? 'Published' : 'Draft');
                // @ts-ignore
                [];
                let __VLS_33;
                /** @ts-ignore @type { | typeof GhostDropdownMenu | typeof GhostDropdownMenu} */
                GhostDropdownMenu;
                // @ts-ignore
                const __VLS_34 = __VLS_asFunctionalComponent1(__VLS_33, new __VLS_33({
                // @ts-ignore
                }));
                const __VLS_35 = __VLS_34({}, ...__VLS_functionalComponentArgsRest(__VLS_34));
                var __VLS_36;
                const { default: __VLS_38 } = __VLS_nonNull(__VLS_36.slots);
                let __VLS_39;
                /** @ts-ignore @type { | typeof GhostDropdownMenuTrigger | typeof GhostDropdownMenuTrigger} */
                GhostDropdownMenuTrigger;
                // @ts-ignore
                const __VLS_40 = __VLS_asFunctionalComponent1(__VLS_39, new __VLS_39({
                    // @ts-ignore
                    ...{ 'onKeydown': {} }, as: (__VLS_unwrap(GhostButton, {})), variant: "ghost", tone: "neutral", size: "sm", iconOnly: true, 'aria-label': (`Actions for ${record.title}`), dataRecordTrigger: (record.id),
                }));
                const __VLS_41 = __VLS_40({
                    ...{ 'onKeydown': {} },
                    as: (__VLS_unwrap(GhostButton, {})),
                    variant: "ghost",
                    tone: "neutral",
                    size: "sm",
                    iconOnly: true,
                    'aria-label': (`Actions for ${record.title}`),
                    dataRecordTrigger: (record.id),
                }, ...__VLS_functionalComponentArgsRest(__VLS_40));
                let __VLS_44;
                const __VLS_45 = {
                    /** @type {typeof __VLS_44.keydown} */
                    onKeydown: (...[$event]) => {
                        void $event;
                        if (!(records.value.length > 0))
                            throw 0;
                        if (!!(editingId.value === record.id))
                            throw 0;
                        return (duplicate(record));
                        // @ts-ignore
                        [GhostButton,];
                    },
                };
                void __VLS_45;
                var __VLS_42;
                var __VLS_43;
                const { default: __VLS_46 } = __VLS_nonNull(__VLS_42.slots);
                __VLS_asFunctionalElement1(__VLS_intrinsics.svg, __VLS_intrinsics.svg)({
                    'data-part': "icon",
                    'aria-hidden': "true",
                    viewBox: "0 0 16 16",
                    width: "16",
                    height: "16",
                });
                __VLS_asFunctionalElement1(__VLS_intrinsics.circle)({
                    cx: "3",
                    cy: "8",
                    r: "1.25",
                    fill: "currentColor",
                });
                __VLS_asFunctionalElement1(__VLS_intrinsics.circle)({
                    cx: "8",
                    cy: "8",
                    r: "1.25",
                    fill: "currentColor",
                });
                __VLS_asFunctionalElement1(__VLS_intrinsics.circle)({
                    cx: "13",
                    cy: "8",
                    r: "1.25",
                    fill: "currentColor",
                });
                // @ts-ignore
                [];
                let __VLS_47;
                /** @ts-ignore @type { | typeof GhostDropdownMenuContent | typeof GhostDropdownMenuContent} */
                GhostDropdownMenuContent;
                // @ts-ignore
                const __VLS_48 = __VLS_asFunctionalComponent1(__VLS_47, new __VLS_47({
                    // @ts-ignore
                    ...{ class: "record-menu" }, placement: "bottom-end", offset: (4),
                }));
                const __VLS_49 = __VLS_48({
                    ...{ class: "record-menu" },
                    placement: "bottom-end",
                    offset: (4),
                }, ...__VLS_functionalComponentArgsRest(__VLS_48));
                /** @type {__VLS_StyleScopedClasses['record-menu']} */ ;
                var __VLS_50;
                const { default: __VLS_52 } = __VLS_nonNull(__VLS_50.slots);
                let __VLS_53;
                /** @ts-ignore @type { | typeof GhostDropdownMenuGroup | typeof GhostDropdownMenuGroup} */
                GhostDropdownMenuGroup;
                // @ts-ignore
                const __VLS_54 = __VLS_asFunctionalComponent1(__VLS_53, new __VLS_53({
                    // @ts-ignore
                    'aria-label': "Edit",
                }));
                const __VLS_55 = __VLS_54({
                    'aria-label': "Edit",
                }, ...__VLS_functionalComponentArgsRest(__VLS_54));
                var __VLS_56;
                const { default: __VLS_58 } = __VLS_nonNull(__VLS_56.slots);
                let __VLS_59;
                /** @ts-ignore @type { | typeof GhostDropdownMenuItem | typeof GhostDropdownMenuItem} */
                GhostDropdownMenuItem;
                // @ts-ignore
                const __VLS_60 = __VLS_asFunctionalComponent1(__VLS_59, new __VLS_59({
                    // @ts-ignore
                    ...{ 'onSelect': {} },
                }));
                const __VLS_61 = __VLS_60({
                    ...{ 'onSelect': {} },
                }, ...__VLS_functionalComponentArgsRest(__VLS_60));
                let __VLS_64;
                const __VLS_65 = {
                    /** @type {typeof __VLS_64.select} */
                    onSelect: (...[$event]) => {
                        void $event;
                        if (!(records.value.length > 0))
                            throw 0;
                        if (!!(editingId.value === record.id))
                            throw 0;
                        return (startEdit(record));
                        // @ts-ignore
                        [];
                    },
                };
                void __VLS_65;
                var __VLS_62;
                var __VLS_63;
                const { default: __VLS_66 } = __VLS_nonNull(__VLS_62.slots);
                __VLS_asFunctionalElement1(__VLS_intrinsics.svg, __VLS_intrinsics.svg)({
                    ...{ class: "record-menu__icon" },
                    'aria-hidden': "true",
                    viewBox: "0 0 16 16",
                });
                /** @type {__VLS_StyleScopedClasses['record-menu__icon']} */ ;
                __VLS_asFunctionalElement1(__VLS_intrinsics.path)({
                    d: "M10.5 3l2.5 2.5L6 12.5H3.5V10z",
                });
                // @ts-ignore
                [];
                let __VLS_67;
                /** @ts-ignore @type { | typeof GhostDropdownMenuItem | typeof GhostDropdownMenuItem} */
                GhostDropdownMenuItem;
                // @ts-ignore
                const __VLS_68 = __VLS_asFunctionalComponent1(__VLS_67, new __VLS_67({
                    // @ts-ignore
                    ...{ 'onSelect': {} }, 'aria-keyshortcuts': "Control+D", 'aria-describedby': (`${__VLS_unwrap(prefix, {})}-${record.id}-duplicate-hint`),
                }));
                const __VLS_69 = __VLS_68({
                    ...{ 'onSelect': {} },
                    'aria-keyshortcuts': "Control+D",
                    'aria-describedby': (`${__VLS_unwrap(prefix, {})}-${record.id}-duplicate-hint`),
                }, ...__VLS_functionalComponentArgsRest(__VLS_68));
                let __VLS_72;
                const __VLS_73 = {
                    /** @type {typeof __VLS_72.select} */
                    onSelect: (...[$event]) => {
                        void $event;
                        if (!(records.value.length > 0))
                            throw 0;
                        if (!!(editingId.value === record.id))
                            throw 0;
                        return (duplicate(record));
                        // @ts-ignore
                        [prefix,];
                    },
                };
                void __VLS_73;
                var __VLS_70;
                var __VLS_71;
                const { default: __VLS_74 } = __VLS_nonNull(__VLS_70.slots);
                __VLS_asFunctionalElement1(__VLS_intrinsics.svg, __VLS_intrinsics.svg)({
                    ...{ class: "record-menu__icon" },
                    'aria-hidden': "true",
                    viewBox: "0 0 16 16",
                });
                /** @type {__VLS_StyleScopedClasses['record-menu__icon']} */ ;
                __VLS_asFunctionalElement1(__VLS_intrinsics.path)({
                    d: "M5.5 5.5h7v7h-7z M3.5 10.5v-7h7",
                });
                __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                    ...{ class: "record-menu__text" },
                });
                /** @type {__VLS_StyleScopedClasses['record-menu__text']} */ ;
                __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({});
                __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                    id: (`${__VLS_unwrap(prefix, {})}-${record.id}-duplicate-hint`),
                    ...{ class: "record-menu__hint" },
                    'aria-hidden': "true",
                });
                /** @type {__VLS_StyleScopedClasses['record-menu__hint']} */ ;
                __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                    ...{ class: "record-menu__shortcut" },
                    'aria-hidden': "true",
                });
                /** @type {__VLS_StyleScopedClasses['record-menu__shortcut']} */ ;
                // @ts-ignore
                [prefix,];
                // @ts-ignore
                [];
                let __VLS_75;
                /** @ts-ignore @type { | typeof GhostDropdownMenuSeparator} */
                GhostDropdownMenuSeparator;
                // @ts-ignore
                const __VLS_76 = __VLS_asFunctionalComponent1(__VLS_75, new __VLS_75({
                // @ts-ignore
                }));
                const __VLS_77 = __VLS_76({}, ...__VLS_functionalComponentArgsRest(__VLS_76));
                let __VLS_80;
                /** @ts-ignore @type { | typeof GhostDropdownMenuGroup | typeof GhostDropdownMenuGroup} */
                GhostDropdownMenuGroup;
                // @ts-ignore
                const __VLS_81 = __VLS_asFunctionalComponent1(__VLS_80, new __VLS_80({
                    // @ts-ignore
                    'aria-label': "Status",
                }));
                const __VLS_82 = __VLS_81({
                    'aria-label': "Status",
                }, ...__VLS_functionalComponentArgsRest(__VLS_81));
                var __VLS_83;
                const { default: __VLS_85 } = __VLS_nonNull(__VLS_83.slots);
                let __VLS_86;
                /** @ts-ignore @type { | typeof GhostDropdownMenuItem | typeof GhostDropdownMenuItem} */
                GhostDropdownMenuItem;
                // @ts-ignore
                const __VLS_87 = __VLS_asFunctionalComponent1(__VLS_86, new __VLS_86({
                    // @ts-ignore
                    ...{ 'onSelect': {} },
                }));
                const __VLS_88 = __VLS_87({
                    ...{ 'onSelect': {} },
                }, ...__VLS_functionalComponentArgsRest(__VLS_87));
                let __VLS_91;
                const __VLS_92 = {
                    /** @type {typeof __VLS_91.select} */
                    onSelect: (...[$event]) => {
                        void $event;
                        if (!(records.value.length > 0))
                            throw 0;
                        if (!!(editingId.value === record.id))
                            throw 0;
                        return (toggleStatus(record));
                        // @ts-ignore
                        [];
                    },
                };
                void __VLS_92;
                var __VLS_89;
                var __VLS_90;
                const { default: __VLS_93 } = __VLS_nonNull(__VLS_89.slots);
                __VLS_asFunctionalElement1(__VLS_intrinsics.svg, __VLS_intrinsics.svg)({
                    ...{ class: "record-menu__icon" },
                    'aria-hidden': "true",
                    viewBox: "0 0 16 16",
                });
                /** @type {__VLS_StyleScopedClasses['record-menu__icon']} */ ;
                if (record.status === 'draft') {
                    __VLS_asFunctionalElement1(__VLS_intrinsics.path)({
                        d: "M8 11V3M4.5 6.5L8 3l3.5 3.5M3 13h10",
                    });
                }
                else {
                    __VLS_asFunctionalElement1(__VLS_intrinsics.path)({
                        d: "M3 4h10M3 8h10M3 12h6",
                    });
                }
                (record.status === 'draft' ? 'Publish' : 'Move to drafts');
                // @ts-ignore
                [];
                // @ts-ignore
                [];
                let __VLS_94;
                /** @ts-ignore @type { | typeof GhostDropdownMenuSeparator} */
                GhostDropdownMenuSeparator;
                // @ts-ignore
                const __VLS_95 = __VLS_asFunctionalComponent1(__VLS_94, new __VLS_94({
                // @ts-ignore
                }));
                const __VLS_96 = __VLS_95({}, ...__VLS_functionalComponentArgsRest(__VLS_95));
                let __VLS_99;
                /** @ts-ignore @type { | typeof GhostDropdownMenuItem | typeof GhostDropdownMenuItem} */
                GhostDropdownMenuItem;
                // @ts-ignore
                const __VLS_100 = __VLS_asFunctionalComponent1(__VLS_99, new __VLS_99({
                    // @ts-ignore
                    ...{ 'onSelect': {} }, tone: "danger",
                }));
                const __VLS_101 = __VLS_100({
                    ...{ 'onSelect': {} },
                    tone: "danger",
                }, ...__VLS_functionalComponentArgsRest(__VLS_100));
                let __VLS_104;
                const __VLS_105 = {
                    /** @type {typeof __VLS_104.select} */
                    onSelect: (...[$event]) => {
                        void $event;
                        if (!(records.value.length > 0))
                            throw 0;
                        if (!!(editingId.value === record.id))
                            throw 0;
                        return (archive(record));
                        // @ts-ignore
                        [];
                    },
                };
                void __VLS_105;
                var __VLS_102;
                var __VLS_103;
                const { default: __VLS_106 } = __VLS_nonNull(__VLS_102.slots);
                __VLS_asFunctionalElement1(__VLS_intrinsics.svg, __VLS_intrinsics.svg)({
                    ...{ class: "record-menu__icon" },
                    'aria-hidden': "true",
                    viewBox: "0 0 16 16",
                });
                /** @type {__VLS_StyleScopedClasses['record-menu__icon']} */ ;
                __VLS_asFunctionalElement1(__VLS_intrinsics.path)({
                    d: "M2.5 3.5h11v3h-11z M3.5 6.5v6h9v-6 M6.5 9h3",
                });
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
    }
    else {
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            ...{ class: "briefs__empty" },
        });
        /** @type {__VLS_StyleScopedClasses['briefs__empty']} */ ;
    }
    {
        const { footer: __VLS_107 } = __VLS_nonNull(__VLS_3.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "briefs__footer" },
        });
        /** @type {__VLS_StyleScopedClasses['briefs__footer']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            ...{ class: "briefs__status" },
            role: "status",
        });
        /** @type {__VLS_StyleScopedClasses['briefs__status']} */ ;
        (__VLS_unwrap(status, {}));
        if (lastArchived.value) {
            let __VLS_108;
            /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
            GhostButton;
            // @ts-ignore
            const __VLS_109 = __VLS_asFunctionalComponent1(__VLS_108, new __VLS_108({
                // @ts-ignore
                ...{ 'onClick': {} }, variant: "outline", tone: "neutral", size: "sm", dataRecordUndo: true,
            }));
            const __VLS_110 = __VLS_109({
                ...{ 'onClick': {} },
                variant: "outline",
                tone: "neutral",
                size: "sm",
                dataRecordUndo: true,
            }, ...__VLS_functionalComponentArgsRest(__VLS_109));
            let __VLS_113;
            const __VLS_114 = {
                /** @type {typeof __VLS_113.click} */
                onClick: (undoArchive),
            };
            void __VLS_114;
            var __VLS_111;
            var __VLS_112;
            const { default: __VLS_115 } = __VLS_nonNull(__VLS_111.slots);
            // @ts-ignore
            [status, lastArchived,];
        }
        // @ts-ignore
        [];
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
