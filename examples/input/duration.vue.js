import { computed, nextTick, ref } from 'vue';
import { GhostButton, GhostCard, GhostField, GhostFieldControl, GhostFieldDescription, GhostFieldError, GhostFieldLabel, GhostInput, GhostProgress, } from '@ghostvue/themes';
const MIN_SECONDS = 30;
const MAX_SECONDS = 30 * 60;
// Stand-in for the live canary's elapsed time, fixed so the sample is stable.
const ELAPSED_SECONDS = 130;
/*
 * Parse `mm:ss` into whole seconds. Minutes take one or two digits so `5:00`
 * is accepted; seconds always take two, so `5:0` is a typo rather than a
 * guess. Each failure returns the message the field shows.
 */
function parseDuration(text) {
    const match = /^(\d{1,2}):(\d{2})$/.exec(text.trim());
    if (!match)
        return { error: 'Enter minutes and seconds, like 05:00.' };
    const minutes = Number(match[1]);
    const seconds = Number(match[2]);
    if (seconds > 59)
        return { error: 'Seconds must be from 00 to 59.' };
    const total = minutes * 60 + seconds;
    if (total < MIN_SECONDS || total > MAX_SECONDS)
        return { error: 'Enter a bake time from 00:30 to 30:00.' };
    return { seconds: total };
}
/** Format whole seconds as zero-padded `mm:ss` for the field and the bar. */
function formatDuration(totalSeconds) {
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}
/*
 * Screen readers read `02:10` digit by digit or as a clock time, so the bar's
 * accessible value text spells the units out.
 */
