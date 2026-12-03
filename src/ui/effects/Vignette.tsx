// A dark vignette at the screen edges. It never moves or flashes, so it needs no
// Reduce effects variant, and it is the same in every Phase. The red border that
// follows the Pressure_State is a separate component (RedBorder).
export function Vignette() {
  return (
    <div
      className="vignette"
      data-testid="vignette"
      aria-hidden="true"
      style={{
        position: 'absolute',
        inset: 0,
        pointerEvents: 'none',
        background: 'radial-gradient(ellipse at center, rgba(0, 0, 0, 0) 55%, rgba(0, 0, 0, 0.55) 100%)',
      }}
    />
  );
}
