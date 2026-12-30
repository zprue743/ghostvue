import { ref } from 'vue';
import { GhostButton, GhostField, GhostFieldControl, GhostFieldDescription, GhostFieldLabel, GhostTreeSelect, GhostTreeSelectContent, GhostTreeSelectTrigger, GhostTreeSelectValue, } from '@ghostvue/themes';
const categories = [
    {
        value: 'home',
        label: 'Home',
        children: [
            {
                value: 'kitchen',
                label: 'Kitchen',
                children: [
                    { value: 'cookware', label: 'Cookware' },
                    { value: 'small-appliances', label: 'Small appliances' },
                ],
            },
            { value: 'lighting', label: 'Lighting' },
            { value: 'storage', label: 'Storage' },
        ],
    },
    {
        value: 'outdoor',
        label: 'Outdoor',
        children: [
            { value: 'camping', label: 'Camping' },
            { value: 'garden', label: 'Garden' },
        ],
    },
    { value: 'gift-cards', label: 'Gift cards' },
    { value: 'archive', label: 'Archive (closed)', disabled: true },
];
const category = ref();
const saved = ref('');
function save(event) {
    const data = new FormData(event.target);
    saved.value = `Saved: ${data.get('category')}`;
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    /** @type {__VLS_StyleScopedClasses['product']} */ ;
    /** @type {__VLS_StyleScopedClasses['product']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.form, __VLS_intrinsics.form)({
        ...{ onSubmit: (save) },
        ...{ class: "product" },
    });
    /** @type {__VLS_StyleScopedClasses['product']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostField | typeof GhostField} */
    GhostField;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        required: true,
    }));
    const __VLS_2 = __VLS_1({
        required: true,
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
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
    /** @ts-ignore @type { | typeof GhostFieldControl | typeof GhostFieldControl} */
    GhostFieldControl;
    // @ts-ignore
    const __VLS_13 = __VLS_asFunctionalComponent1(__VLS_12, new __VLS_12({
    // @ts-ignore
    }));
    const __VLS_14 = __VLS_13({}, ...__VLS_functionalComponentArgsRest(__VLS_13));
    var __VLS_15;
    {
        const { default: __VLS_17 } = __VLS_nonNull(__VLS_15.slots);
        const [control] = __VLS_vSlot(__VLS_nonNull(__VLS_17));
        let __VLS_18;
        /** @ts-ignore @type { | typeof GhostTreeSelect | typeof GhostTreeSelect} */
        GhostTreeSelect;
        // @ts-ignore
        const __VLS_19 = __VLS_asFunctionalComponent1(__VLS_18, new __VLS_18({
            // @ts-ignore
            modelValue: (__VLS_unwrap(category, {})), items: (__VLS_unwrap(categories, {})), name: "category", placeholder: "Choose a category", required: true,
        }));
        const __VLS_20 = __VLS_19({
            modelValue: (__VLS_unwrap(category, {})),
            items: (__VLS_unwrap(categories, {})),
            name: "category",
            placeholder: "Choose a category",
            required: true,
        }, ...__VLS_functionalComponentArgsRest(__VLS_19));
        var __VLS_21;
        const { default: __VLS_23 } = __VLS_nonNull(__VLS_21.slots);
        let __VLS_24;
        /** @ts-ignore @type { | typeof GhostTreeSelectTrigger | typeof GhostTreeSelectTrigger} */
        GhostTreeSelectTrigger;
        // @ts-ignore
        const __VLS_25 = __VLS_asFunctionalComponent1(__VLS_24, new __VLS_24({
            // @ts-ignore
            ...(control),
        }));
        const __VLS_26 = __VLS_25({
            ...(control),
        }, ...__VLS_functionalComponentArgsRest(__VLS_25));
        var __VLS_27;
        const { default: __VLS_29 } = __VLS_nonNull(__VLS_27.slots);
        let __VLS_30;
        /** @ts-ignore @type { | typeof GhostTreeSelectValue} */
        GhostTreeSelectValue;
        // @ts-ignore
        const __VLS_31 = __VLS_asFunctionalComponent1(__VLS_30, new __VLS_30({
        // @ts-ignore
        }));
        const __VLS_32 = __VLS_31({}, ...__VLS_functionalComponentArgsRest(__VLS_31));
        // @ts-ignore
        [category, categories,];
        let __VLS_35;
        /** @ts-ignore @type { | typeof GhostTreeSelectContent} */
        GhostTreeSelectContent;
        // @ts-ignore
        const __VLS_36 = __VLS_asFunctionalComponent1(__VLS_35, new __VLS_35({
        // @ts-ignore
        }));
        const __VLS_37 = __VLS_36({}, ...__VLS_functionalComponentArgsRest(__VLS_36));
        // @ts-ignore
        [];
        // @ts-ignore
        [];
    }
    let __VLS_40;
    /** @ts-ignore @type { | typeof GhostFieldDescription | typeof GhostFieldDescription} */
    GhostFieldDescription;
    // @ts-ignore
    const __VLS_41 = __VLS_asFunctionalComponent1(__VLS_40, new __VLS_40({
    // @ts-ignore
    }));
    const __VLS_42 = __VLS_41({}, ...__VLS_functionalComponentArgsRest(__VLS_41));
    var __VLS_43;
    const { default: __VLS_45 } = __VLS_nonNull(__VLS_43.slots);
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    let __VLS_46;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_47 = __VLS_asFunctionalComponent1(__VLS_46, new __VLS_46({
        // @ts-ignore
        type: "submit",
    }));
    const __VLS_48 = __VLS_47({
        type: "submit",
    }, ...__VLS_functionalComponentArgsRest(__VLS_47));
    var __VLS_49;
    const { default: __VLS_51 } = __VLS_nonNull(__VLS_49.slots);
    // @ts-ignore
    [];
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        role: "status",
    });
    (__VLS_unwrap(saved, {}));
    // @ts-ignore
    [saved,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
