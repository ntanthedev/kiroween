// Film grain over the Canvas (design "DOM layers"). A low-contrast noise tile
// drawn from an inline SVG (no download, R26.3). It sits in the Effect_Layer,
// below every Overlay, so it never covers Evidence_Text (R24.2). The tile shifts
// three times a second at most; with Reduce effects on it holds still (R23.5).
import { getPreferences, type EngineStore } from '../../engine';
import { useSelector } from '../hooks';

const GRAIN_TILE =
  "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'>" +
  "<filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/></filter>" +
  "<rect width='100%' height='100%' filter='url(%23n)'/></svg>\")";

const KEYFRAMES = `@keyframes ir-film-grain-shift { 0% { background-position: 0 0; } 33% { background-position: -40px 25px; } 66% { background-position: 30px -35px; } 100% { background-position: 0 0; } }`;

export function FilmGrain({ store }: { store: EngineStore }) {
  const reduceEffects = useSelector(store, (state) => getPreferences(state).reduceEffects);
  return (
    <div
      className="film-grain"
      data-testid="film-grain"
      data-still={reduceEffects ? 'true' : 'false'}
      aria-hidden="true"
      style={{
        position: 'absolute',
        inset: 0,
        pointerEvents: 'none',
        backgroundImage: GRAIN_TILE,
        backgroundSize: '160px 160px',
        opacity: reduceEffects ? 0.04 : 0.07,
        animationName: reduceEffects ? 'none' : 'ir-film-grain-shift',
        animationDuration: '1s',
        animationTimingFunction: 'steps(1, end)',
        animationIterationCount: 'infinite',
      }}
    >
      <style>{KEYFRAMES}</style>
    </div>
  );
}
