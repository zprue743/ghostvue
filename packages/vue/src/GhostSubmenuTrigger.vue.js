import { inject, useTemplateRef, watch } from 'vue';
import { isImeComposing } from './is-ime-composing';
import { submenuKey } from './use-ghost-menu-branch';
const { defineProps, defineSlots, withDefaults, defineOptions, } = {};
const props = withDefaults(defineProps(), {
    disabled: false,
});
const __VLS_slots = defineSlots();
void __VLS_slots;
defineOptions({ inheritAttrs: false });
const injected = inject(submenuKey);
if (!injected)
    throw new Error('GhostSubmenuTrigger must be used inside GhostSubmenu');
const submenu = injected;
const { branch } = submenu;
const element = useTemplateRef('trigger');
watch(element, submenu.setTrigger, { flush: 'sync' });
watch(() => props.disabled, submenu.setDisabled, {
    immediate: true,
    flush: 'sync',
});
function open() {
    branch.level.parent?.open(branch, true);
}
function handleKeydown(event) {
    const forward = branch.level.root.direction() === 'rtl' ? 'ArrowLeft' : 'ArrowRight';
    if (event.key === forward &&
        !event.defaultPrevented &&
        // Browser and system shortcuts, such as Alt+Right for forward.
        !event.altKey &&
        !event.ctrlKey &&
        !event.metaKey &&
        !isImeComposing(event)) {
        event.preventDefault();
        open();
    }
}
const __VLS_defaults = {
    disabled: false,
};
void __VLS_defaults;
const __VLS_ctx = {
    ...{},
    ...{},
    ...{},
};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(submenu, {});
    __VLS_withDotValue(branch, {});
    __VLS_asFunctionalElement1(__VLS_intrinsics.button, __VLS_intrinsics.button)({
        ...{ onClick: (open) },
        ...{ onKeydown: (handleKeydown) },
        ...{ onPointerenter: (submenu.value.hoverIn) },
        ...{ onPointerleave: (...[$event]) => {
                void $event;
                return (submenu.value.hoverOut($event, 'trigger'));
                // @ts-ignore
                [submenu, submenu,];
            } },
        id: (submenu.value.triggerId()),
        ref: "trigger",
        type: "button",
        role: "menuitem",
        tabindex: "-1",
        'aria-haspopup': "menu",
        'aria-expanded': (branch.value.level.visible()),
        'aria-controls': (branch.value.level.visible() ? submenu.value.contentId() : undefined),
        'aria-disabled': (__VLS_ctx.disabled || undefined),
        'data-part': "sub-trigger",
        'data-disabled': (__VLS_ctx.disabled ? '' : undefined),
        'data-state': (branch.value.level.visible() ? 'open' : 'closed'),
    });
    (__VLS_ctx.$attrs);
    const __VLS_1 = __VLS_asFunctionalSlot(__VLS_slots['default']);
    __VLS_1({});
    // @ts-ignore
    [submenu, submenu, branch, branch, branch, disabled, disabled, $attrs,];
    return {};
};
void [__VLS_template];
const __VLS_base = (await import('vue')).defineComponent({
    __typeProps: {},
    props: {},
});
const __VLS_export = {};
export default {};
