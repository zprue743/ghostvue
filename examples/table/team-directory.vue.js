import { computed, onBeforeUnmount, ref } from 'vue';
import { GhostAvatar, GhostBadge, GhostButton, GhostCard, GhostDropdownMenu, GhostDropdownMenuContent, GhostDropdownMenuItem, GhostDropdownMenuSeparator, GhostDropdownMenuTrigger, GhostEmptyState, GhostInput, GhostSkeleton, GhostTable, GhostTableBody, GhostTableCell, GhostTableHead, GhostTableHeaderCell, GhostTableRow, } from '@ghostvue/themes';
import { GhostVisuallyHidden } from '@ghostvue/vue';
// Deterministic local data: no clock, network, or random ids.
const members = ref([
    {
        id: 'm-01',
        name: 'Ada Lovelace',
        email: 'ada@orbit.example',
        role: 'Owner',
        status: 'active',
    },
    {
        id: 'm-02',
        name: 'Grace Hopper',
        email: 'grace@orbit.example',
        role: 'Admin',
        status: 'active',
    },
    {
        id: 'm-03',
        name: 'Alan Turing',
        email: 'alan@orbit.example',
        role: 'Engineer',
        status: 'active',
    },
    {
        id: 'm-04',
        name: 'Katherine Johnson',
        email: 'katherine@orbit.example',
        role: 'Analyst',
        status: 'invited',
    },
    {
        id: 'm-05',
        name: 'Edsger Dijkstra',
        email: 'edsger@orbit.example',
        role: 'Engineer',
        status: 'suspended',
    },
]);
const statusLabel = {
    active: 'Active',
    invited: 'Invited',
    suspended: 'Suspended',
};
// Badge tone is a color intent, not a status vocabulary: map it here.
const statusTone = {
    active: 'accent',
    invited: 'neutral',
    suspended: 'danger',
};
const query = ref('');
const loading = ref(false);
const announcement = ref('');
const searchInput = ref(null);
const visibleMembers = computed(() => {
    const needle = query.value.trim().toLowerCase();
    if (needle === '')
        return members.value;
    return members.value.filter((member) => [member.name, member.email, member.role].some((value) => value.toLowerCase().includes(needle)));
});
const summary = computed(() => {
    const invited = members.value.filter((m) => m.status === 'invited').length;
    const total = String(members.value.length);
    const invites = invited === 1 ? 'invite' : 'invites';
    return `${total} members · ${String(invited)} pending ${invites}`;
});
/*
 * One polite live region: an action result while it is fresh, otherwise the
 * match count, so filtering announces how many members remain.
 */
const statusText = computed(() => {
    if (announcement.value !== '')
        return announcement.value;
    const shown = String(visibleMembers.value.length);
    return `Showing ${shown} of ${String(members.value.length)} members`;
});
let refreshTimer;
/*
 * Simulated fetch. The rows are replaced by skeletons and the table is
 * marked aria-busy; the polite status announces the result once, so screen
 * readers are not flooded with every row change.
 */
