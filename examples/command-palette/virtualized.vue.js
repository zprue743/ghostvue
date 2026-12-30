import { computed, ref } from 'vue';
import { GhostCommandPalette, GhostCommandPaletteContent, GhostCommandPaletteEmpty, GhostCommandPaletteGroup, GhostCommandPaletteInput, GhostCommandPaletteItem, GhostCommandPaletteLabel, GhostCommandPaletteList, GhostCommandPaletteOverlay, GhostCommandPaletteTitle, GhostCommandPaletteTrigger, } from '@ghostvue/vue';
// 2,000 generated entries stand in for a large application catalog.
const catalog = [
    {
        name: 'Records',
        limit: 40,
        entries: Array.from({ length: 1960 }, (_, index) => ({
            id: `record-${String(index + 1)}`,
            label: `Open record ${String(index + 1).padStart(4, '0')}`,
        })),
    },
    {
        name: 'Reports',
        limit: 10,
        entries: Array.from({ length: 40 }, (_, index) => ({
            id: `report-${String(index + 1)}`,
            label: `Open report ${String(index + 1).padStart(2, '0')}`,
        })),
    },
];
/*
 * The palette has no `virtualized` prop (C9). Each group renders its first
 * matches only, so the arrow keys, End and the result count agree with what
 * is on screen, and typing is how people reach the rest. The count is part of
 * the group's label, which names the group for screen readers too.
 */
