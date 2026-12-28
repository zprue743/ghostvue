/**
 * Gives `Date.now()` fractions of a millisecond in the `dom` project.
 *
 * Vue skips a listener that was attached after its event began, and compares
 * the two with `Date.now()`. When an event has a capture listener, a click in
 * the same millisecond as the mount looks too early and Vue drops it. Reused
 * workers are fast enough for that to happen, so tests failed at random.
 *
 * Fake timers replace `Date` as a whole and are not affected.
 */
Date.now = () => performance.timeOrigin + performance.now()
