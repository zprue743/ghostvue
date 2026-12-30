import { computed, onBeforeUnmount, onMounted, ref, useTemplateRef } from 'vue';
import { GhostAccordion, GhostAccordionContent, GhostAccordionItem, GhostAccordionTrigger, GhostBadge, GhostField, GhostFieldDescription, GhostFieldLabel, GhostInput, } from '@ghostvue/themes';
import { searchControls } from '../controls';
import { readSetting, startingPoints, } from '../settings';
import SettingRow from './SettingRow.vue';
import StudioSelect from './StudioSelect.vue';
const { defineProps, defineEmits, defineModel, } = {};
const props = defineProps();
const emit = defineEmits();
const { state, shown, problems, changed } = props.studio;
const startOptions = Object.keys(startingPoints).map((id) => ({
    value: id,
    label: startingPoints[id].label,
}));
const start = computed({
    get: () => state.value.start,
    set: (id) => {
        props.studio.startFrom(id);
    },
});
const query = defineModel('query', { required: true });
const searching = computed(() => query.value.trim() !== '');
const sections = computed(() => searchControls(query.value));
const found = computed(() => sections.value.reduce((sum, section) => sum + idsOf(section).length, 0));
/** Open sections. A search opens all that it finds, and leaves these alone. */
const open = defineModel('open', { required: true });
const openNow = computed({
    get: () => searching.value ? sections.value.map(({ id }) => id) : open.value,
    set: (ids) => {
        if (!searching.value)
            open.value = ids;
    },
});
function idsOf({ groups }) {
    return groups.flatMap(({ controls }) => controls.map(({ id }) => id));
}
function changesIn(section) {
    return idsOf(section).filter((id) => changed.value.has(id)).length;
}
function changeExactColor(id, mode, color) {
    emit('mode', mode);
    props.studio.setExactColor(id, mode, color);
}
function problemOf(id) {
    return problems.value.find(({ ids }) => ids.includes(id))?.message;
}
const panel = useTemplateRef('panel');
/** Below this width in rem, words in options side by side would break. */
const ROOM_FOR_OPTIONS = 21;
const narrow = ref(false);
let sizes;
onMounted(() => {
    const root = document.documentElement;
    sizes = new ResizeObserver(([entry]) => {
        if (!entry)
            return;
        const rem = Number.parseFloat(getComputedStyle(root).fontSize);
        narrow.value = entry.contentRect.width < ROOM_FOR_OPTIONS * rem;
    });
    if (panel.value)
        sizes.observe(panel.value);
});
onBeforeUnmount(() => {
    sizes?.disconnect();
});
let __VLS_modelEmit;
const __VLS_ctx = {
    ...{},
    ...{},
    ...{},
    ...{},
};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(searching, {});
    __VLS_withDotValue(found, {});
    __VLS_withDotValue(state, {});
    __VLS_withDotValue(changed, {});
    __VLS_withDotValue(shown, {});
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ref: "panel",
        ...{ class: "theme-studio-panel" },
    });
    /** @type {__VLS_StyleScopedClasses['theme-studio-panel']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostField | typeof GhostField} */
    GhostField;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
    // @ts-ignore
    }));
    const __VLS_2 = __VLS_1({}, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    {
        const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
        const [{ control: field, labelId }] = __VLS_vSlot(__VLS_nonNull(__VLS_5));
        let __VLS_6;
        /** @ts-ignore @type { | typeof GhostFieldLabel | typeof GhostFieldLabel} */
        GhostFieldLabel;
        // @ts-ignore
        const __VLS_7 = __VLS_asFunctionalComponent1(__VLS_6, new __VLS_6({
            // @ts-ignore
            as: "span",
        }));
        const __VLS_8 = __VLS_7({
            as: "span",
        }, ...__VLS_functionalComponentArgsRest(__VLS_7));
        var __VLS_9;
        const { default: __VLS_11 } = __VLS_nonNull(__VLS_9.slots);
        const __VLS_12 = StudioSelect;
        // @ts-ignore
        const __VLS_13 = __VLS_asFunctionalComponent1(__VLS_12, new __VLS_12({
            // @ts-ignore
            ...(field), modelValue: (__VLS_unwrap(start, {})), 'aria-labelledby': (labelId), options: (__VLS_unwrap(startOptions, {})),
        }));
        const __VLS_14 = __VLS_13({
            ...(field),
            modelValue: (__VLS_unwrap(start, {})),
            'aria-labelledby': (labelId),
            options: (__VLS_unwrap(startOptions, {})),
        }, ...__VLS_functionalComponentArgsRest(__VLS_13));
        let __VLS_17;
        /** @ts-ignore @type { | typeof GhostFieldDescription | typeof GhostFieldDescription} */
        GhostFieldDescription;
        // @ts-ignore
        const __VLS_18 = __VLS_asFunctionalComponent1(__VLS_17, new __VLS_17({
        // @ts-ignore
        }));
        const __VLS_19 = __VLS_18({}, ...__VLS_functionalComponentArgsRest(__VLS_18));
        var __VLS_20;
        const { default: __VLS_22 } = __VLS_nonNull(__VLS_20.slots);
        // @ts-ignore
        [start, startOptions,];
        // @ts-ignore
        [];
    }
    let __VLS_23;
    /** @ts-ignore @type { | typeof GhostInput} */
    GhostInput;
    // @ts-ignore
    const __VLS_24 = __VLS_asFunctionalComponent1(__VLS_23, new __VLS_23({
        // @ts-ignore
        modelValue: (__VLS_unwrap(query, {})), type: "search", size: "sm", block: true, 'aria-label': "Search settings", placeholder: "Search settings",
    }));
    const __VLS_25 = __VLS_24({
        modelValue: (__VLS_unwrap(query, {})),
        type: "search",
        size: "sm",
        block: true,
        'aria-label': "Search settings",
        placeholder: "Search settings",
    }, ...__VLS_functionalComponentArgsRest(__VLS_24));
    if (searching.value) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            ...{ class: "theme-studio-panel__found" },
            role: "status",
        });
        /** @type {__VLS_StyleScopedClasses['theme-studio-panel__found']} */ ;
        (found.value === 1
            ? '1 setting found'
            : `${found.value === 0 ? 'No' : String(found.value)} settings found`);
    }
    let __VLS_28;
    /** @ts-ignore @type { | typeof GhostAccordion | typeof GhostAccordion} */
    GhostAccordion;
    // @ts-ignore
    const __VLS_29 = __VLS_asFunctionalComponent1(__VLS_28, new __VLS_28({
        // @ts-ignore
        modelValue: (__VLS_unwrap(openNow, {})), type: "multiple", headingLevel: (3),
    }));
    const __VLS_30 = __VLS_29({
        modelValue: (__VLS_unwrap(openNow, {})),
        type: "multiple",
        headingLevel: (3),
    }, ...__VLS_functionalComponentArgsRest(__VLS_29));
    var __VLS_31;
    const { default: __VLS_33 } = __VLS_nonNull(__VLS_31.slots);
    const __VLS_34 = __VLS_tryAsConstant((__VLS_unwrap(sections, {})));
    for (const [section] of __VLS_vFor(__VLS_nonNull(__VLS_34))) {
        let __VLS_35;
        /** @ts-ignore @type { | typeof GhostAccordionItem | typeof GhostAccordionItem} */
        GhostAccordionItem;
        // @ts-ignore
        const __VLS_36 = __VLS_asFunctionalComponent1(__VLS_35, new __VLS_35({
            // @ts-ignore
            key: (section.id), value: (section.id),
        }));
        const __VLS_37 = __VLS_36({
            key: (section.id),
            value: (section.id),
        }, ...__VLS_functionalComponentArgsRest(__VLS_36));
        var __VLS_38;
        const { default: __VLS_40 } = __VLS_nonNull(__VLS_38.slots);
        let __VLS_41;
        /** @ts-ignore @type { | typeof GhostAccordionTrigger | typeof GhostAccordionTrigger} */
        GhostAccordionTrigger;
        // @ts-ignore
        const __VLS_42 = __VLS_asFunctionalComponent1(__VLS_41, new __VLS_41({
        // @ts-ignore
        }));
        const __VLS_43 = __VLS_42({}, ...__VLS_functionalComponentArgsRest(__VLS_42));
        var __VLS_44;
        const { default: __VLS_46 } = __VLS_nonNull(__VLS_44.slots);
        (section.title);
        if (changesIn(section) > 0) {
            let __VLS_47;
            /** @ts-ignore @type { | typeof GhostBadge | typeof GhostBadge} */
            GhostBadge;
            // @ts-ignore
            const __VLS_48 = __VLS_asFunctionalComponent1(__VLS_47, new __VLS_47({
                // @ts-ignore
                size: "sm", tone: "accent", variant: "soft",
            }));
            const __VLS_49 = __VLS_48({
                size: "sm",
                tone: "accent",
                variant: "soft",
            }, ...__VLS_functionalComponentArgsRest(__VLS_48));
            var __VLS_50;
            const { default: __VLS_52 } = __VLS_nonNull(__VLS_50.slots);
            (changesIn(section));
            // @ts-ignore
            [query, searching, found, found, found, openNow, sections,];
        }
        // @ts-ignore
        [];
        let __VLS_53;
        /** @ts-ignore @type { | typeof GhostAccordionContent | typeof GhostAccordionContent} */
        GhostAccordionContent;
        // @ts-ignore
        const __VLS_54 = __VLS_asFunctionalComponent1(__VLS_53, new __VLS_53({
            // @ts-ignore
            lazy: true,
        }));
        const __VLS_55 = __VLS_54({
            lazy: true,
        }, ...__VLS_functionalComponentArgsRest(__VLS_54));
        var __VLS_56;
        const { default: __VLS_58 } = __VLS_nonNull(__VLS_56.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "theme-studio-panel__section" },
        });
        /** @type {__VLS_StyleScopedClasses['theme-studio-panel__section']} */ ;
        if (section.help) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
                ...{ class: "theme-studio-panel__help" },
            });
            /** @type {__VLS_StyleScopedClasses['theme-studio-panel__help']} */ ;
            (section.help);
        }
        const __VLS_59 = __VLS_tryAsConstant((section.groups));
        for (const [group, index] of __VLS_vFor(__VLS_nonNull(__VLS_59))) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                key: (group.title ?? index),
                ...{ class: "theme-studio-panel__group" },
            });
            /** @type {__VLS_StyleScopedClasses['theme-studio-panel__group']} */ ;
            if (group.title) {
                __VLS_asFunctionalElement1(__VLS_intrinsics.h4, __VLS_intrinsics.h4)({});
                (group.title);
            }
            const __VLS_60 = __VLS_tryAsConstant((group.controls));
            for (const [control] of __VLS_vFor(__VLS_nonNull(__VLS_60))) {
                const __VLS_61 = SettingRow;
                // @ts-ignore
                const __VLS_62 = __VLS_asFunctionalComponent1(__VLS_61, new __VLS_61({
                    // @ts-ignore
                    ...{ 'onChange': {} }, ...{ 'onReset': {} }, ...{ 'onExactColor': {} }, key: (control.id), control: (control), value: (__VLS_unwrap(readSetting, {})(state.value.settings, control.id)), changed: (changed.value.has(control.id)), problem: (problemOf(control.id)), colors: (shown.value?.colors ?? {}), shownValue: (shown.value && __VLS_unwrap(readSetting, {})(shown.value.settings, control.id)), narrow: (__VLS_unwrap(narrow, {})),
                }));
                const __VLS_63 = __VLS_62({
                    ...{ 'onChange': {} },
                    ...{ 'onReset': {} },
                    ...{ 'onExactColor': {} },
                    key: (control.id),
                    control: (control),
                    value: (__VLS_unwrap(readSetting, {})(state.value.settings, control.id)),
                    changed: (changed.value.has(control.id)),
                    problem: (problemOf(control.id)),
                    colors: (shown.value?.colors ?? {}),
                    shownValue: (shown.value && __VLS_unwrap(readSetting, {})(shown.value.settings, control.id)),
                    narrow: (__VLS_unwrap(narrow, {})),
                }, ...__VLS_functionalComponentArgsRest(__VLS_62));
                let __VLS_66;
                const __VLS_67 = {
                    /** @type {typeof __VLS_66.change} */
                    onChange: ((value) => __VLS_ctx.studio.set(control.id, value)),
                };
                void __VLS_67;
                const __VLS_68 = {
                    /** @type {typeof __VLS_66.reset} */
                    onReset: (...[$event]) => {
                        void $event;
                        return (__VLS_ctx.studio.reset(control.id));
                        // @ts-ignore
                        [readSetting, readSetting, state, changed, shown, shown, shown, narrow, studio, studio,];
                    },
                };
                void __VLS_68;
                const __VLS_69 = {
                    /** @type {typeof __VLS_66.exactColor} */
                    onExactColor: ((mode, color) => changeExactColor(control.id, mode, color)),
                };
                void __VLS_69;
                var __VLS_64;
                var __VLS_65;
                // @ts-ignore
                [];
            }
            // @ts-ignore
            [];
        }
        // @ts-ignore
        [];
        // @ts-ignore
        [];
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
const __VLS_export = (await import('vue')).defineComponent({
    __typeEmits: {},
    __typeProps: {},
});
export default {};
