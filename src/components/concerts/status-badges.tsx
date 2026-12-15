import { Badge } from "@/components/ui/badge";
import type { ConcertStatusValue } from "@/lib/concerts/types";

export function StatusBadges({
  status,
  isDemo,
  ended,
}: {
  status: ConcertStatusValue;
  isDemo: boolean;
  ended?: boolean;
}) {
  return (
    <>
      {ended && <Badge variant="muted">Ended</Badge>}
      {!ended && status === "CANCELLED" && <Badge variant="danger">Cancelled</Badge>}
      {!ended && status === "SOLD_OUT" && <Badge variant="danger">Sold out</Badge>}
      {!ended && status === "FEW_LEFT" && <Badge variant="warning">Few left</Badge>}
      {isDemo && (
        <Badge variant="demo" title="Sample data for testing — not a real event">
          Demo
        </Badge>
      )}
    </>
  );
}
