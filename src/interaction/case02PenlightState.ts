// Dedicated Case #02 Investigator Penlight toggle store shared between
// InvestigatorPenlightRig (Case02_World) and Case02Hud (Case02_UI).
// Plain TypeScript with zero React, Three, DOM, or Case #01 flashlightState imports (R2.5, R8.1, DD-4).

type Listener = () => void;

let penlightOn = true;
const listeners = new Set<Listener>();

function notify(): void {
  for (const listener of [...listeners]) {
    if (listeners.has(listener)) listener();
  }
}

/** Current Case #02 penlight power state; defaults to `true` (`ON`) at the start of every Run. */
export function getCase02PenlightOn(): boolean {
  return penlightOn;
}

/** Updates Case #02 penlight power state and notifies subscribers only when the value changes. */
export function setCase02PenlightOn(on: boolean): void {
  if (Object.is(penlightOn, on)) return;
  penlightOn = on;
  notify();
}

/** Toggles the Case #02 penlight power state and returns the new value. */
export function toggleCase02Penlight(): boolean {
  setCase02PenlightOn(!penlightOn);
  return penlightOn;
}

/** Resets the Case #02 penlight back to `ON` (`true`) on Run reset (`onRunReset`). */
export function resetCase02Penlight(): void {
  setCase02PenlightOn(true);
}

/** Subscribes a listener to Case #02 penlight power state changes. Returns an unsubscribe function. */
export function subscribeCase02Penlight(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
