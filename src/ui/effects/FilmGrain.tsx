// Film grain over the Canvas (design "DOM layers"). Two lightweight crisscross
// repeating-linear-gradient micro-grain layers (no external image assets, R26.3),
// shifted via compositor-only translate3d so zero main-thread repaints occur
// after the initial paint. It sits in the Effect_Layer, below every Overlay, so
// it never covers Evidence_Text (R24.2). The grain shifts at most three times a
// second; with Reduce effects on it holds still (R23.5).
import { getPreferences, type EngineStore } from '../../engine';
import { useSelector } from '../hooks';

const GRAIN_GRADIENTS = [
  'repeating-linear-gradient(0deg, rgba(240, 232, 215, 0.22) 0px, rgba(240, 232, 215, 0.22) 1px, transparent 1px, transparent 3px, rgba(4, 8, 9, 0.24) 3px, rgba(4, 8, 9, 0.24) 4px, transparent 4px, transparent 5px)',
  'repeating-linear-gradient(90deg, rgba(215, 201, 169, 0.18) 0px, rgba(215, 201, 169, 0.18) 1px, transparent 1px, transparent 4px, rgba(4, 8, 9, 0.2) 4px, rgba(4, 8, 9, 0.2) 5px, transparent 5px, transparent 7px)',
].join(', ');

const KEYFRAMES =
  '@keyframes ir-film-grain-shift { ' +
  '0% { transform: translate3d(0, 0, 0); } ' +
  '33% { transform: translate3d(-5px, 3px, 0); } ' +
  '66% { transform: translate3d(4px, -6px, 0); } ' +
  '100% { transform: translate3d(0, 0, 0); } ' +
  '}';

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
        inset: '-8px',
        pointerEvents: 'none',
        backgroundImage: GRAIN_GRADIENTS,
        opacity: reduceEffects ? 0.05 : 0.085,
        willChange: 'transform',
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
