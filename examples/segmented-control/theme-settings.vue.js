import { onMounted, ref, useTemplateRef } from 'vue';
import '@ghostvue/themes/calm.css';
import '@ghostvue/themes/mono.css';
import { GhostButton, GhostSegmentedControl, GhostSegmentedControlItem, startThemeTransition, } from '@ghostvue/themes';
const settings = [
    {
        key: 'theme',
        label: 'Palette',
        options: { default: 'Default', calm: 'Calm', mono: 'Mono' },
    },
    {
        key: 'mode',
        label: 'Mode',
        options: { auto: 'System', light: 'Light', dark: 'Dark' },
    },
    {
        key: 'density',
        label: 'Density',
        options: { auto: 'Palette', compact: 'Compact', spacious: 'Spacious' },
    },
];
const storageKey = 'appearance';
const defaults = { theme: 'default', mode: 'auto', density: 'auto' };
const choice = ref({ ...defaults });
// This demo styles one card. In your app, use `document.documentElement`.
const host = useTemplateRef('host');
/** The attributes of a choice. `null` removes one. */
function toTarget({ theme, mode, density }) {
    return {
        theme,
        mode: mode === 'auto' ? null : mode,
        density: density === 'auto' ? null : density,
    };
}
function change(next) {
    choice.value = { ...choice.value, ...next };
    if (host.value)
        void startThemeTransition(host.value, toTarget(choice.value));
    try {
        localStorage.setItem(storageKey, JSON.stringify(choice.value));
    }
    catch {
        // Storage can be blocked. The choice then lasts until the page closes.
    }
}
/** The stored choice, without values that this version does not offer. */
function readStored() {
    try {
        const stored = JSON.parse(localStorage.getItem(storageKey) ?? '{}');
        return Object.fromEntries(settings
            .map(({ key, options }) => [key, stored[key], options])
            .filter(([, value, options]) => value && Object.hasOwn(options, value)));
    }
    catch {
        return {};
    }
}
onMounted(() => {
    choice.value = { ...defaults, ...readStored() };
    // Only for the card, and without a crossfade: your app's inline script sets
    // these attributes before the first paint.
    for (const [key, value] of Object.entries(toTarget(choice.value))) {
        if (value)
            host.value?.setAttribute(`data-ghost-${key}`, value);
    }
});
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(choice, {});
    void {};
    __VLS_asFunctionalElement1(__VLS_intrinsics.section, __VLS_intrinsics.section)({
        ref: "host",
        ...{ class: "ghost-theme settings" },
        'aria-label': "Appearance",
    });
    /** @type {__VLS_StyleScopedClasses['ghost-theme']} */ ;
    /** @type {__VLS_StyleScopedClasses['settings']} */ ;
    const __VLS_0 = __VLS_tryAsConstant((__VLS_unwrap(settings, {})));
    for (const [{ key, label, options }] of __VLS_vFor(__VLS_nonNull(__VLS_0))) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            key: (key),
            ...{ class: "row" },
        });
        /** @type {__VLS_StyleScopedClasses['row']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            id: (`appearance-${key}`),
        });
        (label);
        let __VLS_1;
        /** @ts-ignore @type { | typeof GhostSegmentedControl | typeof GhostSegmentedControl} */
        GhostSegmentedControl;
        // @ts-ignore
        const __VLS_2 = __VLS_asFunctionalComponent1(__VLS_1, new __VLS_1({
            // @ts-ignore
            ...{ 'onUpdate:modelValue': {} }, size: "sm", 'aria-labelledby': (`appearance-${key}`), modelValue: (choice.value[key]),
        }));
        const __VLS_3 = __VLS_2({
            ...{ 'onUpdate:modelValue': {} },
            size: "sm",
            'aria-labelledby': (`appearance-${key}`),
            modelValue: (choice.value[key]),
        }, ...__VLS_functionalComponentArgsRest(__VLS_2));
        let __VLS_6;
        const __VLS_7 = {
            /** @type {typeof __VLS_6.'update:modelValue'} */
            'onUpdate:modelValue': ((next) => change({ [key]: next })),
        };
        void __VLS_7;
        var __VLS_4;
        var __VLS_5;
        const { default: __VLS_8 } = __VLS_nonNull(__VLS_4.slots);
        const __VLS_9 = __VLS_tryAsConstant((options));
        for (const [text, value] of __VLS_vFor(__VLS_nonNull(__VLS_9))) {
            let __VLS_10;
            /** @ts-ignore @type { | typeof GhostSegmentedControlItem | typeof GhostSegmentedControlItem} */
            GhostSegmentedControlItem;
            // @ts-ignore
            const __VLS_11 = __VLS_asFunctionalComponent1(__VLS_10, new __VLS_10({
                // @ts-ignore
                key: (value), value: (value),
            }));
            const __VLS_12 = __VLS_11({
                key: (value),
                value: (value),
            }, ...__VLS_functionalComponentArgsRest(__VLS_11));
            var __VLS_13;
            const { default: __VLS_15 } = __VLS_nonNull(__VLS_13.slots);
            (text);
            // @ts-ignore
            [settings, choice,];
            // @ts-ignore
            [];
        }
        // @ts-ignore
        [];
        // @ts-ignore
        [];
    }
    let __VLS_16;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_17 = __VLS_asFunctionalComponent1(__VLS_16, new __VLS_16({
        // @ts-ignore
        ...{ 'onClick': {} }, variant: "outline", tone: "neutral", size: "sm",
    }));
    const __VLS_18 = __VLS_17({
        ...{ 'onClick': {} },
        variant: "outline",
        tone: "neutral",
        size: "sm",
    }, ...__VLS_functionalComponentArgsRest(__VLS_17));
    let __VLS_21;
    const __VLS_22 = {
        /** @type {typeof __VLS_21.click} */
        onClick: (...[$event]) => {
            void $event;
            return (change(__VLS_unwrap(defaults, {})));
            // @ts-ignore
            [defaults,];
        },
    };
    void __VLS_22;
    var __VLS_19;
    var __VLS_20;
    const { default: __VLS_23 } = __VLS_nonNull(__VLS_19.slots);
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
