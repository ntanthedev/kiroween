// Display-only flashlight toggle state shared between FlashlightRig (World) and Hud (UI).
// Plain TypeScript with zero React, Three, or DOM imports (DD-18).

type Listener = () => void;

let flashlightOn = true;
const listeners = new Set<Listener>();

function notify(): void {
  for (const listener of [...listeners]) {
    if (listeners.has(listener)) listener();
  }
}

/** Current flashlight power state; defaults to `true` at the start of every Run. */
export function getFlashlightOn(): boolean {
  return flashlightOn;
}

/** Updates flashlight power state and notifies subscribers only when the value changes. */
export function setFlashlightOn(on: boolean): void {
  if (Object.is(flashlightOn, on)) return;
  flashlightOn = on;
  notify();
}

/** Toggles the flashlight power state and returns the new value. */
export function toggleFlashlight(): boolean {
  setFlashlightOn(!flashlightOn);
  return flashlightOn;
}

/** Resets the flashlight back to ON (`true`) on Run reset. */
export function resetFlashlight(): void {
  setFlashlightOn(true);
}

/** Subscribes a listener to flashlight power state changes. Returns an unsubscribe function. */
export function subscribeFlashlight(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
