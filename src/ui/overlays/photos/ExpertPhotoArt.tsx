// case-01-environment-art/4.1 (R6.2, R6.3, R6.5, R6.7): Realistic fictional
// Vietnamese studio portrait of "Master Quang" (Trần Quang) for laptop tab 2,
// laid out at PHOTO_WIDTH x PHOTO_HEIGHT (480 x 360). Warped AI certificate
// gibberish sits squarely inside EXPERT_AREAS.CERT_TEXT and the 6-finger hand
// gripping the certificate edge sits squarely inside EXPERT_AREAS.SIX_FINGER.
// Uses a local static Vite `.webp` import (zero network calls, zero CSS
// `background-image: url(...)`, zero DOM `id` / `data-testid` / `data-evidence`
// because ImageMagnifier renders this component twice: main + zoomed lens).
import {
  EXPERT_AREAS,
  PHOTO_HEIGHT,
  PHOTO_WIDTH,
  type PhotoPoint,
  type Tab2Anomaly,
} from '../../magnifier/hitAreas';
import expertPhotoUrl from './assets/expert-quang.webp';

/** Visible centres of each drawn Sign in 480x360 photo coordinates (R6.3). */
export const EXPERT_FEATURES: Readonly<Record<Tab2Anomaly, PhotoPoint>> = {
  CERT_TEXT: { x: 219, y: 240 },
  SIX_FINGER: { x: 348, y: 266 },
};

export function ExpertPhotoArt({
  label,
  found,
}: {
  label: string;
  found: readonly Tab2Anomaly[];
}) {
  return (
    <div
      className="expert-photo"
      role="img"
      aria-label={label}
      style={{
        position: 'relative',
        width: PHOTO_WIDTH,
        height: PHOTO_HEIGHT,
        background: '#1b2630',
        overflow: 'hidden',
      }}
    >
      <img
        src={expertPhotoUrl}
        alt=""
        aria-hidden="true"
        draggable={false}
        width={PHOTO_WIDTH}
        height={PHOTO_HEIGHT}
        style={{
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          display: 'block',
          pointerEvents: 'none',
        }}
      />
      {found.map((anomaly) => {
        const area = EXPERT_AREAS[anomaly];
        return (
          <div
            key={anomaly}
            aria-hidden="true"
            data-marked={anomaly}
            style={{
              position: 'absolute',
              left: area.x - 4,
              top: area.y - 4,
              width: area.width + 8,
              height: area.height + 8,
              border: '3px dashed #ffd36b',
              borderRadius: 4,
              boxSizing: 'border-box',
              pointerEvents: 'none',
              boxShadow: '0 0 0 1px rgba(0, 0, 0, 0.65)',
            }}
          />
        );
      })}
    </div>
  );
}
