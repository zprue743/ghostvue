import { computed, nextTick, onBeforeUnmount, onMounted, ref, useTemplateRef, watch, } from 'vue';
import { GhostButton, GhostDrawer, GhostDrawerClose, GhostDrawerContent, GhostDrawerTitle, GhostInlineAlert, GhostSegmentedControl, GhostSegmentedControlItem, } from '@ghostvue/themes';
import { useGhostHotkeys } from '@ghostvue/vue';
import { findControl, sectionOf } from './controls';
import OpenedNotice from './files/OpenedNotice.vue';
import { useThemeLink } from './files/use-theme-link';
import { THEME_PREVIEW_PATH, themePreviewHash, themePreviewViews, } from './preview-theme';
import { settingInput } from './setting-input';
import SettingsPanel from './settings-panel/SettingsPanel.vue';
import StudioSelect from './settings-panel/StudioSelect.vue';
import StudioToolbar from './StudioToolbar.vue';
import { startThemeWorker } from './theme-worker';
import { usePreviewFrame } from './use-preview-frame';
import { useThemeStudio } from './use-theme-studio';
const { defineProps, } = {};
const props = defineProps();
let worker;
function nextFrame() {
    return new Promise(requestAnimationFrame);
}
/** The theme gets to the preview in the first or in the second frame. */
async function drawn() {
    const start = await nextFrame();
    const second = await nextFrame();
    const third = await nextFrame();
    return Math.max(second - start, third - second);
}
const studio = useThemeStudio((settings) => (worker ??= startThemeWorker()).generate(settings), drawn);
const { state, shown, problems, problemTitle, opened, linkProblem, message } = studio;
const mode = ref('light');
const frame = useTemplateRef('frame');
const { view, onLoad, show } = usePreviewFrame(frame, () => shown.value
    ? {
        name: shown.value.settings.name,
        css: shown.value.css,
        mode: mode.value,
    }
    : undefined);
