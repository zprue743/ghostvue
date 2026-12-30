import { computed, mergeProps, nextTick, onMounted, onUpdated, provide, shallowRef, useAttrs, useTemplateRef, } from 'vue';
import { logGhostCode } from './dev-codes';
import { ghostInputGroupContextKey, } from './ghost-input-group';
import { useGhostId } from './use-ghost-id';
const { defineProps, defineSlots, defineExpose, withDefaults, defineOptions, } = {};
defineOptions({
    inheritAttrs: false,
});
const props = withDefaults(defineProps(), {
    id: undefined,
    disabled: false,
    invalid: false,
    required: false,
});
const __VLS_slots = defineSlots();
void __VLS_slots;
/** Content that handles its own press, so the group leaves it alone. */
const PRESSABLE_SELECTOR = 'a[href],button,input,select,textarea,label,summary,[contenteditable]:not([contenteditable="false"]),[tabindex]';
const attrs = useAttrs();
const element = useTemplateRef('element');
const controlId = useGhostId(undefined, () => props.id);
const registeredTexts = new Set();
const orderedTexts = shallowRef([]);
function updateTextOrder() {
    const next = Array.from(registeredTexts).sort((a, b) => a.element.compareDocumentPosition(b.element) &
        Node.DOCUMENT_POSITION_FOLLOWING
        ? -1
        : 1);
    const current = orderedTexts.value;
    if (next.length !== current.length ||
        next.some((entry, index) => entry !== current[index])) {
        orderedTexts.value = next;
    }
}
provide(ghostInputGroupContextKey, {
    registerText(entry) {
        registeredTexts.add(entry);
        updateTextOrder();
        return () => {
            registeredTexts.delete(entry);
            updateTextOrder();
        };
    },
});
// Registration covers added and removed texts. A keyed list can also move a
// text that stays mounted, which only this update shows.
onUpdated(updateTextOrder);
function readAriaInvalid() {
    const value = attrs['aria-invalid'];
    if (value === 'grammar' || value === 'spelling')
        return value;
    return value === true || value === 'true' ? true : undefined;
}
const controlProps = computed(() => {
    const fieldDescription = attrs['aria-describedby'];
    const describedBy = [
        ...orderedTexts.value.map((entry) => entry.descriptionId.value),
        typeof fieldDescription === 'string' ? fieldDescription : undefined,
    ]
        .filter(Boolean)
        .join(' ');
    const ariaInvalid = props.invalid || readAriaInvalid();
    return {
        id: controlId.value,
        disabled: props.disabled,
        invalid: props.invalid,
        required: props.required,
        ...(describedBy ? { 'aria-describedby': describedBy } : {}),
        ...(ariaInvalid ? { 'aria-invalid': ariaInvalid } : {}),
    };
});
// Called from the template, not a computed: spreading `attrs` tracks no key
// that is still absent, so a computed would miss an attribute added later.
function buildHostProps() {
    const rest = { ...attrs };
    delete rest['aria-describedby'];
    delete rest['aria-invalid'];
    // The caller's own mousedown listener runs first, so it can prevent this one.
    return mergeProps(rest, { onMousedown: focusControlFromPress });
}
function getControl() {
    return (element.value?.querySelector(`[id=${JSON.stringify(controlId.value)}]`) ?? null);
}
function focusControlFromPress(event) {
    if (props.disabled || event.button !== 0 || event.defaultPrevented)
        return;
    const pressable = event.target instanceof Element
        ? event.target.closest(PRESSABLE_SELECTOR)
        : null;
    // An ancestor of the group can match too, such as a focusable dialog.
    if (pressable &&
        pressable !== element.value &&
        element.value?.contains(pressable)) {
        return;
    }
    const control = getControl();
    if (!control)
        return;
    // Without this the browser moves focus off the control after the press.
    event.preventDefault();
    control.focus();
}
if (process.env.NODE_ENV !== 'production') {
    onMounted(async () => {
        // As in GhostButton: a parent's mounted hook can still change the content.
        await nextTick();
        await nextTick();
        if (element.value && !getControl()) {
            logGhostCode('GHOST170', { id: controlId.value });
        }
    });
}
let __VLS_exposed;
defineExpose({
    get element() {
        return element.value;
    },
    focus(options) {
        getControl()?.focus(options);
    },
});
const __VLS_defaults = {
    id: undefined,
    disabled: false,
    invalid: false,
    required: false,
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
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ref: "element",
        ...{ class: "ghost-input-group" },
        'data-part': "root",
        'data-state': (__VLS_ctx.invalid ? 'invalid' : __VLS_ctx.disabled ? 'disabled' : undefined),
        ...(buildHostProps()),
    });
    /** @type {__VLS_StyleScopedClasses['ghost-input-group']} */ ;
    const __VLS_1 = __VLS_asFunctionalSlot(__VLS_slots['default']);
    __VLS_1({
        ...(__VLS_unwrap(controlProps, {})),
    });
    // @ts-ignore
    [invalid, disabled, controlProps,];
    return {};
};
void [__VLS_template];
const __VLS_base = (await import('vue')).defineComponent({
    setup: () => __VLS_exposed,
    __typeProps: {},
    props: {},
});
const __VLS_export = {};
export default {};
