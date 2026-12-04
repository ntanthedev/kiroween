// case-01-environment-art/4.1 (R6.2, R6.3, R6.5, R6.7): Realistic fictional
// AI-spliced officer portrait ("Lt. Col. Hung") for phone thread 2, laid out
// at PHOTO_WIDTH x PHOTO_HEIGHT (480 x 360). Invented non-regulation crooked
// shoulder insignia sits squarely inside OFFICER_AREAS.INSIGNIA, the garbled
// nameplate (`aria-hidden="true"`) sits inside OFFICER_AREAS.NAMEPLATE, and
// the localized receiving account line stays real DOM text at OFFICER_AREAS.ACCOUNT.
// Uses a local static Vite `.webp` import (zero network calls, zero CSS
// `background-image: url(...)`, zero DOM `id` / `data-testid` / `data-evidence`,
// R6.5: ImageMagnifier renders the photo twice — main + 2.5x lens).
import type { OfficerFinding } from '../../../engine';
import {
  OFFICER_AREAS,
  PHOTO_HEIGHT,
  PHOTO_WIDTH,
  type HitRect,
  type PhotoPoint,
} from '../../magnifier/hitAreas';
import officerPhotoUrl from './assets/officer-hung.webp';

/** Visible centres of each drawn Sign in 480x360 photo coordinates (R6.3). */
export const OFFICER_FEATURES: Readonly<Record<OfficerFinding, PhotoPoint>> = {
  INSIGNIA: { x: 132, y: 178 },
  NAMEPLATE: { x: 264, y: 214 },
  ACCOUNT: { x: 240, y: 314 },
};

function box(rect: HitRect) {
  return {
    position: 'absolute',
    left: rect.x,
    top: rect.y,
    width: rect.width,
    height: rect.height,
  } as const;
}

export function OfficerPhotoArt({
  label,
  accountText,
  marked,
}: {
  label: string;
  accountText: string;
  marked: readonly OfficerFinding[];
}) {
  const namePlate = OFFICER_AREAS.NAMEPLATE;
  const account = OFFICER_AREAS.ACCOUNT;

  return (
    <div
      className="officer-photo"
      role="img"
      aria-label={label}
      style={{
        position: 'relative',
        width: PHOTO_WIDTH,
        height: PHOTO_HEIGHT,
        background: '#1e2c26',
        color: '#f0e8d7',
        overflow: 'hidden',
      }}
    >
      <img
        src={officerPhotoUrl}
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

      {/* AI-distorted uniform nameplate inside OFFICER_AREAS.NAMEPLATE (204, 196, 120x36) */}
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          left: namePlate.x + 8,
          top: namePlate.y + 4,
          width: namePlate.width - 16,
          height: namePlate.height - 8,
          background: '#1a201b',
          color: '#efe3b8',
          border: '2px solid #b59445',
          borderRadius: 2,
          boxSizing: 'border-box',
          fontSize: 12,
          fontWeight: 700,
          lineHeight: '24px',
          textAlign: 'center',
          letterSpacing: 0.9,
          overflow: 'hidden',
          whiteSpace: 'nowrap',
          transform: 'rotate(-1.2deg)',
          boxShadow: '0 2px 5px rgba(0, 0, 0, 0.58)',
          pointerEvents: 'none',
        }}
      >
        HÙNỮ TRƯỞÑG
      </div>

      {/* Personal receiving account strip inside OFFICER_AREAS.ACCOUNT (48, 292, 384x44); no id/data-testid/data-evidence (R6.5) */}
      <div
        style={{
          ...box(account),
          background: '#10161c',
          color: '#f0e8d7',
          border: '1px solid #a68b60',
          borderRadius: 4,
          boxSizing: 'border-box',
          fontSize: 16,
          fontWeight: 600,
          lineHeight: '42px',
          textAlign: 'center',
          overflow: 'hidden',
          whiteSpace: 'nowrap',
        }}
      >
        {accountText}
      </div>

      {/* Golden forensic outlines for marked findings */}
      {marked.map((finding) => (
        <div
          key={finding}
          aria-hidden="true"
          data-marked={finding}
          style={{
            ...box(OFFICER_AREAS[finding]),
            border: '3px solid #ffd54a',
            borderRadius: 4,
            boxSizing: 'border-box',
            pointerEvents: 'none',
            boxShadow: '0 0 0 1px rgba(0, 0, 0, 0.65)',
          }}
        />
      ))}
    </div>
  );
}
