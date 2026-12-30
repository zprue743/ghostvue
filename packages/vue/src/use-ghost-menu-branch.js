import { computed, nextTick, shallowReactive, shallowRef, watch, } from 'vue';
import { sortByDocumentOrder } from './sort-by-document-order';
export const menuLevelKey = Symbol('ghost-menu-level');
export const submenuKey = Symbol('ghost-submenu');
function isInEvent(event, element) {
    if (!element)
        return false;
    const path = event.composedPath();
    return path.length > 0
        ? path.includes(element)
        : event.target instanceof Node && element.contains(event.target);
}
export function useGhostMenuLevel(parent, root, surface, visible) {
    const children = shallowReactive([]);
    const preferred = shallowRef();
    const activeChild = computed(() => {
        if (!visible())
            return;
        const eligible = (child) => child.requested() && !child.disabled();
        if (preferred.value && eligible(preferred.value))
            return preferred.value;
        return sortByDocumentOrder(children.filter(eligible), (child) => child.trigger())[0];
    });
    let request = 0;
    watch(visible, (open) => {
        if (open)
            return;
        request += 1;
        preferred.value = undefined;
        // A committed ancestor close resets models before its slot unmounts.
        for (const child of children)
            child.requestClose();
    }, { flush: 'sync' });
    // Once rendered, keep the incumbent while a sibling model requests entry.
    // Before mount, the first requested child in item order wins.
    watch(activeChild, (child) => {
        if (child &&
            (!preferred.value?.requested() || preferred.value.disabled())) {
            preferred.value = child;
        }
    }, { flush: 'post' });
    function openChild(child, focus, hover) {
        if (!visible() || child.disabled())
            return;
        const current = activeChild.value;
        if (hover &&
            current &&
            current !== child &&
            branchHasFocus(current.level)) {
            return;
        }
        const sequence = ++request;
        for (const sibling of children) {
            if (sibling !== child)
                sibling.cancelPending();
        }
        if (!current || current === child) {
            preferred.value = child;
            child.requestOpen(focus);
            return;
        }
        current.requestClose();
        void nextTick(() => {
            // A controlled sibling can reject the close; never reveal two children.
            if (sequence !== request || !visible() || activeChild.value === current) {
                return;
            }
            preferred.value = child;
            child.requestOpen(focus);
        });
    }
    function cancelChildRequests() {
        request += 1;
        for (const child of children)
            child.cancelPending();
    }
    const level = {
        parent,
        root,
        surface,
        clips: shallowRef(false),
        visible,
        activeChild: () => activeChild.value,
        hasChildren: () => children.length > 0,
        register(child) {
            children.push(child);
            return () => {
                if (preferred.value === child)
                    preferred.value = undefined;
                const index = children.indexOf(child);
                if (index >= 0)
                    children.splice(index, 1);
            };
        },
        open(child, focus) {
            openChild(child, focus, !focus);
        },
        openFromModel(child) {
            openChild(child, false, false);
        },
        cancelChildRequests,
        dismissOnNavigate(target) {
            // A closed submenu can still be waiting to open on hover.
            cancelChildRequests();
            const child = activeChild.value;
            if (child && child.trigger() !== target) {
                child.requestClose();
            }
        },
        dismissOutsideChild(event) {
            const child = activeChild.value;
            // A sibling trigger's activation owns the switch, including a single
            // close request when the current child is controlled.
            if (!child ||
                children.some((branch) => isInEvent(event, branch.trigger())))
                return;
            cancelChildRequests();
            child.requestClose();
        },
    };
    return level;
}
export function branchHasFocus(level) {
    const focus = level.surface()?.ownerDocument.activeElement;
    if (!focus)
        return false;
    return branchSurfaces(level).some((surface) => surface.contains(focus));
}
export function branchSurfaces(level) {
    const surface = level.surface();
    const child = level.activeChild();
    return [
        ...(surface ? [surface] : []),
        ...(child ? branchSurfaces(child.level) : []),
    ];
}
export function eventMenuLevel(level, event) {
    const child = level.activeChild();
    const descendant = child ? eventMenuLevel(child.level, event) : null;
    if (descendant)
        return descendant;
    return isInEvent(event, level.surface()) ? level : null;
}
/**
 * A pointer that has not come closer to the facing edge for this long has
 * stopped, and whatever is under it counts as entered.
 */
const TRAVEL_SETTLE_MS = 300;
/** Subpixel rounding where a child touches its trigger. */
const SIDE_TOLERANCE_PX = 1;
const travels = new WeakMap();
export function pointerTravel(root) {
    return travels.get(root);
}
/** The branch's trigger lies inside `ancestor`'s child, at any depth. */
export function containsBranch(ancestor, branch) {
    for (let level = branch.level.parent; level; level = level.parent) {
        if (level === ancestor.level)
            return true;
    }
    return false;
}
/**
 * The edge of the destination that faces the other surface, measured now so a
 * flipped, shifted, scrolled or right-to-left child needs no rule of its own.
 * Null when the child overlaps its trigger and there is no edge to aim for.
 */
