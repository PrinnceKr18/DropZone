/**
 * Single-series column chart (server-rendered, no JS): thin columns from one baseline,
 * 4px rounded tops, recessive axis, a hover/focus tooltip on every column, the peak
 * labelled directly, and a table view. Colour is the validated brand pink.
 */
export function DailyColumns({
  title,
  data,
  unit,
}: {
  title: string;
  data: { label: string; short: string; value: number }[];
  unit: string;
}) {
  const max = Math.max(1, ...data.map((d) => d.value));
  const peak = data.reduce((best, d, i) => (d.value > (data[best]?.value ?? -1) ? i : best), 0);
  const total = data.reduce((t, d) => t + d.value, 0);

  return (
    <figure className="rounded-2xl border border-border bg-card p-5">
      <figcaption className="flex items-baseline justify-between gap-3">
        <span className="font-semibold">{title}</span>
        <span className="text-sm text-muted-foreground tabular-nums">
          {total.toLocaleString("en-IN")} {unit} total
        </span>
      </figcaption>

      <div className="relative mt-6 h-40" aria-hidden="false">
        {/* recessive gridline at the max, baseline at 0 */}
        <div className="absolute inset-x-0 top-0 border-t border-dashed border-border" />
        <span className="absolute -top-5 right-0 text-xs text-muted-foreground tabular-nums">
          {max}
        </span>
        <ol
          className="absolute inset-0 flex items-end gap-[2px] border-b border-border"
          role="list"
          aria-label={`${title}, by day`}
        >
          {data.map((d, i) => (
            <li
              key={d.label}
              className="group relative flex h-full flex-1 items-end justify-center"
            >
              <button
                type="button"
                aria-label={`${d.label}: ${d.value} ${unit}`}
                className="flex h-full w-full items-end justify-center rounded outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <span
                  className="block w-full max-w-6 rounded-t-[4px] bg-neon-pink transition-opacity group-hover:opacity-80"
                  style={{ height: d.value ? `max(2px, ${(d.value / max) * 100}%)` : 0 }}
                />
              </button>
              {i === peak && d.value > 0 && (
                <span
                  className="pointer-events-none absolute text-xs font-semibold tabular-nums"
                  style={{ bottom: `calc(${(d.value / max) * 100}% + 4px)` }}
                >
                  {d.value}
                </span>
              )}
              <span
                role="tooltip"
                className="pointer-events-none absolute bottom-full z-10 mb-2 hidden rounded-lg border border-border bg-background px-2 py-1 text-xs whitespace-nowrap shadow-lg group-focus-within:block group-hover:block"
              >
                {d.label}: <strong className="tabular-nums">{d.value}</strong> {unit}
              </span>
            </li>
          ))}
        </ol>
      </div>
      <div className="mt-1 flex gap-[2px] text-[10px] text-muted-foreground" aria-hidden>
        {data.map((d, i) => (
          <span key={d.label} className="flex-1 text-center">
            {i % 2 === data.length % 2 ? "" : d.short}
          </span>
        ))}
      </div>

      <details className="mt-3 text-sm">
        <summary className="cursor-pointer text-muted-foreground">Show as table</summary>
        <table className="mt-2 w-full text-left">
          <thead className="text-muted-foreground">
            <tr>
              <th className="py-1 font-medium">Day</th>
              <th className="py-1 text-right font-medium">{unit}</th>
            </tr>
          </thead>
          <tbody>
            {data.map((d) => (
              <tr key={d.label} className="border-t border-border">
                <td className="py-1">{d.label}</td>
                <td className="py-1 text-right tabular-nums">{d.value}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}
