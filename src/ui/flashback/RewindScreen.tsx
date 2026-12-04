// The rewind screen (design "`src/ui/flashback`", R3.1, R3.4, R5.5, R18.2). It
// is the only screen while the rewind runs: no Beat_Panel and no control that
// dispatches an ACT3 Action. It mounts the non-interactive VhsNoise layer
// stacked below the ACT3 HUD while the Room goes dark and relights in the World.
import { VhsNoise } from './VhsNoise';

export function RewindScreen() {
  return (
    <div className="rewind-screen" data-testid="rewind-screen" data-screen="rewind">
      <VhsNoise />
    </div>
  );
}