const views = themePreviewViews.map(({ id, title }) => ({
    value: id,
    label: title,
}));
const viewTitle = computed(() => views.find(({ value }) => value === view.value)?.label);
/** Width of the preview, where there is room for more than a phone. */
const size = ref('desktop');
/** The server does not know the width, so the rest waits for the browser. */
const ready = ref(false);
const wide = ref(true);
const settingsOpen = ref(true);
let wideQuery;
function followWidth() {
    wide.value = wideQuery?.matches ?? true;
    settingsOpen.value = wide.value;
}
onMounted(() => {
    wideQuery = window.matchMedia('(min-width: 60rem)');
    wideQuery.addEventListener('change', followWidth);
    followWidth();
    mode.value = props.dark ? 'dark' : 'light';
    studio.open();
    ready.value = true;
});
// After the saved work, so that an undo brings it back.
useThemeLink(studio.openLink);
watch(() => props.dark, (dark) => {
    mode.value = dark ? 'dark' : 'light';
});
onBeforeUnmount(() => {
    wideQuery?.removeEventListener('change', followWidth);
    worker?.stop();
});
const root = useTemplateRef('root');
const openSections = ref(['brand']);
const query = ref('');
/** Settings that keep the theme from being made. */
const problemIds = computed(() => [
    ...new Set(problems.value.flatMap(({ ids }) => ids)),
]);
/** Problems that no setting can solve have only their text. */
const otherProblems = computed(() => problems.value.filter(({ ids }) => ids.length === 0));
/** The setting that gets focus when the drawer opens. */
let target;
function firstFocus() {
    if (!target)
        return null;
    const mode = problems.value.find(({ ids }) => ids.some((id) => id === target))?.mode;
    return settingInput(root.value, target, mode);
}
async function goToSetting(id) {
    const section = sectionOf(id);
    query.value = '';
    if (section && !openSections.value.includes(section)) {
        openSections.value = [...openSections.value, section];
    }
    target = id;
    settingsOpen.value = true;
    // The settings appear first, and then the content of the section.
    await nextTick();
    await nextTick();
    const input = firstFocus();
    input?.focus();
    target = undefined;
    // A section that is still opening has no room to scroll to the setting.
    await nextFrame();
    const opening = input
        ?.closest('.ghost-accordion-item')
        ?.getAnimations({ subtree: true })
        .map(({ finished }) => finished);
    await Promise.allSettled(opening ?? []);
    input?.scrollIntoView({ block: 'center' });
}
/** Where focus was last. A color picker is not inside its setting. */
let lastSetting;
function onFocusIn({ target: element }) {
    lastSetting = element.closest('[data-setting]')
        ?.dataset['setting'];
}
// A button to reset, to fix or to dismiss, or an own color, can go while it has
// focus. The page would start again at its top for someone who uses the keyboard.
watch([state, problems, opened, linkProblem], async () => {
    const focused = document.activeElement;
    await nextTick();
    if (!focused || focused.isConnected)
        return;
    const next = (lastSetting && settingInput(root.value, lastSetting)) ??
        root.value?.querySelector('h1');
    next?.focus();
});
async function skipPreview() {
    settingsOpen.value = true;
    await nextTick();
    root.value
        ?.querySelector('.theme-studio__settings-title')
        ?.focus();
}
useGhostHotkeys([
    { keys: ['mod', 'z'], handler: studio.undo },
    { keys: ['mod', 'shift', 'z'], handler: studio.redo },
    { keys: ['mod', 'y'], handler: studio.redo },
]);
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
    __VLS_withDotValue(ready, {});
    __VLS_withDotValue(settingsOpen, {});
    __VLS_withDotValue(wide, {});
    __VLS_withDotValue(problemTitle, {});
    __VLS_withDotValue(otherProblems, {});
    __VLS_withDotValue(problemIds, {});
    __VLS_withDotValue(mode, {});
    __VLS_asFunctionalElement1(__VLS_intrinsics.main, __VLS_intrinsics.main)({
        ...{ onFocusin: (onFocusIn) },
        ref: "root",
        ...{ class: "theme-studio ghost-themed-scope" },
        'aria-labelledby': "theme-studio-title",
        'data-settings': (ready.value && settingsOpen.value ? (wide.value ? 'side' : 'below') : 'none'),
    });
    /** @type {__VLS_StyleScopedClasses['theme-studio']} */ ;
    /** @type {__VLS_StyleScopedClasses['ghost-themed-scope']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.header, __VLS_intrinsics.header)({
        ...{ class: "theme-studio__toolbar" },
    });
    /** @type {__VLS_StyleScopedClasses['theme-studio__toolbar']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.h1, __VLS_intrinsics.h1)({
        id: "theme-studio-title",
        tabindex: "-1",
    });
    if (ready.value) {
        const __VLS_0 = StudioToolbar || StudioToolbar;
        // @ts-ignore
        const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
            // @ts-ignore
            mode: (mode.value), settingsOpen: (settingsOpen.value), studio: (__VLS_unwrap(studio, {})),
        }));
        const __VLS_2 = __VLS_1({
            mode: (mode.value),
            settingsOpen: (settingsOpen.value),
            studio: (__VLS_unwrap(studio, {})),
        }, ...__VLS_functionalComponentArgsRest(__VLS_1));
        var __VLS_3;
        const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
        if (!wide.value) {
            const __VLS_6 = StudioSelect;
            // @ts-ignore
            const __VLS_7 = __VLS_asFunctionalComponent1(__VLS_6, new __VLS_6({
                // @ts-ignore
                ...{ 'onUpdate:modelValue': {} }, ...{ class: "theme-studio__view" }, 'aria-label': "Screen in the preview", options: (__VLS_unwrap(views, {})), modelValue: (__VLS_unwrap(view, {})),
            }));
            const __VLS_8 = __VLS_7({
                ...{ 'onUpdate:modelValue': {} },
                ...{ class: "theme-studio__view" },
                'aria-label': "Screen in the preview",
                options: (__VLS_unwrap(views, {})),
                modelValue: (__VLS_unwrap(view, {})),
            }, ...__VLS_functionalComponentArgsRest(__VLS_7));
            let __VLS_11;
            const __VLS_12 = {
                /** @type {typeof __VLS_11.'update:modelValue'} */
                'onUpdate:modelValue': (__VLS_unwrap(show, {})),
            };
            void __VLS_12;
            /** @type {__VLS_StyleScopedClasses['theme-studio__view']} */ ;
            var __VLS_9;
            var __VLS_10;
        }
        // @ts-ignore
        [ready, ready, settingsOpen, settingsOpen, wide, wide, mode, studio, views, view, show,];
    }
    if (ready.value) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.section, __VLS_intrinsics.section)({
            ...{ class: "theme-studio__preview" },
            'aria-label': "Preview",
            'data-size': (wide.value ? __VLS_unwrap(size, {}) : undefined),
        });
        /** @type {__VLS_StyleScopedClasses['theme-studio__preview']} */ ;
        if (wide.value) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                ...{ class: "theme-studio__views" },
            });
            /** @type {__VLS_StyleScopedClasses['theme-studio__views']} */ ;
            let __VLS_13;
            /** @ts-ignore @type { | typeof GhostSegmentedControl | typeof GhostSegmentedControl} */
            GhostSegmentedControl;
            // @ts-ignore
            const __VLS_14 = __VLS_asFunctionalComponent1(__VLS_13, new __VLS_13({
                // @ts-ignore
                ...{ 'onUpdate:modelValue': {} }, size: "sm", 'aria-label': "Screen in the preview", modelValue: (__VLS_unwrap(view, {})),
            }));
            const __VLS_15 = __VLS_14({
                ...{ 'onUpdate:modelValue': {} },
                size: "sm",
                'aria-label': "Screen in the preview",
                modelValue: (__VLS_unwrap(view, {})),
            }, ...__VLS_functionalComponentArgsRest(__VLS_14));
            let __VLS_18;
            const __VLS_19 = {
                /** @type {typeof __VLS_18.'update:modelValue'} */
                'onUpdate:modelValue': ((next) => __VLS_unwrap(show, {})(next)),
            };
            void __VLS_19;
            var __VLS_16;
            var __VLS_17;
            const { default: __VLS_20 } = __VLS_nonNull(__VLS_16.slots);
            const __VLS_21 = __VLS_tryAsConstant((__VLS_unwrap(views, {})));
            for (const [option] of __VLS_vFor(__VLS_nonNull(__VLS_21))) {
                let __VLS_22;
                /** @ts-ignore @type { | typeof GhostSegmentedControlItem | typeof GhostSegmentedControlItem} */
                GhostSegmentedControlItem;
                // @ts-ignore
                const __VLS_23 = __VLS_asFunctionalComponent1(__VLS_22, new __VLS_22({
                    // @ts-ignore
                    key: (option.value), value: (option.value),
                }));
                const __VLS_24 = __VLS_23({
                    key: (option.value),
                    value: (option.value),
                }, ...__VLS_functionalComponentArgsRest(__VLS_23));
                var __VLS_25;
                const { default: __VLS_27 } = __VLS_nonNull(__VLS_25.slots);
                (option.label);
                // @ts-ignore
                [ready, wide, wide, views, view, show, size,];
                // @ts-ignore
                [];
            }
            // @ts-ignore
            [];
            let __VLS_28;
            /** @ts-ignore @type { | typeof GhostSegmentedControl | typeof GhostSegmentedControl} */
            GhostSegmentedControl;
            // @ts-ignore
            const __VLS_29 = __VLS_asFunctionalComponent1(__VLS_28, new __VLS_28({
                // @ts-ignore
                modelValue: (__VLS_unwrap(size, {})), size: "sm", 'aria-label': "Width of the preview",
            }));
            const __VLS_30 = __VLS_29({
                modelValue: (__VLS_unwrap(size, {})),
                size: "sm",
                'aria-label': "Width of the preview",
            }, ...__VLS_functionalComponentArgsRest(__VLS_29));
            var __VLS_31;
            const { default: __VLS_33 } = __VLS_nonNull(__VLS_31.slots);
            let __VLS_34;
            /** @ts-ignore @type { | typeof GhostSegmentedControlItem | typeof GhostSegmentedControlItem} */
            GhostSegmentedControlItem;
            // @ts-ignore
            const __VLS_35 = __VLS_asFunctionalComponent1(__VLS_34, new __VLS_34({
                // @ts-ignore
                value: "desktop",
            }));
            const __VLS_36 = __VLS_35({
                value: "desktop",
            }, ...__VLS_functionalComponentArgsRest(__VLS_35));
            var __VLS_37;
            const { default: __VLS_39 } = __VLS_nonNull(__VLS_37.slots);
            // @ts-ignore
            [size,];
            let __VLS_40;
            /** @ts-ignore @type { | typeof GhostSegmentedControlItem | typeof GhostSegmentedControlItem} */
            GhostSegmentedControlItem;
            // @ts-ignore
            const __VLS_41 = __VLS_asFunctionalComponent1(__VLS_40, new __VLS_40({
                // @ts-ignore
                value: "phone",
            }));
            const __VLS_42 = __VLS_41({
                value: "phone",
            }, ...__VLS_functionalComponentArgsRest(__VLS_41));
            var __VLS_43;
            const { default: __VLS_45 } = __VLS_nonNull(__VLS_43.slots);
            // @ts-ignore
            [];
            // @ts-ignore
            [];
        }
        let __VLS_46;
        /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
        GhostButton;
        // @ts-ignore
        const __VLS_47 = __VLS_asFunctionalComponent1(__VLS_46, new __VLS_46({
            // @ts-ignore
            ...{ 'onClick': {} }, ...{ class: "theme-studio__skip" }, variant: "outline", tone: "neutral", size: "sm",
        }));
        const __VLS_48 = __VLS_47({
            ...{ 'onClick': {} },
            ...{ class: "theme-studio__skip" },
            variant: "outline",
            tone: "neutral",
            size: "sm",
        }, ...__VLS_functionalComponentArgsRest(__VLS_47));
        let __VLS_51;
        const __VLS_52 = {
            /** @type {typeof __VLS_51.click} */
            onClick: (skipPreview),
        };
        void __VLS_52;
        /** @type {__VLS_StyleScopedClasses['theme-studio__skip']} */ ;
        var __VLS_49;
        var __VLS_50;
        const { default: __VLS_53 } = __VLS_nonNull(__VLS_49.slots);
        // @ts-ignore
        [];
        __VLS_asFunctionalElement1(__VLS_intrinsics.iframe, __VLS_intrinsics.iframe)({
            ...{ onLoad: (__VLS_unwrap(onLoad, {})) },
            ref: "frame",
            ...{ class: "theme-studio__frame" },
            src: (`${__VLS_unwrap(THEME_PREVIEW_PATH, {})}${__VLS_unwrap(themePreviewHash, {})('overview')}`),
            title: (`${__VLS_unwrap(viewTitle, {})}, a screen in your theme`),
        });
        /** @type {__VLS_StyleScopedClasses['theme-studio__frame']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "theme-studio__notices" },
        });
        /** @type {__VLS_StyleScopedClasses['theme-studio__notices']} */ ;
        const __VLS_54 = OpenedNotice;
        // @ts-ignore
        const __VLS_55 = __VLS_asFunctionalComponent1(__VLS_54, new __VLS_54({
            // @ts-ignore
            studio: (__VLS_unwrap(studio, {})),
        }));
        const __VLS_56 = __VLS_55({
            studio: (__VLS_unwrap(studio, {})),
        }, ...__VLS_functionalComponentArgsRest(__VLS_55));
        if (problemTitle.value) {
            let __VLS_59;
            /** @ts-ignore @type { | typeof GhostInlineAlert | typeof GhostInlineAlert} */
            GhostInlineAlert;
            // @ts-ignore
            const __VLS_60 = __VLS_asFunctionalComponent1(__VLS_59, new __VLS_59({
                // @ts-ignore
                tone: "danger", headingLevel: (2),
            }));
            const __VLS_61 = __VLS_60({
                tone: "danger",
                headingLevel: (2),
            }, ...__VLS_functionalComponentArgsRest(__VLS_60));
            var __VLS_62;
            const { default: __VLS_64 } = __VLS_nonNull(__VLS_62.slots);
            {
                const { title: __VLS_65 } = __VLS_nonNull(__VLS_62.slots);
                (problemTitle.value);
                // @ts-ignore
                [studio, onLoad, THEME_PREVIEW_PATH, themePreviewHash, viewTitle, problemTitle, problemTitle,];
            }
            if (otherProblems.value.length > 0) {
                {
                    const { message: __VLS_66 } = __VLS_nonNull(__VLS_62.slots);
                    const __VLS_67 = __VLS_tryAsConstant((otherProblems.value));
                    for (const [problem, index] of __VLS_vFor(__VLS_nonNull(__VLS_67))) {
                        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
                            key: (index),
                        });
                        (problem.message);
                        // @ts-ignore
                        [otherProblems, otherProblems,];
                    }
                    // @ts-ignore
                    [];
                }
            }
            if (problemIds.value.length > 0) {
                {
                    const { actions: __VLS_68 } = __VLS_nonNull(__VLS_62.slots);
                    const __VLS_69 = __VLS_tryAsConstant((problemIds.value));
                    for (const [id] of __VLS_vFor(__VLS_nonNull(__VLS_69))) {
                        let __VLS_70;
                        /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
                        GhostButton;
                        // @ts-ignore
                        const __VLS_71 = __VLS_asFunctionalComponent1(__VLS_70, new __VLS_70({
                            // @ts-ignore
                            ...{ 'onClick': {} }, key: (id), variant: "outline", tone: "neutral", size: "sm",
                        }));
                        const __VLS_72 = __VLS_71({
                            ...{ 'onClick': {} },
                            key: (id),
                            variant: "outline",
                            tone: "neutral",
                            size: "sm",
                        }, ...__VLS_functionalComponentArgsRest(__VLS_71));
                        let __VLS_75;
                        const __VLS_76 = {
                            /** @type {typeof __VLS_75.click} */
                            onClick: (...[$event]) => {
                                void $event;
                                if (!(ready.value))
                                    throw 0;
                                if (!(problemTitle.value))
                                    throw 0;
                                if (!(problemIds.value.length > 0))
                                    throw 0;
                                return (goToSetting(id));
                                // @ts-ignore
                                [problemIds, problemIds,];
                            },
                        };
                        void __VLS_76;
                        var __VLS_73;
                        var __VLS_74;
                        const { default: __VLS_77 } = __VLS_nonNull(__VLS_73.slots);
                        (__VLS_unwrap(findControl, {})(id)?.label);
                        // @ts-ignore
                        [findControl,];
                        // @ts-ignore
                        [];
                    }
                    // @ts-ignore
                    [];
                }
            }
            // @ts-ignore
            [];
        }
    }
    if (ready.value && wide.value && settingsOpen.value) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.section, __VLS_intrinsics.section)({
            id: "theme-settings",
            ...{ class: "theme-studio__settings" },
            'aria-labelledby': "theme-settings-title",
        });
        /** @type {__VLS_StyleScopedClasses['theme-studio__settings']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.h2, __VLS_intrinsics.h2)({
            id: "theme-settings-title",
            ...{ class: "theme-studio__settings-title" },
            tabindex: "-1",
        });
        /** @type {__VLS_StyleScopedClasses['theme-studio__settings-title']} */ ;
        const __VLS_78 = SettingsPanel;
        // @ts-ignore
        const __VLS_79 = __VLS_asFunctionalComponent1(__VLS_78, new __VLS_78({
            // @ts-ignore
            ...{ 'onMode': {} }, open: (__VLS_unwrap(openSections, {})), query: (__VLS_unwrap(query, {})), studio: (__VLS_unwrap(studio, {})),
        }));
        const __VLS_80 = __VLS_79({
            ...{ 'onMode': {} },
            open: (__VLS_unwrap(openSections, {})),
            query: (__VLS_unwrap(query, {})),
            studio: (__VLS_unwrap(studio, {})),
        }, ...__VLS_functionalComponentArgsRest(__VLS_79));
        let __VLS_83;
        const __VLS_84 = {
            /** @type {typeof __VLS_83.mode} */
            onMode: ((next) => (mode.value = next)),
        };
        void __VLS_84;
        var __VLS_81;
        var __VLS_82;
    }
    if (ready.value && !wide.value) {
        let __VLS_85;
        /** @ts-ignore @type { | typeof GhostDrawer | typeof GhostDrawer} */
        GhostDrawer;
        // @ts-ignore
        const __VLS_86 = __VLS_asFunctionalComponent1(__VLS_85, new __VLS_85({
            // @ts-ignore
            open: (settingsOpen.value), side: "bottom", modal: (false),
        }));
        const __VLS_87 = __VLS_86({
            open: (settingsOpen.value),
            side: "bottom",
            modal: (false),
        }, ...__VLS_functionalComponentArgsRest(__VLS_86));
        var __VLS_88;
        const { default: __VLS_90 } = __VLS_nonNull(__VLS_88.slots);
        let __VLS_91;
        /** @ts-ignore @type { | typeof GhostDrawerContent | typeof GhostDrawerContent} */
        GhostDrawerContent;
        // @ts-ignore
        const __VLS_92 = __VLS_asFunctionalComponent1(__VLS_91, new __VLS_91({
            // @ts-ignore
            id: "theme-settings", ...{ class: "theme-studio__drawer" }, portal: (false), closeOnOutsideClick: (false), initialFocus: (firstFocus),
        }));
        const __VLS_93 = __VLS_92({
            id: "theme-settings",
            ...{ class: "theme-studio__drawer" },
            portal: (false),
            closeOnOutsideClick: (false),
            initialFocus: (firstFocus),
        }, ...__VLS_functionalComponentArgsRest(__VLS_92));
        /** @type {__VLS_StyleScopedClasses['theme-studio__drawer']} */ ;
        var __VLS_94;
        const { default: __VLS_96 } = __VLS_nonNull(__VLS_94.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "theme-studio__drawer-header" },
        });
        /** @type {__VLS_StyleScopedClasses['theme-studio__drawer-header']} */ ;
        let __VLS_97;
        /** @ts-ignore @type { | typeof GhostDrawerTitle | typeof GhostDrawerTitle} */
        GhostDrawerTitle;
        // @ts-ignore
        const __VLS_98 = __VLS_asFunctionalComponent1(__VLS_97, new __VLS_97({
            // @ts-ignore
            as: "h2", ...{ class: "theme-studio__settings-title" }, tabindex: "-1",
        }));
        const __VLS_99 = __VLS_98({
            as: "h2",
            ...{ class: "theme-studio__settings-title" },
            tabindex: "-1",
        }, ...__VLS_functionalComponentArgsRest(__VLS_98));
        /** @type {__VLS_StyleScopedClasses['theme-studio__settings-title']} */ ;
        var __VLS_100;
        const { default: __VLS_102 } = __VLS_nonNull(__VLS_100.slots);
        // @ts-ignore
        [ready, ready, settingsOpen, settingsOpen, wide, wide, mode, studio, openSections, query,];
        let __VLS_103;
        /** @ts-ignore @type { | typeof GhostDrawerClose | typeof GhostDrawerClose} */
        GhostDrawerClose;
        // @ts-ignore
        const __VLS_104 = __VLS_asFunctionalComponent1(__VLS_103, new __VLS_103({
            // @ts-ignore
            as: (__VLS_unwrap(GhostButton, {})), variant: "ghost", tone: "neutral", size: "sm",
        }));
        const __VLS_105 = __VLS_104({
            as: (__VLS_unwrap(GhostButton, {})),
            variant: "ghost",
            tone: "neutral",
            size: "sm",
        }, ...__VLS_functionalComponentArgsRest(__VLS_104));
        var __VLS_106;
        const { default: __VLS_108 } = __VLS_nonNull(__VLS_106.slots);
        // @ts-ignore
        [GhostButton,];
        const __VLS_109 = SettingsPanel;
        // @ts-ignore
        const __VLS_110 = __VLS_asFunctionalComponent1(__VLS_109, new __VLS_109({
            // @ts-ignore
            ...{ 'onMode': {} }, open: (__VLS_unwrap(openSections, {})), query: (__VLS_unwrap(query, {})), studio: (__VLS_unwrap(studio, {})),
        }));
        const __VLS_111 = __VLS_110({
            ...{ 'onMode': {} },
            open: (__VLS_unwrap(openSections, {})),
            query: (__VLS_unwrap(query, {})),
            studio: (__VLS_unwrap(studio, {})),
        }, ...__VLS_functionalComponentArgsRest(__VLS_110));
        let __VLS_114;
        const __VLS_115 = {
            /** @type {typeof __VLS_114.mode} */
            onMode: ((next) => (mode.value = next)),
        };
        void __VLS_115;
        var __VLS_112;
        var __VLS_113;
        // @ts-ignore
        [mode, studio, openSections, query,];
        // @ts-ignore
        [];
    }
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        ...{ class: "theme-studio__message" },
        role: "status",
    });
    /** @type {__VLS_StyleScopedClasses['theme-studio__message']} */ ;
    (__VLS_unwrap(message, {}));
    // @ts-ignore
    [message,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({
    __typeProps: {},
});
export default {};
