// Forensic schematic for E4 (19:22:08 Remote Support Session Audit, OBJ_04):
// Illustrates how a remote Privacy Curtain masks the local victim screen black while background
// file reads and bank wires execute toward an unverified abstract endpoint (zero geographic/ethnic icons, R1.5, R9.4).
import type { Case02SvgArtProps } from './OhioDigestPhotoArt';

export type RemotePrivacyDiagramStepLabels = {
  readonly localScreen: string;
  readonly curtainMask: string;
  readonly backgroundTransfer: string;
};

export type RemotePrivacyDiagramArtProps = Case02SvgArtProps & {
  readonly stepLabels?: RemotePrivacyDiagramStepLabels;
};

const DEFAULT_STEPS: RemotePrivacyDiagramStepLabels = {
  localScreen: '19:22 · Local Screen Hidden',
  curtainMask: 'Background File & Wire Access',
  backgroundTransfer: 'Unverified Remote Session (?)',
};

export function RemotePrivacyDiagramArt({
  label,
  className,
  stepLabels = DEFAULT_STEPS,
}: RemotePrivacyDiagramArtProps) {
  return (
    <svg
      viewBox="0 0 600 220"
      role="img"
      aria-label={label}
      focusable="false"
      className={className}
      style={{ display: 'block', width: '100%', height: 'auto' }}
    >
      {/* Dark forensic slate board */}
      <rect x="0" y="0" width="600" height="220" rx="10" fill="#101722" />
      <rect
        x="4"
        y="4"
        width="592"
        height="212"
        rx="8"
        fill="none"
        stroke="#27364a"
        strokeWidth="1.5"
      />

      {/* Column 1: Local Monitor Masked by Black Privacy Curtain */}
      <g>
        <rect
          x="24"
          y="28"
          width="156"
          height="136"
          rx="8"
          fill="#16202e"
          stroke="#3b4f6b"
          strokeWidth="1.5"
        />
        {/* 24" Monitor silhouette */}
        <rect x="44" y="46" width="116" height="72" rx="4" fill="#06080c" stroke="#536884" strokeWidth="2" />
        <rect x="94" y="118" width="16" height="14" fill="#6d7e96" />
        <rect x="78" y="132" width="48" height="4" rx="2" fill="#8596ad" />
        {/* Privacy Curtain maintenance ribbon + crossed-eye geometry */}
        <rect x="52" y="72" width="100" height="20" rx="3" fill="#1b2838" />
        <ellipse cx="102" cy="82" rx="11" ry="6" fill="none" stroke="#8ad6e6" strokeWidth="1.6" />
        <circle cx="102" cy="82" r="2.5" fill="#8ad6e6" />
        <line x1="90" y1="90" x2="114" y2="74" stroke="#e05a4f" strokeWidth="2" />
      </g>

      {/* Connector 1 -> 2 (Curtain barrier vs active OS tunnel) */}
      <g>
        <line x1="184" y1="96" x2="216" y2="96" stroke="#e05a4f" strokeWidth="2.2" strokeDasharray="4 3" />
        <polygon points="216,91 225,96 216,101" fill="#e05a4f" />
      </g>

      {/* Column 2: Hidden Local OS Layer Reading Dossiers & Executing Wires */}
      <g>
        <rect
          x="228"
          y="28"
          width="156"
          height="136"
          rx="8"
          fill="#1b1824"
          stroke="#9e3b42"
          strokeWidth="1.6"
        />
        {/* Document card A (Retirement_403b.pdf) */}
        <rect x="246" y="48" width="54" height="66" rx="4" fill="#dfd7c6" />
        <polygon points="286,48 300,62 286,62" fill="#b8ae99" />
        <rect x="254" y="70" width="38" height="5" rx="2" fill="#6b5b4b" />
        <rect x="254" y="80" width="30" height="4" rx="2" fill="#8c7b6a" />
        <rect x="254" y="90" width="34" height="4" rx="2" fill="#8c7b6a" />

        {/* Document card B (CountyBank_Wire.pdf) */}
        <rect x="312" y="48" width="54" height="66" rx="4" fill="#e6dfd0" stroke="#c94a4a" strokeWidth="1.5" />
        <rect x="320" y="62" width="38" height="7" rx="2" fill="#b83238" />
        <rect x="320" y="76" width="34" height="4" rx="2" fill="#5c6470" />
        <rect x="320" y="86" width="28" height="4" rx="2" fill="#5c6470" />
        <rect x="320" y="96" width="36" height="6" rx="2" fill="#c98a2e" />

        {/* Active keystroke/packet pulse strip */}
        <polyline
          points="246,136 270,136 278,124 286,146 294,130 304,136 366,136"
          fill="none"
          stroke="#f07167"
          strokeWidth="2"
        />
      </g>

      {/* Connector 2 -> 3 (Outbound remote tunnel) */}
      <g>
        <line x1="388" y1="96" x2="420" y2="96" stroke="#f0a848" strokeWidth="2.2" />
        <polygon points="420,91 429,96 420,101" fill="#f0a848" />
      </g>

      {/* Column 3: Abstract Unverified Remote Session Node (Epistemic Boundary, zero flags/stereotypes) */}
      <g>
        <rect
          x="432"
          y="28"
          width="144"
          height="136"
          rx="8"
          fill="#141d29"
          stroke="#56708f"
          strokeWidth="1.5"
          strokeDasharray="6 4"
        />
        <circle
          cx="504"
          cy="88"
          r="34"
          fill="#1b2838"
          stroke="#d9a441"
          strokeWidth="2"
          strokeDasharray="5 4"
        />
        {/* Abstract terminal node + epistemic '?' */}
        <rect x="486" y="74" width="36" height="24" rx="3" fill="none" stroke="#9db4cc" strokeWidth="1.8" />
        <text
          x="504"
          y="92"
          aria-hidden="true"
          textAnchor="middle"
          fontSize="16"
          fontWeight="700"
          fontFamily="monospace"
          fill="#f3c669"
        >
          ?
        </text>
        <line x1="494" y1="104" x2="514" y2="104" stroke="#9db4cc" strokeWidth="1.8" />
      </g>

      {/* Localized step captions along bottom margin */}
      <g aria-hidden="true" textAnchor="middle" fontSize="11.5" fontFamily="system-ui, sans-serif" fill="#d3deeb">
        <text x="102" y="190">{stepLabels.localScreen}</text>
        <text x="306" y="190">{stepLabels.curtainMask}</text>
        <text x="504" y="190">{stepLabels.backgroundTransfer}</text>
      </g>
    </svg>
  );
}
