import { computed, provide, useAttrs, } from 'vue';
import { ghostCodeBlockContextKey, } from './ghost-code-block';
import { useConfigMessages } from './ghost-config-provider';
import { useGhostCodeBlock } from './use-ghost-code-block';
import { isEmptyChildren } from './vnode-content';
const { defineProps, defineEmits, defineSlots, defineExpose, withDefaults, defineOptions, } = {};
/*
 * Headless code block (docs/components/code-block-spec.md): a header with a
 * title, language label, consumer actions and a copy button; a `<pre>`
 * viewport that scrolls; a `<code>` element around the
 * consumer's highlighted markup; and an optional fold toggle. The component
 * never calls `v-html` (D3): highlighter output reaches it through the
 * default slot, so the trust decision stays in the consumer's template.
 */
defineOptions({ inheritAttrs: false });
const props = withDefaults(defineProps(), {
    copyText: undefined,
    title: undefined,
    language: undefined,
    copyable: true,
    foldLines: undefined,
    wrap: false,
    expanded: undefined,
    defaultExpanded: false,
    copiedDuration: 2000,
    messages: () => ({}),
});
const configMessages = useConfigMessages('codeBlock', () => props.messages);
const emit = defineEmits();
const slots = defineSlots();
const attrs = useAttrs();
const block = useGhostCodeBlock({
    code: () => props.code,
    copyText: () => props.copyText,
    title: () => props.title,
    language: () => props.language,
    copyable: () => props.copyable,
    foldLines: () => props.foldLines,
    wrap: () => props.wrap,
    expanded: () => props.expanded,
    defaultExpanded: props.defaultExpanded,
    copiedDuration: () => props.copiedDuration,
    messages: () => configMessages.value,
    onUpdateExpanded: (expanded) => {
        emit('update:expanded', expanded);
    },
    onCopySettled: (event) => {
        emit('copySettled', event);
    },
});
const { announcement, clipboardState, copy, foldActive, lineCount, expanded: isExpanded, messages: resolvedMessages, rootRef, titleRef, viewportRef, codeRef, foldToggleRef, rootProps, headerProps, titleProps, languageProps, copyButtonProps, statusProps, viewportProps, codeProps, foldToggleProps, } = block;
provide(ghostCodeBlockContextKey, {
    code: () => props.code,
    messages: () => resolvedMessages.value,
});
/*
 * Consumer class and style merge with the component's; other attributes and
 * listeners (including a native `@copy`) fall through to the root. The
 * component owns data-part, data-language, data-fold and data-wrap.
 */
const rootBindings = computed(() => ({
    ...attrs,
    ...rootProps.value,
    class: [rootProps.value.class, attrs.class],
}));
/** Slot markup when it renders something, otherwise `null`. */
function codeContent() {
    const nodes = slots.default?.();
    return nodes && !isEmptyChildren(nodes) ? nodes : null;
}
// Renders the vnodes made in this component's render, so the slot runs once
// per render and its reactive reads are tracked here. A string renders as
// escaped text.
const CodeContent = (contentProps) => contentProps.nodes ?? contentProps.code;
const hasTitle = computed(() => Boolean(props.title) || Boolean(slots.title));
function showHeader() {
    return (hasTitle.value ||
        Boolean(props.language) ||
        Boolean(slots.actions) ||
        props.copyable);
}
function setRef(target) {
    return (element) => {
        target.value = element instanceof HTMLElement ? element : null;
    };
}
const setRootRef = setRef(rootRef);
const setTitleRef = setRef(titleRef);
const setViewportRef = setRef(viewportRef);
const setCodeRef = setRef(codeRef);
const setFoldToggleRef = setRef(foldToggleRef);
let __VLS_exposed;
defineExpose({
    get element() {
        return rootRef.value;
    },
    copy,
});
const __VLS_defaults = {
    copyText: undefined,
    title: undefined,
    language: undefined,
    copyable: true,
    foldLines: undefined,
    wrap: false,
    expanded: undefined,
    defaultExpanded: false,
    copiedDuration: 2000,
    messages: () => ({}),
};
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
    __VLS_withDotValue(hasTitle, {});
    __VLS_withDotValue(resolvedMessages, {});
    __VLS_withDotValue(announcement, {});
    __VLS_withDotValue(foldActive, {});
    __VLS_withDotValue(isExpanded, {});
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ref: (__VLS_unwrap(setRootRef, {})),
        ...(__VLS_unwrap(rootBindings, {})),
    });
    if (showHeader()) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...(__VLS_unwrap(headerProps, {})),
        });
        if (hasTitle.value) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                ref: (__VLS_unwrap(setTitleRef, {})),
                ...(__VLS_unwrap(titleProps, {})),
            });
            const __VLS_1 = __VLS_asFunctionalSlot(slots.title);
            __VLS_1({});
            (__VLS_ctx.title);
        }
        if (__VLS_ctx.language) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                ...(__VLS_unwrap(languageProps, {})),
            });
            (__VLS_ctx.language);
        }
        const __VLS_3 = __VLS_asFunctionalSlot(slots.actions);
        __VLS_3({
            copy: (__VLS_unwrap(copy, {})),
            state: (__VLS_unwrap(clipboardState, {})),
        });
        if (__VLS_ctx.copyable) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.button, __VLS_intrinsics.button)({
                ...(__VLS_unwrap(copyButtonProps, {})),
            });
            const __VLS_5 = __VLS_asFunctionalSlot(slots.copy);
            __VLS_5({
                state: (__VLS_unwrap(clipboardState, {})),
            });
            (resolvedMessages.value.copy);
        }
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...(__VLS_unwrap(statusProps, {})),
        });
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            key: (announcement.value.key),
        });
        (announcement.value.text);
    }
    __VLS_asFunctionalElement1(__VLS_intrinsics.pre, __VLS_intrinsics.pre)({
        ref: (__VLS_unwrap(setViewportRef, {})),
        ...(__VLS_unwrap(viewportProps, {})),
    });
    __VLS_asFunctionalElement1(__VLS_intrinsics.code, __VLS_intrinsics.code)({
        ref: (__VLS_unwrap(setCodeRef, {})),
        ...(__VLS_unwrap(codeProps, {})),
    });
    let __VLS_6;
    /** @ts-ignore @type { | typeof CodeContent} */
    CodeContent;
    // @ts-ignore
    const __VLS_7 = __VLS_asFunctionalComponent1(__VLS_6, new __VLS_6({
        // @ts-ignore
        nodes: (codeContent()), code: (__VLS_ctx.code),
    }));
    const __VLS_8 = __VLS_7({
        nodes: (codeContent()),
        code: (__VLS_ctx.code),
    }, ...__VLS_functionalComponentArgsRest(__VLS_7));
    if (foldActive.value) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.button, __VLS_intrinsics.button)({
            ref: (__VLS_unwrap(setFoldToggleRef, {})),
            ...(__VLS_unwrap(foldToggleProps, {})),
        });
        (isExpanded.value
            ? resolvedMessages.value.collapse
            : resolvedMessages.value.expand(__VLS_unwrap(lineCount, {})));
    }
    // @ts-ignore
    [setRootRef, rootBindings, headerProps, hasTitle, setTitleRef, titleProps, title, language, language, languageProps, copy, clipboardState, clipboardState, copyable, copyButtonProps, resolvedMessages, resolvedMessages, resolvedMessages, statusProps, announcement, announcement, setViewportRef, viewportProps, setCodeRef, codeProps, code, foldActive, setFoldToggleRef, foldToggleProps, isExpanded, lineCount,];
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
