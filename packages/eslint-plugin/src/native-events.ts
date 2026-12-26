/**
 * Events that a browser can send to an element, from the event maps of the
 * TypeScript DOM library, with the prefixed and touch events it leaves out.
 * The names are lowercase, as the browser sends them.
 */
const NATIVE_EVENTS =
  'abort animationcancel animationend animationiteration animationstart auxclick beforeinput beforematch beforetoggle blur cancel canplay canplaythrough change click close command compositionend compositionstart compositionupdate contextlost contextmenu contextrestored copy cuechange cut dblclick drag dragend dragenter dragleave dragover dragstart drop durationchange emptied encrypted ended enterpictureinpicture error focus focusin focusout formdata fullscreenchange fullscreenerror gotpointercapture input invalid keydown keypress keyup leavepictureinpicture load loadeddata loadedmetadata loadstart lostpointercapture mousedown mouseenter mouseleave mousemove mouseout mouseover mouseup paste pause play playing pointercancel pointerdown pointerenter pointerleave pointermove pointerout pointerover pointerrawupdate pointerup progress ratechange reset resize scroll scrollend securitypolicyviolation seeked seeking select selectionchange selectstart slotchange stalled submit suspend timeupdate toggle touchcancel touchend touchmove touchstart transitioncancel transitionend transitionrun transitionstart volumechange waiting waitingforkey wheel ' +
  'beforexrselect gesturechange gestureend gesturestart interest loseinterest mousewheel scrollsnapchange scrollsnapchanging touchforcechange webkitanimationend webkitanimationiteration webkitanimationstart webkittransitionend'

const nativeEvents = new Set(NATIVE_EVENTS.split(' '))

/** Whether a browser sends an event with exactly this name. */
export function isNativeEvent(name: string): boolean {
  return nativeEvents.has(name)
}
