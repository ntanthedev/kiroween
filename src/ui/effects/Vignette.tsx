// A dark detective edge vignette at the screen borders. It never moves or
// flashes, so it needs no Reduce effects variant, and it is the same in every
// Phase. The red border that follows the Pressure_State is a separate component
// (RedBorder). Strictly pointer-events: none; pure CSS radial gradient.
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
        background:
          'radial-gradient(ellipse at 50% 48%, rgba(4, 8, 9, 0) 44%, rgba(4, 8, 9, 0.34) 75%, rgba(3, 6, 7, 0.78) 100%)',
      }}
    />
  );
}
