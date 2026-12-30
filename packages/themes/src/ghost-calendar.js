import { defineComponent, h, ref, } from 'vue';
import { GhostCalendar as GhostUnstyledCalendar, } from '@ghostvue/vue';
const propOptions = {
    // `null` is forwarded as a controlled empty selection; only `undefined`
    // leaves the headless root uncontrolled.
    modelValue: {
        type: [Object, Array],
        default: undefined,
    },
    defaultValue: {
        type: [Object, Array],
        default: undefined,
    },
    selectionMode: {
        type: String,
        default: 'single',
    },
    minValue: {
        type: Object,
        default: undefined,
    },
    maxValue: {
        type: Object,
        default: undefined,
    },
    // Unset must reach the headless root, so a config provider can apply.
    locale: {
        type: String,
        default: undefined,
    },
    weekStartsOn: {
        type: Number,
        default: undefined,
    },
    visibleMonth: {
        type: Object,
        default: undefined,
    },
    defaultVisibleMonth: {
        type: Object,
        default: undefined,
    },
    today: {
        type: Object,
        default: undefined,
    },
    disabled: { type: Boolean, default: false },
};
const emits = ['update:modelValue', 'update:visibleMonth', 'select'];
// A generic setup signature, as on the themed GhostSlider, so the
// `update:modelValue` payload follows `selectionMode`.
const Calendar = Object.assign(defineComponent((props, { attrs, emit, slots, expose }) => {
    // The headless root is renderless and always exposes `element: null`.
    // This wrapper does render an element, the scope container, so it
    // exposes that instead: a ref on the themed root then reaches the
    // calendar's outer box, as the themed manifest documents.
    const scope = ref(null);
    expose({
        get element() {
            return scope.value;
        },
    });
    return () => {
        const { class: scopeClass, style: scopeStyle, ...rootAttrs } = attrs;
        const calendarProps = {
            ...rootAttrs,
            selectionMode: props.selectionMode,
            locale: props.locale,
            disabled: props.disabled,
            'onUpdate:modelValue': (value) => {
                emit('update:modelValue', value);
            },
            'onUpdate:visibleMonth': (month) => {
                emit('update:visibleMonth', month);
            },
            onSelect: (date) => {
                emit('select', date);
            },
        };
        if (props.modelValue !== undefined) {
            calendarProps['modelValue'] = props.modelValue;
        }
        if (props.defaultValue !== undefined) {
            calendarProps['defaultValue'] = props.defaultValue;
        }
        if (props.minValue !== undefined) {
            calendarProps['minValue'] = props.minValue;
        }
        if (props.maxValue !== undefined) {
            calendarProps['maxValue'] = props.maxValue;
        }
        if (props.weekStartsOn !== undefined) {
            calendarProps['weekStartsOn'] = props.weekStartsOn;
        }
        if (props.visibleMonth !== undefined) {
            calendarProps['visibleMonth'] = props.visibleMonth;
        }
        if (props.defaultVisibleMonth !== undefined) {
            calendarProps['defaultVisibleMonth'] = props.defaultVisibleMonth;
        }
        if (props.today !== undefined) {
            calendarProps['today'] = props.today;
        }
        return h('div', {
            ref: scope,
            class: ['ghost-themed-scope', scopeClass],
            style: scopeStyle,
        }, [h(GhostUnstyledCalendar, calendarProps, slots)]);
    };
}, { name: 'GhostCalendar', inheritAttrs: false }), { props: propOptions, emits });
/**
 * Themed {@link GhostCalendar} root wrapper. The headless root renders no
 * element, so this wrapper adds a block `.ghost-themed-scope` container that
 * activates the calendar recipe for every part, including the weekday header,
 * week rows, and cells the grid renders itself. Consumer `class` and `style`
 * land on that container; other attributes and props reach the headless root.
 */
export const GhostCalendar = Calendar;