function refresh() {
    if (loading.value)
        return;
    loading.value = true;
    announcement.value = 'Refreshing team directory…';
    refreshTimer = setTimeout(() => {
        loading.value = false;
        const total = String(members.value.length);
        announcement.value = `Directory up to date. ${total} members.`;
    }, 900);
}
onBeforeUnmount(() => {
    clearTimeout(refreshTimer);
});
function clearSearch() {
    query.value = '';
    searchInput.value?.element?.focus();
}
function toggleAccess(member) {
    member.status = member.status === 'suspended' ? 'active' : 'suspended';
    announcement.value =
        member.status === 'suspended'
            ? `${member.name} can no longer sign in.`
            : `${member.name} can sign in again.`;
}
function resendInvite(member) {
    announcement.value = `Invite sent again to ${member.email}.`;
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(announcement, {});
    __VLS_withDotValue(loading, {});
    __VLS_withDotValue(visibleMembers, {});
    __VLS_withDotValue(statusTone, {});
    __VLS_withDotValue(statusLabel, {});
    void {};
    /** @type {__VLS_StyleScopedClasses['directory__skeleton-name']} */ ;
    /** @type {__VLS_StyleScopedClasses['directory__skeleton-email']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostCard | typeof GhostCard} */
    GhostCard;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        as: "section", ...{ class: "directory" }, 'aria-label': "Team directory",
    }));
    const __VLS_2 = __VLS_1({
        as: "section",
        ...{ class: "directory" },
        'aria-label': "Team directory",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    /** @type {__VLS_StyleScopedClasses['directory']} */ ;
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    {
        const { header: __VLS_6 } = __VLS_nonNull(__VLS_3.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "directory__header" },
        });
        /** @type {__VLS_StyleScopedClasses['directory__header']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "directory__heading" },
        });
        /** @type {__VLS_StyleScopedClasses['directory__heading']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.h2, __VLS_intrinsics.h2)({
            ...{ class: "directory__title" },
        });
        /** @type {__VLS_StyleScopedClasses['directory__title']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            ...{ class: "directory__lead" },
        });
        /** @type {__VLS_StyleScopedClasses['directory__lead']} */ ;
        (__VLS_unwrap(summary, {}));
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "directory__toolbar" },
        });
        /** @type {__VLS_StyleScopedClasses['directory__toolbar']} */ ;
        let __VLS_7;
        /** @ts-ignore @type { | typeof GhostInput} */
        GhostInput;
        // @ts-ignore
        const __VLS_8 = __VLS_asFunctionalComponent1(__VLS_7, new __VLS_7({
            // @ts-ignore
            ...{ 'onUpdate:modelValue': {} }, ref: "searchInput", modelValue: (__VLS_unwrap(query, {})), ...{ class: "directory__search" }, type: "search", size: "sm", block: true, 'aria-label': "Search members", placeholder: "Name, email, or role",
        }));
        const __VLS_9 = __VLS_8({
            ...{ 'onUpdate:modelValue': {} },
            ref: "searchInput",
            modelValue: (__VLS_unwrap(query, {})),
            ...{ class: "directory__search" },
            type: "search",
            size: "sm",
            block: true,
            'aria-label': "Search members",
            placeholder: "Name, email, or role",
        }, ...__VLS_functionalComponentArgsRest(__VLS_8));
        let __VLS_12;
        const __VLS_13 = {
            /** @type {typeof __VLS_12.'update:modelValue'} */
            'onUpdate:modelValue': (...[$event]) => {
                void $event;
                return (announcement.value = '');
                // @ts-ignore
                [summary, query, announcement,];
            },
        };
        void __VLS_13;
        /** @type {__VLS_StyleScopedClasses['directory__search']} */ ;
        var __VLS_10;
        var __VLS_11;
        let __VLS_14;
        /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
        GhostButton;
        // @ts-ignore
        const __VLS_15 = __VLS_asFunctionalComponent1(__VLS_14, new __VLS_14({
            // @ts-ignore
            ...{ 'onClick': {} }, size: "sm", variant: "outline", tone: "neutral", loading: (loading.value),
        }));
        const __VLS_16 = __VLS_15({
            ...{ 'onClick': {} },
            size: "sm",
            variant: "outline",
            tone: "neutral",
            loading: (loading.value),
        }, ...__VLS_functionalComponentArgsRest(__VLS_15));
        let __VLS_19;
        const __VLS_20 = {
            /** @type {typeof __VLS_19.click} */
            onClick: (refresh),
        };
        void __VLS_20;
        var __VLS_17;
        var __VLS_18;
        const { default: __VLS_21 } = __VLS_nonNull(__VLS_17.slots);
        // @ts-ignore
        [loading,];
        // @ts-ignore
        [];
    }
    let __VLS_22;
    /** @ts-ignore @type { | typeof GhostTable | typeof GhostTable} */
    GhostTable;
    // @ts-ignore
    const __VLS_23 = __VLS_asFunctionalComponent1(__VLS_22, new __VLS_22({
        // @ts-ignore
        containHorizontal: true, scrollLabel: "Team members", 'aria-label': "Team members", 'aria-busy': (loading.value ? 'true' : undefined), ...{ class: ({ directory__table: loading.value || visibleMembers.value.length > 0 }) },
    }));
    const __VLS_24 = __VLS_23({
        containHorizontal: true,
        scrollLabel: "Team members",
        'aria-label': "Team members",
        'aria-busy': (loading.value ? 'true' : undefined),
        ...{ class: ({ directory__table: loading.value || visibleMembers.value.length > 0 }) },
    }, ...__VLS_functionalComponentArgsRest(__VLS_23));
    /** @type {__VLS_StyleScopedClasses['directory__table']} */ ;
    var __VLS_25;
    const { default: __VLS_27 } = __VLS_nonNull(__VLS_25.slots);
    let __VLS_28;
    /** @ts-ignore @type { | typeof GhostTableHead | typeof GhostTableHead} */
    GhostTableHead;
    // @ts-ignore
    const __VLS_29 = __VLS_asFunctionalComponent1(__VLS_28, new __VLS_28({
    // @ts-ignore
    }));
    const __VLS_30 = __VLS_29({}, ...__VLS_functionalComponentArgsRest(__VLS_29));
    var __VLS_31;
    const { default: __VLS_33 } = __VLS_nonNull(__VLS_31.slots);
    let __VLS_34;
    /** @ts-ignore @type { | typeof GhostTableRow | typeof GhostTableRow} */
    GhostTableRow;
    // @ts-ignore
    const __VLS_35 = __VLS_asFunctionalComponent1(__VLS_34, new __VLS_34({
    // @ts-ignore
    }));
    const __VLS_36 = __VLS_35({}, ...__VLS_functionalComponentArgsRest(__VLS_35));
    var __VLS_37;
    const { default: __VLS_39 } = __VLS_nonNull(__VLS_37.slots);
    let __VLS_40;
    /** @ts-ignore @type { | typeof GhostTableHeaderCell | typeof GhostTableHeaderCell} */
    GhostTableHeaderCell;
    // @ts-ignore
    const __VLS_41 = __VLS_asFunctionalComponent1(__VLS_40, new __VLS_40({
        // @ts-ignore
        scope: "col",
    }));
    const __VLS_42 = __VLS_41({
        scope: "col",
    }, ...__VLS_functionalComponentArgsRest(__VLS_41));
    var __VLS_43;
    const { default: __VLS_45 } = __VLS_nonNull(__VLS_43.slots);
    // @ts-ignore
    [loading, loading, visibleMembers,];
    let __VLS_46;
    /** @ts-ignore @type { | typeof GhostTableHeaderCell | typeof GhostTableHeaderCell} */
    GhostTableHeaderCell;
    // @ts-ignore
    const __VLS_47 = __VLS_asFunctionalComponent1(__VLS_46, new __VLS_46({
        // @ts-ignore
        scope: "col",
    }));
    const __VLS_48 = __VLS_47({
        scope: "col",
    }, ...__VLS_functionalComponentArgsRest(__VLS_47));
    var __VLS_49;
    const { default: __VLS_51 } = __VLS_nonNull(__VLS_49.slots);
    // @ts-ignore
    [];
    let __VLS_52;
    /** @ts-ignore @type { | typeof GhostTableHeaderCell | typeof GhostTableHeaderCell} */
    GhostTableHeaderCell;
    // @ts-ignore
    const __VLS_53 = __VLS_asFunctionalComponent1(__VLS_52, new __VLS_52({
        // @ts-ignore
        scope: "col",
    }));
    const __VLS_54 = __VLS_53({
        scope: "col",
    }, ...__VLS_functionalComponentArgsRest(__VLS_53));
    var __VLS_55;
    const { default: __VLS_57 } = __VLS_nonNull(__VLS_55.slots);
    // @ts-ignore
    [];
    let __VLS_58;
    /** @ts-ignore @type { | typeof GhostTableHeaderCell | typeof GhostTableHeaderCell} */
    GhostTableHeaderCell;
    // @ts-ignore
    const __VLS_59 = __VLS_asFunctionalComponent1(__VLS_58, new __VLS_58({
        // @ts-ignore
        scope: "col", ...{ class: "directory__end" },
    }));
    const __VLS_60 = __VLS_59({
        scope: "col",
        ...{ class: "directory__end" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_59));
    /** @type {__VLS_StyleScopedClasses['directory__end']} */ ;
    var __VLS_61;
    const { default: __VLS_63 } = __VLS_nonNull(__VLS_61.slots);
    let __VLS_64;
    /** @ts-ignore @type { | typeof GhostVisuallyHidden | typeof GhostVisuallyHidden} */
    GhostVisuallyHidden;
    // @ts-ignore
    const __VLS_65 = __VLS_asFunctionalComponent1(__VLS_64, new __VLS_64({
    // @ts-ignore
    }));
    const __VLS_66 = __VLS_65({}, ...__VLS_functionalComponentArgsRest(__VLS_65));
    var __VLS_67;
    const { default: __VLS_69 } = __VLS_nonNull(__VLS_67.slots);
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    if (loading.value) {
        let __VLS_70;
        /** @ts-ignore @type { | typeof GhostTableBody | typeof GhostTableBody} */
        GhostTableBody;
        // @ts-ignore
        const __VLS_71 = __VLS_asFunctionalComponent1(__VLS_70, new __VLS_70({
        // @ts-ignore
        }));
        const __VLS_72 = __VLS_71({}, ...__VLS_functionalComponentArgsRest(__VLS_71));
        var __VLS_73;
        const { default: __VLS_75 } = __VLS_nonNull(__VLS_73.slots);
        const __VLS_76 = __VLS_tryAsConstant((4));
        for (const [row] of __VLS_vFor(__VLS_nonNull(__VLS_76))) {
            let __VLS_77;
            /** @ts-ignore @type { | typeof GhostTableRow | typeof GhostTableRow} */
            GhostTableRow;
            // @ts-ignore
            const __VLS_78 = __VLS_asFunctionalComponent1(__VLS_77, new __VLS_77({
                // @ts-ignore
                key: (row),
            }));
            const __VLS_79 = __VLS_78({
                key: (row),
            }, ...__VLS_functionalComponentArgsRest(__VLS_78));
            var __VLS_80;
            const { default: __VLS_82 } = __VLS_nonNull(__VLS_80.slots);
            let __VLS_83;
            /** @ts-ignore @type { | typeof GhostTableCell | typeof GhostTableCell} */
            GhostTableCell;
            // @ts-ignore
            const __VLS_84 = __VLS_asFunctionalComponent1(__VLS_83, new __VLS_83({
            // @ts-ignore
            }));
            const __VLS_85 = __VLS_84({}, ...__VLS_functionalComponentArgsRest(__VLS_84));
            var __VLS_86;
            const { default: __VLS_88 } = __VLS_nonNull(__VLS_86.slots);
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                ...{ class: "directory__member" },
            });
            /** @type {__VLS_StyleScopedClasses['directory__member']} */ ;
            let __VLS_89;
            /** @ts-ignore @type { | typeof GhostSkeleton} */
            GhostSkeleton;
            // @ts-ignore
            const __VLS_90 = __VLS_asFunctionalComponent1(__VLS_89, new __VLS_89({
                // @ts-ignore
                shape: "circle", ...{ class: "directory__avatar-skeleton" },
            }));
            const __VLS_91 = __VLS_90({
                shape: "circle",
                ...{ class: "directory__avatar-skeleton" },
            }, ...__VLS_functionalComponentArgsRest(__VLS_90));
            /** @type {__VLS_StyleScopedClasses['directory__avatar-skeleton']} */ ;
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                ...{ class: "directory__lines" },
            });
            /** @type {__VLS_StyleScopedClasses['directory__lines']} */ ;
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                ...{ class: "directory__name" },
            });
            /** @type {__VLS_StyleScopedClasses['directory__name']} */ ;
            let __VLS_94;
            /** @ts-ignore @type { | typeof GhostSkeleton} */
            GhostSkeleton;
            // @ts-ignore
            const __VLS_95 = __VLS_asFunctionalComponent1(__VLS_94, new __VLS_94({
                // @ts-ignore
                ...{ class: "directory__skeleton-name" },
            }));
            const __VLS_96 = __VLS_95({
                ...{ class: "directory__skeleton-name" },
            }, ...__VLS_functionalComponentArgsRest(__VLS_95));
            /** @type {__VLS_StyleScopedClasses['directory__skeleton-name']} */ ;
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                ...{ class: "directory__email" },
            });
            /** @type {__VLS_StyleScopedClasses['directory__email']} */ ;
            let __VLS_99;
            /** @ts-ignore @type { | typeof GhostSkeleton} */
            GhostSkeleton;
            // @ts-ignore
            const __VLS_100 = __VLS_asFunctionalComponent1(__VLS_99, new __VLS_99({
                // @ts-ignore
                ...{ class: "directory__skeleton-email" },
            }));
            const __VLS_101 = __VLS_100({
                ...{ class: "directory__skeleton-email" },
            }, ...__VLS_functionalComponentArgsRest(__VLS_100));
            /** @type {__VLS_StyleScopedClasses['directory__skeleton-email']} */ ;
            // @ts-ignore
            [loading,];
            let __VLS_104;
            /** @ts-ignore @type { | typeof GhostTableCell | typeof GhostTableCell} */
            GhostTableCell;
            // @ts-ignore
            const __VLS_105 = __VLS_asFunctionalComponent1(__VLS_104, new __VLS_104({
            // @ts-ignore
            }));
            const __VLS_106 = __VLS_105({}, ...__VLS_functionalComponentArgsRest(__VLS_105));
            var __VLS_107;
            const { default: __VLS_109 } = __VLS_nonNull(__VLS_107.slots);
            let __VLS_110;
            /** @ts-ignore @type { | typeof GhostSkeleton} */
            GhostSkeleton;
            // @ts-ignore
            const __VLS_111 = __VLS_asFunctionalComponent1(__VLS_110, new __VLS_110({
                // @ts-ignore
                ...{ class: "directory__skeleton-short" },
            }));
            const __VLS_112 = __VLS_111({
                ...{ class: "directory__skeleton-short" },
            }, ...__VLS_functionalComponentArgsRest(__VLS_111));
            /** @type {__VLS_StyleScopedClasses['directory__skeleton-short']} */ ;
            // @ts-ignore
            [];
            let __VLS_115;
            /** @ts-ignore @type { | typeof GhostTableCell | typeof GhostTableCell} */
            GhostTableCell;
            // @ts-ignore
            const __VLS_116 = __VLS_asFunctionalComponent1(__VLS_115, new __VLS_115({
            // @ts-ignore
            }));
            const __VLS_117 = __VLS_116({}, ...__VLS_functionalComponentArgsRest(__VLS_116));
            var __VLS_118;
            const { default: __VLS_120 } = __VLS_nonNull(__VLS_118.slots);
            let __VLS_121;
            /** @ts-ignore @type { | typeof GhostSkeleton} */
            GhostSkeleton;
            // @ts-ignore
            const __VLS_122 = __VLS_asFunctionalComponent1(__VLS_121, new __VLS_121({
                // @ts-ignore
                ...{ class: "directory__skeleton-short" },
            }));
            const __VLS_123 = __VLS_122({
                ...{ class: "directory__skeleton-short" },
            }, ...__VLS_functionalComponentArgsRest(__VLS_122));
            /** @type {__VLS_StyleScopedClasses['directory__skeleton-short']} */ ;
            // @ts-ignore
            [];
            let __VLS_126;
            /** @ts-ignore @type { | typeof GhostTableCell} */
            GhostTableCell;
            // @ts-ignore
            const __VLS_127 = __VLS_asFunctionalComponent1(__VLS_126, new __VLS_126({
            // @ts-ignore
            }));
            const __VLS_128 = __VLS_127({}, ...__VLS_functionalComponentArgsRest(__VLS_127));
            // @ts-ignore
            [];
            // @ts-ignore
            [];
        }
        // @ts-ignore
        [];
    }
    else if (visibleMembers.value.length > 0) {
        let __VLS_131;
        /** @ts-ignore @type { | typeof GhostTableBody | typeof GhostTableBody} */
        GhostTableBody;
        // @ts-ignore
        const __VLS_132 = __VLS_asFunctionalComponent1(__VLS_131, new __VLS_131({
        // @ts-ignore
        }));
        const __VLS_133 = __VLS_132({}, ...__VLS_functionalComponentArgsRest(__VLS_132));
        var __VLS_134;
        const { default: __VLS_136 } = __VLS_nonNull(__VLS_134.slots);
        const __VLS_137 = __VLS_tryAsConstant((visibleMembers.value));
        for (const [member] of __VLS_vFor(__VLS_nonNull(__VLS_137))) {
            let __VLS_138;
            /** @ts-ignore @type { | typeof GhostTableRow | typeof GhostTableRow} */
            GhostTableRow;
            // @ts-ignore
            const __VLS_139 = __VLS_asFunctionalComponent1(__VLS_138, new __VLS_138({
                // @ts-ignore
                key: (member.id),
            }));
            const __VLS_140 = __VLS_139({
                key: (member.id),
            }, ...__VLS_functionalComponentArgsRest(__VLS_139));
            var __VLS_141;
            const { default: __VLS_143 } = __VLS_nonNull(__VLS_141.slots);
            let __VLS_144;
            /** @ts-ignore @type { | typeof GhostTableHeaderCell | typeof GhostTableHeaderCell} */
            GhostTableHeaderCell;
            // @ts-ignore
            const __VLS_145 = __VLS_asFunctionalComponent1(__VLS_144, new __VLS_144({
                // @ts-ignore
                scope: "row",
            }));
            const __VLS_146 = __VLS_145({
                scope: "row",
            }, ...__VLS_functionalComponentArgsRest(__VLS_145));
            var __VLS_147;
            const { default: __VLS_149 } = __VLS_nonNull(__VLS_147.slots);
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                ...{ class: "directory__member" },
            });
            /** @type {__VLS_StyleScopedClasses['directory__member']} */ ;
            let __VLS_150;
            /** @ts-ignore @type { | typeof GhostAvatar} */
            GhostAvatar;
            // @ts-ignore
            const __VLS_151 = __VLS_asFunctionalComponent1(__VLS_150, new __VLS_150({
                // @ts-ignore
                name: (member.name), size: "sm",
            }));
            const __VLS_152 = __VLS_151({
                name: (member.name),
                size: "sm",
            }, ...__VLS_functionalComponentArgsRest(__VLS_151));
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                ...{ class: "directory__lines" },
            });
            /** @type {__VLS_StyleScopedClasses['directory__lines']} */ ;
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                ...{ class: "directory__name" },
            });
            /** @type {__VLS_StyleScopedClasses['directory__name']} */ ;
            (member.name);
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                ...{ class: "directory__email" },
            });
            /** @type {__VLS_StyleScopedClasses['directory__email']} */ ;
            (member.email);
            // @ts-ignore
            [visibleMembers, visibleMembers,];
            let __VLS_155;
            /** @ts-ignore @type { | typeof GhostTableCell | typeof GhostTableCell} */
            GhostTableCell;
            // @ts-ignore
            const __VLS_156 = __VLS_asFunctionalComponent1(__VLS_155, new __VLS_155({
            // @ts-ignore
            }));
            const __VLS_157 = __VLS_156({}, ...__VLS_functionalComponentArgsRest(__VLS_156));
            var __VLS_158;
            const { default: __VLS_160 } = __VLS_nonNull(__VLS_158.slots);
            (member.role);
            // @ts-ignore
            [];
            let __VLS_161;
            /** @ts-ignore @type { | typeof GhostTableCell | typeof GhostTableCell} */
            GhostTableCell;
            // @ts-ignore
            const __VLS_162 = __VLS_asFunctionalComponent1(__VLS_161, new __VLS_161({
            // @ts-ignore
            }));
            const __VLS_163 = __VLS_162({}, ...__VLS_functionalComponentArgsRest(__VLS_162));
            var __VLS_164;
            const { default: __VLS_166 } = __VLS_nonNull(__VLS_164.slots);
            let __VLS_167;
            /** @ts-ignore @type { | typeof GhostBadge | typeof GhostBadge} */
            GhostBadge;
            // @ts-ignore
            const __VLS_168 = __VLS_asFunctionalComponent1(__VLS_167, new __VLS_167({
                // @ts-ignore
                tone: (statusTone.value[member.status]),
            }));
            const __VLS_169 = __VLS_168({
                tone: (statusTone.value[member.status]),
            }, ...__VLS_functionalComponentArgsRest(__VLS_168));
            var __VLS_170;
            const { default: __VLS_172 } = __VLS_nonNull(__VLS_170.slots);
            (statusLabel.value[member.status]);
            // @ts-ignore
            [statusTone, statusLabel,];
            // @ts-ignore
            [];
            let __VLS_173;
            /** @ts-ignore @type { | typeof GhostTableCell | typeof GhostTableCell} */
            GhostTableCell;
            // @ts-ignore
            const __VLS_174 = __VLS_asFunctionalComponent1(__VLS_173, new __VLS_173({
                // @ts-ignore
                ...{ class: "directory__end" },
            }));
            const __VLS_175 = __VLS_174({
                ...{ class: "directory__end" },
            }, ...__VLS_functionalComponentArgsRest(__VLS_174));
            /** @type {__VLS_StyleScopedClasses['directory__end']} */ ;
            var __VLS_176;
            const { default: __VLS_178 } = __VLS_nonNull(__VLS_176.slots);
            let __VLS_179;
            /** @ts-ignore @type { | typeof GhostDropdownMenu | typeof GhostDropdownMenu} */
            GhostDropdownMenu;
            // @ts-ignore
            const __VLS_180 = __VLS_asFunctionalComponent1(__VLS_179, new __VLS_179({
            // @ts-ignore
            }));
            const __VLS_181 = __VLS_180({}, ...__VLS_functionalComponentArgsRest(__VLS_180));
            var __VLS_182;
            const { default: __VLS_184 } = __VLS_nonNull(__VLS_182.slots);
            let __VLS_185;
            /** @ts-ignore @type { | typeof GhostDropdownMenuTrigger | typeof GhostDropdownMenuTrigger} */
            GhostDropdownMenuTrigger;
            // @ts-ignore
            const __VLS_186 = __VLS_asFunctionalComponent1(__VLS_185, new __VLS_185({
                // @ts-ignore
                as: (__VLS_unwrap(GhostButton, {})), variant: "ghost", tone: "neutral", size: "sm", iconOnly: true, 'aria-label': (`Actions for ${member.name}`),
            }));
            const __VLS_187 = __VLS_186({
                as: (__VLS_unwrap(GhostButton, {})),
                variant: "ghost",
                tone: "neutral",
                size: "sm",
                iconOnly: true,
                'aria-label': (`Actions for ${member.name}`),
            }, ...__VLS_functionalComponentArgsRest(__VLS_186));
            var __VLS_188;
            const { default: __VLS_190 } = __VLS_nonNull(__VLS_188.slots);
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
                r: "1.5",
                fill: "currentColor",
            });
            __VLS_asFunctionalElement1(__VLS_intrinsics.circle)({
                cx: "8",
                cy: "8",
                r: "1.5",
                fill: "currentColor",
            });
            __VLS_asFunctionalElement1(__VLS_intrinsics.circle)({
                cx: "13",
                cy: "8",
                r: "1.5",
                fill: "currentColor",
            });
            // @ts-ignore
            [GhostButton,];
            let __VLS_191;
            /** @ts-ignore @type { | typeof GhostDropdownMenuContent | typeof GhostDropdownMenuContent} */
            GhostDropdownMenuContent;
            // @ts-ignore
            const __VLS_192 = __VLS_asFunctionalComponent1(__VLS_191, new __VLS_191({
                // @ts-ignore
                offset: (4), placement: "bottom-end",
            }));
            const __VLS_193 = __VLS_192({
                offset: (4),
                placement: "bottom-end",
            }, ...__VLS_functionalComponentArgsRest(__VLS_192));
            var __VLS_194;
            const { default: __VLS_196 } = __VLS_nonNull(__VLS_194.slots);
            let __VLS_197;
            /** @ts-ignore @type { | typeof GhostDropdownMenuItem | typeof GhostDropdownMenuItem} */
            GhostDropdownMenuItem;
            // @ts-ignore
            const __VLS_198 = __VLS_asFunctionalComponent1(__VLS_197, new __VLS_197({
                // @ts-ignore
                ...{ 'onSelect': {} }, disabled: (member.status !== 'invited'),
            }));
            const __VLS_199 = __VLS_198({
                ...{ 'onSelect': {} },
                disabled: (member.status !== 'invited'),
            }, ...__VLS_functionalComponentArgsRest(__VLS_198));
            let __VLS_202;
            const __VLS_203 = {
                /** @type {typeof __VLS_202.select} */
                onSelect: (...[$event]) => {
                    void $event;
                    if (!!(loading.value))
                        throw 0;
                    if (!(visibleMembers.value.length > 0))
                        throw 0;
                    return (resendInvite(member));
                    // @ts-ignore
                    [];
                },
            };
            void __VLS_203;
            var __VLS_200;
            var __VLS_201;
            const { default: __VLS_204 } = __VLS_nonNull(__VLS_200.slots);
            // @ts-ignore
            [];
            let __VLS_205;
            /** @ts-ignore @type { | typeof GhostDropdownMenuSeparator} */
            GhostDropdownMenuSeparator;
            // @ts-ignore
            const __VLS_206 = __VLS_asFunctionalComponent1(__VLS_205, new __VLS_205({
                // @ts-ignore
                decorative: true,
            }));
            const __VLS_207 = __VLS_206({
                decorative: true,
            }, ...__VLS_functionalComponentArgsRest(__VLS_206));
            let __VLS_210;
            /** @ts-ignore @type { | typeof GhostDropdownMenuItem | typeof GhostDropdownMenuItem} */
            GhostDropdownMenuItem;
            // @ts-ignore
            const __VLS_211 = __VLS_asFunctionalComponent1(__VLS_210, new __VLS_210({
                // @ts-ignore
                ...{ 'onSelect': {} }, disabled: (member.role === 'Owner'),
            }));
            const __VLS_212 = __VLS_211({
                ...{ 'onSelect': {} },
                disabled: (member.role === 'Owner'),
            }, ...__VLS_functionalComponentArgsRest(__VLS_211));
            let __VLS_215;
            const __VLS_216 = {
                /** @type {typeof __VLS_215.select} */
                onSelect: (...[$event]) => {
                    void $event;
                    if (!!(loading.value))
                        throw 0;
                    if (!(visibleMembers.value.length > 0))
                        throw 0;
                    return (toggleAccess(member));
                    // @ts-ignore
                    [];
                },
            };
            void __VLS_216;
            var __VLS_213;
            var __VLS_214;
            const { default: __VLS_217 } = __VLS_nonNull(__VLS_213.slots);
            (member.status === 'suspended'
                ? 'Restore access'
                : 'Suspend access');
            // @ts-ignore
            [];
            // @ts-ignore
            [];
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
    }
    else {
        let __VLS_218;
        /** @ts-ignore @type { | typeof GhostTableBody | typeof GhostTableBody} */
        GhostTableBody;
        // @ts-ignore
        const __VLS_219 = __VLS_asFunctionalComponent1(__VLS_218, new __VLS_218({
        // @ts-ignore
        }));
        const __VLS_220 = __VLS_219({}, ...__VLS_functionalComponentArgsRest(__VLS_219));
        var __VLS_221;
        const { default: __VLS_223 } = __VLS_nonNull(__VLS_221.slots);
        let __VLS_224;
        /** @ts-ignore @type { | typeof GhostTableRow | typeof GhostTableRow} */
        GhostTableRow;
        // @ts-ignore
        const __VLS_225 = __VLS_asFunctionalComponent1(__VLS_224, new __VLS_224({
        // @ts-ignore
        }));
        const __VLS_226 = __VLS_225({}, ...__VLS_functionalComponentArgsRest(__VLS_225));
        var __VLS_227;
        const { default: __VLS_229 } = __VLS_nonNull(__VLS_227.slots);
        let __VLS_230;
        /** @ts-ignore @type { | typeof GhostTableCell | typeof GhostTableCell} */
        GhostTableCell;
        // @ts-ignore
        const __VLS_231 = __VLS_asFunctionalComponent1(__VLS_230, new __VLS_230({
            // @ts-ignore
            colspan: "4",
        }));
        const __VLS_232 = __VLS_231({
            colspan: "4",
        }, ...__VLS_functionalComponentArgsRest(__VLS_231));
        var __VLS_233;
        const { default: __VLS_235 } = __VLS_nonNull(__VLS_233.slots);
        let __VLS_236;
        /** @ts-ignore @type { | typeof GhostEmptyState | typeof GhostEmptyState} */
        GhostEmptyState;
        // @ts-ignore
        const __VLS_237 = __VLS_asFunctionalComponent1(__VLS_236, new __VLS_236({
            // @ts-ignore
            headingLevel: (3),
        }));
        const __VLS_238 = __VLS_237({
            headingLevel: (3),
        }, ...__VLS_functionalComponentArgsRest(__VLS_237));
        var __VLS_239;
        const { default: __VLS_241 } = __VLS_nonNull(__VLS_239.slots);
        {
            const { title: __VLS_242 } = __VLS_nonNull(__VLS_239.slots);
            (__VLS_unwrap(query, {}));
            // @ts-ignore
            [query,];
        }
        {
            const { description: __VLS_243 } = __VLS_nonNull(__VLS_239.slots);
            // @ts-ignore
            [];
        }
        {
            const { actions: __VLS_244 } = __VLS_nonNull(__VLS_239.slots);
            let __VLS_245;
            /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
            GhostButton;
            // @ts-ignore
            const __VLS_246 = __VLS_asFunctionalComponent1(__VLS_245, new __VLS_245({
                // @ts-ignore
                ...{ 'onClick': {} }, size: "sm", variant: "outline",
            }));
            const __VLS_247 = __VLS_246({
                ...{ 'onClick': {} },
                size: "sm",
                variant: "outline",
            }, ...__VLS_functionalComponentArgsRest(__VLS_246));
            let __VLS_250;
            const __VLS_251 = {
                /** @type {typeof __VLS_250.click} */
                onClick: (clearSearch),
            };
            void __VLS_251;
            var __VLS_248;
            var __VLS_249;
            const { default: __VLS_252 } = __VLS_nonNull(__VLS_248.slots);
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
        // @ts-ignore
        [];
    }
    // @ts-ignore
    [];
    {
        const { footer: __VLS_253 } = __VLS_nonNull(__VLS_3.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            ...{ class: "directory__status" },
            role: "status",
        });
        /** @type {__VLS_StyleScopedClasses['directory__status']} */ ;
        (__VLS_unwrap(statusText, {}));
        // @ts-ignore
        [statusText,];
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
