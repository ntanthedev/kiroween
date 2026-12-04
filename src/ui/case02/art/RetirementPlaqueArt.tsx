// Beveled American walnut and brushed-brass retirement keepsake plaque on Hearth Mantel (OBJ_03).
// Renders localized plaque lines cleanly with zero static IDs and zero external URLs (R9.1-R9.4).
import type { Case02SvgArtProps } from './OhioDigestPhotoArt';

export type RetirementPlaqueArtProps = Case02SvgArtProps & {
  readonly headline?: string;
  readonly schoolLine?: string;
  readonly honoreeLine?: string;
};

export function RetirementPlaqueArt({
  label,
  className,
  headline = '34 Years — Maple Grove Elementary',
  schoolLine = '1988 – 2022 · Dedicated Classroom Educator',
  honoreeLine = 'Margaret Wilson',
}: RetirementPlaqueArtProps) {
  return (
    <svg
      viewBox="0 0 420 260"
      role="img"
      aria-label={label}
      focusable="false"
      className={className}
      style={{ display: 'block', width: '100%', height: 'auto' }}
    >
      {/* Outer beveled quarter-sawn American walnut shield plaque */}
      <rect x="10" y="10" width="400" height="240" rx="18" fill="#3a2315" />
      <rect
        x="18"
        y="18"
        width="384"
        height="224"
        rx="14"
        fill="#4f311e"
        stroke="#26160c"
        strokeWidth="2"
      />

      {/* Inner brushed satin-brass plate with notched corners */}
      <rect
        x="36"
        y="34"
        width="348"
        height="192"
        rx="8"
        fill="#d6b36a"
        stroke="#8c6928"
        strokeWidth="2.5"
      />
      <rect
        x="44"
        y="42"
        width="332"
        height="176"
        rx="5"
        fill="none"
        stroke="#594015"
        strokeWidth="1.2"
      />

      {/* Four turned-brass corner rosette rivets */}
      {[
        [54, 52],
        [366, 52],
        [54, 208],
        [366, 208],
      ].map(([cx, cy], idx) => (
        <g key={idx}>
          <circle cx={cx} cy={cy} r="5.5" fill="#9c7832" stroke="#4d3610" strokeWidth="1.2" />
          <circle cx={cx} cy={cy} r="2.2" fill="#f0d999" />
        </g>
      ))}

      {/* Engraved open-book & sugar-maple leaf crest */}
      <g>
        <path
          d="M178 68 Q194 62 210 70 Q226 62 242 68 L242 94 Q226 88 210 96 Q194 88 178 94 Z"
          fill="#f2dfa8"
          stroke="#4d3610"
          strokeWidth="1.8"
        />
        <line x1="210" y1="70" x2="210" y2="96" stroke="#4d3610" strokeWidth="1.6" />
        <polygon
          points="210,50 214,58 222,56 217,63 221,67 210,65 199,67 203,63 198,56 206,58"
          fill="#7d3120"
        />
      </g>

      {/* Decorative engraved divider rule */}
      <line x1="92" y1="112" x2="328" y2="112" stroke="#594015" strokeWidth="1.2" />

      {/* Engraved plaque copy (aria-hidden since root role="img" carries full localized label) */}
      <g aria-hidden="true" textAnchor="middle" fill="#2d1d09">
        <text x="210" y="138" fontSize="16" fontWeight="700" fontFamily="Georgia, serif">
          {headline}
        </text>
        <text x="210" y="166" fontSize="13.5" fontFamily="Georgia, serif" fill="#473012">
          {schoolLine}
        </text>
        <text x="210" y="198" fontSize="20" fontWeight="700" fontFamily="Georgia, serif">
          {honoreeLine}
        </text>
      </g>
    </svg>
  );
}
