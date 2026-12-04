// Warm autumn cedar-porch portrait of fictional Margaret Wilson (67) and adult daughter Emily.
// Rendered simultaneously in MantelKeepsakeOverlay (OBJ_03) and Smartphone Photos (OBJ_05)
// with zero static IDs, zero external URLs, and dignified original character design (R9.1-R9.4).
import type { Case02SvgArtProps } from './OhioDigestPhotoArt';

export type MargaretEmilyPortraitArtProps = Case02SvgArtProps & {
  readonly variant?: 'mantel' | 'phone';
};

export function MargaretEmilyPortraitArt({
  label,
  className,
  variant = 'mantel',
}: MargaretEmilyPortraitArtProps) {
  const framed = variant === 'mantel';
  return (
    <svg
      viewBox="0 0 360 280"
      role="img"
      aria-label={label}
      focusable="false"
      className={className}
      style={{ display: 'block', width: '100%', height: 'auto' }}
    >
      {/* Warm golden-hour autumn porch backdrop */}
      <rect x="0" y="0" width="360" height="280" fill="#dfbe8a" />
      <rect x="0" y="0" width="360" height="172" fill="#e8cda0" opacity="0.65" />

      {/* Craftsman cedar clapboard siding & porch rail */}
      {[28, 56, 84, 112, 140, 168].map((sy) => (
        <line key={sy} x1="0" y1={sy} x2="360" y2={sy} stroke="#c7a574" strokeWidth="1.5" />
      ))}
      <rect x="18" y="0" width="22" height="280" fill="#efe7d6" />
      <rect x="320" y="0" width="22" height="280" fill="#efe7d6" />
      <rect x="0" y="188" width="360" height="10" fill="#e8decb" />
      <rect x="0" y="198" width="360" height="82" fill="#b89464" />

      {/* Trailing autumn sugar-maple boughs in upper corners */}
      <g>
        <circle cx="54" cy="36" r="24" fill="#c8522b" opacity="0.88" />
        <circle cx="82" cy="24" r="20" fill="#df8e32" opacity="0.88" />
        <circle cx="302" cy="32" r="25" fill="#b84228" opacity="0.88" />
        <circle cx="274" cy="22" r="19" fill="#e09c38" opacity="0.88" />
      </g>

      {/* Left figure: Margaret Wilson (67, silver-white wavy bob, tortoiseshell glasses, sage cardigan) */}
      <g>
        {/* Sage-olive cable cardigan & warm cream blouse */}
        <path d="M74 280 C78 214 106 192 146 192 C186 192 208 214 214 280 Z" fill="#5e7260" />
        <polygon points="128,192 146,232 164,192" fill="#f3ebd9" />
        <path d="M126 194 L146 236 L166 194" fill="none" stroke="#48594a" strokeWidth="4" />
        {/* Warm pearl-button accents */}
        <circle cx="146" cy="246" r="2.6" fill="#f0e8d6" />
        <circle cx="146" cy="262" r="2.6" fill="#f0e8d6" />

        {/* Neck & silver-white wavy bob back layer */}
        <circle cx="146" cy="134" r="40" fill="#d8d6d0" />
        <circle cx="116" cy="144" r="18" fill="#cfcdc6" />
        <circle cx="176" cy="144" r="18" fill="#cfcdc6" />
        <rect x="136" y="168" width="20" height="26" rx="8" fill="#e6be9e" />

        {/* Face & warm expression */}
        <ellipse cx="146" cy="140" rx="28" ry="33" fill="#ecc7a8" />
        <path
          d="M118 130 C122 104 148 100 174 126 C166 112 138 110 118 130 Z"
          fill="#e6e4de"
        />
        {/* Tortoiseshell reading glasses */}
        <rect
          x="124"
          y="131"
          width="18"
          height="12"
          rx="4"
          fill="none"
          stroke="#5c3822"
          strokeWidth="2.4"
        />
        <rect
          x="150"
          y="131"
          width="18"
          height="12"
          rx="4"
          fill="none"
          stroke="#5c3822"
          strokeWidth="2.4"
        />
        <line x1="142" y1="136" x2="150" y2="136" stroke="#5c3822" strokeWidth="2.2" />
        <circle cx="133" cy="137" r="2.2" fill="#362822" />
        <circle cx="159" cy="137" r="2.2" fill="#362822" />
        {/* Gentle laugh lines & warm smile */}
        <path d="M136 154 Q146 162 156 154" fill="none" stroke="#9e5b48" strokeWidth="2.4" strokeLinecap="round" />
      </g>

      {/* Right figure: Adult daughter Emily (chestnut hair, ochre coat, russet autumn scarf) */}
      <g>
        <path d="M168 280 C174 210 198 186 234 186 C270 186 294 212 300 280 Z" fill="#b87d32" />
        {/* Russet knit scarf */}
        <path
          d="M206 184 Q234 204 262 184 L256 212 Q234 224 212 212 Z"
          fill="#8f3228"
        />
        <rect x="242" y="202" width="15" height="44" rx="5" fill="#8f3228" />

        {/* Chestnut shoulder-length hair & neck */}
        <ellipse cx="234" cy="132" rx="38" ry="44" fill="#4f3224" />
        <rect x="224" y="160" width="20" height="26" rx="8" fill="#e8c1a0" />

        {/* Face & warm smile leaning slightly toward Margaret */}
        <ellipse cx="234" cy="130" rx="27" ry="32" fill="#efd0b2" />
        <path
          d="M207 124 C212 96 254 94 261 124 C248 108 220 108 207 124 Z"
          fill="#5c3a29"
        />
        <circle cx="223" cy="128" r="2.4" fill="#33241e" />
        <circle cx="245" cy="128" r="2.4" fill="#33241e" />
        <path d="M224 145 Q234 153 244 145" fill="none" stroke="#a25c4a" strokeWidth="2.4" strokeLinecap="round" />
      </g>

      {/* Optional maple-wood keepsake frame border when displayed on Hearth Mantel */}
      {framed ? (
        <g>
          <rect
            x="4"
            y="4"
            width="352"
            height="272"
            fill="none"
            stroke="#6e4427"
            strokeWidth="8"
          />
          <rect
            x="10"
            y="10"
            width="340"
            height="260"
            fill="none"
            stroke="#f2ead8"
            strokeWidth="4"
          />
        </g>
      ) : null}
    </svg>
  );
}
