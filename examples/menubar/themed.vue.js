import { computed, ref } from 'vue';
import { GhostButton, GhostCard, GhostMenubar, GhostMenubarCheckboxItem, GhostMenubarContent, GhostMenubarItem, GhostMenubarLabel, GhostMenubarMenu, GhostMenubarRadioGroup, GhostMenubarRadioItem, GhostMenubarSeparator, GhostMenubarTrigger, GhostSubmenu, GhostSubmenuContent, GhostSubmenuTrigger, } from '@ghostvue/themes';
const wordWrap = ref(true);
const lineNumbers = ref(true);
const layout = ref('comfortable');
const documentName = ref('release-notes.md');
const lastAction = ref('Ready');
const statusSummary = computed(() => {
    const flags = [
        wordWrap.value ? 'Word wrap on' : 'Word wrap off',
        lineNumbers.value ? 'Line numbers on' : 'Line numbers off',
        layout.value === 'comfortable' ? 'Comfortable layout' : 'Compact layout',
    ].join(' · ');
    return `${lastAction.value} — ${flags}`;
});
function runAction(label) {
    lastAction.value = label;
}
// File commands change the open document, so the result shows in the editor
// body as well as in the status line. Focus returns to the File trigger.
function newDraft() {
    documentName.value = 'Untitled draft.md';
    runAction('Created new draft');
}
function duplicateDocument() {
    const source = documentName.value;
    documentName.value = source.replace(/(\.md)?$/, ' copy.md');
    runAction(`Duplicated ${source}`);
}
function setLayout(value) {
    if (value === 'comfortable' || value === 'compact') {
        layout.value = value;
        lastAction.value = `Layout: ${value}`;
    }
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostCard | typeof GhostCard} */
    GhostCard;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ...{ class: "editor-shell" },
    }));
    const __VLS_2 = __VLS_1({
        ...{ class: "editor-shell" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    /** @type {__VLS_StyleScopedClasses['editor-shell']} */ ;
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    {
        const { header: __VLS_6 } = __VLS_nonNull(__VLS_3.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "editor-shell__bar" },
        });
        /** @type {__VLS_StyleScopedClasses['editor-shell__bar']} */ ;
        let __VLS_7;
        /** @ts-ignore @type { | typeof GhostMenubar | typeof GhostMenubar} */
        GhostMenubar;
        // @ts-ignore
        const __VLS_8 = __VLS_asFunctionalComponent1(__VLS_7, new __VLS_7({
            // @ts-ignore
            ...{ class: "editor-menubar" }, 'aria-label': "Document actions",
        }));
        const __VLS_9 = __VLS_8({
            ...{ class: "editor-menubar" },
            'aria-label': "Document actions",
        }, ...__VLS_functionalComponentArgsRest(__VLS_8));
        /** @type {__VLS_StyleScopedClasses['editor-menubar']} */ ;
        var __VLS_10;
        const { default: __VLS_12 } = __VLS_nonNull(__VLS_10.slots);
        let __VLS_13;
        /** @ts-ignore @type { | typeof GhostMenubarMenu | typeof GhostMenubarMenu} */
        GhostMenubarMenu;
        // @ts-ignore
        const __VLS_14 = __VLS_asFunctionalComponent1(__VLS_13, new __VLS_13({
        // @ts-ignore
        }));
        const __VLS_15 = __VLS_14({}, ...__VLS_functionalComponentArgsRest(__VLS_14));
        var __VLS_16;
        const { default: __VLS_18 } = __VLS_nonNull(__VLS_16.slots);
        let __VLS_19;
        /** @ts-ignore @type { | typeof GhostMenubarTrigger | typeof GhostMenubarTrigger} */
        GhostMenubarTrigger;
        // @ts-ignore
        const __VLS_20 = __VLS_asFunctionalComponent1(__VLS_19, new __VLS_19({
            // @ts-ignore
            as: (__VLS_unwrap(GhostButton, {})), variant: "ghost", size: "sm",
        }));
        const __VLS_21 = __VLS_20({
            as: (__VLS_unwrap(GhostButton, {})),
            variant: "ghost",
            size: "sm",
        }, ...__VLS_functionalComponentArgsRest(__VLS_20));
        var __VLS_22;
        const { default: __VLS_24 } = __VLS_nonNull(__VLS_22.slots);
        // @ts-ignore
        [GhostButton,];
        let __VLS_25;
        /** @ts-ignore @type { | typeof GhostMenubarContent | typeof GhostMenubarContent} */
        GhostMenubarContent;
        // @ts-ignore
        const __VLS_26 = __VLS_asFunctionalComponent1(__VLS_25, new __VLS_25({
            // @ts-ignore
            'aria-label': "File", offset: (6),
        }));
        const __VLS_27 = __VLS_26({
            'aria-label': "File",
            offset: (6),
        }, ...__VLS_functionalComponentArgsRest(__VLS_26));
        var __VLS_28;
        const { default: __VLS_30 } = __VLS_nonNull(__VLS_28.slots);
        let __VLS_31;
        /** @ts-ignore @type { | typeof GhostMenubarItem | typeof GhostMenubarItem} */
        GhostMenubarItem;
        // @ts-ignore
        const __VLS_32 = __VLS_asFunctionalComponent1(__VLS_31, new __VLS_31({
            // @ts-ignore
            ...{ 'onSelect': {} },
        }));
        const __VLS_33 = __VLS_32({
            ...{ 'onSelect': {} },
        }, ...__VLS_functionalComponentArgsRest(__VLS_32));
        let __VLS_36;
        const __VLS_37 = {
            /** @type {typeof __VLS_36.select} */
            onSelect: (newDraft),
        };
        void __VLS_37;
        var __VLS_34;
        var __VLS_35;
        const { default: __VLS_38 } = __VLS_nonNull(__VLS_34.slots);
        // @ts-ignore
        [];
        let __VLS_39;
        /** @ts-ignore @type { | typeof GhostMenubarItem | typeof GhostMenubarItem} */
        GhostMenubarItem;
        // @ts-ignore
        const __VLS_40 = __VLS_asFunctionalComponent1(__VLS_39, new __VLS_39({
            // @ts-ignore
            ...{ 'onSelect': {} },
        }));
        const __VLS_41 = __VLS_40({
            ...{ 'onSelect': {} },
        }, ...__VLS_functionalComponentArgsRest(__VLS_40));
        let __VLS_44;
        const __VLS_45 = {
            /** @type {typeof __VLS_44.select} */
            onSelect: (duplicateDocument),
        };
        void __VLS_45;
        var __VLS_42;
        var __VLS_43;
        const { default: __VLS_46 } = __VLS_nonNull(__VLS_42.slots);
        // @ts-ignore
        [];
        let __VLS_47;
        /** @ts-ignore @type { | typeof GhostMenubarSeparator} */
        GhostMenubarSeparator;
        // @ts-ignore
        const __VLS_48 = __VLS_asFunctionalComponent1(__VLS_47, new __VLS_47({
            // @ts-ignore
            decorative: true,
        }));
        const __VLS_49 = __VLS_48({
            decorative: true,
        }, ...__VLS_functionalComponentArgsRest(__VLS_48));
        let __VLS_52;
        /** @ts-ignore @type { | typeof GhostSubmenu | typeof GhostSubmenu} */
        GhostSubmenu;
        // @ts-ignore
        const __VLS_53 = __VLS_asFunctionalComponent1(__VLS_52, new __VLS_52({
        // @ts-ignore
        }));
        const __VLS_54 = __VLS_53({}, ...__VLS_functionalComponentArgsRest(__VLS_53));
        var __VLS_55;
        const { default: __VLS_57 } = __VLS_nonNull(__VLS_55.slots);
        let __VLS_58;
        /** @ts-ignore @type { | typeof GhostSubmenuTrigger | typeof GhostSubmenuTrigger} */
        GhostSubmenuTrigger;
        // @ts-ignore
        const __VLS_59 = __VLS_asFunctionalComponent1(__VLS_58, new __VLS_58({
        // @ts-ignore
        }));
        const __VLS_60 = __VLS_59({}, ...__VLS_functionalComponentArgsRest(__VLS_59));
        var __VLS_61;
        const { default: __VLS_63 } = __VLS_nonNull(__VLS_61.slots);
        // @ts-ignore
        [];
        let __VLS_64;
        /** @ts-ignore @type { | typeof GhostSubmenuContent | typeof GhostSubmenuContent} */
        GhostSubmenuContent;
        // @ts-ignore
        const __VLS_65 = __VLS_asFunctionalComponent1(__VLS_64, new __VLS_64({
        // @ts-ignore
        }));
        const __VLS_66 = __VLS_65({}, ...__VLS_functionalComponentArgsRest(__VLS_65));
        var __VLS_67;
        const { default: __VLS_69 } = __VLS_nonNull(__VLS_67.slots);
        let __VLS_70;
        /** @ts-ignore @type { | typeof GhostMenubarItem | typeof GhostMenubarItem} */
        GhostMenubarItem;
        // @ts-ignore
        const __VLS_71 = __VLS_asFunctionalComponent1(__VLS_70, new __VLS_70({
            // @ts-ignore
            ...{ 'onSelect': {} },
        }));
        const __VLS_72 = __VLS_71({
            ...{ 'onSelect': {} },
        }, ...__VLS_functionalComponentArgsRest(__VLS_71));
        let __VLS_75;
        const __VLS_76 = {
            /** @type {typeof __VLS_75.select} */
            onSelect: (...[$event]) => {
                void $event;
                return (runAction('Exported PDF'));
                // @ts-ignore
                [];
            },
        };
        void __VLS_76;
        var __VLS_73;
        var __VLS_74;
        const { default: __VLS_77 } = __VLS_nonNull(__VLS_73.slots);
        // @ts-ignore
        [];
        let __VLS_78;
        /** @ts-ignore @type { | typeof GhostSubmenu | typeof GhostSubmenu} */
        GhostSubmenu;
        // @ts-ignore
        const __VLS_79 = __VLS_asFunctionalComponent1(__VLS_78, new __VLS_78({
        // @ts-ignore
        }));
        const __VLS_80 = __VLS_79({}, ...__VLS_functionalComponentArgsRest(__VLS_79));
        var __VLS_81;
        const { default: __VLS_83 } = __VLS_nonNull(__VLS_81.slots);
        let __VLS_84;
        /** @ts-ignore @type { | typeof GhostSubmenuTrigger | typeof GhostSubmenuTrigger} */
        GhostSubmenuTrigger;
        // @ts-ignore
        const __VLS_85 = __VLS_asFunctionalComponent1(__VLS_84, new __VLS_84({
        // @ts-ignore
        }));
        const __VLS_86 = __VLS_85({}, ...__VLS_functionalComponentArgsRest(__VLS_85));
        var __VLS_87;
        const { default: __VLS_89 } = __VLS_nonNull(__VLS_87.slots);
        // @ts-ignore
        [];
        let __VLS_90;
        /** @ts-ignore @type { | typeof GhostSubmenuContent | typeof GhostSubmenuContent} */
        GhostSubmenuContent;
        // @ts-ignore
        const __VLS_91 = __VLS_asFunctionalComponent1(__VLS_90, new __VLS_90({
            // @ts-ignore
            portal: true,
        }));
        const __VLS_92 = __VLS_91({
            portal: true,
        }, ...__VLS_functionalComponentArgsRest(__VLS_91));
        var __VLS_93;
        const { default: __VLS_95 } = __VLS_nonNull(__VLS_93.slots);
        let __VLS_96;
        /** @ts-ignore @type { | typeof GhostMenubarItem | typeof GhostMenubarItem} */
        GhostMenubarItem;
        // @ts-ignore
        const __VLS_97 = __VLS_asFunctionalComponent1(__VLS_96, new __VLS_96({
            // @ts-ignore
            ...{ 'onSelect': {} },
        }));
        const __VLS_98 = __VLS_97({
            ...{ 'onSelect': {} },
        }, ...__VLS_functionalComponentArgsRest(__VLS_97));
        let __VLS_101;
        const __VLS_102 = {
            /** @type {typeof __VLS_101.select} */
            onSelect: (...[$event]) => {
                void $event;
                return (runAction('Exported Markdown'));
                // @ts-ignore
                [];
            },
        };
        void __VLS_102;
        var __VLS_99;
        var __VLS_100;
        const { default: __VLS_103 } = __VLS_nonNull(__VLS_99.slots);
        // @ts-ignore
        [];
        let __VLS_104;
        /** @ts-ignore @type { | typeof GhostMenubarItem | typeof GhostMenubarItem} */
        GhostMenubarItem;
        // @ts-ignore
        const __VLS_105 = __VLS_asFunctionalComponent1(__VLS_104, new __VLS_104({
            // @ts-ignore
            ...{ 'onSelect': {} },
        }));
        const __VLS_106 = __VLS_105({
            ...{ 'onSelect': {} },
        }, ...__VLS_functionalComponentArgsRest(__VLS_105));
        let __VLS_109;
        const __VLS_110 = {
            /** @type {typeof __VLS_109.select} */
            onSelect: (...[$event]) => {
                void $event;
                return (runAction('Exported plain text'));
                // @ts-ignore
                [];
            },
        };
        void __VLS_110;
        var __VLS_107;
        var __VLS_108;
        const { default: __VLS_111 } = __VLS_nonNull(__VLS_107.slots);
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
        let __VLS_112;
        /** @ts-ignore @type { | typeof GhostMenubarItem | typeof GhostMenubarItem} */
        GhostMenubarItem;
        // @ts-ignore
        const __VLS_113 = __VLS_asFunctionalComponent1(__VLS_112, new __VLS_112({
            // @ts-ignore
            disabled: true,
        }));
        const __VLS_114 = __VLS_113({
            disabled: true,
        }, ...__VLS_functionalComponentArgsRest(__VLS_113));
        var __VLS_115;
        const { default: __VLS_117 } = __VLS_nonNull(__VLS_115.slots);
        // @ts-ignore
        [];
        // @ts-ignore
        [];
        // @ts-ignore
        [];
        let __VLS_118;
        /** @ts-ignore @type { | typeof GhostMenubarMenu | typeof GhostMenubarMenu} */
        GhostMenubarMenu;
        // @ts-ignore
        const __VLS_119 = __VLS_asFunctionalComponent1(__VLS_118, new __VLS_118({
        // @ts-ignore
        }));
        const __VLS_120 = __VLS_119({}, ...__VLS_functionalComponentArgsRest(__VLS_119));
        var __VLS_121;
        const { default: __VLS_123 } = __VLS_nonNull(__VLS_121.slots);
        let __VLS_124;
        /** @ts-ignore @type { | typeof GhostMenubarTrigger | typeof GhostMenubarTrigger} */
        GhostMenubarTrigger;
        // @ts-ignore
        const __VLS_125 = __VLS_asFunctionalComponent1(__VLS_124, new __VLS_124({
            // @ts-ignore
            as: (__VLS_unwrap(GhostButton, {})), variant: "ghost", size: "sm",
        }));
        const __VLS_126 = __VLS_125({
            as: (__VLS_unwrap(GhostButton, {})),
            variant: "ghost",
            size: "sm",
        }, ...__VLS_functionalComponentArgsRest(__VLS_125));
        var __VLS_127;
        const { default: __VLS_129 } = __VLS_nonNull(__VLS_127.slots);
        // @ts-ignore
        [GhostButton,];
        let __VLS_130;
        /** @ts-ignore @type { | typeof GhostMenubarContent | typeof GhostMenubarContent} */
        GhostMenubarContent;
        // @ts-ignore
        const __VLS_131 = __VLS_asFunctionalComponent1(__VLS_130, new __VLS_130({
            // @ts-ignore
            'aria-label': "Edit", offset: (6),
        }));
        const __VLS_132 = __VLS_131({
            'aria-label': "Edit",
            offset: (6),
        }, ...__VLS_functionalComponentArgsRest(__VLS_131));
        var __VLS_133;
        const { default: __VLS_135 } = __VLS_nonNull(__VLS_133.slots);
        let __VLS_136;
        /** @ts-ignore @type { | typeof GhostMenubarItem | typeof GhostMenubarItem} */
        GhostMenubarItem;
        // @ts-ignore
        const __VLS_137 = __VLS_asFunctionalComponent1(__VLS_136, new __VLS_136({
            // @ts-ignore
            ...{ 'onSelect': {} },
        }));
        const __VLS_138 = __VLS_137({
            ...{ 'onSelect': {} },
        }, ...__VLS_functionalComponentArgsRest(__VLS_137));
        let __VLS_141;
        const __VLS_142 = {
            /** @type {typeof __VLS_141.select} */
            onSelect: (...[$event]) => {
                void $event;
                return (runAction('Undid last change'));
                // @ts-ignore
                [];
            },
        };
        void __VLS_142;
        var __VLS_139;
        var __VLS_140;
        const { default: __VLS_143 } = __VLS_nonNull(__VLS_139.slots);
        // @ts-ignore
        [];
        let __VLS_144;
        /** @ts-ignore @type { | typeof GhostMenubarItem | typeof GhostMenubarItem} */
        GhostMenubarItem;
        // @ts-ignore
        const __VLS_145 = __VLS_asFunctionalComponent1(__VLS_144, new __VLS_144({
            // @ts-ignore
            ...{ 'onSelect': {} },
        }));
        const __VLS_146 = __VLS_145({
            ...{ 'onSelect': {} },
        }, ...__VLS_functionalComponentArgsRest(__VLS_145));
        let __VLS_149;
        const __VLS_150 = {
            /** @type {typeof __VLS_149.select} */
            onSelect: (...[$event]) => {
                void $event;
                return (runAction('Redid change'));
                // @ts-ignore
                [];
            },
        };
        void __VLS_150;
        var __VLS_147;
        var __VLS_148;
        const { default: __VLS_151 } = __VLS_nonNull(__VLS_147.slots);
        // @ts-ignore
        [];
        let __VLS_152;
        /** @ts-ignore @type { | typeof GhostMenubarSeparator} */
        GhostMenubarSeparator;
        // @ts-ignore
        const __VLS_153 = __VLS_asFunctionalComponent1(__VLS_152, new __VLS_152({
            // @ts-ignore
            decorative: true,
        }));
        const __VLS_154 = __VLS_153({
            decorative: true,
        }, ...__VLS_functionalComponentArgsRest(__VLS_153));
        let __VLS_157;
        /** @ts-ignore @type { | typeof GhostMenubarItem | typeof GhostMenubarItem} */
        GhostMenubarItem;
        // @ts-ignore
        const __VLS_158 = __VLS_asFunctionalComponent1(__VLS_157, new __VLS_157({
            // @ts-ignore
            ...{ 'onSelect': {} },
        }));
        const __VLS_159 = __VLS_158({
            ...{ 'onSelect': {} },
        }, ...__VLS_functionalComponentArgsRest(__VLS_158));
        let __VLS_162;
        const __VLS_163 = {
            /** @type {typeof __VLS_162.select} */
            onSelect: (...[$event]) => {
                void $event;
                return (runAction('Opened find & replace'));
                // @ts-ignore
                [];
            },
        };
        void __VLS_163;
        var __VLS_160;
        var __VLS_161;
        const { default: __VLS_164 } = __VLS_nonNull(__VLS_160.slots);
        // @ts-ignore
        [];
        // @ts-ignore
        [];
        // @ts-ignore
        [];
        let __VLS_165;
        /** @ts-ignore @type { | typeof GhostMenubarMenu | typeof GhostMenubarMenu} */
        GhostMenubarMenu;
        // @ts-ignore
        const __VLS_166 = __VLS_asFunctionalComponent1(__VLS_165, new __VLS_165({
        // @ts-ignore
        }));
        const __VLS_167 = __VLS_166({}, ...__VLS_functionalComponentArgsRest(__VLS_166));
        var __VLS_168;
        const { default: __VLS_170 } = __VLS_nonNull(__VLS_168.slots);
        let __VLS_171;
        /** @ts-ignore @type { | typeof GhostMenubarTrigger | typeof GhostMenubarTrigger} */
        GhostMenubarTrigger;
        // @ts-ignore
        const __VLS_172 = __VLS_asFunctionalComponent1(__VLS_171, new __VLS_171({
            // @ts-ignore
            as: (__VLS_unwrap(GhostButton, {})), variant: "ghost", size: "sm",
        }));
        const __VLS_173 = __VLS_172({
            as: (__VLS_unwrap(GhostButton, {})),
            variant: "ghost",
            size: "sm",
        }, ...__VLS_functionalComponentArgsRest(__VLS_172));
        var __VLS_174;
        const { default: __VLS_176 } = __VLS_nonNull(__VLS_174.slots);
        // @ts-ignore
        [GhostButton,];
        let __VLS_177;
        /** @ts-ignore @type { | typeof GhostMenubarContent | typeof GhostMenubarContent} */
        GhostMenubarContent;
        // @ts-ignore
        const __VLS_178 = __VLS_asFunctionalComponent1(__VLS_177, new __VLS_177({
            // @ts-ignore
            'aria-label': "View", offset: (6),
        }));
        const __VLS_179 = __VLS_178({
            'aria-label': "View",
            offset: (6),
        }, ...__VLS_functionalComponentArgsRest(__VLS_178));
        var __VLS_180;
        const { default: __VLS_182 } = __VLS_nonNull(__VLS_180.slots);
        let __VLS_183;
        /** @ts-ignore @type { | typeof GhostMenubarLabel | typeof GhostMenubarLabel} */
        GhostMenubarLabel;
        // @ts-ignore
        const __VLS_184 = __VLS_asFunctionalComponent1(__VLS_183, new __VLS_183({
        // @ts-ignore
        }));
        const __VLS_185 = __VLS_184({}, ...__VLS_functionalComponentArgsRest(__VLS_184));
        var __VLS_186;
        const { default: __VLS_188 } = __VLS_nonNull(__VLS_186.slots);
        // @ts-ignore
        [];
        let __VLS_189;
        /** @ts-ignore @type { | typeof GhostMenubarCheckboxItem | typeof GhostMenubarCheckboxItem} */
        GhostMenubarCheckboxItem;
        // @ts-ignore
        const __VLS_190 = __VLS_asFunctionalComponent1(__VLS_189, new __VLS_189({
            // @ts-ignore
            checked: (__VLS_unwrap(wordWrap, {})),
        }));
        const __VLS_191 = __VLS_190({
            checked: (__VLS_unwrap(wordWrap, {})),
        }, ...__VLS_functionalComponentArgsRest(__VLS_190));
        var __VLS_192;
        const { default: __VLS_194 } = __VLS_nonNull(__VLS_192.slots);
        // @ts-ignore
        [wordWrap,];
        let __VLS_195;
        /** @ts-ignore @type { | typeof GhostMenubarCheckboxItem | typeof GhostMenubarCheckboxItem} */
        GhostMenubarCheckboxItem;
        // @ts-ignore
        const __VLS_196 = __VLS_asFunctionalComponent1(__VLS_195, new __VLS_195({
            // @ts-ignore
            checked: (__VLS_unwrap(lineNumbers, {})),
        }));
        const __VLS_197 = __VLS_196({
            checked: (__VLS_unwrap(lineNumbers, {})),
        }, ...__VLS_functionalComponentArgsRest(__VLS_196));
        var __VLS_198;
        const { default: __VLS_200 } = __VLS_nonNull(__VLS_198.slots);
        // @ts-ignore
        [lineNumbers,];
        let __VLS_201;
        /** @ts-ignore @type { | typeof GhostMenubarSeparator} */
        GhostMenubarSeparator;
        // @ts-ignore
        const __VLS_202 = __VLS_asFunctionalComponent1(__VLS_201, new __VLS_201({
            // @ts-ignore
            decorative: true,
        }));
        const __VLS_203 = __VLS_202({
            decorative: true,
        }, ...__VLS_functionalComponentArgsRest(__VLS_202));
        let __VLS_206;
        /** @ts-ignore @type { | typeof GhostMenubarLabel | typeof GhostMenubarLabel} */
        GhostMenubarLabel;
        // @ts-ignore
        const __VLS_207 = __VLS_asFunctionalComponent1(__VLS_206, new __VLS_206({
        // @ts-ignore
        }));
        const __VLS_208 = __VLS_207({}, ...__VLS_functionalComponentArgsRest(__VLS_207));
        var __VLS_209;
        const { default: __VLS_211 } = __VLS_nonNull(__VLS_209.slots);
        // @ts-ignore
        [];
        let __VLS_212;
        /** @ts-ignore @type { | typeof GhostMenubarRadioGroup | typeof GhostMenubarRadioGroup} */
        GhostMenubarRadioGroup;
        // @ts-ignore
        const __VLS_213 = __VLS_asFunctionalComponent1(__VLS_212, new __VLS_212({
            // @ts-ignore
            ...{ 'onUpdate:modelValue': {} }, modelValue: (__VLS_unwrap(layout, {})),
        }));
        const __VLS_214 = __VLS_213({
            ...{ 'onUpdate:modelValue': {} },
            modelValue: (__VLS_unwrap(layout, {})),
        }, ...__VLS_functionalComponentArgsRest(__VLS_213));
        let __VLS_217;
        const __VLS_218 = {
            /** @type {typeof __VLS_217.'update:modelValue'} */
            'onUpdate:modelValue': (setLayout),
        };
        void __VLS_218;
        var __VLS_215;
        var __VLS_216;
        const { default: __VLS_219 } = __VLS_nonNull(__VLS_215.slots);
        let __VLS_220;
        /** @ts-ignore @type { | typeof GhostMenubarRadioItem | typeof GhostMenubarRadioItem} */
        GhostMenubarRadioItem;
        // @ts-ignore
        const __VLS_221 = __VLS_asFunctionalComponent1(__VLS_220, new __VLS_220({
            // @ts-ignore
            value: "comfortable",
        }));
        const __VLS_222 = __VLS_221({
            value: "comfortable",
        }, ...__VLS_functionalComponentArgsRest(__VLS_221));
        var __VLS_223;
        const { default: __VLS_225 } = __VLS_nonNull(__VLS_223.slots);
        // @ts-ignore
        [layout,];
        let __VLS_226;
        /** @ts-ignore @type { | typeof GhostMenubarRadioItem | typeof GhostMenubarRadioItem} */
        GhostMenubarRadioItem;
        // @ts-ignore
        const __VLS_227 = __VLS_asFunctionalComponent1(__VLS_226, new __VLS_226({
            // @ts-ignore
            value: "compact",
        }));
        const __VLS_228 = __VLS_227({
            value: "compact",
        }, ...__VLS_functionalComponentArgsRest(__VLS_227));
        var __VLS_229;
        const { default: __VLS_231 } = __VLS_nonNull(__VLS_229.slots);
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
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "editor-shell__body" },
    });
    /** @type {__VLS_StyleScopedClasses['editor-shell__body']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
        ...{ class: "editor-shell__doc" },
    });
    /** @type {__VLS_StyleScopedClasses['editor-shell__doc']} */ ;
    (__VLS_unwrap(documentName, {}));
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
        ...{ class: "editor-shell__hint" },
    });
    /** @type {__VLS_StyleScopedClasses['editor-shell__hint']} */ ;
    {
        const { footer: __VLS_232 } = __VLS_nonNull(__VLS_3.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "editor-shell__status" },
            role: "status",
            'aria-live': "polite",
        });
        /** @type {__VLS_StyleScopedClasses['editor-shell__status']} */ ;
        (__VLS_unwrap(statusSummary, {}));
        // @ts-ignore
        [documentName, statusSummary,];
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
