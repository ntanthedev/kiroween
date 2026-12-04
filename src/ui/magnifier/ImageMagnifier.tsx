// The Image_Magnifier (R28, D-12), shared by the laptop tab 2 and the phone thread 2.
// `useMagnifier` holds the on/off flag. `ImageMagnifier` shows the `[Image Magnifier]`
// button (key M), the hint line, and the photo with a round lens that replaces the
// cursor while the magnifier is on. It dispatches nothing: the owning screen reads the
// photo-local click point from `onPhotoClick`, which is called only while the magnifier
// is on (R28.7), and decides which Action a hit maps to (see `hitAt`).
import { useCallback, useEffect, useState, type ReactNode } from 'react';
import type { EngineStore } from '../../engine';
import { t } from '../../locales/ui';
import { useLanguage } from '../hooks';
import { UI_KEYS } from '../uiKeys';
import '../theme/devices.css';
import { PHOTO_HEIGHT, PHOTO_WIDTH, toPhotoPoint, type PhotoPoint } from './hitAreas';

/** The diameter of the round lens and how much it enlarges, in CSS pixels and times. */
const LENS_DIAMETER = 120;
const LENS_ZOOM = 2.5;

/**
 * The on/off flag of one magnifier. It starts off when the owning screen mounts (R28.8),
 * turns off when `resetKey` (the tab or thread number) changes (D-12) and is gone when
 * the screen unmounts, so a reopened screen starts off again.
 */
export function useMagnifier(resetKey: unknown): {
  active: boolean;
  toggle(): void;
  turnOff(): void;
} {
  const [active, setActive] = useState(false);
  const [seenKey, setSeenKey] = useState(resetKey);
  if (!Object.is(seenKey, resetKey)) {
    setSeenKey(resetKey);
    setActive(false);
  }
  const toggle = useCallback(() => setActive((on) => !on), []);
  const turnOff = useCallback(() => setActive(false), []);
  return { active, toggle, turnOff };
}

export type ImageMagnifierProps = {
  store: EngineStore;
  magnifier: { active: boolean; toggle(): void };
  /**
   * The photo, laid out PHOTO_WIDTH x PHOTO_HEIGHT. It is drawn twice (once in the lens,
   * enlarged), so it must not carry `data-evidence` or ids.
   */
  children: ReactNode;
  /** Buttons shown before the `[Image Magnifier]` button in the same toolbar. */
  toolbarStart?: ReactNode;
  /** Called with the click point in photo-local coordinates, only while the magnifier is on. */
  onPhotoClick?: (point: PhotoPoint) => void;
};

export function ImageMagnifier({
  store,
  magnifier,
  children,
  toolbarStart,
  onPhotoClick,
}: ImageMagnifierProps) {
  const language = useLanguage(store);
  const { active, toggle } = magnifier;
  const [pointer, setPointer] = useState<PhotoPoint | null>(null);

  // The key listener lives exactly as long as the button is shown (R28.2).
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.code !== 'KeyM' || event.repeat) return;
      if (event.ctrlKey || event.altKey || event.metaKey) return;
      toggle();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [toggle]);

  const pointOf = (event: { clientX: number; clientY: number; currentTarget: HTMLElement }) =>
    toPhotoPoint(event.currentTarget.getBoundingClientRect(), event.clientX, event.clientY);

  return (
    <div className="image-magnifier" data-testid="image-magnifier" data-active={active}>
      <div className="toolbar">
        {toolbarStart}
        <button
          type="button"
          className="magnifier-button"
          data-testid="magnifier-button"
          aria-pressed={active}
          aria-keyshortcuts="M"
          onClick={toggle}
        >
          <svg
            aria-hidden="true"
            width="16"
            height="16"
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
          >
            <circle cx="7" cy="7" r="4.5" />
            <line x1="10.4" y1="10.4" x2="14" y2="14" />
          </svg>
          {t(language, UI_KEYS.magnifierButton)}{' '}
          <span className="key">{t(language, UI_KEYS.magnifierKey)}</span>
        </button>
      </div>
      <p className="magnifier-hint" data-testid="magnifier-hint">
        {t(language, active ? UI_KEYS.magnifierClickPrompt : UI_KEYS.magnifierTurnOn)}
      </p>
      <div className="magnifier-frame">
        <div
          className="magnifier-photo"
          data-testid="magnifier-photo"
          style={{
            position: 'relative',
            width: PHOTO_WIDTH,
            height: PHOTO_HEIGHT,
            overflow: 'hidden',
            cursor: active ? 'none' : 'auto',
          }}
          onPointerMove={(event) => setPointer(pointOf(event))}
          onPointerLeave={() => setPointer(null)}
          onClick={(event) => {
            if (!active || onPhotoClick === undefined) return;
            const point = pointOf(event);
            if (point !== null) onPhotoClick(point);
          }}
        >
          {children}
          {active && pointer !== null ? (
            <div
              className="magnifier-lens"
              data-testid="magnifier-lens"
              role="img"
              aria-label={t(language, UI_KEYS.magnifierLens)}
              style={{
                position: 'absolute',
                left: pointer.x - LENS_DIAMETER / 2,
                top: pointer.y - LENS_DIAMETER / 2,
                width: LENS_DIAMETER,
                height: LENS_DIAMETER,
                borderRadius: '50%',
                overflow: 'hidden',
                pointerEvents: 'none',
              }}
            >
              <div
                aria-hidden="true"
                style={{
                  position: 'absolute',
                  left: 0,
                  top: 0,
                  width: PHOTO_WIDTH,
                  height: PHOTO_HEIGHT,
                  transformOrigin: '0 0',
                  transform: `translate(${LENS_DIAMETER / 2 - pointer.x * LENS_ZOOM}px, ${LENS_DIAMETER / 2 - pointer.y * LENS_ZOOM}px) scale(${LENS_ZOOM})`,
                }}
              >
                {children}
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
