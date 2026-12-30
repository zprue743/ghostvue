import { computed, inject, onBeforeUnmount, onMounted, useTemplateRef, watch, } from 'vue';
import { channelsToHex } from './color-picker-color';
import { isInDisabledFieldset } from './disabled-fieldset';
import { ghostColorPickerContextKey, } from './ghost-color-picker';
import { ghostPopoverContextKey } from './ghost-popover';
import GhostColorSwatch from './GhostColorSwatch.vue';
import GhostInput from './GhostInput.vue';
import GhostSlider from './GhostSlider.vue';
import { isImeComposing } from './is-ime-composing';
import { useTextDirection } from './text-direction';
import { useGhostId } from './use-ghost-id';
const { defineProps, defineExpose, } = {};
const __VLS_props = defineProps();
const context = inject(ghostColorPickerContextKey);
if (!context) {
    throw new Error('GhostColorPickerPanel must be used inside GhostColorPicker');
}
const { channels, color: current, disabled, draftInvalid, messages, restoreColor, setChannels, setColor, swatches, swatchIndex, } = context;
const panel = useTemplateRef('panel');
const area = useTemplateRef('area');
const hexField = useTemplateRef('hexField');
const panelId = useGhostId('ghost-color-picker-panel');
const { dir: direction, read: readDirection } = useTextDirection(panel);
const sliders = computed(() => {
    const list = [];
    const add = (channel, max, unit) => {
        // A hue just below 360 rounds past the end.
        const value = Math.min(Math.round(channels.value[channel]), max);
        list.push({ channel, value, max, text: `${String(value)}${unit}` });
    };
    add('hue', 359, '\u00b0');
    add('saturation', 100, '%');
    add('brightness', 100, '%');
    if (context.alpha.value)
        add('opacity', 100, '%');
    return list;
});
// --- Prepared colors -------------------------------------------------------
const radios = () => [
    ...(panel.value?.querySelectorAll('input[type="radio"]') ??
        []),
];
/** Matches the radios to the color after a refused or repeated choice. */
function syncRadios() {
    for (const [index, radio] of radios().entries()) {
        radio.checked = index === swatchIndex.value;
    }
}
watch([context.changes, swatchIndex, swatches], syncRadios, { flush: 'post' });
// --- Focus -----------------------------------------------------------------
function firstControl() {
    return (radios()[Math.max(swatchIndex.value, 0)] ??
        panel.value?.querySelector('[role="slider"]') ??
        undefined);
}
function focusPanel(options) {
    firstControl()?.focus(options);
}
// Opening goes to the first control, also when the app puts others before it.
const inContent = inject(ghostPopoverContextKey, null)?.isOpen === context.isOpen;
let marked;
function markFirstControl() {
    marked?.removeAttribute('data-autofocus');
    marked = inContent ? firstControl() : undefined;
    marked?.setAttribute('data-autofocus', '');
}
watch([swatchIndex, swatches], markFirstControl, { flush: 'post' });
onMounted(() => {
    context.panelElement.value = panel.value;
    context.focusContent.value = focusPanel;
    markFirstControl();
});
onBeforeUnmount(() => {
    stopDrag?.();
    // A replacement panel may already have registered.
    if (context.focusContent.value !== focusPanel)
        return;
    context.panelElement.value = null;
    context.focusContent.value = null;
});
// --- Area ------------------------------------------------------------------
let stopDrag;
function onAreaPointerdown(event) {
    const element = area.value;
    if (!element ||
        !event.isPrimary ||
        event.button !== 0 ||
        disabled.value ||
        isInDisabledFieldset(element)) {
        return;
    }
    stopDrag?.();
    const { pointerId } = event;
    const start = { color: current.value, channels: channels.value };
    const isRtl = readDirection() === 'rtl';
    let box = element.getBoundingClientRect();
    const observer = typeof ResizeObserver === 'function'
        ? new ResizeObserver(() => {
            box = element.getBoundingClientRect();
        })
        : undefined;
    const listeners = new AbortController();
    let requested = '';
    const share = (distance, size) => Math.round(Math.min(Math.max(distance / Math.max(size, 1), 0), 1) * 100);
    function move({ clientX, clientY }) {
        const saturation = share(isRtl ? box.right - clientX : clientX - box.left, box.width);
        const brightness = 100 - share(clientY - box.top, box.height);
        // A controlled color can lag behind, so jitter would repeat its change.
        const next = `${String(saturation)} ${String(brightness)}`;
        if (next === requested)
            return;
        requested = next;
        setChannels({ saturation, brightness });
    }
    function stop() {
        stopDrag = undefined;
        observer?.disconnect();
        listeners.abort();
    }
    function cancel() {
        stop();
        restoreColor(start.color, start.channels);
    }
    stopDrag = stop;
    // Missing in test environments such as jsdom.
    if (typeof element.setPointerCapture === 'function') {
        element.setPointerCapture(pointerId);
    }
    observer?.observe(element);
    const { signal } = listeners;
    const forPointer = (handle) => (pointer) => {
        if (pointer.pointerId === pointerId)
            handle(pointer);
    };
    element.addEventListener('pointermove', forPointer(move), { signal });
    element.addEventListener('pointerup', forPointer(stop), { signal });
    element.addEventListener('pointercancel', forPointer(cancel), { signal });
    // Before the popover, or a dialog around the picker, closes on the same key.
    element.ownerDocument.addEventListener('keydown', (key) => {
        if (key.key !== 'Escape' || isImeComposing(key))
            return;
        key.preventDefault();
        key.stopPropagation();
        cancel();
    }, { capture: true, signal });
    move(event);
}
watch(disabled, () => stopDrag?.());
// --- Text field ------------------------------------------------------------
function onHexKeydown(event) {
    if (isImeComposing(event))
        return;
    if (event.key === 'Enter') {
        // Never submits a form around the picker.
        event.preventDefault();
        context?.commitDraft('enter');
    }
    else if (event.key === 'Escape' && context?.hasDraft.value) {
        // The first Escape takes the edit back, and the next one closes.
        event.preventDefault();
        context.discardDraft();
    }
}
function onHexBlur() {
    // The window lost focus, not the field: the user may be copying a color.
    if (document.activeElement === hexField.value?.element)
        return;
    context?.commitDraft('leave');
}
let __VLS_exposed;
defineExpose({
    get element() {
        return panel.value;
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
    __VLS_withDotValue(disabled, {});
    __VLS_withDotValue(channels, {});
    __VLS_withDotValue(swatches, {});
    __VLS_withDotValue(messages, {});
    __VLS_withDotValue(swatchIndex, {});
    __VLS_withDotValue(context, {});
    __VLS_withDotValue(draftInvalid, {});
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ref: "panel",
        role: "group",
        ...{ class: "ghost-color-picker-panel" },
        'data-part': "panel",
        'data-dir': (__VLS_unwrap(direction, {})),
        'data-disabled': (disabled.value ? '' : undefined),
        ...{ style: ({
                '--ghost-color-picker-hue': channels.value.hue,
                '--ghost-color-picker-color': __VLS_unwrap(channelsToHex, {})(channels.value).slice(0, 7),
            }) },
    });
    /** @type {__VLS_StyleScopedClasses['ghost-color-picker-panel']} */ ;
    if (swatches.value.length > 0) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            role: "radiogroup",
            'aria-label': (messages.value.swatches),
            'aria-disabled': (disabled.value || undefined),
            'data-part': "swatches",
        });
        const __VLS_0 = __VLS_tryAsConstant((swatches.value));
        for (const [swatch, index] of __VLS_vFor(__VLS_nonNull(__VLS_0))) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({
                key: (`${swatch.value} ${index}`),
                'data-part': "swatch-option",
                'data-state': (index === swatchIndex.value ? 'checked' : 'unchecked'),
            });
            __VLS_asFunctionalElement1(__VLS_intrinsics.input)({
                ...{ onChange: (...[$event]) => {
                        void $event;
                        if (!(swatches.value.length > 0))
                            throw 0;
                        return (__VLS_unwrap(setColor, {})(swatch.value));
                        // @ts-ignore
                        [direction, disabled, disabled, channels, channels, channelsToHex, swatches, swatches, messages, swatchIndex, setColor,];
                    } },
                type: "radio",
                form: "",
                name: (`${__VLS_unwrap(panelId, {})}-swatches`),
                value: (swatch.value),
                checked: (index === swatchIndex.value),
                disabled: (disabled.value),
                'aria-label': (swatch.label),
            });
            const __VLS_1 = GhostColorSwatch;
            // @ts-ignore
            const __VLS_2 = __VLS_asFunctionalComponent1(__VLS_1, new __VLS_1({
                // @ts-ignore
                color: (swatch.value),
            }));
            const __VLS_3 = __VLS_2({
                color: (swatch.value),
            }, ...__VLS_functionalComponentArgsRest(__VLS_2));
            // @ts-ignore
            [disabled, swatchIndex, panelId,];
        }
    }
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ onPointerdown: (onAreaPointerdown) },
        ref: "area",
        'aria-hidden': "true",
        'data-part': "area",
        ...{ style: ({ position: 'relative', touchAction: 'none' }) },
    });
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
        'data-part': "area-thumb",
        ...{ style: ({
                position: 'absolute',
                insetInlineStart: `${channels.value.saturation}%`,
                insetBlockStart: `${100 - channels.value.brightness}%`,
            }) },
    });
    const __VLS_6 = __VLS_tryAsConstant((__VLS_unwrap(sliders, {})));
    for (const [slider] of __VLS_vFor(__VLS_nonNull(__VLS_6))) {
        const __VLS_7 = GhostSlider;
        // @ts-ignore
        const __VLS_8 = __VLS_asFunctionalComponent1(__VLS_7, new __VLS_7({
            // @ts-ignore
            ...{ 'onUpdate:modelValue': {} }, key: (slider.channel), form: "", dataPart: (slider.channel), 'aria-label': (messages.value[slider.channel]), modelValue: (slider.value), max: (slider.max), valueText: (slider.text), disabled: (disabled.value),
        }));
        const __VLS_9 = __VLS_8({
            ...{ 'onUpdate:modelValue': {} },
            key: (slider.channel),
            form: "",
            dataPart: (slider.channel),
            'aria-label': (messages.value[slider.channel]),
            modelValue: (slider.value),
            max: (slider.max),
            valueText: (slider.text),
            disabled: (disabled.value),
        }, ...__VLS_functionalComponentArgsRest(__VLS_8));
        let __VLS_12;
        const __VLS_13 = {
            /** @type {typeof __VLS_12.'update:modelValue'} */
            'onUpdate:modelValue': (...[$event]) => {
                void $event;
                return (__VLS_unwrap(setChannels, {})({ [slider.channel]: $event }));
                // @ts-ignore
                [disabled, channels, channels, messages, sliders, setChannels,];
            },
        };
        void __VLS_13;
        var __VLS_10;
        var __VLS_11;
        // @ts-ignore
        [];
    }
    __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({
        for: (`${__VLS_unwrap(panelId, {})}-hex`),
    });
    (messages.value.hex);
    const __VLS_14 = GhostInput;
    // @ts-ignore
    const __VLS_15 = __VLS_asFunctionalComponent1(__VLS_14, new __VLS_14({
        // @ts-ignore
        ...{ 'onUpdate:modelValue': {} }, ...{ 'onKeydown': {} }, ...{ 'onBlur': {} }, id: (`${__VLS_unwrap(panelId, {})}-hex`), ref: "hexField", form: "", dataPart: "hex", autocomplete: "off", autocapitalize: "off", spellcheck: "false", modelValue: (context.value.text.value), disabled: (disabled.value), invalid: (context.value.invalid.value || draftInvalid.value), 'aria-describedby': (draftInvalid.value ? `${__VLS_unwrap(panelId, {})}-error` : undefined),
    }));
    const __VLS_16 = __VLS_15({
        ...{ 'onUpdate:modelValue': {} },
        ...{ 'onKeydown': {} },
        ...{ 'onBlur': {} },
        id: (`${__VLS_unwrap(panelId, {})}-hex`),
        ref: "hexField",
        form: "",
        dataPart: "hex",
        autocomplete: "off",
        autocapitalize: "off",
        spellcheck: "false",
        modelValue: (context.value.text.value),
        disabled: (disabled.value),
        invalid: (context.value.invalid.value || draftInvalid.value),
        'aria-describedby': (draftInvalid.value ? `${__VLS_unwrap(panelId, {})}-error` : undefined),
    }, ...__VLS_functionalComponentArgsRest(__VLS_15));
    let __VLS_19;
    const __VLS_20 = {
        /** @type {typeof __VLS_19.'update:modelValue'} */
        'onUpdate:modelValue': (context.value.setDraft),
    };
    void __VLS_20;
    const __VLS_21 = {
        /** @type {typeof __VLS_19.keydown} */
        onKeydown: (onHexKeydown),
    };
    void __VLS_21;
    const __VLS_22 = {
        /** @type {typeof __VLS_19.blur} */
        onBlur: (onHexBlur),
    };
    void __VLS_22;
    var __VLS_17;
    var __VLS_18;
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        id: (`${__VLS_unwrap(panelId, {})}-error`),
        'data-part': "error",
        'aria-live': "polite",
    });
    (draftInvalid.value ? messages.value.invalid : '');
    // @ts-ignore
    [disabled, messages, messages, panelId, panelId, panelId, panelId, context, context, context, draftInvalid, draftInvalid, draftInvalid,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({
    setup: () => __VLS_exposed,
    __typeProps: {},
});
export default {};
