import { computed, inject, useAttrs, useTemplateRef } from 'vue';
import { watchEarlyCancellation } from './click-cancellation';
import { disabledClickGuard } from './disabled-click-guard';
import { ghostDropdownMenuContextKey, ghostDropdownMenuRadioGroupContextKey, resolveDropdownMenuHtmlElement, } from './ghost-dropdown-menu';
import { omitMenuItemClickAttr, runMenuItemConsumerClick, } from './menu-item-activation';
import { menuLevelKey } from './use-ghost-menu-branch';
const { defineProps, defineEmits, defineExpose, defineOptions, } = {};
const __VLS_export = ((__VLS_props, __VLS_ctx, __VLS_exposed, __VLS_setup = (async () => {
    defineOptions({
        inheritAttrs: false,
    });
    const __VLS_props = defineProps();
    const { as = 'div', value, 
    // eslint-disable-next-line @typescript-eslint/no-useless-default-assignment -- keeps the default in the manifest
    disabled = false, } = __VLS_props;
    const emit = defineEmits();
    const menuContext = inject(ghostDropdownMenuContextKey);
    const radioGroup = inject(ghostDropdownMenuRadioGroupContextKey);
    if (!menuContext) {
        throw new Error('GhostDropdownMenuRadioItem must be used inside GhostDropdownMenu');
    }
    if (!radioGroup) {
        throw new Error('GhostDropdownMenuRadioItem must be used inside GhostDropdownMenuRadioGroup');
    }
    const menu = menuContext;
    const level = inject(menuLevelKey, null);
    const group = radioGroup;
    const attrs = useAttrs();
    const hostRef = useTemplateRef({});
    const element = computed(() => resolveDropdownMenuHtmlElement(hostRef.value));
    const isDisabled = computed(() => group.disabled.value || disabled);
    const checked = computed(() => group.isSelected(value));
    const itemAttrs = computed(() => {
        return {
            ...omitMenuItemClickAttr(attrs),
            ...disabledClickGuard(isDisabled.value),
            role: 'menuitemradio',
            tabindex: -1,
            'aria-checked': checked.value ? 'true' : 'false',
            'aria-disabled': isDisabled.value ? 'true' : undefined,
            'data-part': 'radio-item',
            'data-value': value,
            'data-state': checked.value ? 'checked' : undefined,
            'data-disabled': isDisabled.value ? '' : undefined,
        };
    });
    function handleClick(event) {
        const isCancelled = runMenuItemConsumerClick(event, isDisabled.value, attrs, as);
        if (!isCancelled) {
            return;
        }
        group.select(value);
        emit('select', value, event);
        if (isCancelled()) {
            return;
        }
        if (level)
            level.root.select();
        else
            menu.close();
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
            ...{ 'onVue:mounted': {} }, ...{ 'onClick': {} }, ref: "host", ...(__VLS_unwrap(itemAttrs, {})),
        }));
        const __VLS_2 = __VLS_1({
            ...{ 'onVue:mounted': {} },
            ...{ 'onClick': {} },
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
        var __VLS_8;
        var __VLS_3;
        var __VLS_4;
        const { default: __VLS_10 } = __VLS_nonNull(__VLS_3.slots);
        var __VLS_11 = {};
        // @ts-ignore
        [itemAttrs, watchEarlyCancellation,];
        var __VLS_9 = __VLS_8, __VLS_12 = __VLS_11;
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
