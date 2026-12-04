// Suburban Maple Grove, Ohio autumn editorial banner for the hijacked Ohio Daily Digest article (OBJ_04, E1).
// Pure inline vector SVG: zero external URLs, zero static DOM IDs, zero internal testids (R9.1-R9.5).

export type Case02SvgArtProps = {
  readonly label: string;
  readonly className?: string;
};

export function OhioDigestPhotoArt({ label, className }: Case02SvgArtProps) {
  return (
    <svg
      viewBox="0 0 640 240"
      role="img"
      aria-label={label}
      focusable="false"
      className={className}
      style={{ display: 'block', width: '100%', height: 'auto' }}
    >
      {/* Overcast November late-afternoon Ohio sky bands */}
      <rect x="0" y="0" width="640" height="240" fill="#cbbba2" />
      <rect x="0" y="0" width="640" height="96" fill="#9aa8b8" opacity="0.65" />
      <rect x="0" y="72" width="640" height="68" fill="#dfc49c" opacity="0.55" />

      {/* Soft distant wooded ridge */}
      <path
        d="M0 156 Q90 132 185 148 T370 142 T540 150 L640 140 L640 185 L0 185 Z"
        fill="#6e7668"
      />

      {/* Historic Maple Grove red-brick Town Hall & clock cupola (left-center) */}
      <g>
        <rect x="78" y="96" width="146" height="84" fill="#8f3d2f" />
        <polygon points="70,96 151,58 232,96" fill="#463a36" />
        {/* Cupola belfry & spire */}
        <rect x="137" y="38" width="28" height="24" fill="#ebe3d2" />
        <polygon points="133,38 151,18 169,38" fill="#3c3330" />
        <circle cx="151" cy="50" r="6.5" fill="#f7f2e4" stroke="#463a36" strokeWidth="1.5" />
        <line x1="151" y1="50" x2="151" y2="46" stroke="#3c3330" strokeWidth="1.3" />
        <line x1="151" y1="50" x2="154.5" y2="51.5" stroke="#3c3330" strokeWidth="1.3" />
        {/* White Colonial portico & windows */}
        <rect x="131" y="132" width="40" height="48" fill="#e8dfd0" />
        <polygon points="126,132 151,116 176,132" fill="#f2eadc" />
        <rect x="144" y="146" width="14" height="34" fill="#4a3528" />
        {[94, 112, 180, 198].map((wx) => (
          <g key={wx}>
            <rect x={wx} y="110" width="12" height="20" fill="#dfd5c2" />
            <rect x={wx + 1.5} y="112" width="9" height="16" fill="#516273" />
            <rect x={wx} y="142" width="12" height="22" fill="#dfd5c2" />
            <rect x={wx + 1.5} y="144" width="9" height="18" fill="#516273" />
          </g>
        ))}
      </g>

      {/* Town-green white wooden bandstand gazebo (right-center) */}
      <g>
        <polygon points="392,126 446,98 500,126" fill="#4f4844" />
        <rect x="400" y="126" width="92" height="5" fill="#f0e9da" />
        <rect x="406" y="131" width="5" height="42" fill="#f0e9da" />
        <rect x="443.5" y="131" width="5" height="42" fill="#f0e9da" />
        <rect x="481" y="131" width="5" height="42" fill="#f0e9da" />
        <rect x="402" y="160" width="88" height="13" fill="#dfd6c3" />
        <rect x="396" y="173" width="100" height="7" fill="#bfb49e" />
      </g>

      {/* Town common lawn & brick herringbone promenade */}
      <rect x="0" y="178" width="640" height="62" fill="#7c875e" />
      <polygon points="215,240 296,180 344,180 425,240" fill="#a25543" />
      <polygon points="228,240 301,180 339,180 412,240" fill="#b46550" opacity="0.7" />

      {/* Lush autumn Ohio sugar-maple canopies (russet, amber, harvest gold) */}
      <g>
        {/* Left sugar maple */}
        <rect x="38" y="138" width="9" height="52" fill="#4a362a" />
        <circle cx="28" cy="116" r="28" fill="#b84a2c" />
        <circle cx="56" cy="108" r="32" fill="#d47b2a" />
        <circle cx="42" cy="88" r="25" fill="#e2a43b" />

        {/* Center-left maple */}
        <rect x="274" y="136" width="8" height="46" fill="#4a362a" />
        <circle cx="264" cy="118" r="24" fill="#c95b2b" />
        <circle cx="290" cy="114" r="26" fill="#de9434" />
        <circle cx="278" cy="96" r="21" fill="#e8b448" />

        {/* Right sugar maple */}
        <rect x="564" y="132" width="10" height="58" fill="#4a362a" />
        <circle cx="548" cy="112" r="31" fill="#a83c28" />
        <circle cx="584" cy="106" r="34" fill="#cf6c28" />
        <circle cx="568" cy="82" r="27" fill="#dfa038" />
      </g>

      {/* Cast-iron suburban streetlamp with warm dusk globe */}
      <rect x="356" y="128" width="3.5" height="58" fill="#2c3034" />
      <circle cx="357.75" cy="124" r="9" fill="#ffe6a3" opacity="0.45" />
      <circle cx="357.75" cy="124" r="4.8" fill="#fff2c6" />

      {/* Scattered fallen maple leaves across the brick walk & lawn */}
      {[
        [248, 212, '#c84b2c'],
        [272, 224, '#e09b34'],
        [314, 206, '#b83e26'],
        [338, 228, '#df882c'],
        [374, 218, '#c9542b'],
        [142, 198, '#d47b2a'],
        [512, 204, '#c84b2c'],
      ].map(([lx, ly, col], i) => (
        <ellipse
          key={i}
          cx={Number(lx)}
          cy={Number(ly)}
          rx="4.5"
          ry="2.2"
          fill={String(col)}
        />
      ))}
    </svg>
  );
}