function speakDuration(totalSeconds) {
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    const parts = [];
    if (minutes > 0)
        parts.push(`${String(minutes)} min`);
    if (seconds > 0 || minutes === 0)
        parts.push(`${String(seconds)} s`);
    return parts.join(' ');
}
// The saved value is seconds; the field holds the text the reader typed.
const bakeSeconds = ref(5 * 60);
const draft = ref(formatDuration(bakeSeconds.value));
// Errors wait for the first Save so a half-typed value is not flagged.
const attempted = ref(false);
const status = ref('');
const parsed = computed(() => parseDuration(draft.value));
const error = computed(() => attempted.value && 'error' in parsed.value ? parsed.value.error : '');
// A shorter bake than the time already elapsed reads as complete.
const elapsed = computed(() => Math.min(ELAPSED_SECONDS, bakeSeconds.value));
const progressText = computed(() => `${formatDuration(elapsed.value)} of ${formatDuration(bakeSeconds.value)}`);
const progressValueText = computed(() => `${speakDuration(elapsed.value)} of ${speakDuration(bakeSeconds.value)}`);
async function save(event) {
    // Read the form now: `currentTarget` is cleared once the handler returns.
    const form = event.currentTarget;
    attempted.value = true;
    const result = parsed.value;
    if ('error' in result) {
        status.value = '';
        // `aria-invalid` lands on the next render, so wait before looking for it.
        await nextTick();
        if (form instanceof HTMLFormElement)
            form.querySelector('[aria-invalid="true"]')?.focus();
        return;
    }
    bakeSeconds.value = result.seconds;
    // Normalize `5:00` to `05:00` so the field matches what was stored.
    draft.value = formatDuration(result.seconds);
    attempted.value = false;
    status.value = `Saved ${String(result.seconds)} seconds.`;
}
function clearStatus() {
    status.value = '';
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(error, {});
    void {};
    __VLS_asFunctionalElement1(__VLS_intrinsics.form, __VLS_intrinsics.form)({
        ...{ onSubmit: (save) },
        ...{ onInput: (clearStatus) },
        ...{ class: "canary-bake" },
        novalidate: true,
    });
    /** @type {__VLS_StyleScopedClasses['canary-bake']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostCard | typeof GhostCard} */
    GhostCard;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        as: "section", 'aria-labelledby': "canary-bake-title",
    }));
    const __VLS_2 = __VLS_1({
        as: "section",
        'aria-labelledby': "canary-bake-title",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    {
        const { header: __VLS_6 } = __VLS_nonNull(__VLS_3.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "canary-bake__header" },
        });
        /** @type {__VLS_StyleScopedClasses['canary-bake__header']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.h2, __VLS_intrinsics.h2)({
            id: "canary-bake-title",
            ...{ class: "canary-bake__title" },
        });
        /** @type {__VLS_StyleScopedClasses['canary-bake__title']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            ...{ class: "canary-bake__lead" },
        });
        /** @type {__VLS_StyleScopedClasses['canary-bake__lead']} */ ;
    }
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "canary-bake__body" },
    });
    /** @type {__VLS_StyleScopedClasses['canary-bake__body']} */ ;
    let __VLS_7;
    /** @ts-ignore @type { | typeof GhostField | typeof GhostField} */
    GhostField;
    // @ts-ignore
    const __VLS_8 = __VLS_asFunctionalComponent1(__VLS_7, new __VLS_7({
        // @ts-ignore
        invalid: (error.value !== ''),
    }));
    const __VLS_9 = __VLS_8({
        invalid: (error.value !== ''),
    }, ...__VLS_functionalComponentArgsRest(__VLS_8));
    var __VLS_10;
    const { default: __VLS_12 } = __VLS_nonNull(__VLS_10.slots);
    let __VLS_13;
    /** @ts-ignore @type { | typeof GhostFieldLabel | typeof GhostFieldLabel} */
    GhostFieldLabel;
    // @ts-ignore
    const __VLS_14 = __VLS_asFunctionalComponent1(__VLS_13, new __VLS_13({
    // @ts-ignore
    }));
    const __VLS_15 = __VLS_14({}, ...__VLS_functionalComponentArgsRest(__VLS_14));
    var __VLS_16;
    const { default: __VLS_18 } = __VLS_nonNull(__VLS_16.slots);
    // @ts-ignore
    [error,];
    let __VLS_19;
    /** @ts-ignore @type { | typeof GhostFieldDescription | typeof GhostFieldDescription} */
    GhostFieldDescription;
    // @ts-ignore
    const __VLS_20 = __VLS_asFunctionalComponent1(__VLS_19, new __VLS_19({
    // @ts-ignore
    }));
    const __VLS_21 = __VLS_20({}, ...__VLS_functionalComponentArgsRest(__VLS_20));
    var __VLS_22;
    const { default: __VLS_24 } = __VLS_nonNull(__VLS_22.slots);
    // @ts-ignore
    [];
    let __VLS_25;
    /** @ts-ignore @type { | typeof GhostFieldControl | typeof GhostFieldControl} */
    GhostFieldControl;
    // @ts-ignore
    const __VLS_26 = __VLS_asFunctionalComponent1(__VLS_25, new __VLS_25({
    // @ts-ignore
    }));
    const __VLS_27 = __VLS_26({}, ...__VLS_functionalComponentArgsRest(__VLS_26));
    var __VLS_28;
    {
        const { default: __VLS_30 } = __VLS_nonNull(__VLS_28.slots);
        const [field] = __VLS_vSlot(__VLS_nonNull(__VLS_30));
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "canary-bake__control" },
        });
        /** @type {__VLS_StyleScopedClasses['canary-bake__control']} */ ;
        let __VLS_31;
        /** @ts-ignore @type { | typeof GhostInput} */
        GhostInput;
        // @ts-ignore
        const __VLS_32 = __VLS_asFunctionalComponent1(__VLS_31, new __VLS_31({
            // @ts-ignore
            ...(field), modelValue: (__VLS_unwrap(draft, {})), name: "bakeTime", autocomplete: "off", spellcheck: "false", maxlength: "5", block: true,
        }));
        const __VLS_33 = __VLS_32({
            ...(field),
            modelValue: (__VLS_unwrap(draft, {})),
            name: "bakeTime",
            autocomplete: "off",
            spellcheck: "false",
            maxlength: "5",
            block: true,
        }, ...__VLS_functionalComponentArgsRest(__VLS_32));
        // @ts-ignore
        [draft,];
    }
    if (error.value) {
        let __VLS_36;
        /** @ts-ignore @type { | typeof GhostFieldError | typeof GhostFieldError} */
        GhostFieldError;
        // @ts-ignore
        const __VLS_37 = __VLS_asFunctionalComponent1(__VLS_36, new __VLS_36({
        // @ts-ignore
        }));
        const __VLS_38 = __VLS_37({}, ...__VLS_functionalComponentArgsRest(__VLS_37));
        var __VLS_39;
        const { default: __VLS_41 } = __VLS_nonNull(__VLS_39.slots);
        (error.value);
        // @ts-ignore
        [error, error,];
    }
    // @ts-ignore
    [];
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "canary-bake__progress" },
    });
    /** @type {__VLS_StyleScopedClasses['canary-bake__progress']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "canary-bake__row" },
    });
    /** @type {__VLS_StyleScopedClasses['canary-bake__row']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
        ...{ class: "canary-bake__label" },
    });
    /** @type {__VLS_StyleScopedClasses['canary-bake__label']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
        ...{ class: "canary-bake__value" },
    });
    /** @type {__VLS_StyleScopedClasses['canary-bake__value']} */ ;
    (__VLS_unwrap(progressText, {}));
    let __VLS_42;
    /** @ts-ignore @type { | typeof GhostProgress} */
    GhostProgress;
    // @ts-ignore
    const __VLS_43 = __VLS_asFunctionalComponent1(__VLS_42, new __VLS_42({
        // @ts-ignore
        label: "Canary bake", value: (__VLS_unwrap(elapsed, {})), max: (__VLS_unwrap(bakeSeconds, {})), valueText: (__VLS_unwrap(progressValueText, {})),
    }));
    const __VLS_44 = __VLS_43({
        label: "Canary bake",
        value: (__VLS_unwrap(elapsed, {})),
        max: (__VLS_unwrap(bakeSeconds, {})),
        valueText: (__VLS_unwrap(progressValueText, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_43));
    {
        const { footer: __VLS_47 } = __VLS_nonNull(__VLS_3.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "canary-bake__actions" },
        });
        /** @type {__VLS_StyleScopedClasses['canary-bake__actions']} */ ;
        let __VLS_48;
        /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
        GhostButton;
        // @ts-ignore
        const __VLS_49 = __VLS_asFunctionalComponent1(__VLS_48, new __VLS_48({
            // @ts-ignore
            type: "submit",
        }));
        const __VLS_50 = __VLS_49({
            type: "submit",
        }, ...__VLS_functionalComponentArgsRest(__VLS_49));
        var __VLS_51;
        const { default: __VLS_53 } = __VLS_nonNull(__VLS_51.slots);
        // @ts-ignore
        [progressText, elapsed, bakeSeconds, progressValueText,];
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            ...{ class: "canary-bake__status" },
            role: "status",
        });
        /** @type {__VLS_StyleScopedClasses['canary-bake__status']} */ ;
        (__VLS_unwrap(status, {}));
        // @ts-ignore
        [status,];
    }
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
