import { computed, inject, onBeforeUnmount, onMounted, useTemplateRef, } from 'vue';
import { ghostTagGroupContextKey, } from './ghost-tag';
import { useGhostId } from './use-ghost-id';
const { defineProps, defineEmits, defineSlots, defineExpose, withDefaults, } = {};
const props = withDefaults(defineProps(), { removable: false, disabled: false });
const emit = defineEmits();
const slots = defineSlots();
const group = inject(ghostTagGroupContextKey, null);
const element = useTemplateRef('element');
const removeButton = useTemplateRef('removeButton');
const tagId = useGhostId('ghost-tag');
// The browser joins "Remove" and the label text, so the name follows a label
// that changes and is complete in server HTML.
const removeName = computed(() => {
    const custom = props.messages?.removeLabel?.trim();
    return custom
        ? { 'aria-label': custom }
        : {
            'aria-label': 'Remove',
            'aria-labelledby': `${tagId.value}-remove ${tagId.value}-label`,
        };
});
function requestRemoval() {
    if (!props.disabled)
        emit('remove');
}
function handleKeydown(event) {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey)
        return;
    const isDelete = event.key === 'Delete' || event.key === 'Backspace';
    // Focus moves to the next tag after a removal, so a held key would otherwise
    // empty the group. Browsers repeat the native click for a held Enter.
    if (event.repeat && (isDelete || event.key === 'Enter')) {
        event.preventDefault();
    }
    else if (isDelete) {
        event.preventDefault();
        requestRemoval();
    }
}
const registration = {
    get element() {
        return element.value;
    },
    get removeButton() {
        return removeButton.value;
    },
};
onMounted(() => group?.register(registration));
onBeforeUnmount(() => group?.unregister(registration));
let __VLS_exposed;
defineExpose({
    get element() {
        return element.value;
    },
    focus() {
        removeButton.value?.focus();
    },
});
const __VLS_defaults = { removable: false, disabled: false };
void __VLS_defaults;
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
    __VLS_withDotValue(group, {});
    const __VLS_0 = (group.value ? 'li' : 'span');
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ref: "element", ...{ class: "ghost-tag" }, dataPart: "root", dataDisabled: (__VLS_ctx.removable && __VLS_ctx.disabled ? '' : undefined),
    }));
    const __VLS_2 = __VLS_1({
        ref: "element",
        ...{ class: "ghost-tag" },
        dataPart: "root",
        dataDisabled: (__VLS_ctx.removable && __VLS_ctx.disabled ? '' : undefined),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    /** @type {__VLS_StyleScopedClasses['ghost-tag']} */ ;
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
        id: (`${__VLS_unwrap(tagId, {})}-label`),
        'data-part': "label",
    });
    const __VLS_7 = __VLS_asFunctionalSlot(slots['default']);
    __VLS_7({});
    if (__VLS_ctx.removable) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.button, __VLS_intrinsics.button)({
            ...{ onClick: (requestRemoval) },
            ...{ onKeydown: (handleKeydown) },
            id: (`${__VLS_unwrap(tagId, {})}-remove`),
            ref: "removeButton",
            type: "button",
            'data-part': "remove",
            ...(__VLS_unwrap(removeName, {})),
            'aria-disabled': (__VLS_ctx.disabled ? 'true' : undefined),
        });
        if (slots.removeIcon) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                'data-part': "remove-icon",
                'aria-hidden': "true",
            });
            const __VLS_9 = __VLS_asFunctionalSlot(slots.removeIcon);
            __VLS_9({});
        }
    }
    // @ts-ignore
    [group, removable, removable, disabled, disabled, tagId, tagId, removeName,];
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_base = (await import('vue')).defineComponent({
    setup: () => __VLS_exposed,
    __typeEmits: {},
    __typeProps: {},
    props: {},
});
const __VLS_export = {};
export default {};
