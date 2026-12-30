import { nextTick, ref, useTemplateRef } from 'vue';
import { GhostButton, GhostTabs, GhostTabsContent, GhostTabsList, GhostTabsTrigger, GhostTextarea, } from '@ghostvue/themes';
const files = ref([
    { id: 'readme', name: 'readme.md', text: 'Install the package, then…' },
    { id: 'changes', name: 'changes.md', text: '- Tabs can be closed.' },
    { id: 'tasks', name: 'tasks.md', text: '- Review the release notes.' },
]);
const selected = ref('readme');
const root = useTemplateRef('root');
const strip = useTemplateRef('strip');
const newTab = useTemplateRef('newTab');
const selectedTab = () => strip.value?.element?.querySelector('[aria-selected="true"]');
/** The strip scrolls. Focusing a tab reveals it, selecting one in code does not. */
function reveal() {
    selectedTab()?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
}
let created = 0;
async function open() {
    created += 1;
    const id = `note-${String(created)}`;
    files.value.push({ id, name: `${id}.md`, text: '' });
    selected.value = id;
    await nextTick();
    reveal();
}
async function close(id) {
    const index = files.value.findIndex((file) => file.id === id);
    if (index < 0)
        return;
    const isSelected = selected.value === id;
    // Look before the update: it removes the element with focus.
    const focused = document.activeElement;
    const panel = root.value?.querySelector('[role="tabpanel"]:not([hidden])');
    const losesFocus = [strip.value?.element, isSelected ? panel : null].some((part) => part?.contains(focused));
    files.value.splice(index, 1);
    if (isSelected) {
        // The tab that takes its place, or the last one.
        selected.value = (files.value[index] ?? files.value.at(-1))?.id ?? '';
    }
    await nextTick();
    reveal();
    if (losesFocus)
        (selectedTab() ?? newTab.value)?.focus();
}
function onKeydown(event, id) {
    if (event.key !== 'Delete')
        return;
    event.preventDefault();
    void close(id);
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(files, {});
    void {};
    /** @type {__VLS_StyleScopedClasses['open-files__close']} */ ;
    /** @type {__VLS_StyleScopedClasses['open-files__panel']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ref: "root",
        ...{ class: "open-files" },
    });
    /** @type {__VLS_StyleScopedClasses['open-files']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostTabs | typeof GhostTabs} */
    GhostTabs;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        modelValue: (__VLS_unwrap(selected, {})),
    }));
    const __VLS_2 = __VLS_1({
        modelValue: (__VLS_unwrap(selected, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "open-files__bar" },
    });
    /** @type {__VLS_StyleScopedClasses['open-files__bar']} */ ;
    if (files.value.length > 0) {
        let __VLS_6;
        /** @ts-ignore @type { | typeof GhostTabsList | typeof GhostTabsList} */
        GhostTabsList;
        // @ts-ignore
        const __VLS_7 = __VLS_asFunctionalComponent1(__VLS_6, new __VLS_6({
            // @ts-ignore
            ref: "strip", 'aria-label': "Open files", ...{ class: "open-files__strip" },
        }));
        const __VLS_8 = __VLS_7({
            ref: "strip",
            'aria-label': "Open files",
            ...{ class: "open-files__strip" },
        }, ...__VLS_functionalComponentArgsRest(__VLS_7));
        /** @type {__VLS_StyleScopedClasses['open-files__strip']} */ ;
        var __VLS_9;
        const { default: __VLS_11 } = __VLS_nonNull(__VLS_9.slots);
        const __VLS_12 = __VLS_tryAsConstant((files.value));
        for (const [file] of __VLS_vFor(__VLS_nonNull(__VLS_12))) {
            let __VLS_13;
            /** @ts-ignore @type { | typeof GhostTabsTrigger | typeof GhostTabsTrigger} */
            GhostTabsTrigger;
            // @ts-ignore
            const __VLS_14 = __VLS_asFunctionalComponent1(__VLS_13, new __VLS_13({
                // @ts-ignore
                ...{ 'onKeydown': {} }, key: (file.id), value: (file.id), ...{ class: "open-files__tab" }, 'aria-keyshortcuts': "Delete",
            }));
            const __VLS_15 = __VLS_14({
                ...{ 'onKeydown': {} },
                key: (file.id),
                value: (file.id),
                ...{ class: "open-files__tab" },
                'aria-keyshortcuts': "Delete",
            }, ...__VLS_functionalComponentArgsRest(__VLS_14));
            let __VLS_18;
            const __VLS_19 = {
                /** @type {typeof __VLS_18.keydown} */
                onKeydown: (...[$event]) => {
                    void $event;
                    if (!(files.value.length > 0))
                        throw 0;
                    return (onKeydown($event, file.id));
                    // @ts-ignore
                    [selected, files, files,];
                },
            };
            void __VLS_19;
            /** @type {__VLS_StyleScopedClasses['open-files__tab']} */ ;
            var __VLS_16;
            var __VLS_17;
            const { default: __VLS_20 } = __VLS_nonNull(__VLS_16.slots);
            (file.name);
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                ...{ onMousedown: () => { } },
                ...{ onClick: (...[$event]) => {
                        void $event;
                        if (!(files.value.length > 0))
                            throw 0;
                        return (close(file.id));
                        // @ts-ignore
                        [];
                    } },
                ...{ class: "open-files__close" },
                'aria-hidden': "true",
            });
            /** @type {__VLS_StyleScopedClasses['open-files__close']} */ ;
            // @ts-ignore
            [];
            // @ts-ignore
            [];
        }
        // @ts-ignore
        [];
    }
    let __VLS_21;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_22 = __VLS_asFunctionalComponent1(__VLS_21, new __VLS_21({
        // @ts-ignore
        ...{ 'onClick': {} }, ref: "newTab", variant: "ghost", ...{ class: "open-files__new" },
    }));
    const __VLS_23 = __VLS_22({
        ...{ 'onClick': {} },
        ref: "newTab",
        variant: "ghost",
        ...{ class: "open-files__new" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_22));
    let __VLS_26;
    const __VLS_27 = {
        /** @type {typeof __VLS_26.click} */
        onClick: (open),
    };
    void __VLS_27;
    /** @type {__VLS_StyleScopedClasses['open-files__new']} */ ;
    var __VLS_24;
    var __VLS_25;
    const { default: __VLS_28 } = __VLS_nonNull(__VLS_24.slots);
    // @ts-ignore
    [];
    const __VLS_29 = __VLS_tryAsConstant((files.value));
    for (const [file] of __VLS_vFor(__VLS_nonNull(__VLS_29))) {
        let __VLS_30;
        /** @ts-ignore @type { | typeof GhostTabsContent | typeof GhostTabsContent} */
        GhostTabsContent;
        // @ts-ignore
        const __VLS_31 = __VLS_asFunctionalComponent1(__VLS_30, new __VLS_30({
            // @ts-ignore
            key: (file.id), value: (file.id), ...{ class: "open-files__panel" }, lazy: true,
        }));
        const __VLS_32 = __VLS_31({
            key: (file.id),
            value: (file.id),
            ...{ class: "open-files__panel" },
            lazy: true,
        }, ...__VLS_functionalComponentArgsRest(__VLS_31));
        /** @type {__VLS_StyleScopedClasses['open-files__panel']} */ ;
        var __VLS_33;
        const { default: __VLS_35 } = __VLS_nonNull(__VLS_33.slots);
        let __VLS_36;
        /** @ts-ignore @type { | typeof GhostTextarea} */
        GhostTextarea;
        // @ts-ignore
        const __VLS_37 = __VLS_asFunctionalComponent1(__VLS_36, new __VLS_36({
            // @ts-ignore
            modelValue: (file.text), 'aria-label': (`Text of ${file.name}`), rows: (3),
        }));
        const __VLS_38 = __VLS_37({
            modelValue: (file.text),
            'aria-label': (`Text of ${file.name}`),
            rows: (3),
        }, ...__VLS_functionalComponentArgsRest(__VLS_37));
        let __VLS_41;
        /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
        GhostButton;
        // @ts-ignore
        const __VLS_42 = __VLS_asFunctionalComponent1(__VLS_41, new __VLS_41({
            // @ts-ignore
            ...{ 'onClick': {} }, size: "sm", variant: "outline", ...{ class: "open-files__action" },
        }));
        const __VLS_43 = __VLS_42({
            ...{ 'onClick': {} },
            size: "sm",
            variant: "outline",
            ...{ class: "open-files__action" },
        }, ...__VLS_functionalComponentArgsRest(__VLS_42));
        let __VLS_46;
        const __VLS_47 = {
            /** @type {typeof __VLS_46.click} */
            onClick: (...[$event]) => {
                void $event;
                return (close(file.id));
                // @ts-ignore
                [files,];
            },
        };
        void __VLS_47;
        /** @type {__VLS_StyleScopedClasses['open-files__action']} */ ;
        var __VLS_44;
        var __VLS_45;
        const { default: __VLS_48 } = __VLS_nonNull(__VLS_44.slots);
        (file.name);
        // @ts-ignore
        [];
        // @ts-ignore
        [];
        // @ts-ignore
        [];
    }
    // @ts-ignore
    [];
    if (files.value.length === 0) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            ...{ class: "open-files__empty" },
        });
        /** @type {__VLS_StyleScopedClasses['open-files__empty']} */ ;
    }
    // @ts-ignore
    [files,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
