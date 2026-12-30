import { computed, ref, watch } from 'vue';
import { GhostButton, GhostCommandPalette, GhostCommandPaletteContent, GhostCommandPaletteEmpty, GhostCommandPaletteInput, GhostCommandPaletteItem, GhostCommandPaletteList, GhostCommandPaletteOverlay, GhostCommandPaletteTitle, GhostCommandPaletteTrigger, } from '@ghostvue/themes';
// Ids differ between pages, so a new page starts with nothing highlighted.
const pages = {
    home: {
        name: 'All commands',
        commands: [
            { id: 'open-project', label: 'Open project…', opens: 'project' },
            { id: 'change-region', label: 'Change region…', opens: 'region' },
            { id: 'invite', label: 'Invite a teammate' },
        ],
    },
    project: {
        name: 'Open project',
        commands: [
            { id: 'project-checkout', label: 'checkout-api' },
            { id: 'project-edge', label: 'edge-gateway' },
            { id: 'project-billing', label: 'billing-worker' },
        ],
    },
    region: {
        name: 'Change region',
        commands: [
            { id: 'region-us', label: 'us-east' },
            { id: 'region-eu', label: 'eu-west' },
            { id: 'region-ap', label: 'ap-south' },
        ],
    },
};
const open = ref(false);
const query = ref('');
const page = ref('home');
const lastCommand = ref('None yet');
const commands = computed(() => {
    const text = query.value.trim().toLowerCase();
    return pages[page.value].commands.filter(({ label }) => label.toLowerCase().includes(text));
});
function goTo(next) {
    page.value = next;
    query.value = '';
}
function onCommand({ id }) {
    const command = pages[page.value].commands.find((entry) => entry.id === id);
    if (!command)
        return;
    if (command.opens) {
        goTo(command.opens);
        return;
    }
    lastCommand.value =
        page.value === 'home'
            ? command.label
            : `${pages[page.value].name}: ${command.label}`;
    open.value = false;
}
/** Backspace in an empty input goes back one page. */
function onKeydown(event) {
    // WebKit reports the key that ends an IME composition only as code 229.
    // `keyCode` is deprecated, but no other signal exists.
    const { keyCode } = event;
    if (event.isComposing || keyCode === 229)
        return;
    // A held key clears the text and stops there.
    if (event.key !== 'Backspace' || event.repeat)
        return;
    if (query.value !== '' || page.value === 'home')
        return;
    event.preventDefault();
    goTo('home');
}
watch(open, (isOpen) => {
    if (isOpen)
        goTo('home');
});
// Focus stays in the input, so the announcement is what names a new page.
const messages = {
    results: (count) => {
        const results = `${String(count)} ${count === 1 ? 'result' : 'results'}`;
        return page.value === 'home'
            ? results
            : `${pages[page.value].name}, ${results}`;
    },
};
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(page, {});
    __VLS_withDotValue(pages, {});
    void {};
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "palette-pages" },
    });
    /** @type {__VLS_StyleScopedClasses['palette-pages']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostCommandPalette | typeof GhostCommandPalette} */
    GhostCommandPalette;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ...{ 'onCommand': {} }, open: (__VLS_unwrap(open, {})), search: (__VLS_unwrap(query, {})), closeOnSelect: (false), messages: (__VLS_unwrap(messages, {})),
    }));
    const __VLS_2 = __VLS_1({
        ...{ 'onCommand': {} },
        open: (__VLS_unwrap(open, {})),
        search: (__VLS_unwrap(query, {})),
        closeOnSelect: (false),
        messages: (__VLS_unwrap(messages, {})),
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
    {
        const { default: __VLS_8 } = __VLS_nonNull(__VLS_3.slots);
        const [{ focusInput }] = __VLS_vSlot(__VLS_nonNull(__VLS_8));
        let __VLS_9;
        /** @ts-ignore @type { | typeof GhostCommandPaletteTrigger | typeof GhostCommandPaletteTrigger} */
        GhostCommandPaletteTrigger;
        // @ts-ignore
        const __VLS_10 = __VLS_asFunctionalComponent1(__VLS_9, new __VLS_9({
            // @ts-ignore
            as: (__VLS_unwrap(GhostButton, {})), variant: "outline",
        }));
        const __VLS_11 = __VLS_10({
            as: (__VLS_unwrap(GhostButton, {})),
            variant: "outline",
        }, ...__VLS_functionalComponentArgsRest(__VLS_10));
        var __VLS_12;
        const { default: __VLS_14 } = __VLS_nonNull(__VLS_12.slots);
        // @ts-ignore
        [open, query, messages, GhostButton,];
        let __VLS_15;
        /** @ts-ignore @type { | typeof GhostCommandPaletteOverlay} */
        GhostCommandPaletteOverlay;
        // @ts-ignore
        const __VLS_16 = __VLS_asFunctionalComponent1(__VLS_15, new __VLS_15({
        // @ts-ignore
        }));
        const __VLS_17 = __VLS_16({}, ...__VLS_functionalComponentArgsRest(__VLS_16));
        let __VLS_20;
        /** @ts-ignore @type { | typeof GhostCommandPaletteContent | typeof GhostCommandPaletteContent} */
        GhostCommandPaletteContent;
        // @ts-ignore
        const __VLS_21 = __VLS_asFunctionalComponent1(__VLS_20, new __VLS_20({
        // @ts-ignore
        }));
        const __VLS_22 = __VLS_21({}, ...__VLS_functionalComponentArgsRest(__VLS_21));
        var __VLS_23;
        const { default: __VLS_25 } = __VLS_nonNull(__VLS_23.slots);
        let __VLS_26;
        /** @ts-ignore @type { | typeof GhostCommandPaletteTitle | typeof GhostCommandPaletteTitle} */
        GhostCommandPaletteTitle;
        // @ts-ignore
        const __VLS_27 = __VLS_asFunctionalComponent1(__VLS_26, new __VLS_26({
        // @ts-ignore
        }));
        const __VLS_28 = __VLS_27({}, ...__VLS_functionalComponentArgsRest(__VLS_27));
        var __VLS_29;
        const { default: __VLS_31 } = __VLS_nonNull(__VLS_29.slots);
        // @ts-ignore
        [];
        if (page.value !== 'home') {
            __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                ...{ class: "palette-pages__path" },
            });
            /** @type {__VLS_StyleScopedClasses['palette-pages__path']} */ ;
            let __VLS_32;
            /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
            GhostButton;
            // @ts-ignore
            const __VLS_33 = __VLS_asFunctionalComponent1(__VLS_32, new __VLS_32({
                // @ts-ignore
                ...{ 'onClick': {} }, size: "sm", variant: "ghost", tone: "neutral",
            }));
            const __VLS_34 = __VLS_33({
                ...{ 'onClick': {} },
                size: "sm",
                variant: "ghost",
                tone: "neutral",
            }, ...__VLS_functionalComponentArgsRest(__VLS_33));
            let __VLS_37;
            const __VLS_38 = {
                /** @type {typeof __VLS_37.click} */
                onClick: (...[$event]) => {
                    void $event;
                    if (!(page.value !== 'home'))
                        throw 0;
                    return ((goTo('home'), focusInput()));
                    // @ts-ignore
                    [page,];
                },
            };
            void __VLS_38;
            var __VLS_35;
            var __VLS_36;
            const { default: __VLS_39 } = __VLS_nonNull(__VLS_35.slots);
            // @ts-ignore
            [];
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({});
            (pages.value[page.value].name);
        }
        let __VLS_40;
        /** @ts-ignore @type { | typeof GhostCommandPaletteInput} */
        GhostCommandPaletteInput;
        // @ts-ignore
        const __VLS_41 = __VLS_asFunctionalComponent1(__VLS_40, new __VLS_40({
            // @ts-ignore
            ...{ 'onKeydown': {} }, placeholder: "Type a command or search",
        }));
        const __VLS_42 = __VLS_41({
            ...{ 'onKeydown': {} },
            placeholder: "Type a command or search",
        }, ...__VLS_functionalComponentArgsRest(__VLS_41));
        let __VLS_45;
        const __VLS_46 = {
            /** @type {typeof __VLS_45.keydown} */
            onKeydown: (onKeydown),
        };
        void __VLS_46;
        var __VLS_43;
        var __VLS_44;
        let __VLS_47;
        /** @ts-ignore @type { | typeof GhostCommandPaletteList | typeof GhostCommandPaletteList} */
        GhostCommandPaletteList;
        // @ts-ignore
        const __VLS_48 = __VLS_asFunctionalComponent1(__VLS_47, new __VLS_47({
        // @ts-ignore
        }));
        const __VLS_49 = __VLS_48({}, ...__VLS_functionalComponentArgsRest(__VLS_48));
        var __VLS_50;
        const { default: __VLS_52 } = __VLS_nonNull(__VLS_50.slots);
        const __VLS_53 = __VLS_tryAsConstant((__VLS_unwrap(commands, {})));
        for (const [command] of __VLS_vFor(__VLS_nonNull(__VLS_53))) {
            let __VLS_54;
            /** @ts-ignore @type { | typeof GhostCommandPaletteItem | typeof GhostCommandPaletteItem} */
            GhostCommandPaletteItem;
            // @ts-ignore
            const __VLS_55 = __VLS_asFunctionalComponent1(__VLS_54, new __VLS_54({
                // @ts-ignore
                id: (command.id), key: (command.id), textValue: (command.label),
            }));
            const __VLS_56 = __VLS_55({
                id: (command.id),
                key: (command.id),
                textValue: (command.label),
            }, ...__VLS_functionalComponentArgsRest(__VLS_55));
            var __VLS_57;
            const { default: __VLS_59 } = __VLS_nonNull(__VLS_57.slots);
            (command.label);
            // @ts-ignore
            [page, pages, commands,];
            // @ts-ignore
            [];
        }
        let __VLS_60;
        /** @ts-ignore @type { | typeof GhostCommandPaletteEmpty | typeof GhostCommandPaletteEmpty} */
        GhostCommandPaletteEmpty;
        // @ts-ignore
        const __VLS_61 = __VLS_asFunctionalComponent1(__VLS_60, new __VLS_60({
        // @ts-ignore
        }));
        const __VLS_62 = __VLS_61({}, ...__VLS_functionalComponentArgsRest(__VLS_61));
        var __VLS_63;
        const { default: __VLS_65 } = __VLS_nonNull(__VLS_63.slots);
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
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        ...{ class: "palette-pages__status" },
    });
    /** @type {__VLS_StyleScopedClasses['palette-pages__status']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.output, __VLS_intrinsics.output)({});
    (__VLS_unwrap(lastCommand, {}));
    // @ts-ignore
    [lastCommand,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
