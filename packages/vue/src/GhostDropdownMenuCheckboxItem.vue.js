import { computed, inject, useAttrs, useTemplateRef } from 'vue';
import { watchEarlyCancellation } from './click-cancellation';
import { disabledClickGuard } from './disabled-click-guard';
import { ghostDropdownMenuContextKey, resolveDropdownMenuHtmlElement, } from './ghost-dropdown-menu';
import { handleMenuCheckboxItemKeydown, omitMenuItemClickAttr, runMenuItemConsumerClick, } from './menu-item-activation';
import { useControllableState } from './use-controllable-state';
const { defineProps, defineEmits, defineExpose, defineOptions, } = {};
const __VLS_export = ((__VLS_props, __VLS_ctx, __VLS_exposed, __VLS_setup = (async () => {
    defineOptions({
        inheritAttrs: false,
    });
    const __VLS_props = defineProps();
    const { as = 'div', 
    // eslint-disable-next-line @typescript-eslint/no-useless-default-assignment -- without it Vue casts an absent Boolean to `false`
    checked = undefined, 
    // eslint-disable-next-line @typescript-eslint/no-useless-default-assignment -- without it Vue casts an absent Boolean to `false`
    modelValue = undefined, 
    // eslint-disable-next-line @typescript-eslint/no-useless-default-assignment -- keeps the default in the manifest
    defaultChecked = false, 
    // eslint-disable-next-line @typescript-eslint/no-useless-default-assignment -- keeps the default in the manifest
    disabled = false, } = __VLS_props;
    const emit = defineEmits();
    inject(ghostDropdownMenuContextKey, null);
    const isChecked = useControllableState({
        // Both model names drive one state. Without the `modelValue` prop, plain
        // `v-model` used to fall through `inheritAttrs: false` as an attribute and
        // silently do nothing. Every change is emitted under both names so either
        // binding style stays in sync; an unbound emit is a no-op.
        prop: () => checked ?? modelValue,
        defaultValue: () => defaultChecked,
        onChange: (next) => {
            emit('update:checked', next);
            emit('update:modelValue', next);
        },
    });
    const attrs = useAttrs();
    const hostRef = useTemplateRef({});
    const element = computed(() => resolveDropdownMenuHtmlElement(hostRef.value));
    const itemAttrs = computed(() => {
        return {
            ...omitMenuItemClickAttr(attrs),
            ...disabledClickGuard(disabled),
            role: 'menuitemcheckbox',
            tabindex: -1,
            'aria-checked': isChecked.value ? 'true' : 'false',
            'aria-disabled': disabled ? 'true' : undefined,
            'data-part': 'checkbox-item',
            'data-state': isChecked.value ? 'checked' : 'unchecked',
            'data-disabled': disabled ? '' : undefined,
        };
    });
    function handleKeydown(event) {
        handleMenuCheckboxItemKeydown(event, disabled, element.value);
    }
    function handleClick(event) {
        const isCancelled = runMenuItemConsumerClick(event, disabled, attrs, as);
        if (!isCancelled) {
            return;
        }
        if (isCancelled()) {
            return;
        }
        isChecked.value = !isChecked.value;
    }
    let __VLS_exposed;
    defineExpose({
        get element() {
            return element.value;
        },
        focus(options) {
            element.value?.focus(options);
        },
        blur() {
            element.value?.blur();
        },
    });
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
        const __VLS_0 = (as);
        // @ts-ignore
        const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
            // @ts-ignore
            ...{ 'onVue:mounted': {} }, ...{ 'onClick': {} }, ...{ 'onKeydown': {} }, ref: "host", ...(__VLS_unwrap(itemAttrs, {})),
        }));
        const __VLS_2 = __VLS_1({
            ...{ 'onVue:mounted': {} },
            ...{ 'onClick': {} },
            ...{ 'onKeydown': {} },
            ref: "host",
            ...(__VLS_unwrap(itemAttrs, {})),
        }, ...__VLS_functionalComponentArgsRest(__VLS_1));
        let __VLS_5;
        const __VLS_6 = {
            /** @type {typeof __VLS_5.vnodeMounted} */
            onVnodeMounted: (__VLS_unwrap(watchEarlyCancellation, {})),
        };
        void __VLS_6;
        const __VLS_7 = {
            /** @type {typeof __VLS_5.click} */
            onClick: (handleClick),
        };
        void __VLS_7;
        const __VLS_8 = {
            /** @type {typeof __VLS_5.keydown} */
            onKeydown: (handleKeydown),
        };
        void __VLS_8;
        var __VLS_9;
        var __VLS_3;
        var __VLS_4;
        const { default: __VLS_11 } = __VLS_nonNull(__VLS_3.slots);
        var __VLS_12 = {};
        // @ts-ignore
        [itemAttrs, watchEarlyCancellation,];
        var __VLS_10 = __VLS_9, __VLS_13 = __VLS_12;
        // @ts-ignore
        [];
        return {
            __VLS_Slots: {},
            __VLS_TemplateRefs: {},
        };
    };
    void [__VLS_template, {}];
    return {};
})()) => ({}));
export default {};
