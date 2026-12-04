// Archival architectural floorplan vignette of Margaret's 7.6 m x 8.4 m 1920s Craftsman Study-Parlor
// for Case02Briefing and Case02Board header context (R9.1, R9.2).
// Coordinates match CASE02_LAYOUT 1-to-1 with zero static IDs and zero external URLs.
import type { Case02SvgArtProps } from './OhioDigestPhotoArt';

export type OhioHouseZone = 'all' | 'desk' | 'credenza' | 'parlor' | 'foyer';

export type OhioHouseMapArtProps = Case02SvgArtProps & {
  readonly highlightZone?: OhioHouseZone;
};

export function OhioHouseMapArt({
  label,
  className,
  highlightZone = 'all',
}: OhioHouseMapArtProps) {
  const active = (z: Exclude<OhioHouseZone, 'all'>): boolean =>
    highlightZone === 'all' || highlightZone === z;

  return (
    <svg
      viewBox="0 0 480 320"
      role="img"
      aria-label={label}
      focusable="false"
      className={className}
      style={{ display: 'block', width: '100%', height: 'auto' }}
    >
      {/* Archival blueprint-parchment card */}
      <rect x="0" y="0" width="480" height="320" rx="8" fill="#182230" />
      <rect
        x="8"
        y="8"
        width="464"
        height="304"
        rx="5"
        fill="none"
        stroke="#364a63"
        strokeWidth="1.2"
      />

      {/* Subtle architectural grid lines */}
      {[80, 140, 200, 260, 320, 380].map((gx) => (
        <line key={gx} x1={gx} y1="20" x2={gx} y2="300" stroke="#223144" strokeWidth="1" />
      ))}
      {[60, 110, 160, 210, 260].map((gy) => (
        <line key={gy} x1="40" y1={gy} x2="440" y2={gy} stroke="#223144" strokeWidth="1" />
      ))}

      {/* Room perimeter walls (7.6 m x 8.4 m -> [100..380] x [34..286]) + 3-Faceted North Bay Alcove */}
      <path
        d="M100 34 L196 34 L212 18 L268 18 L284 34 L380 34 L380 286 L100 286 Z"
        fill="#1f2d3f"
        stroke="#c8b89a"
        strokeWidth="3"
      />

      {/* Center Kashan carpet outline */}
      <rect
        x="156"
        y="98"
        width="168"
        height="132"
        rx="3"
        fill="#3a232b"
        stroke="#9e7a42"
        strokeWidth="1.2"
        opacity="0.7"
      />

      {/* Zone 1: NW Credenza Alcove (OBJ_02) */}
      <g opacity={active('credenza') ? 1 : 0.42}>
        <rect x="110" y="44" width="58" height="24" rx="2" fill="#6b342c" stroke="#e2c799" strokeWidth="1.4" />
        <circle cx="139" cy="56" r="5" fill="#e8b858" />
      </g>

      {/* Zone 2: North Study Desk (OBJ_01 Planner + OBJ_04 24" PC + Banker's Lamp) */}
      <g opacity={active('desk') ? 1 : 0.42}>
        <rect x="184" y="72" width="102" height="32" rx="3" fill="#825a34" stroke="#f0d7a8" strokeWidth="1.5" />
        {/* Pushed-aside desk chair */}
        <circle cx="248" cy="118" r="10" fill="#465264" stroke="#9db0c6" strokeWidth="1.2" />
        {/* OBJ_01 & OBJ_04 anchor pins */}
        <circle cx="206" cy="88" r="5" fill="#f2c96b" />
        <circle cx="256" cy="86" r="5" fill="#6bd4c8" />
      </g>

      {/* West Wall Cork Pinboard (OBJ_06) & Bookcases */}
      <rect x="102" y="106" width="10" height="44" fill="#5c422c" />
      <rect x="101" y="156" width="7" height="38" fill="#b8986c" stroke="#f06b6b" strokeWidth="1.4" />
      <circle cx="105" cy="175" r="5" fill="#f06b6b" />
      <rect x="102" y="202" width="10" height="36" fill="#5c422c" />

      {/* East Masonry Fireplace Hearth & Mantel (OBJ_03) */}
      <rect x="354" y="128" width="24" height="68" fill="#7d382c" stroke="#d9b88f" strokeWidth="1.4" />
      <circle cx="366" cy="162" r="5" fill="#f29b4b" />

      {/* Zone 3: SE Reading Parlor (WingbackChair3D [2.68, 2.42] + EndTable OBJ_05 [1.78, 1.82]) */}
      <g opacity={active('parlor') ? 1 : 0.42}>
        <rect
          x="324"
          y="222"
          width="34"
          height="34"
          rx="6"
          fill="#2d5945"
          stroke="#9ec7b0"
          strokeWidth="1.4"
        />
        <circle cx="298" cy="212" r="13" fill="#5c3d26" stroke="#e2c799" strokeWidth="1.4" />
        <circle cx="298" cy="212" r="5" fill="#7cc6ff" />
      </g>

      {/* Zone 4: SW Foyer Threshold (GrandfatherClock3D [-3.48, 1.90] & Entry Door) */}
      <g opacity={active('foyer') ? 1 : 0.42}>
        <rect x="108" y="212" width="20" height="26" rx="2" fill="#472d1c" stroke="#d6b36a" strokeWidth="1.4" />
        {/* South Entry Door swing arc */}
        <line x1="184" y1="286" x2="222" y2="286" stroke="#182230" strokeWidth="5" />
        <line x1="184" y1="286" x2="214" y2="262" stroke="#e2c799" strokeWidth="2" />
        <path d="M222 286 A38 38 0 0 0 214 262" fill="none" stroke="#859bb5" strokeWidth="1.2" strokeDasharray="3 3" />
      </g>

      {/* North compass rose & scale bar (non-evidence architectural legend) */}
      <g aria-hidden="true" fill="#b8c7d9" fontFamily="monospace" fontSize="11">
        <polygon points="436,42 441,58 436,54 431,58" fill="#e2c799" />
        <text x="436" y="36" textAnchor="middle">N</text>
        <text x="424" y="296" textAnchor="end">7.6m × 8.4m</text>
      </g>
    </svg>
  );
}
