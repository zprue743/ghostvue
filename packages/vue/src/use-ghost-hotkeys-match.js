import { canonicalKbdToken, toKbdTokens } from './use-ghost-kbd';
const MODIFIER_TOKENS = new Set(['mod', 'meta', 'win', 'ctrl', 'alt', 'shift']);
/** `event.key` of the tokens that `GhostKbd` names differently. */
const NAMED_KEYS = {
    enter: 'enter',
    esc: 'escape',
    tab: 'tab',
    space: ' ',
    backspace: 'backspace',
    delete: 'delete',
    insert: 'insert',
    home: 'home',
    end: 'end',
    pageup: 'pageup',
    pagedown: 'pagedown',
    up: 'arrowup',
    down: 'arrowdown',
    left: 'arrowleft',
    right: 'arrowright',
};
const FUNCTION_KEY = /^f(?:[1-9]|1\d|2[0-4])$/;
const CHARACTER = /^.$/su;
const LETTER = /^\p{L}$/u;
const LATIN_LETTER = /^\p{Script=Latin}$/u;
const BASIC_LETTER = /^[a-z]$/;
const DIGIT = /^\d$/;
function isCharacter(token) {
    return CHARACTER.test(token);
}
/** `null` when `keys` is not any number of modifiers and one other key. */
export function parseHotkey(keys) {
    const tokens = toKbdTokens(keys).map(canonicalKbdToken);
    const others = tokens.filter((token) => !MODIFIER_TOKENS.has(token));
    const key = others[0];
    if (key === undefined ||
        others.length > 1 ||
        !(key in NAMED_KEYS || FUNCTION_KEY.test(key) || isCharacter(key))) {
        return null;
    }
    return {
        modifiers: new Set(tokens.filter((token) => MODIFIER_TOKENS.has(token))),
        key,
    };
}
/** A letter, digit, symbol or Space: something a reader can type. */
export function isTypedKey({ key }) {
    return key === 'space' || isCharacter(key);
}
/** Shift alone does not count: Shift+N still types a character. */
export function hasCommandModifier({ modifiers }) {
    return [...modifiers].some((modifier) => modifier !== 'shift');
}
function requiredModifiers({ modifiers }, platform) {
    const apple = platform === 'apple';
    const mod = modifiers.has('mod');
    return {
        alt: modifiers.has('alt'),
        ctrl: modifiers.has('ctrl') || (mod && !apple),
        meta: modifiers.has('meta') || modifiers.has('win') || (mod && apple),
        shift: modifiers.has('shift'),
    };
}
function pressedModifiers(event, platform) {
    // Windows reports AltGr as Ctrl+Alt. On Apple systems Option can report
    // AltGraph too, and there it is a real Alt.
    const altGraph = platform === 'pc' && event.getModifierState('AltGraph');
    return {
        alt: event.altKey && !altGraph,
        ctrl: event.ctrlKey && !altGraph,
        meta: event.metaKey,
        shift: event.shiftKey,
    };
}
/** Whether a key press is this shortcut, on any keyboard layout. */
export function matchesHotkey(hotkey, event, platform) {
    const required = requiredModifiers(hotkey, platform);
    const pressed = pressedModifiers(event, platform);
    const { key } = hotkey;
    // Layouts differ in whether a symbol such as `?` needs Shift.
    const isSymbol = isCharacter(key) && !LETTER.test(key) && !DIGIT.test(key);
    if (required.alt !== pressed.alt ||
        required.ctrl !== pressed.ctrl ||
        required.meta !== pressed.meta ||
        (!isSymbol && required.shift !== pressed.shift)) {
        return false;
    }
    const typed = event.key.toLowerCase();
    if (typed === (NAMED_KEYS[key] ?? key))
        return true;
    // The physical key decides only where the typed one cannot: Option on a Mac
    // types a symbol, and a Cyrillic layout has no `k`. A press that types a
    // basic Latin letter is always that letter.
    if (BASIC_LETTER.test(key)) {
        const foreign = LETTER.test(typed) && !LATIN_LETTER.test(typed);
        return (event.code === `Key${key.toUpperCase()}` &&
            !BASIC_LETTER.test(typed) &&
            (pressed.alt || foreign));
    }
    if (DIGIT.test(key)) {
        return event.code === `Digit${key}` && !DIGIT.test(typed);
    }
    return false;
}