function facingEdge(owner, from) {
    const surface = owner.level.surface();
    const triggerElement = owner.trigger();
    // An unplaced child still sits at its initial coordinates.
    if (!surface?.hasAttribute('data-placement') || !triggerElement)
        return null;
    const trigger = triggerElement.getBoundingClientRect();
    const child = surface.getBoundingClientRect();
    const target = from === 'trigger' ? child : trigger;
    let x;
    if (child.left >= trigger.right - SIDE_TOLERANCE_PX) {
        x = from === 'trigger' ? child.left : trigger.right;
    }
    else if (child.right <= trigger.left + SIDE_TOLERANCE_PX) {
        x = from === 'trigger' ? child.right : trigger.left;
    }
    else {
        return null;
    }
    return [
        { x, y: target.top },
        { x, y: target.bottom },
    ];
}
/** Inclusive point-in-triangle test by the sign of each edge's cross product. */
function inTriangle(point, a, b, c) {
    const side = (p, q) => (point.x - q.x) * (p.y - q.y) - (p.x - q.x) * (point.y - q.y);
    const ab = side(a, b);
    const bc = side(b, c);
    const ca = side(c, a);
    const negative = ab < 0 || bc < 0 || ca < 0;
    const positive = ab > 0 || bc > 0 || ca > 0;
    return !(negative && positive);
}
/**
 * Starts a journey when the pointer leaves `owner`'s trigger toward its open
 * child, or leaves the child toward the trigger. Returns false when there is
 * no room, so the caller falls back to the plain grace delay.
 *
 * While the pointer stays inside the triangle between where it left and the
 * destination's facing edge, and comes closer to that edge at least every
 * {@link TRAVEL_SETTLE_MS}, nothing opens or closes: the owner's close delay,
 * ancestors it left and triggers it crosses all wait. Off the way, those
 * replay the ordinary delays, and coming back on the way drops them again.
 *
 * Listeners exist only for the journey. It ends on arrival (the owner's
 * hover is cancelled), when the owner closes or unmounts, or on any key or
 * press, which also cancels every delay the journey started or held, so an
 * explicit action is never undone later by the pointer.
 */
export function startPointerTravel(owner, from, event) {
    const root = owner.level.root;
    const edge = facingEdge(owner, from);
    const ownerDocument = owner.trigger()?.ownerDocument;
    if (!edge || !ownerDocument)
        return false;
    const apex = { x: event.clientX, y: event.clientY };
    const ahead = Math.sign(edge[0].x - apex.x);
    if (ahead === 0)
        return false;
    const held = new Set();
    const previous = travels.get(root);
    if (previous) {
        // Leave events run from the innermost element out. If an ancestor's
        // surface reported first, it is held instead of competing with this one.
        if (containsBranch(previous.owner, owner)) {
            held.add(previous.owner);
            for (const ancestor of previous.held())
                held.add(ancestor);
        }
        previous.stop();
    }
    let entered;
    let distance = ahead * (edge[0].x - apex.x);
    let heading = true;
    let settle;
    function restartSettle() {
        clearTimeout(settle);
        settle = setTimeout(stray, TRAVEL_SETTLE_MS);
    }
    function stray() {
        if (!heading)
            return;
        heading = false;
        clearTimeout(settle);
        owner.closeSoon();
        for (const ancestor of held)
            ancestor.closeSoon();
        entered?.openSoon();
    }
    function resume() {
        heading = true;
        owner.stopTimer();
        for (const ancestor of held)
            ancestor.stopTimer();
        entered?.stopTimer();
    }
    function move(event) {
        if (event.pointerType !== 'mouse')
            return;
        const current = facingEdge(owner, from);
        const point = { x: event.clientX, y: event.clientY };
        if (!current) {
            stray();
            return;
        }
        const next = ahead * (current[0].x - point.x);
        const closer = next < distance;
        distance = next;
        if (!inTriangle(point, apex, current[0], current[1])) {
            stray();
        }
        else if (closer) {
            if (!heading)
                resume();
            restartSettle();
        }
    }
    function end(explicit) {
        clearTimeout(settle);
        ownerDocument?.removeEventListener('pointermove', move, true);
        ownerDocument?.removeEventListener('pointerdown', interrupt, true);
        ownerDocument?.removeEventListener('keydown', interrupt, true);
        if (travels.get(root) === travel)
            travels.delete(root);
        if (!explicit)
            return;
        owner.stopTimer();
        for (const ancestor of held)
            ancestor.stopTimer();
        entered?.stopTimer();
    }
    function interrupt() {
        end(true);
    }
    const travel = {
        owner,
        hold(branch) {
            held.add(branch);
            if (!heading)
                branch.closeSoon();
        },
        enter(branch) {
            entered = branch;
            if (!heading)
                branch.openSoon();
        },
        forget(branch) {
            if (branch === owner) {
                // The owner closed, was disabled or unmounted on its own account, so a
                // crossed trigger must not open later because of this journey. When
                // that trigger's own delay switched the menu, its timer already ran.
                entered?.stopTimer();
                end(false);
                return;
            }
            held.delete(branch);
            if (entered === branch)
                entered = undefined;
        },
        held: () => held,
        stop: () => {
            end(false);
        },
    };
    travels.set(root, travel);
    ownerDocument.addEventListener('pointermove', move, {
        capture: true,
        passive: true,
    });
    ownerDocument.addEventListener('pointerdown', interrupt, true);
    ownerDocument.addEventListener('keydown', interrupt, true);
    restartSettle();
    return true;
}
