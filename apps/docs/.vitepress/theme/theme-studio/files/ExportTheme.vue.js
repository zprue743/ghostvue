import { computed, ref } from 'vue';
import { GhostButton, GhostCodeBlock, GhostCopyButton, GhostDialog, GhostDialogClose, GhostDialogContent, GhostDialogDescription, GhostDialogOverlay, GhostDialogTitle, GhostDialogTrigger, GhostInlineAlert, GhostSegmentedControl, GhostSegmentedControlItem, } from '@ghostvue/themes';
import { setupSteps } from './app-setup';
import { saveFile } from './save-file';
import { data as version } from './studio-version.data';
import { toCssFile, toJsonFile, toLink, toPaletteFile, toScript, } from './theme-file';
const { defineProps, } = {};
const props = defineProps();
const { shown, problemTitle } = props.studio;
const name = computed(() => shown.value?.settings.name ?? '');
const theme = computed(() => shown.value && { ...shown.value, version: version.label });
const app = ref('vite');
const apps = [
    { value: 'vite', label: 'Vite' },
    { value: 'nuxt', label: 'Nuxt' },
];
const steps = computed(() => shown.value ? setupSteps(app.value, shown.value.settings) : []);
/** What was saved last. It is on screen as well as announced. */
const saved = ref('');
function save(file, type, text) {
    saveFile(file, type, text);
    saved.value = `${file} is saved to your downloads.`;
}
function saveCss() {
    if (theme.value)
        save(`${name.value}.css`, 'text/css', toCssFile(theme.value));
}
function savePalette() {
    if (!theme.value)
        return;
    save(`${name.value}.palette.css`, 'text/css', toPaletteFile(theme.value));
}
function saveJson() {
    if (!shown.value)
        return;
    const text = toJsonFile(shown.value.settings);
    save(`${name.value}.theme.json`, 'application/json', text);
}
const script = () => (shown.value ? toScript(shown.value.settings) : '');
const json = () => (shown.value ? toJsonFile(shown.value.settings) : '');
const link = () => shown.value ? toLink(shown.value.settings, window.location.href) : '';
const __VLS_ctx = {
    ...{},
    ...{},
    ...{},
};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(saved, {});
    __VLS_withDotValue(shown, {});
    __VLS_withDotValue(problemTitle, {});
    __VLS_withDotValue(version, {});
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostDialog | typeof GhostDialog} */
    GhostDialog;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ...{ 'onUpdate:open': {} },
    }));
    const __VLS_2 = __VLS_1({
        ...{ 'onUpdate:open': {} },
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    let __VLS_5;
    const __VLS_6 = {
        /** @type {typeof __VLS_5.'update:open'} */
        'onUpdate:open': (...[$event]) => {
            void $event;
            return (saved.value = '');
            // @ts-ignore
            [saved,];
        },
    };
    void __VLS_6;
    var __VLS_3;
    var __VLS_4;
    const { default: __VLS_7 } = __VLS_nonNull(__VLS_3.slots);
    let __VLS_8;
    /** @ts-ignore @type { | typeof GhostDialogTrigger | typeof GhostDialogTrigger} */
    GhostDialogTrigger;
    // @ts-ignore
    const __VLS_9 = __VLS_asFunctionalComponent1(__VLS_8, new __VLS_8({
        // @ts-ignore
        as: (__VLS_unwrap(GhostButton, {})), size: "sm",
    }));
    const __VLS_10 = __VLS_9({
        as: (__VLS_unwrap(GhostButton, {})),
        size: "sm",
    }, ...__VLS_functionalComponentArgsRest(__VLS_9));
    var __VLS_11;
    const { default: __VLS_13 } = __VLS_nonNull(__VLS_11.slots);
    // @ts-ignore
    [GhostButton,];
    let __VLS_14;
    /** @ts-ignore @type { | typeof GhostDialogOverlay} */
    GhostDialogOverlay;
    // @ts-ignore
    const __VLS_15 = __VLS_asFunctionalComponent1(__VLS_14, new __VLS_14({
    // @ts-ignore
    }));
    const __VLS_16 = __VLS_15({}, ...__VLS_functionalComponentArgsRest(__VLS_15));
    let __VLS_19;
    /** @ts-ignore @type { | typeof GhostDialogContent | typeof GhostDialogContent} */
    GhostDialogContent;
    // @ts-ignore
    const __VLS_20 = __VLS_asFunctionalComponent1(__VLS_19, new __VLS_19({
        // @ts-ignore
        ...{ class: "theme-export" },
    }));
    const __VLS_21 = __VLS_20({
        ...{ class: "theme-export" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_20));
    /** @type {__VLS_StyleScopedClasses['theme-export']} */ ;
    var __VLS_22;
    const { default: __VLS_24 } = __VLS_nonNull(__VLS_22.slots);
    let __VLS_25;
    /** @ts-ignore @type { | typeof GhostDialogTitle | typeof GhostDialogTitle} */
    GhostDialogTitle;
    // @ts-ignore
    const __VLS_26 = __VLS_asFunctionalComponent1(__VLS_25, new __VLS_25({
    // @ts-ignore
    }));
    const __VLS_27 = __VLS_26({}, ...__VLS_functionalComponentArgsRest(__VLS_26));
    var __VLS_28;
    const { default: __VLS_30 } = __VLS_nonNull(__VLS_28.slots);
    (shown.value ? `Export ${__VLS_unwrap(name, {})}` : 'Export your theme');
    // @ts-ignore
    [shown, name,];
    if (!shown.value) {
        let __VLS_31;
        /** @ts-ignore @type { | typeof GhostDialogDescription | typeof GhostDialogDescription} */
        GhostDialogDescription;
        // @ts-ignore
        const __VLS_32 = __VLS_asFunctionalComponent1(__VLS_31, new __VLS_31({
        // @ts-ignore
        }));
        const __VLS_33 = __VLS_32({}, ...__VLS_functionalComponentArgsRest(__VLS_32));
        var __VLS_34;
        const { default: __VLS_36 } = __VLS_nonNull(__VLS_34.slots);
        // @ts-ignore
        [shown,];
    }
    else {
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            'data-part': "body",
            role: "region",
            'aria-label': "Files and steps",
            ...{ class: "theme-export__body" },
        });
        /** @type {__VLS_StyleScopedClasses['theme-export__body']} */ ;
        if (problemTitle.value) {
            let __VLS_37;
            /** @ts-ignore @type { | typeof GhostInlineAlert | typeof GhostInlineAlert} */
            GhostInlineAlert;
            // @ts-ignore
            const __VLS_38 = __VLS_asFunctionalComponent1(__VLS_37, new __VLS_37({
                // @ts-ignore
                tone: "warning",
            }));
            const __VLS_39 = __VLS_38({
                tone: "warning",
            }, ...__VLS_functionalComponentArgsRest(__VLS_38));
            var __VLS_40;
            const { default: __VLS_42 } = __VLS_nonNull(__VLS_40.slots);
            {
                const { message: __VLS_43 } = __VLS_nonNull(__VLS_40.slots);
                // @ts-ignore
                [problemTitle,];
            }
            // @ts-ignore
            [];
        }
        if (version.value.unreleased) {
            let __VLS_44;
            /** @ts-ignore @type { | typeof GhostInlineAlert | typeof GhostInlineAlert} */
            GhostInlineAlert;
            // @ts-ignore
            const __VLS_45 = __VLS_asFunctionalComponent1(__VLS_44, new __VLS_44({
            // @ts-ignore
            }));
            const __VLS_46 = __VLS_45({}, ...__VLS_functionalComponentArgsRest(__VLS_45));
            var __VLS_47;
            const { default: __VLS_49 } = __VLS_nonNull(__VLS_47.slots);
            {
                const { message: __VLS_50 } = __VLS_nonNull(__VLS_47.slots);
                (version.value.released);
                // @ts-ignore
                [version, version,];
            }
            // @ts-ignore
            [];
        }
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "theme-export__main" },
        });
        /** @type {__VLS_StyleScopedClasses['theme-export__main']} */ ;
        let __VLS_51;
        /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
        GhostButton;
        // @ts-ignore
        const __VLS_52 = __VLS_asFunctionalComponent1(__VLS_51, new __VLS_51({
            // @ts-ignore
            ...{ 'onClick': {} },
        }));
        const __VLS_53 = __VLS_52({
            ...{ 'onClick': {} },
        }, ...__VLS_functionalComponentArgsRest(__VLS_52));
        let __VLS_56;
        const __VLS_57 = {
            /** @type {typeof __VLS_56.click} */
            onClick: (saveCss),
        };
        void __VLS_57;
        var __VLS_54;
        var __VLS_55;
        const { default: __VLS_58 } = __VLS_nonNull(__VLS_54.slots);
        // @ts-ignore
        [];
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({});
        __VLS_asFunctionalElement1(__VLS_intrinsics.section, __VLS_intrinsics.section)({
            'aria-labelledby': "theme-export-use",
        });
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "theme-export__heading" },
        });
        /** @type {__VLS_StyleScopedClasses['theme-export__heading']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.h3, __VLS_intrinsics.h3)({
            id: "theme-export-use",
        });
        let __VLS_59;
        /** @ts-ignore @type { | typeof GhostSegmentedControl | typeof GhostSegmentedControl} */
        GhostSegmentedControl;
        // @ts-ignore
        const __VLS_60 = __VLS_asFunctionalComponent1(__VLS_59, new __VLS_59({
            // @ts-ignore
            modelValue: (__VLS_unwrap(app, {})), size: "sm", 'aria-label': "Your app",
        }));
        const __VLS_61 = __VLS_60({
            modelValue: (__VLS_unwrap(app, {})),
            size: "sm",
            'aria-label': "Your app",
        }, ...__VLS_functionalComponentArgsRest(__VLS_60));
        var __VLS_62;
        const { default: __VLS_64 } = __VLS_nonNull(__VLS_62.slots);
        const __VLS_65 = __VLS_tryAsConstant((__VLS_unwrap(apps, {})));
        for (const [option] of __VLS_vFor(__VLS_nonNull(__VLS_65))) {
            let __VLS_66;
            /** @ts-ignore @type { | typeof GhostSegmentedControlItem | typeof GhostSegmentedControlItem} */
            GhostSegmentedControlItem;
            // @ts-ignore
            const __VLS_67 = __VLS_asFunctionalComponent1(__VLS_66, new __VLS_66({
                // @ts-ignore
                key: (option.value), value: (option.value),
            }));
            const __VLS_68 = __VLS_67({
                key: (option.value),
                value: (option.value),
            }, ...__VLS_functionalComponentArgsRest(__VLS_67));
            var __VLS_69;
            const { default: __VLS_71 } = __VLS_nonNull(__VLS_69.slots);
            (option.label);
            // @ts-ignore
            [app, apps,];
            // @ts-ignore
            [];
        }
        // @ts-ignore
        [];
        __VLS_asFunctionalElement1(__VLS_intrinsics.ol, __VLS_intrinsics.ol)({
            ...{ class: "theme-export__steps" },
        });
        /** @type {__VLS_StyleScopedClasses['theme-export__steps']} */ ;
        const __VLS_72 = __VLS_tryAsConstant((__VLS_unwrap(steps, {})));
        for (const [step] of __VLS_vFor(__VLS_nonNull(__VLS_72))) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.li, __VLS_intrinsics.li)({
                key: (step.text),
            });
            __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({});
            (step.text);
            if (step.code) {
                let __VLS_73;
                /** @ts-ignore @type { | typeof GhostCodeBlock} */
                GhostCodeBlock;
                // @ts-ignore
                const __VLS_74 = __VLS_asFunctionalComponent1(__VLS_73, new __VLS_73({
                    // @ts-ignore
                    code: (step.code), title: (step.file),
                }));
                const __VLS_75 = __VLS_74({
                    code: (step.code),
                    title: (step.file),
                }, ...__VLS_functionalComponentArgsRest(__VLS_74));
            }
            // @ts-ignore
            [steps,];
        }
        __VLS_asFunctionalElement1(__VLS_intrinsics.section, __VLS_intrinsics.section)({
            'aria-labelledby': "theme-export-more",
        });
        __VLS_asFunctionalElement1(__VLS_intrinsics.h3, __VLS_intrinsics.h3)({
            id: "theme-export-more",
        });
        __VLS_asFunctionalElement1(__VLS_intrinsics.ul, __VLS_intrinsics.ul)({
            ...{ class: "theme-export__formats" },
        });
        /** @type {__VLS_StyleScopedClasses['theme-export__formats']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.li, __VLS_intrinsics.li)({});
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({});
        __VLS_asFunctionalElement1(__VLS_intrinsics.strong, __VLS_intrinsics.strong)({});
        let __VLS_78;
        /** @ts-ignore @type { | typeof GhostCopyButton | typeof GhostCopyButton} */
        GhostCopyButton;
        // @ts-ignore
        const __VLS_79 = __VLS_asFunctionalComponent1(__VLS_78, new __VLS_78({
            // @ts-ignore
            text: (__VLS_unwrap(link, {})), size: "sm", tone: "neutral", messages: ({ copied: 'Link copied' }),
        }));
        const __VLS_80 = __VLS_79({
            text: (__VLS_unwrap(link, {})),
            size: "sm",
            tone: "neutral",
            messages: ({ copied: 'Link copied' }),
        }, ...__VLS_functionalComponentArgsRest(__VLS_79));
        var __VLS_81;
        const { default: __VLS_83 } = __VLS_nonNull(__VLS_81.slots);
        // @ts-ignore
        [link,];
        __VLS_asFunctionalElement1(__VLS_intrinsics.li, __VLS_intrinsics.li)({});
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({});
        __VLS_asFunctionalElement1(__VLS_intrinsics.strong, __VLS_intrinsics.strong)({});
        __VLS_asFunctionalElement1(__VLS_intrinsics.a, __VLS_intrinsics.a)({
            href: "/themes/define-theme#generate-a-theme",
        });
        let __VLS_84;
        /** @ts-ignore @type { | typeof GhostCopyButton | typeof GhostCopyButton} */
        GhostCopyButton;
        // @ts-ignore
        const __VLS_85 = __VLS_asFunctionalComponent1(__VLS_84, new __VLS_84({
            // @ts-ignore
            text: (__VLS_unwrap(script, {})), size: "sm", tone: "neutral", messages: ({ copied: 'Script copied' }),
        }));
        const __VLS_86 = __VLS_85({
            text: (__VLS_unwrap(script, {})),
            size: "sm",
            tone: "neutral",
            messages: ({ copied: 'Script copied' }),
        }, ...__VLS_functionalComponentArgsRest(__VLS_85));
        var __VLS_87;
        const { default: __VLS_89 } = __VLS_nonNull(__VLS_87.slots);
        // @ts-ignore
        [script,];
        __VLS_asFunctionalElement1(__VLS_intrinsics.li, __VLS_intrinsics.li)({});
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({});
        __VLS_asFunctionalElement1(__VLS_intrinsics.strong, __VLS_intrinsics.strong)({});
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "theme-export__actions" },
        });
        /** @type {__VLS_StyleScopedClasses['theme-export__actions']} */ ;
        let __VLS_90;
        /** @ts-ignore @type { | typeof GhostCopyButton | typeof GhostCopyButton} */
        GhostCopyButton;
        // @ts-ignore
        const __VLS_91 = __VLS_asFunctionalComponent1(__VLS_90, new __VLS_90({
            // @ts-ignore
            text: (__VLS_unwrap(json, {})), size: "sm", tone: "neutral", messages: ({ copied: 'Settings copied' }),
        }));
        const __VLS_92 = __VLS_91({
            text: (__VLS_unwrap(json, {})),
            size: "sm",
            tone: "neutral",
            messages: ({ copied: 'Settings copied' }),
        }, ...__VLS_functionalComponentArgsRest(__VLS_91));
        var __VLS_93;
        const { default: __VLS_95 } = __VLS_nonNull(__VLS_93.slots);
        // @ts-ignore
        [json,];
        let __VLS_96;
        /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
        GhostButton;
        // @ts-ignore
        const __VLS_97 = __VLS_asFunctionalComponent1(__VLS_96, new __VLS_96({
            // @ts-ignore
            ...{ 'onClick': {} }, size: "sm", variant: "outline", tone: "neutral",
        }));
        const __VLS_98 = __VLS_97({
            ...{ 'onClick': {} },
            size: "sm",
            variant: "outline",
            tone: "neutral",
        }, ...__VLS_functionalComponentArgsRest(__VLS_97));
        let __VLS_101;
        const __VLS_102 = {
            /** @type {typeof __VLS_101.click} */
            onClick: (saveJson),
        };
        void __VLS_102;
        var __VLS_99;
        var __VLS_100;
        const { default: __VLS_103 } = __VLS_nonNull(__VLS_99.slots);
        // @ts-ignore
        [];
        __VLS_asFunctionalElement1(__VLS_intrinsics.li, __VLS_intrinsics.li)({});
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({});
        __VLS_asFunctionalElement1(__VLS_intrinsics.strong, __VLS_intrinsics.strong)({});
        __VLS_asFunctionalElement1(__VLS_intrinsics.a, __VLS_intrinsics.a)({
            href: "/themes/default#several-palettes",
        });
        let __VLS_104;
        /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
        GhostButton;
        // @ts-ignore
        const __VLS_105 = __VLS_asFunctionalComponent1(__VLS_104, new __VLS_104({
            // @ts-ignore
            ...{ 'onClick': {} }, size: "sm", variant: "outline", tone: "neutral",
        }));
        const __VLS_106 = __VLS_105({
            ...{ 'onClick': {} },
            size: "sm",
            variant: "outline",
            tone: "neutral",
        }, ...__VLS_functionalComponentArgsRest(__VLS_105));
        let __VLS_109;
        const __VLS_110 = {
            /** @type {typeof __VLS_109.click} */
            onClick: (savePalette),
        };
        void __VLS_110;
        var __VLS_107;
        var __VLS_108;
        const { default: __VLS_111 } = __VLS_nonNull(__VLS_107.slots);
        // @ts-ignore
        [];
    }
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        'data-part': "footer",
        ...{ class: "theme-export__footer" },
    });
    /** @type {__VLS_StyleScopedClasses['theme-export__footer']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        role: "status",
    });
    (saved.value);
    let __VLS_112;
    /** @ts-ignore @type { | typeof GhostDialogClose | typeof GhostDialogClose} */
    GhostDialogClose;
    // @ts-ignore
    const __VLS_113 = __VLS_asFunctionalComponent1(__VLS_112, new __VLS_112({
        // @ts-ignore
        as: (__VLS_unwrap(GhostButton, {})), variant: "soft", tone: "neutral",
    }));
    const __VLS_114 = __VLS_113({
        as: (__VLS_unwrap(GhostButton, {})),
        variant: "soft",
        tone: "neutral",
    }, ...__VLS_functionalComponentArgsRest(__VLS_113));
    var __VLS_115;
    const { default: __VLS_117 } = __VLS_nonNull(__VLS_115.slots);
    // @ts-ignore
    [saved, GhostButton,];
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({
    __typeProps: {},
});
export default {};
