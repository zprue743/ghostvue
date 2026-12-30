import { ref } from 'vue';
import { GhostBadge, GhostCard, GhostContextMenu, GhostContextMenuCheckboxItem, GhostContextMenuContent, GhostContextMenuItem, GhostContextMenuLabel, GhostContextMenuRadioGroup, GhostContextMenuRadioItem, GhostContextMenuSeparator, GhostContextMenuTrigger, GhostSubmenu, GhostSubmenuContent, GhostSubmenuTrigger, } from '@ghostvue/themes';
const files = ref([
    {
        id: 'launch-brief',
        name: 'Q3 launch brief.md',
        kind: 'Markdown · 14 KB',
        updated: 'Updated 2h ago',
        pinned: true,
    },
    {
        id: 'token-audit',
        name: 'Token audit.csv',
        kind: 'Spreadsheet · 48 KB',
        updated: 'Updated yesterday',
        pinned: false,
    },
    {
        id: 'release-checklist',
        name: 'Release checklist.md',
        kind: 'Markdown · 8 KB',
        updated: 'Updated Nov 12',
        pinned: false,
    },
]);
const density = ref('comfortable');
const statusMessage = ref('Right-click any file row or press Shift+F10 for actions.');
function openFile(file, app) {
    statusMessage.value = `Opened "${file.name}" in ${app}.`;
}
// Name the copy after its source ("Token audit copy.csv", then "copy 2"),
// skipping names already in the list so every row stays distinct.
function copyName(name) {
    const dot = name.lastIndexOf('.');
    const base = dot > 0 ? name.slice(0, dot) : name;
    const extension = dot > 0 ? name.slice(dot) : '';
    const taken = new Set(files.value.map((file) => file.name));
    let candidate = `${base} copy${extension}`;
    for (let count = 2; taken.has(candidate); count += 1) {
        candidate = `${base} copy ${String(count)}${extension}`;
    }
    return candidate;
}
let copies = 0;
// The copy lands right below its source. Focus still returns to the row that
// opened the menu, so the next Shift+F10 acts on the same file.
function duplicateFile(file) {
    copies += 1;
    const copy = {
        ...file,
        id: `${file.id}-copy-${String(copies)}`,
        name: copyName(file.name),
        updated: 'Updated just now',
        pinned: false,
    };
    files.value.splice(files.value.indexOf(file) + 1, 0, copy);
    statusMessage.value = `Duplicated "${file.name}" as "${copy.name}".`;
}
function setPinned(file, pinned) {
    file.pinned = pinned;
    statusMessage.value = pinned
        ? `Pinned "${file.name}".`
        : `Unpinned "${file.name}".`;
}
function setDensity(value) {
    if (value === 'compact' || value === 'comfortable') {
        density.value = value;
        statusMessage.value = `Row density set to ${value}.`;
    }
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(files, {});
    void {};
    /** @type {__VLS_StyleScopedClasses['file-browser']} */ ;
    /** @type {__VLS_StyleScopedClasses['file-browser__row']} */ ;
    /** @type {__VLS_StyleScopedClasses['file-browser__row']} */ ;
    /** @type {__VLS_StyleScopedClasses['file-browser__row']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostCard | typeof GhostCard} */
    GhostCard;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ...{ class: "file-browser" }, dataDensity: (__VLS_unwrap(density, {})),
    }));
    const __VLS_2 = __VLS_1({
        ...{ class: "file-browser" },
        dataDensity: (__VLS_unwrap(density, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    /** @type {__VLS_StyleScopedClasses['file-browser']} */ ;
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    {
        const { header: __VLS_6 } = __VLS_nonNull(__VLS_3.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "file-browser__header" },
        });
        /** @type {__VLS_StyleScopedClasses['file-browser__header']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "file-browser__title" },
        });
        /** @type {__VLS_StyleScopedClasses['file-browser__title']} */ ;
        let __VLS_7;
        /** @ts-ignore @type { | typeof GhostBadge | typeof GhostBadge} */
        GhostBadge;
        // @ts-ignore
        const __VLS_8 = __VLS_asFunctionalComponent1(__VLS_7, new __VLS_7({
            // @ts-ignore
            tone: "neutral", variant: "soft",
        }));
        const __VLS_9 = __VLS_8({
            tone: "neutral",
            variant: "soft",
        }, ...__VLS_functionalComponentArgsRest(__VLS_8));
        var __VLS_10;
        const { default: __VLS_12 } = __VLS_nonNull(__VLS_10.slots);
        (files.value.filter((file) => file.pinned).length);
        // @ts-ignore
        [density, files,];
        // @ts-ignore
        [];
    }
    __VLS_asFunctionalElement1(__VLS_intrinsics.ul, __VLS_intrinsics.ul)({
        ...{ class: "file-browser__list" },
        'aria-label': "Project files",
    });
    /** @type {__VLS_StyleScopedClasses['file-browser__list']} */ ;
    const __VLS_13 = __VLS_tryAsConstant((files.value));
    for (const [file] of __VLS_vFor(__VLS_nonNull(__VLS_13))) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.li, __VLS_intrinsics.li)({
            key: (file.id),
            ...{ class: "file-browser__item" },
        });
        /** @type {__VLS_StyleScopedClasses['file-browser__item']} */ ;
        let __VLS_14;
        /** @ts-ignore @type { | typeof GhostContextMenu | typeof GhostContextMenu} */
        GhostContextMenu;
        // @ts-ignore
        const __VLS_15 = __VLS_asFunctionalComponent1(__VLS_14, new __VLS_14({
        // @ts-ignore
        }));
        const __VLS_16 = __VLS_15({}, ...__VLS_functionalComponentArgsRest(__VLS_15));
        var __VLS_17;
        const { default: __VLS_19 } = __VLS_nonNull(__VLS_17.slots);
        let __VLS_20;
        /** @ts-ignore @type { | typeof GhostContextMenuTrigger | typeof GhostContextMenuTrigger} */
        GhostContextMenuTrigger;
        // @ts-ignore
        const __VLS_21 = __VLS_asFunctionalComponent1(__VLS_20, new __VLS_20({
            // @ts-ignore
            ...{ class: "file-browser__row" }, dataTestid: "context-themed-trigger", tabindex: "0",
        }));
        const __VLS_22 = __VLS_21({
            ...{ class: "file-browser__row" },
            dataTestid: "context-themed-trigger",
            tabindex: "0",
        }, ...__VLS_functionalComponentArgsRest(__VLS_21));
        /** @type {__VLS_StyleScopedClasses['file-browser__row']} */ ;
        var __VLS_23;
        const { default: __VLS_25 } = __VLS_nonNull(__VLS_23.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "file-browser__name" },
        });
        /** @type {__VLS_StyleScopedClasses['file-browser__name']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({});
        (file.name);
        if (file.pinned) {
            let __VLS_26;
            /** @ts-ignore @type { | typeof GhostBadge | typeof GhostBadge} */
            GhostBadge;
            // @ts-ignore
            const __VLS_27 = __VLS_asFunctionalComponent1(__VLS_26, new __VLS_26({
                // @ts-ignore
                tone: "accent", variant: "soft",
            }));
            const __VLS_28 = __VLS_27({
                tone: "accent",
                variant: "soft",
            }, ...__VLS_functionalComponentArgsRest(__VLS_27));
            var __VLS_29;
            const { default: __VLS_31 } = __VLS_nonNull(__VLS_29.slots);
            // @ts-ignore
            [files,];
        }
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "file-browser__meta" },
        });
        /** @type {__VLS_StyleScopedClasses['file-browser__meta']} */ ;
        (file.kind);
        (file.updated);
        // @ts-ignore
        [];
        let __VLS_32;
        /** @ts-ignore @type { | typeof GhostContextMenuContent | typeof GhostContextMenuContent} */
        GhostContextMenuContent;
        // @ts-ignore
        const __VLS_33 = __VLS_asFunctionalComponent1(__VLS_32, new __VLS_32({
            // @ts-ignore
            'aria-label': (`Actions for ${file.name}`), dataTestid: "context-themed-content",
        }));
        const __VLS_34 = __VLS_33({
            'aria-label': (`Actions for ${file.name}`),
            dataTestid: "context-themed-content",
        }, ...__VLS_functionalComponentArgsRest(__VLS_33));
        var __VLS_35;
        const { default: __VLS_37 } = __VLS_nonNull(__VLS_35.slots);
        let __VLS_38;
        /** @ts-ignore @type { | typeof GhostContextMenuLabel | typeof GhostContextMenuLabel} */
        GhostContextMenuLabel;
        // @ts-ignore
        const __VLS_39 = __VLS_asFunctionalComponent1(__VLS_38, new __VLS_38({
        // @ts-ignore
        }));
        const __VLS_40 = __VLS_39({}, ...__VLS_functionalComponentArgsRest(__VLS_39));
        var __VLS_41;
        const { default: __VLS_43 } = __VLS_nonNull(__VLS_41.slots);
        (file.name);
        // @ts-ignore
        [];
        let __VLS_44;
        /** @ts-ignore @type { | typeof GhostContextMenuSeparator} */
        GhostContextMenuSeparator;
        // @ts-ignore
        const __VLS_45 = __VLS_asFunctionalComponent1(__VLS_44, new __VLS_44({
            // @ts-ignore
            decorative: true,
        }));
        const __VLS_46 = __VLS_45({
            decorative: true,
        }, ...__VLS_functionalComponentArgsRest(__VLS_45));
        let __VLS_49;
        /** @ts-ignore @type { | typeof GhostSubmenu | typeof GhostSubmenu} */
        GhostSubmenu;
        // @ts-ignore
        const __VLS_50 = __VLS_asFunctionalComponent1(__VLS_49, new __VLS_49({
        // @ts-ignore
        }));
        const __VLS_51 = __VLS_50({}, ...__VLS_functionalComponentArgsRest(__VLS_50));
        var __VLS_52;
        const { default: __VLS_54 } = __VLS_nonNull(__VLS_52.slots);
        let __VLS_55;
        /** @ts-ignore @type { | typeof GhostSubmenuTrigger | typeof GhostSubmenuTrigger} */
        GhostSubmenuTrigger;
        // @ts-ignore
        const __VLS_56 = __VLS_asFunctionalComponent1(__VLS_55, new __VLS_55({
        // @ts-ignore
        }));
        const __VLS_57 = __VLS_56({}, ...__VLS_functionalComponentArgsRest(__VLS_56));
        var __VLS_58;
        const { default: __VLS_60 } = __VLS_nonNull(__VLS_58.slots);
        // @ts-ignore
        [];
        let __VLS_61;
        /** @ts-ignore @type { | typeof GhostSubmenuContent | typeof GhostSubmenuContent} */
        GhostSubmenuContent;
        // @ts-ignore
        const __VLS_62 = __VLS_asFunctionalComponent1(__VLS_61, new __VLS_61({
        // @ts-ignore
        }));
        const __VLS_63 = __VLS_62({}, ...__VLS_functionalComponentArgsRest(__VLS_62));
        var __VLS_64;
        const { default: __VLS_66 } = __VLS_nonNull(__VLS_64.slots);
        let __VLS_67;
        /** @ts-ignore @type { | typeof GhostContextMenuItem | typeof GhostContextMenuItem} */
        GhostContextMenuItem;
        // @ts-ignore
        const __VLS_68 = __VLS_asFunctionalComponent1(__VLS_67, new __VLS_67({
            // @ts-ignore
            ...{ 'onSelect': {} },
        }));
        const __VLS_69 = __VLS_68({
            ...{ 'onSelect': {} },
        }, ...__VLS_functionalComponentArgsRest(__VLS_68));
        let __VLS_72;
        const __VLS_73 = {
            /** @type {typeof __VLS_72.select} */
            onSelect: (...[$event]) => {
                void $event;
                return (openFile(file, 'Preview'));
                // @ts-ignore
                [];
            },
        };
        void __VLS_73;
        var __VLS_70;
        var __VLS_71;
        const { default: __VLS_74 } = __VLS_nonNull(__VLS_70.slots);
        // @ts-ignore
        [];
        let __VLS_75;
        /** @ts-ignore @type { | typeof GhostContextMenuItem | typeof GhostContextMenuItem} */
        GhostContextMenuItem;
        // @ts-ignore
        const __VLS_76 = __VLS_asFunctionalComponent1(__VLS_75, new __VLS_75({
            // @ts-ignore
            ...{ 'onSelect': {} },
        }));
        const __VLS_77 = __VLS_76({
            ...{ 'onSelect': {} },
        }, ...__VLS_functionalComponentArgsRest(__VLS_76));
        let __VLS_80;
        const __VLS_81 = {
            /** @type {typeof __VLS_80.select} */
            onSelect: (...[$event]) => {
                void $event;
                return (openFile(file, 'Editor'));
                // @ts-ignore
                [];
            },
        };
        void __VLS_81;
        var __VLS_78;
        var __VLS_79;
        const { default: __VLS_82 } = __VLS_nonNull(__VLS_78.slots);
        // @ts-ignore
        [];
        // @ts-ignore
        [];
        // @ts-ignore
        [];
        let __VLS_83;
        /** @ts-ignore @type { | typeof GhostContextMenuItem | typeof GhostContextMenuItem} */
        GhostContextMenuItem;
        // @ts-ignore
        const __VLS_84 = __VLS_asFunctionalComponent1(__VLS_83, new __VLS_83({
            // @ts-ignore
            ...{ 'onSelect': {} },
        }));
        const __VLS_85 = __VLS_84({
            ...{ 'onSelect': {} },
        }, ...__VLS_functionalComponentArgsRest(__VLS_84));
        let __VLS_88;
        const __VLS_89 = {
            /** @type {typeof __VLS_88.select} */
            onSelect: (...[$event]) => {
                void $event;
                return (duplicateFile(file));
                // @ts-ignore
                [];
            },
        };
        void __VLS_89;
        var __VLS_86;
        var __VLS_87;
        const { default: __VLS_90 } = __VLS_nonNull(__VLS_86.slots);
        // @ts-ignore
        [];
        let __VLS_91;
        /** @ts-ignore @type { | typeof GhostContextMenuSeparator} */
        GhostContextMenuSeparator;
        // @ts-ignore
        const __VLS_92 = __VLS_asFunctionalComponent1(__VLS_91, new __VLS_91({
            // @ts-ignore
            decorative: true,
        }));
        const __VLS_93 = __VLS_92({
            decorative: true,
        }, ...__VLS_functionalComponentArgsRest(__VLS_92));
        let __VLS_96;
        /** @ts-ignore @type { | typeof GhostContextMenuCheckboxItem | typeof GhostContextMenuCheckboxItem} */
        GhostContextMenuCheckboxItem;
        // @ts-ignore
        const __VLS_97 = __VLS_asFunctionalComponent1(__VLS_96, new __VLS_96({
            // @ts-ignore
            ...{ 'onUpdate:checked': {} }, checked: (file.pinned),
        }));
        const __VLS_98 = __VLS_97({
            ...{ 'onUpdate:checked': {} },
            checked: (file.pinned),
        }, ...__VLS_functionalComponentArgsRest(__VLS_97));
        let __VLS_101;
        const __VLS_102 = {
            /** @type {typeof __VLS_101.'update:checked'} */
            'onUpdate:checked': (...[$event]) => {
                void $event;
                return (setPinned(file, $event));
                // @ts-ignore
                [];
            },
        };
        void __VLS_102;
        var __VLS_99;
        var __VLS_100;
        const { default: __VLS_103 } = __VLS_nonNull(__VLS_99.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            'data-part': "item-indicator",
            'aria-hidden': "true",
        });
        if (file.pinned) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.svg, __VLS_intrinsics.svg)({
                ...{ class: "pin-mark" },
                viewBox: "0 0 16 16",
            });
            /** @type {__VLS_StyleScopedClasses['pin-mark']} */ ;
            __VLS_asFunctionalElement1(__VLS_intrinsics.path)({
                d: "M5.5 2.5h5M6.5 2.5v4l-2 3h7l-2-3v-4M8 9.5v4",
            });
        }
        // @ts-ignore
        [];
        let __VLS_104;
        /** @ts-ignore @type { | typeof GhostContextMenuSeparator} */
        GhostContextMenuSeparator;
        // @ts-ignore
        const __VLS_105 = __VLS_asFunctionalComponent1(__VLS_104, new __VLS_104({
            // @ts-ignore
            decorative: true,
        }));
        const __VLS_106 = __VLS_105({
            decorative: true,
        }, ...__VLS_functionalComponentArgsRest(__VLS_105));
        let __VLS_109;
        /** @ts-ignore @type { | typeof GhostSubmenu | typeof GhostSubmenu} */
        GhostSubmenu;
        // @ts-ignore
        const __VLS_110 = __VLS_asFunctionalComponent1(__VLS_109, new __VLS_109({
        // @ts-ignore
        }));
        const __VLS_111 = __VLS_110({}, ...__VLS_functionalComponentArgsRest(__VLS_110));
        var __VLS_112;
        const { default: __VLS_114 } = __VLS_nonNull(__VLS_112.slots);
        let __VLS_115;
        /** @ts-ignore @type { | typeof GhostSubmenuTrigger | typeof GhostSubmenuTrigger} */
        GhostSubmenuTrigger;
        // @ts-ignore
        const __VLS_116 = __VLS_asFunctionalComponent1(__VLS_115, new __VLS_115({
        // @ts-ignore
        }));
        const __VLS_117 = __VLS_116({}, ...__VLS_functionalComponentArgsRest(__VLS_116));
        var __VLS_118;
        const { default: __VLS_120 } = __VLS_nonNull(__VLS_118.slots);
        // @ts-ignore
        [];
        let __VLS_121;
        /** @ts-ignore @type { | typeof GhostSubmenuContent | typeof GhostSubmenuContent} */
        GhostSubmenuContent;
        // @ts-ignore
        const __VLS_122 = __VLS_asFunctionalComponent1(__VLS_121, new __VLS_121({
            // @ts-ignore
            portal: true,
        }));
        const __VLS_123 = __VLS_122({
            portal: true,
        }, ...__VLS_functionalComponentArgsRest(__VLS_122));
        var __VLS_124;
        const { default: __VLS_126 } = __VLS_nonNull(__VLS_124.slots);
        let __VLS_127;
        /** @ts-ignore @type { | typeof GhostSubmenu | typeof GhostSubmenu} */
        GhostSubmenu;
        // @ts-ignore
        const __VLS_128 = __VLS_asFunctionalComponent1(__VLS_127, new __VLS_127({
        // @ts-ignore
        }));
        const __VLS_129 = __VLS_128({}, ...__VLS_functionalComponentArgsRest(__VLS_128));
        var __VLS_130;
        const { default: __VLS_132 } = __VLS_nonNull(__VLS_130.slots);
        let __VLS_133;
        /** @ts-ignore @type { | typeof GhostSubmenuTrigger | typeof GhostSubmenuTrigger} */
        GhostSubmenuTrigger;
        // @ts-ignore
        const __VLS_134 = __VLS_asFunctionalComponent1(__VLS_133, new __VLS_133({
        // @ts-ignore
        }));
        const __VLS_135 = __VLS_134({}, ...__VLS_functionalComponentArgsRest(__VLS_134));
        var __VLS_136;
        const { default: __VLS_138 } = __VLS_nonNull(__VLS_136.slots);
        // @ts-ignore
        [];
        let __VLS_139;
        /** @ts-ignore @type { | typeof GhostSubmenuContent | typeof GhostSubmenuContent} */
        GhostSubmenuContent;
        // @ts-ignore
        const __VLS_140 = __VLS_asFunctionalComponent1(__VLS_139, new __VLS_139({
        // @ts-ignore
        }));
        const __VLS_141 = __VLS_140({}, ...__VLS_functionalComponentArgsRest(__VLS_140));
        var __VLS_142;
        const { default: __VLS_144 } = __VLS_nonNull(__VLS_142.slots);
        let __VLS_145;
        /** @ts-ignore @type { | typeof GhostContextMenuRadioGroup | typeof GhostContextMenuRadioGroup} */
        GhostContextMenuRadioGroup;
        // @ts-ignore
        const __VLS_146 = __VLS_asFunctionalComponent1(__VLS_145, new __VLS_145({
            // @ts-ignore
            ...{ 'onUpdate:modelValue': {} }, modelValue: (__VLS_unwrap(density, {})),
        }));
        const __VLS_147 = __VLS_146({
            ...{ 'onUpdate:modelValue': {} },
            modelValue: (__VLS_unwrap(density, {})),
        }, ...__VLS_functionalComponentArgsRest(__VLS_146));
        let __VLS_150;
        const __VLS_151 = {
            /** @type {typeof __VLS_150.'update:modelValue'} */
            'onUpdate:modelValue': (setDensity),
        };
        void __VLS_151;
        var __VLS_148;
        var __VLS_149;
        const { default: __VLS_152 } = __VLS_nonNull(__VLS_148.slots);
        let __VLS_153;
        /** @ts-ignore @type { | typeof GhostContextMenuRadioItem | typeof GhostContextMenuRadioItem} */
        GhostContextMenuRadioItem;
        // @ts-ignore
        const __VLS_154 = __VLS_asFunctionalComponent1(__VLS_153, new __VLS_153({
            // @ts-ignore
            value: "compact",
        }));
        const __VLS_155 = __VLS_154({
            value: "compact",
        }, ...__VLS_functionalComponentArgsRest(__VLS_154));
        var __VLS_156;
        const { default: __VLS_158 } = __VLS_nonNull(__VLS_156.slots);
        // @ts-ignore
        [density,];
        let __VLS_159;
        /** @ts-ignore @type { | typeof GhostContextMenuRadioItem | typeof GhostContextMenuRadioItem} */
        GhostContextMenuRadioItem;
        // @ts-ignore
        const __VLS_160 = __VLS_asFunctionalComponent1(__VLS_159, new __VLS_159({
            // @ts-ignore
            value: "comfortable",
        }));
        const __VLS_161 = __VLS_160({
            value: "comfortable",
        }, ...__VLS_functionalComponentArgsRest(__VLS_160));
        var __VLS_162;
        const { default: __VLS_164 } = __VLS_nonNull(__VLS_162.slots);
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
        // @ts-ignore
        [];
        // @ts-ignore
        [];
        // @ts-ignore
        [];
    }
    {
        const { footer: __VLS_165 } = __VLS_nonNull(__VLS_3.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "file-browser__status" },
            role: "status",
            'aria-live': "polite",
        });
        /** @type {__VLS_StyleScopedClasses['file-browser__status']} */ ;
        (__VLS_unwrap(statusMessage, {}));
        // @ts-ignore
        [statusMessage,];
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
