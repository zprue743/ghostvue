import { computed, ref, shallowRef } from 'vue';
import { GhostButton, GhostDropdownMenu, GhostDropdownMenuContent, GhostDropdownMenuItem, GhostDropdownMenuTrigger, GhostSplitter, GhostSplitterHandle, GhostSplitterPanel, } from '@ghostvue/themes';
const messages = [
    {
        id: 'launch',
        from: 'Priya Shah',
        subject: 'Launch checklist',
        text: 'Two things are left: the pricing page and the support macros. I can take the macros if someone reviews them by Thursday.',
    },
    {
        id: 'invoice',
        from: 'Northwind Studio',
        subject: 'Invoice for March',
        text: 'The invoice for March is ready. It includes the extra workshop day that we agreed on in the last call.',
    },
    {
        id: 'interviews',
        from: 'Marcus Lee',
        subject: 'Interview notes',
        text: 'All five people found the export on their own. Three of them expected it in the file menu, so we should list it there too.',
    },
    {
        id: 'offsite',
        from: 'Hana Ito',
        subject: 'Offsite in June',
        text: 'The house by the lake is free in the second week of June. It has room for twelve, and the train takes ninety minutes.',
    },
];
const selectedId = shallowRef('launch');
const selected = computed(() => messages.find(({ id }) => id === selectedId.value));
// The size is the app's, so that the menu can set it without a drag.
const size = ref(40);
const collapsed = ref(false);
const layouts = [
    { label: 'Narrow list', size: 30, collapsed: false },
    { label: 'Even', size: 50, collapsed: false },
    { label: 'Wide list', size: 65, collapsed: false },
    { label: 'Message only', size: 40, collapsed: true },
];
function apply(layout) {
    collapsed.value = layout.collapsed;
    // A hidden list keeps the size it comes back to.
    if (!layout.collapsed)
        size.value = layout.size;
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(selectedId, {});
    __VLS_withDotValue(selected, {});
    void {};
    /** @type {__VLS_StyleScopedClasses['mail__list']} */ ;
    /** @type {__VLS_StyleScopedClasses['mail__list']} */ ;
    /** @type {__VLS_StyleScopedClasses['mail__list']} */ ;
    /** @type {__VLS_StyleScopedClasses['mail__list']} */ ;
    /** @type {__VLS_StyleScopedClasses['mail__list']} */ ;
    /** @type {__VLS_StyleScopedClasses['mail__list']} */ ;
    /** @type {__VLS_StyleScopedClasses['mail__message']} */ ;
    /** @type {__VLS_StyleScopedClasses['mail__message']} */ ;
    /** @type {__VLS_StyleScopedClasses['mail__message']} */ ;
    /** @type {__VLS_StyleScopedClasses['mail__list']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "mail" },
    });
    /** @type {__VLS_StyleScopedClasses['mail']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "mail__bar" },
    });
    /** @type {__VLS_StyleScopedClasses['mail__bar']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.strong, __VLS_intrinsics.strong)({});
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostDropdownMenu | typeof GhostDropdownMenu} */
    GhostDropdownMenu;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
    // @ts-ignore
    }));
    const __VLS_2 = __VLS_1({}, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    let __VLS_6;
    /** @ts-ignore @type { | typeof GhostDropdownMenuTrigger | typeof GhostDropdownMenuTrigger} */
    GhostDropdownMenuTrigger;
    // @ts-ignore
    const __VLS_7 = __VLS_asFunctionalComponent1(__VLS_6, new __VLS_6({
        // @ts-ignore
        as: (__VLS_unwrap(GhostButton, {})), size: "sm", variant: "outline",
    }));
    const __VLS_8 = __VLS_7({
        as: (__VLS_unwrap(GhostButton, {})),
        size: "sm",
        variant: "outline",
    }, ...__VLS_functionalComponentArgsRest(__VLS_7));
    var __VLS_9;
    const { default: __VLS_11 } = __VLS_nonNull(__VLS_9.slots);
    // @ts-ignore
    [GhostButton,];
    let __VLS_12;
    /** @ts-ignore @type { | typeof GhostDropdownMenuContent | typeof GhostDropdownMenuContent} */
    GhostDropdownMenuContent;
    // @ts-ignore
    const __VLS_13 = __VLS_asFunctionalComponent1(__VLS_12, new __VLS_12({
        // @ts-ignore
        placement: "bottom-end",
    }));
    const __VLS_14 = __VLS_13({
        placement: "bottom-end",
    }, ...__VLS_functionalComponentArgsRest(__VLS_13));
    var __VLS_15;
    const { default: __VLS_17 } = __VLS_nonNull(__VLS_15.slots);
    const __VLS_18 = __VLS_tryAsConstant((__VLS_unwrap(layouts, {})));
    for (const [layout] of __VLS_vFor(__VLS_nonNull(__VLS_18))) {
        let __VLS_19;
        /** @ts-ignore @type { | typeof GhostDropdownMenuItem | typeof GhostDropdownMenuItem} */
        GhostDropdownMenuItem;
        // @ts-ignore
        const __VLS_20 = __VLS_asFunctionalComponent1(__VLS_19, new __VLS_19({
            // @ts-ignore
            ...{ 'onSelect': {} }, key: (layout.label),
        }));
        const __VLS_21 = __VLS_20({
            ...{ 'onSelect': {} },
            key: (layout.label),
        }, ...__VLS_functionalComponentArgsRest(__VLS_20));
        let __VLS_24;
        const __VLS_25 = {
            /** @type {typeof __VLS_24.select} */
            onSelect: (...[$event]) => {
                void $event;
                return (apply(layout));
                // @ts-ignore
                [layouts,];
            },
        };
        void __VLS_25;
        var __VLS_22;
        var __VLS_23;
        const { default: __VLS_26 } = __VLS_nonNull(__VLS_22.slots);
        (layout.label);
        // @ts-ignore
        [];
        // @ts-ignore
        [];
    }
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    let __VLS_27;
    /** @ts-ignore @type { | typeof GhostSplitter | typeof GhostSplitter} */
    GhostSplitter;
    // @ts-ignore
    const __VLS_28 = __VLS_asFunctionalComponent1(__VLS_27, new __VLS_27({
        // @ts-ignore
        size: (__VLS_unwrap(size, {})), collapsed: (__VLS_unwrap(collapsed, {})), ...{ class: "mail__splitter" }, min: "110px", secondaryMin: "130px", collapsible: true,
    }));
    const __VLS_29 = __VLS_28({
        size: (__VLS_unwrap(size, {})),
        collapsed: (__VLS_unwrap(collapsed, {})),
        ...{ class: "mail__splitter" },
        min: "110px",
        secondaryMin: "130px",
        collapsible: true,
    }, ...__VLS_functionalComponentArgsRest(__VLS_28));
    /** @type {__VLS_StyleScopedClasses['mail__splitter']} */ ;
    var __VLS_30;
    const { default: __VLS_32 } = __VLS_nonNull(__VLS_30.slots);
    let __VLS_33;
    /** @ts-ignore @type { | typeof GhostSplitterPanel | typeof GhostSplitterPanel} */
    GhostSplitterPanel;
    // @ts-ignore
    const __VLS_34 = __VLS_asFunctionalComponent1(__VLS_33, new __VLS_33({
        // @ts-ignore
        side: "start",
    }));
    const __VLS_35 = __VLS_34({
        side: "start",
    }, ...__VLS_functionalComponentArgsRest(__VLS_34));
    var __VLS_36;
    const { default: __VLS_38 } = __VLS_nonNull(__VLS_36.slots);
    __VLS_asFunctionalElement1(__VLS_intrinsics.ul, __VLS_intrinsics.ul)({
        ...{ class: "mail__list" },
        'aria-label': "Messages",
    });
    /** @type {__VLS_StyleScopedClasses['mail__list']} */ ;
    const __VLS_39 = __VLS_tryAsConstant((__VLS_unwrap(messages, {})));
    for (const [message] of __VLS_vFor(__VLS_nonNull(__VLS_39))) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.li, __VLS_intrinsics.li)({
            key: (message.id),
        });
        __VLS_asFunctionalElement1(__VLS_intrinsics.button, __VLS_intrinsics.button)({
            ...{ onClick: (...[$event]) => {
                    void $event;
                    return (selectedId.value = message.id);
                    // @ts-ignore
                    [size, collapsed, messages, selectedId,];
                } },
            type: "button",
            'aria-pressed': (message.id === selectedId.value),
        });
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({});
        (message.from);
        (message.subject);
        // @ts-ignore
        [selectedId,];
    }
    // @ts-ignore
    [];
    let __VLS_40;
    /** @ts-ignore @type { | typeof GhostSplitterHandle} */
    GhostSplitterHandle;
    // @ts-ignore
    const __VLS_41 = __VLS_asFunctionalComponent1(__VLS_40, new __VLS_40({
        // @ts-ignore
        'aria-label': "Message list width",
    }));
    const __VLS_42 = __VLS_41({
        'aria-label': "Message list width",
    }, ...__VLS_functionalComponentArgsRest(__VLS_41));
    let __VLS_45;
    /** @ts-ignore @type { | typeof GhostSplitterPanel | typeof GhostSplitterPanel} */
    GhostSplitterPanel;
    // @ts-ignore
    const __VLS_46 = __VLS_asFunctionalComponent1(__VLS_45, new __VLS_45({
        // @ts-ignore
        side: "end",
    }));
    const __VLS_47 = __VLS_46({
        side: "end",
    }, ...__VLS_functionalComponentArgsRest(__VLS_46));
    var __VLS_48;
    const { default: __VLS_50 } = __VLS_nonNull(__VLS_48.slots);
    if (selected.value) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.article, __VLS_intrinsics.article)({
            ...{ class: "mail__message" },
        });
        /** @type {__VLS_StyleScopedClasses['mail__message']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.h2, __VLS_intrinsics.h2)({});
        (selected.value.subject);
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            ...{ class: "mail__from" },
        });
        /** @type {__VLS_StyleScopedClasses['mail__from']} */ ;
        (selected.value.from);
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({});
        (selected.value.text);
    }
    // @ts-ignore
    [selected, selected, selected, selected,];
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