const search = ref('');
const opened = ref('Nothing yet');
const count = (value) => value.toLocaleString('en-US');
const groups = computed(() => {
    const query = search.value.trim().toLowerCase();
    return catalog
        .map(({ name, limit, entries }) => {
        const matches = entries.filter(({ label }) => label.toLowerCase().includes(query));
        return {
            name,
            label: matches.length > limit
                ? `${name}, ${count(limit)} of ${count(matches.length)}`
                : name,
            shown: matches.slice(0, limit),
        };
    })
        .filter(({ shown }) => shown.length > 0);
});
function onCommand({ id }) {
    opened.value =
        catalog.flatMap(({ entries }) => entries).find((entry) => entry.id === id)
            ?.label ?? id;
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({});
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostCommandPalette | typeof GhostCommandPalette} */
    GhostCommandPalette;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ...{ 'onCommand': {} }, search: (__VLS_unwrap(search, {})),
    }));
    const __VLS_2 = __VLS_1({
        ...{ 'onCommand': {} },
        search: (__VLS_unwrap(search, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    let __VLS_5;
    const __VLS_6 = {
        /** @type {typeof __VLS_5.command} */
        onCommand: (onCommand),
    };
    void __VLS_6;
    var __VLS_3;
    var __VLS_4;
    const { default: __VLS_7 } = __VLS_nonNull(__VLS_3.slots);
    let __VLS_8;
    /** @ts-ignore @type { | typeof GhostCommandPaletteTrigger | typeof GhostCommandPaletteTrigger} */
    GhostCommandPaletteTrigger;
    // @ts-ignore
    const __VLS_9 = __VLS_asFunctionalComponent1(__VLS_8, new __VLS_8({
    // @ts-ignore
    }));
    const __VLS_10 = __VLS_9({}, ...__VLS_functionalComponentArgsRest(__VLS_9));
    var __VLS_11;
    const { default: __VLS_13 } = __VLS_nonNull(__VLS_11.slots);
    // @ts-ignore
    [search,];
    let __VLS_14;
    /** @ts-ignore @type { | typeof GhostCommandPaletteOverlay} */
    GhostCommandPaletteOverlay;
    // @ts-ignore
    const __VLS_15 = __VLS_asFunctionalComponent1(__VLS_14, new __VLS_14({
        // @ts-ignore
        ...{ class: "command-palette-demo__overlay" },
    }));
    const __VLS_16 = __VLS_15({
        ...{ class: "command-palette-demo__overlay" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_15));
    /** @type {__VLS_StyleScopedClasses['command-palette-demo__overlay']} */ ;
    let __VLS_19;
    /** @ts-ignore @type { | typeof GhostCommandPaletteContent | typeof GhostCommandPaletteContent} */
    GhostCommandPaletteContent;
    // @ts-ignore
    const __VLS_20 = __VLS_asFunctionalComponent1(__VLS_19, new __VLS_19({
        // @ts-ignore
        ...{ class: "command-palette-demo" },
    }));
    const __VLS_21 = __VLS_20({
        ...{ class: "command-palette-demo" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_20));
    /** @type {__VLS_StyleScopedClasses['command-palette-demo']} */ ;
    var __VLS_22;
    const { default: __VLS_24 } = __VLS_nonNull(__VLS_22.slots);
    let __VLS_25;
    /** @ts-ignore @type { | typeof GhostCommandPaletteTitle | typeof GhostCommandPaletteTitle} */
    GhostCommandPaletteTitle;
    // @ts-ignore
    const __VLS_26 = __VLS_asFunctionalComponent1(__VLS_25, new __VLS_25({
    // @ts-ignore
    }));
    const __VLS_27 = __VLS_26({}, ...__VLS_functionalComponentArgsRest(__VLS_26));
    var __VLS_28;
    const { default: __VLS_30 } = __VLS_nonNull(__VLS_28.slots);
    // @ts-ignore
    [];
    let __VLS_31;
    /** @ts-ignore @type { | typeof GhostCommandPaletteInput} */
    GhostCommandPaletteInput;
    // @ts-ignore
    const __VLS_32 = __VLS_asFunctionalComponent1(__VLS_31, new __VLS_31({
        // @ts-ignore
        placeholder: "Record or report number",
    }));
    const __VLS_33 = __VLS_32({
        placeholder: "Record or report number",
    }, ...__VLS_functionalComponentArgsRest(__VLS_32));
    let __VLS_36;
    /** @ts-ignore @type { | typeof GhostCommandPaletteList | typeof GhostCommandPaletteList} */
    GhostCommandPaletteList;
    // @ts-ignore
    const __VLS_37 = __VLS_asFunctionalComponent1(__VLS_36, new __VLS_36({
    // @ts-ignore
    }));
    const __VLS_38 = __VLS_37({}, ...__VLS_functionalComponentArgsRest(__VLS_37));
    var __VLS_39;
    const { default: __VLS_41 } = __VLS_nonNull(__VLS_39.slots);
    const __VLS_42 = __VLS_tryAsConstant((__VLS_unwrap(groups, {})));
    for (const [group] of __VLS_vFor(__VLS_nonNull(__VLS_42))) {
        let __VLS_43;
        /** @ts-ignore @type { | typeof GhostCommandPaletteGroup | typeof GhostCommandPaletteGroup} */
        GhostCommandPaletteGroup;
        // @ts-ignore
        const __VLS_44 = __VLS_asFunctionalComponent1(__VLS_43, new __VLS_43({
            // @ts-ignore
            key: (group.name),
        }));
        const __VLS_45 = __VLS_44({
            key: (group.name),
        }, ...__VLS_functionalComponentArgsRest(__VLS_44));
        var __VLS_46;
        const { default: __VLS_48 } = __VLS_nonNull(__VLS_46.slots);
        let __VLS_49;
        /** @ts-ignore @type { | typeof GhostCommandPaletteLabel | typeof GhostCommandPaletteLabel} */
        GhostCommandPaletteLabel;
        // @ts-ignore
        const __VLS_50 = __VLS_asFunctionalComponent1(__VLS_49, new __VLS_49({
        // @ts-ignore
        }));
        const __VLS_51 = __VLS_50({}, ...__VLS_functionalComponentArgsRest(__VLS_50));
        var __VLS_52;
        const { default: __VLS_54 } = __VLS_nonNull(__VLS_52.slots);
        (group.label);
        // @ts-ignore
        [groups,];
        const __VLS_55 = __VLS_tryAsConstant((group.shown));
        for (const [entry] of __VLS_vFor(__VLS_nonNull(__VLS_55))) {
            let __VLS_56;
            /** @ts-ignore @type { | typeof GhostCommandPaletteItem | typeof GhostCommandPaletteItem} */
            GhostCommandPaletteItem;
            // @ts-ignore
            const __VLS_57 = __VLS_asFunctionalComponent1(__VLS_56, new __VLS_56({
                // @ts-ignore
                id: (entry.id), key: (entry.id),
            }));
            const __VLS_58 = __VLS_57({
                id: (entry.id),
                key: (entry.id),
            }, ...__VLS_functionalComponentArgsRest(__VLS_57));
            var __VLS_59;
            const { default: __VLS_61 } = __VLS_nonNull(__VLS_59.slots);
            (entry.label);
            // @ts-ignore
            [];
            // @ts-ignore
            [];
        }
        // @ts-ignore
        [];
        // @ts-ignore
        [];
    }
    let __VLS_62;
    /** @ts-ignore @type { | typeof GhostCommandPaletteEmpty | typeof GhostCommandPaletteEmpty} */
    GhostCommandPaletteEmpty;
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
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({});
    __VLS_asFunctionalElement1(__VLS_intrinsics.output, __VLS_intrinsics.output)({});
    (__VLS_unwrap(opened, {}));
    // @ts-ignore
    [opened,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
