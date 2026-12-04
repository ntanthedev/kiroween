// case-01-environment-art/4.2 (R6.6, R6.7, DD-4, G-4): Warm, everyday Vietnamese
// family portrait of Ms. Lan and her adult son Minh for the OBJ_03 cabinet screen.
// Uses a local static Vite `.webp` import (zero network calls, zero CSS
// `background-image: url(...)`, responsive inline styles with no hardcoded HTML
// width/height attributes). The visible caption stays DOM Evidence_Text in `Cabinet.tsx`.
import familyPhotoUrl from './assets/family-lan-minh.webp';

export function FamilyPhotoArt() {
  return (
    <img
      src={familyPhotoUrl}
      alt=""
      draggable={false}
      style={{
        display: 'block',
        width: '100%',
        height: 'auto',
        aspectRatio: '220 / 175',
        objectFit: 'cover',
      }}
    />
  );
}
