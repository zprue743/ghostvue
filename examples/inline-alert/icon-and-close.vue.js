import { nextTick, ref, useTemplateRef } from 'vue';
import { GhostButton, GhostIcon, GhostInlineAlert, } from '@ghostvue/themes';
const warning = ['M12 4 2.5 20h19L12 4Z', 'M12 10v4', 'M12 17h.01'];
const megaphone = ['M4 10v4h3l9 5V5L7 10H4Z', 'M19.5 9.5a4 4 0 0 1 0 5'];
const close = 'M6 6l12 12M18 6 6 18';
const showStorage = ref(true);
const showExports = ref(true);
const status = ref('');
const restoreButton = useTemplateRef('restoreButton');
// The alert does not hide itself, so the app also decides where focus goes
// when the pressed button disappears.
async function dismiss(notice) {
    if (notice === 'storage')
        showStorage.value = false;
    else
        showExports.value = false;
    status.value = 'Notice dismissed.';
    await nextTick();
    restoreButton.value?.focus();
}
function restore() {
    showStorage.value = true;
    showExports.value = true;
    status.value = 'Notices restored.';
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(showStorage, {});
    __VLS_withDotValue(status, {});
    __VLS_withDotValue(showExports, {});
    void {};
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "notices" },
    });
    /** @type {__VLS_StyleScopedClasses['notices']} */ ;
    if (showStorage.value) {
        let __VLS_0;
        /** @ts-ignore @type { | typeof GhostInlineAlert | typeof GhostInlineAlert} */
        GhostInlineAlert;
        // @ts-ignore
        const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
            // @ts-ignore
            headingLevel: (2), tone: "warning",
        }));
        const __VLS_2 = __VLS_1({
            headingLevel: (2),
            tone: "warning",
        }, ...__VLS_functionalComponentArgsRest(__VLS_1));
        var __VLS_3;
        const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
        {
            const { icon: __VLS_6 } = __VLS_nonNull(__VLS_3.slots);
            let __VLS_7;
            /** @ts-ignore @type { | typeof GhostIcon} */
            GhostIcon;
            // @ts-ignore
            const __VLS_8 = __VLS_asFunctionalComponent1(__VLS_7, new __VLS_7({
                // @ts-ignore
                path: (__VLS_unwrap(warning, {})),
            }));
            const __VLS_9 = __VLS_8({
                path: (__VLS_unwrap(warning, {})),
            }, ...__VLS_functionalComponentArgsRest(__VLS_8));
            // @ts-ignore
            [showStorage, warning,];
        }
        {
            const { title: __VLS_12 } = __VLS_nonNull(__VLS_3.slots);
            // @ts-ignore
            [];
        }
        {
            const { message: __VLS_13 } = __VLS_nonNull(__VLS_3.slots);
            // @ts-ignore
            [];
        }
        {
            const { actions: __VLS_14 } = __VLS_nonNull(__VLS_3.slots);
            let __VLS_15;
            /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
            GhostButton;
            // @ts-ignore
            const __VLS_16 = __VLS_asFunctionalComponent1(__VLS_15, new __VLS_15({
                // @ts-ignore
                ...{ 'onClick': {} }, size: "sm", variant: "outline",
            }));
            const __VLS_17 = __VLS_16({
                ...{ 'onClick': {} },
                size: "sm",
                variant: "outline",
            }, ...__VLS_functionalComponentArgsRest(__VLS_16));
            let __VLS_20;
            const __VLS_21 = {
                /** @type {typeof __VLS_20.click} */
                onClick: (...[$event]) => {
                    void $event;
                    if (!(showStorage.value))
                        throw 0;
                    return (status.value = 'Upgrade requested.');
                    // @ts-ignore
                    [status,];
                },
            };
            void __VLS_21;
            var __VLS_18;
            var __VLS_19;
            const { default: __VLS_22 } = __VLS_nonNull(__VLS_18.slots);
            // @ts-ignore
            [];
            let __VLS_23;
            /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
            GhostButton;
            // @ts-ignore
            const __VLS_24 = __VLS_asFunctionalComponent1(__VLS_23, new __VLS_23({
                // @ts-ignore
                ...{ 'onClick': {} }, dataPart: "close", iconOnly: true, variant: "ghost", size: "sm", 'aria-label': "Dismiss storage notice",
            }));
            const __VLS_25 = __VLS_24({
                ...{ 'onClick': {} },
                dataPart: "close",
                iconOnly: true,
                variant: "ghost",
                size: "sm",
                'aria-label': "Dismiss storage notice",
            }, ...__VLS_functionalComponentArgsRest(__VLS_24));
            let __VLS_28;
            const __VLS_29 = {
                /** @type {typeof __VLS_28.click} */
                onClick: (...[$event]) => {
                    void $event;
                    if (!(showStorage.value))
                        throw 0;
                    return (dismiss('storage'));
                    // @ts-ignore
                    [];
                },
            };
            void __VLS_29;
            var __VLS_26;
            var __VLS_27;
            const { default: __VLS_30 } = __VLS_nonNull(__VLS_26.slots);
            let __VLS_31;
            /** @ts-ignore @type { | typeof GhostIcon} */
            GhostIcon;
            // @ts-ignore
            const __VLS_32 = __VLS_asFunctionalComponent1(__VLS_31, new __VLS_31({
                // @ts-ignore
                path: (__VLS_unwrap(close, {})),
            }));
            const __VLS_33 = __VLS_32({
                path: (__VLS_unwrap(close, {})),
            }, ...__VLS_functionalComponentArgsRest(__VLS_32));
            // @ts-ignore
            [close,];
            // @ts-ignore
            [];
        }
        // @ts-ignore
        [];
    }
    if (showExports.value) {
        let __VLS_36;
        /** @ts-ignore @type { | typeof GhostInlineAlert | typeof GhostInlineAlert} */
        GhostInlineAlert;
        // @ts-ignore
        const __VLS_37 = __VLS_asFunctionalComponent1(__VLS_36, new __VLS_36({
            // @ts-ignore
            headingLevel: (2), variant: "solid", tone: "accent",
        }));
        const __VLS_38 = __VLS_37({
            headingLevel: (2),
            variant: "solid",
            tone: "accent",
        }, ...__VLS_functionalComponentArgsRest(__VLS_37));
        var __VLS_39;
        const { default: __VLS_41 } = __VLS_nonNull(__VLS_39.slots);
        {
            const { icon: __VLS_42 } = __VLS_nonNull(__VLS_39.slots);
            let __VLS_43;
            /** @ts-ignore @type { | typeof GhostIcon} */
            GhostIcon;
            // @ts-ignore
            const __VLS_44 = __VLS_asFunctionalComponent1(__VLS_43, new __VLS_43({
                // @ts-ignore
                path: (__VLS_unwrap(megaphone, {})),
            }));
            const __VLS_45 = __VLS_44({
                path: (__VLS_unwrap(megaphone, {})),
            }, ...__VLS_functionalComponentArgsRest(__VLS_44));
            // @ts-ignore
            [showExports, megaphone,];
        }
        {
            const { title: __VLS_48 } = __VLS_nonNull(__VLS_39.slots);
            // @ts-ignore
            [];
        }
        {
            const { actions: __VLS_49 } = __VLS_nonNull(__VLS_39.slots);
            let __VLS_50;
            /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
            GhostButton;
            // @ts-ignore
            const __VLS_51 = __VLS_asFunctionalComponent1(__VLS_50, new __VLS_50({
                // @ts-ignore
                ...{ 'onClick': {} }, dataPart: "close", iconOnly: true, variant: "ghost", size: "sm", 'aria-label': "Dismiss exports notice",
            }));
            const __VLS_52 = __VLS_51({
                ...{ 'onClick': {} },
                dataPart: "close",
                iconOnly: true,
                variant: "ghost",
                size: "sm",
                'aria-label': "Dismiss exports notice",
            }, ...__VLS_functionalComponentArgsRest(__VLS_51));
            let __VLS_55;
            const __VLS_56 = {
                /** @type {typeof __VLS_55.click} */
                onClick: (...[$event]) => {
                    void $event;
                    if (!(showExports.value))
                        throw 0;
                    return (dismiss('exports'));
                    // @ts-ignore
                    [];
                },
            };
            void __VLS_56;
            var __VLS_53;
            var __VLS_54;
            const { default: __VLS_57 } = __VLS_nonNull(__VLS_53.slots);
            let __VLS_58;
            /** @ts-ignore @type { | typeof GhostIcon} */
            GhostIcon;
            // @ts-ignore
            const __VLS_59 = __VLS_asFunctionalComponent1(__VLS_58, new __VLS_58({
                // @ts-ignore
                path: (__VLS_unwrap(close, {})),
            }));
            const __VLS_60 = __VLS_59({
                path: (__VLS_unwrap(close, {})),
            }, ...__VLS_functionalComponentArgsRest(__VLS_59));
            // @ts-ignore
            [close,];
            // @ts-ignore
            [];
        }
        // @ts-ignore
        [];
    }
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "notices__footer" },
    });
    /** @type {__VLS_StyleScopedClasses['notices__footer']} */ ;
    let __VLS_63;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_64 = __VLS_asFunctionalComponent1(__VLS_63, new __VLS_63({
        // @ts-ignore
        ...{ 'onClick': {} }, ref: "restoreButton", size: "sm", variant: "outline", tone: "neutral",
    }));
    const __VLS_65 = __VLS_64({
        ...{ 'onClick': {} },
        ref: "restoreButton",
        size: "sm",
        variant: "outline",
        tone: "neutral",
    }, ...__VLS_functionalComponentArgsRest(__VLS_64));
    let __VLS_68;
    const __VLS_69 = {
        /** @type {typeof __VLS_68.click} */
        onClick: (restore),
    };
    void __VLS_69;
    var __VLS_66;
    var __VLS_67;
    const { default: __VLS_70 } = __VLS_nonNull(__VLS_66.slots);
    // @ts-ignore
    [];
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
        role: "status",
    });
    (status.value);
    // @ts-ignore
    [status,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
