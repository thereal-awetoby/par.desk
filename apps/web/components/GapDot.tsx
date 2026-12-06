import { REGIME_LABEL, regimeTone, type Regime } from "@/lib/regime";

/** A regime as a small dot: green for tight, amber for mild, red for wide, a ring for dislocated.
 *  Always next to a number or a label, which carry the meaning; the dot only helps scanning. */
export default function GapDot({ regime }: { regime: Regime }) {
  return <span className={`gap-dot ${regimeTone(regime)}`} title={REGIME_LABEL[regime]} aria-hidden="true" />;
}
