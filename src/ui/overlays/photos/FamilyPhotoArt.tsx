// case-01-environment-art/4.2 (R6.6, R6.7): Warm, everyday Vietnamese family
// portrait of Ms. Lan and her adult son Minh for the OBJ_03 cabinet screen.
// Uses a local static Vite `.webp` import (zero network calls, zero CSS
// `background-image: url(...)`). The visible caption stays DOM Evidence_Text in
// `Cabinet.tsx`.
import familyPhotoUrl from './assets/family-lan-minh.webp';

export const FAMILY_PHOTO_WIDTH = 220;
export const FAMILY_PHOTO_HEIGHT = 175;

export function FamilyPhotoArt() {
  return (
    <img
      src={familyPhotoUrl}
      alt=""
      width={FAMILY_PHOTO_WIDTH}
      height={FAMILY_PHOTO_HEIGHT}
      draggable={false}
      style={{
        display: 'block',
        width: '100%',
        height: 'auto',
        aspectRatio: `${FAMILY_PHOTO_WIDTH} / ${FAMILY_PHOTO_HEIGHT}`,
        objectFit: 'cover',
      }}
    />
  );
}
