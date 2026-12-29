/** What is closed, but in the page: other days, the rest of a list, sessions. A day comes before what is closed in it. */
const CLOSED = '[hidden="until-found"], details:not([open]) > :not(summary)';

/**
 * Works out the layout of the closed parts, one small piece at a time while the
 * browser has nothing else to do. Otherwise it happens all at once when a day is
 * chosen or something reads the whole page, as the browser's own assistants do,
 * and in a large edition in Bangla no tap is answered meanwhile. Nothing opens
 * and nothing is loaded. Without requestIdleCallback the page works as before.
 */
export function layOutWhenIdle(within: Element) {
  if (!window.requestIdleCallback) return () => {};
  let stopped = false;
  let handle = 0;
  let parts: Element[] | undefined;

  const work = (deadline: IdleDeadline) => {
    parts ??= [...within.querySelectorAll(CLOSED)].reverse();
    // Asking for a position is what makes the browser lay a closed part out. It then keeps the result.
    do {
      const part = parts.pop();
      (part?.firstElementChild ?? part)?.getBoundingClientRect();
    } while (parts.length && deadline.timeRemaining() > 8);
    if (parts.length) handle = window.requestIdleCallback(work);
  };
  const start = () =>
    void document.fonts.ready.then(() => {
      if (!stopped) handle = window.requestIdleCallback(work);
    });

  if (document.readyState === "complete") start();
  else window.addEventListener("load", start, { once: true });
  return () => {
    stopped = true;
    window.removeEventListener("load", start);
    window.cancelIdleCallback(handle);
  };
}
