/** Lista de acertos por grupo: o número em texto traz a informação, a barra só ilustra. */
export function ScoreBars({ items }: { items: { label: string; correct: number; total: number }[] }) {
  return (
    <ul className="mt-4 space-y-3">
      {items.map(({ label, correct, total }) => (
        <li key={label}>
          <div className="flex justify-between gap-4 text-sm">
            <span>{label}</span>
            <span className="tabular-nums">
              {correct}/{total}
            </span>
          </div>
          <div aria-hidden="true" className="bg-muted mt-1 h-2 overflow-hidden rounded-full">
            <div className="bg-primary h-full rounded-full" style={{ width: `${(correct / total) * 100}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}
