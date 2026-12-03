// The rewind screen (design "`src/ui/flashback`", R3.4, R5.5). It is the only
// screen while the rewind runs: no Beat_Panel and no control that dispatches an
// ACT3 Action. The Room under it goes dark and relights in the World.
export function RewindScreen() {
  return <div className="rewind-screen" data-testid="rewind-screen" data-screen="rewind" />;
}
