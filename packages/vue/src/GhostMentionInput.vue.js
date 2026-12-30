import { computed, inject, onBeforeUnmount, shallowRef, useAttrs, watch, } from 'vue';
import { logGhostCode } from './dev-codes';
import { useNativeFormReset } from './form-reset';
import { ghostMentionContextKey, } from './ghost-mention';
import GhostTextarea from './GhostTextarea.vue';
import { invokeAttrHandler } from './invoke-attr-handler';
const { defineProps, defineExpose, defineOptions, } = {};
const __VLS_export = ((__VLS_props, __VLS_ctx, __VLS_exposed, __VLS_setup = (async () => {
    defineOptions({ inheritAttrs: false });
    const __VLS_props = defineProps();
    const { as } = __VLS_props;
    const injected = inject(ghostMentionContextKey);
    if (!injected) {
        throw new Error('GhostMentionInput must be used inside GhostMention');
    }
    const context = injected;
    const attrs = useAttrs();
    const host = shallowRef(null);
    const element = computed(() => {
        const candidate = host.value?.element;
        // Read on the server too, where the element classes do not exist.
        if (!candidate)
            return null;
        return candidate instanceof HTMLTextAreaElement ||
            candidate instanceof HTMLInputElement
            ? candidate
            : null;
    });
    function setHost(instance) {
        host.value = instance;
    }
    // Synchronous, so that a focus right after mount is not missed.
    watch(element, (field) => {
        context.field.value = field;
    }, { flush: 'sync' });
    onBeforeUnmount(() => {
        // A replacement field may already have registered.
        if (context.field.value === element.value) {
            context.field.value = null;
        }
    });
    useNativeFormReset(() => element.value, context.hide);
    const OWN_MODEL_PROPS = [
        'modelValue',
        'model-value',
        'onUpdate:modelValue',
        'defaultValue',
        'default-value',
    ];
    if (process.env.NODE_ENV !== 'production') {
        const ignored = OWN_MODEL_PROPS.filter((name) => name in attrs);
        if (ignored.length > 0) {
            logGhostCode('GHOST195', { props: ignored.join(', ') });
        }
    }
    function handleKeydown(event) {
        invokeAttrHandler(attrs['onKeydown'], event);
        context.handleKeydown(event);
    }
    // Called during render, because attributes are not reactive in a computed.
    function fieldProps() {
        const isOpen = context.open.value;
        const forwarded = Object.fromEntries(Object.entries(attrs).filter(([name]) => !OWN_MODEL_PROPS.includes(name)));
        return {
            ...forwarded,
            class: ['ghost-mention-input', attrs.class],
            modelValue: context.text.value,
            'onUpdate:modelValue': context.setText,
            defaultValue: context.defaultText,
            'aria-autocomplete': 'list',
            'aria-haspopup': 'listbox',
            'aria-controls': isOpen ? context.listboxId.value : undefined,
            'aria-activedescendant': context.highlighted.value?.id(),
            'data-part': 'input',
            onKeydown: handleKeydown,
        };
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
    };
    let __VLS_components;
    let __VLS_intrinsics;
    let __VLS_directives;
    void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
    const __VLS_template = () => {
        const __VLS_0 = (as ?? GhostTextarea);
        // @ts-ignore
        const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
            // @ts-ignore
            ref: (setHost), ...(fieldProps()),
        }));
        const __VLS_2 = __VLS_1({
            ref: (setHost),
            ...(fieldProps()),
        }, ...__VLS_functionalComponentArgsRest(__VLS_1));
        return {};
    };
    void [__VLS_template];
    return {};
})()) => ({}));
export default {};
