// Hit rectangles of the Image_Magnifier photos (R17.6, R17.7, design "Anomaly/finding
// hit rectangles"). Which pixels count as "the six-finger hand" is a drawing decision,
// so these rectangles are UI layout data, not an Engine rule. They are in the photo's
// own coordinate space: (0, 0) is its top-left corner and one unit is one CSS pixel at
// PHOTO_WIDTH x PHOTO_HEIGHT. The photo drawn by the laptop (tab 2) and the phone
// (thread 2) must put each feature inside its rectangle.
import type { OfficerFinding, markTab2Anomaly } from '../../engine';

/** The laptop tab 2 anomaly an `markTab2Anomaly` Action names. */
export type Tab2Anomaly = Parameters<typeof markTab2Anomaly>[0];

/** The two magnified photos: the "Master Quang" photo and the "officer" photo. */
export type MagnifierPhoto = 'EXPERT' | 'OFFICER';

export type HitRect = { x: number; y: number; width: number; height: number };

/** The size, in CSS pixels, at which a magnified photo is laid out. */
export const PHOTO_WIDTH = 480;
export const PHOTO_HEIGHT = 360;

/** A point in photo-local coordinates. */
export type PhotoPoint = { x: number; y: number };

/**
 * Laptop tab 2. The certificate sits left of centre and the six-finger hand holds its
 * right edge.
 */
export const EXPERT_AREAS: Readonly<Record<Tab2Anomaly, HitRect>> = {
  CERT_TEXT: { x: 150, y: 190, width: 138, height: 100 },
  SIX_FINGER: { x: 300, y: 226, width: 96, height: 80 },
};

/**
 * Phone thread 2. The rank insignia and the name plate are on the uniform; the receiving
 * account line is the strip at the bottom of the photo.
 */
export const OFFICER_AREAS: Readonly<Record<OfficerFinding, HitRect>> = {
  INSIGNIA: { x: 96, y: 150, width: 72, height: 56 },
  NAMEPLATE: { x: 204, y: 196, width: 120, height: 36 },
  ACCOUNT: { x: 48, y: 292, width: 384, height: 44 },
};

/** True when (x, y) is inside `rect`: the left and top edges count, the right and bottom do not. */
function inside(rect: HitRect, x: number, y: number): boolean {
  return x >= rect.x && x < rect.x + rect.width && y >= rect.y && y < rect.y + rect.height;
}

/** The anomaly or finding under a point of `photo`, or `null` outside every rectangle. */
export function hitAt(photo: 'EXPERT', x: number, y: number): Tab2Anomaly | null;
export function hitAt(photo: 'OFFICER', x: number, y: number): OfficerFinding | null;
export function hitAt(photo: MagnifierPhoto, x: number, y: number): Tab2Anomaly | OfficerFinding | null;
export function hitAt(
  photo: MagnifierPhoto,
  x: number,
  y: number,
): Tab2Anomaly | OfficerFinding | null {
  const areas: Readonly<Record<string, HitRect>> = photo === 'EXPERT' ? EXPERT_AREAS : OFFICER_AREAS;
  for (const [id, rect] of Object.entries(areas)) {
    if (inside(rect, x, y)) return id as Tab2Anomaly | OfficerFinding;
  }
  return null;
}

/**
 * A pointer position in photo-local coordinates, given the photo element's on-screen box.
 * Returns `null` for a box with no area (the photo is not laid out).
 */
export function toPhotoPoint(
  box: { left: number; top: number; width: number; height: number },
  clientX: number,
  clientY: number,
): PhotoPoint | null {
  if (!(box.width > 0) || !(box.height > 0)) return null;
  return {
    x: ((clientX - box.left) * PHOTO_WIDTH) / box.width,
    y: ((clientY - box.top) * PHOTO_HEIGHT) / box.height,
  };
}
