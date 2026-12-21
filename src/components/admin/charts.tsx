/** Minimal, dependency-free charts for the admin: horizontal bars and a daily column chart. */

export function BarList({ items }: { items: { label: string; value: number; display: string }[] }) {
  const max = Math.max(1, ...items.map((i) => i.value));
  return (
    <ul className="space-y-2">
      {items.map((i) => (
        <li key={i.label} className="text-sm">
          <div className="flex justify-between gap-2">
            <span className="truncate">{i.label}</span>
            <span className="font-semibold tabular-nums">{i.display}</span>
          </div>
          <div className="mt-1 h-2 rounded-full bg-neutral-100">
            <div className="h-2 rounded-full bg-chilli" style={{ width: `${(i.value / max) * 100}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

export function DailyColumns({ days, format }: { days: { day: string; value: number }[]; format: (v: number) => string }) {
  const max = Math.max(1, ...days.map((d) => d.value));
  if (!days.length) return <p className="py-8 text-center text-sm text-neutral-500">No data for this period.</p>;
  return (
    <figure>
      <div className="flex h-48 items-end gap-1" role="img" aria-label="Daily totals">
        {days.map((d) => (
          <div key={d.day} className="group relative flex h-full flex-1 flex-col justify-end">
            <div className="min-h-px rounded-t bg-leaf transition-colors group-hover:bg-chilli" style={{ height: `${(d.value / max) * 100}%` }} />
            <span className="pointer-events-none absolute -top-7 left-1/2 hidden -translate-x-1/2 whitespace-nowrap rounded bg-neutral-900 px-1.5 py-0.5 text-xs text-white group-hover:block">
              {d.day.slice(5)}: {format(d.value)}
            </span>
          </div>
        ))}
      </div>
      <figcaption className="mt-1 flex justify-between text-xs text-neutral-500">
        <span>{days[0].day}</span>
        <span>{days[days.length - 1].day}</span>
      </figcaption>
      <table className="sr-only">
        <tbody>
          {days.map((d) => (
            <tr key={d.day}>
              <td>{d.day}</td>
              <td>{format(d.value)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}
