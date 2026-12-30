import { ref } from 'vue';
import { GhostButton, GhostField, GhostFieldControl, GhostFieldDescription, GhostFieldLabel, GhostIcon, GhostInput, GhostInputGroup, GhostInputGroupText, } from '@ghostvue/themes';
const host = ref('status.example.com');
const message = ref('');
async function copy() {
    const address = `https://${host.value}`;
    try {
        await navigator.clipboard.writeText(address);
        message.value = `Copied ${address}`;
    }
    catch {
        message.value = 'Copying is blocked. Select the address and copy it.';
    }
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    /** @type {__VLS_StyleScopedClasses['site-address__message']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "site-address" },
    });
    /** @type {__VLS_StyleScopedClasses['site-address']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostField | typeof GhostField} */
    GhostField;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
    // @ts-ignore
    }));
    const __VLS_2 = __VLS_1({}, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    let __VLS_6;
    /** @ts-ignore @type { | typeof GhostFieldLabel | typeof GhostFieldLabel} */
    GhostFieldLabel;
    // @ts-ignore
    const __VLS_7 = __VLS_asFunctionalComponent1(__VLS_6, new __VLS_6({
    // @ts-ignore
    }));
    const __VLS_8 = __VLS_7({}, ...__VLS_functionalComponentArgsRest(__VLS_7));
    var __VLS_9;
    const { default: __VLS_11 } = __VLS_nonNull(__VLS_9.slots);
    let __VLS_12;
    /** @ts-ignore @type { | typeof GhostFieldDescription | typeof GhostFieldDescription} */
    GhostFieldDescription;
    // @ts-ignore
    const __VLS_13 = __VLS_asFunctionalComponent1(__VLS_12, new __VLS_12({
    // @ts-ignore
    }));
    const __VLS_14 = __VLS_13({}, ...__VLS_functionalComponentArgsRest(__VLS_13));
    var __VLS_15;
    const { default: __VLS_17 } = __VLS_nonNull(__VLS_15.slots);
    let __VLS_18;
    /** @ts-ignore @type { | typeof GhostFieldControl | typeof GhostFieldControl} */
    GhostFieldControl;
    // @ts-ignore
    const __VLS_19 = __VLS_asFunctionalComponent1(__VLS_18, new __VLS_18({
    // @ts-ignore
    }));
    const __VLS_20 = __VLS_19({}, ...__VLS_functionalComponentArgsRest(__VLS_19));
    var __VLS_21;
    {
        const { default: __VLS_23 } = __VLS_nonNull(__VLS_21.slots);
        const [field] = __VLS_vSlot(__VLS_nonNull(__VLS_23));
        let __VLS_24;
        /** @ts-ignore @type { | typeof GhostInputGroup | typeof GhostInputGroup} */
        GhostInputGroup;
        // @ts-ignore
        const __VLS_25 = __VLS_asFunctionalComponent1(__VLS_24, new __VLS_24({
            // @ts-ignore
            ...(field), block: true,
        }));
        const __VLS_26 = __VLS_25({
            ...(field),
            block: true,
        }, ...__VLS_functionalComponentArgsRest(__VLS_25));
        var __VLS_27;
        {
            const { default: __VLS_29 } = __VLS_nonNull(__VLS_27.slots);
            const [control] = __VLS_vSlot(__VLS_nonNull(__VLS_29));
            let __VLS_30;
            /** @ts-ignore @type { | typeof GhostInputGroupText | typeof GhostInputGroupText} */
            GhostInputGroupText;
            // @ts-ignore
            const __VLS_31 = __VLS_asFunctionalComponent1(__VLS_30, new __VLS_30({
            // @ts-ignore
            }));
            const __VLS_32 = __VLS_31({}, ...__VLS_functionalComponentArgsRest(__VLS_31));
            var __VLS_33;
            const { default: __VLS_35 } = __VLS_nonNull(__VLS_33.slots);
            let __VLS_36;
            /** @ts-ignore @type { | typeof GhostInput} */
            GhostInput;
            // @ts-ignore
            const __VLS_37 = __VLS_asFunctionalComponent1(__VLS_36, new __VLS_36({
                // @ts-ignore
                ...(control), modelValue: (__VLS_unwrap(host, {})), name: "host", inputmode: "url", autocomplete: "off", spellcheck: "false",
            }));
            const __VLS_38 = __VLS_37({
                ...(control),
                modelValue: (__VLS_unwrap(host, {})),
                name: "host",
                inputmode: "url",
                autocomplete: "off",
                spellcheck: "false",
            }, ...__VLS_functionalComponentArgsRest(__VLS_37));
            let __VLS_41;
            /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
            GhostButton;
            // @ts-ignore
            const __VLS_42 = __VLS_asFunctionalComponent1(__VLS_41, new __VLS_41({
                // @ts-ignore
                ...{ 'onClick': {} }, variant: "ghost", tone: "neutral", size: "sm", iconOnly: true, 'aria-label': "Copy address",
            }));
            const __VLS_43 = __VLS_42({
                ...{ 'onClick': {} },
                variant: "ghost",
                tone: "neutral",
                size: "sm",
                iconOnly: true,
                'aria-label': "Copy address",
            }, ...__VLS_functionalComponentArgsRest(__VLS_42));
            let __VLS_46;
            const __VLS_47 = {
                /** @type {typeof __VLS_46.click} */
                onClick: (copy),
            };
            void __VLS_47;
            var __VLS_44;
            var __VLS_45;
            const { default: __VLS_48 } = __VLS_nonNull(__VLS_44.slots);
            let __VLS_49;
            /** @ts-ignore @type { | typeof GhostIcon} */
            GhostIcon;
            // @ts-ignore
            const __VLS_50 = __VLS_asFunctionalComponent1(__VLS_49, new __VLS_49({
                // @ts-ignore
                path: (['M9 9h11v11H9z', 'M5 15H4V4h11v1']),
            }));
            const __VLS_51 = __VLS_50({
                path: (['M9 9h11v11H9z', 'M5 15H4V4h11v1']),
            }, ...__VLS_functionalComponentArgsRest(__VLS_50));
            // @ts-ignore
            [host,];
            // @ts-ignore
            [];
        }
        // @ts-ignore
        [];
    }
    // @ts-ignore
    [];
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        ...{ class: "site-address__message" },
        role: "status",
    });
    /** @type {__VLS_StyleScopedClasses['site-address__message']} */ ;
    (__VLS_unwrap(message, {}));
    // @ts-ignore
    [message,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
