export interface StatStripItem {
  label: string;
  value: string | number;
  subtext: string;
  deltaPct?: number;
  valueClassName?: string;
}

interface StatStripProps {
  items: StatStripItem[];
  className?: string;
}

export function SummaryCard({ items, className = '' }: StatStripProps) {
  return (
    <div
      className={`grid grid-cols-1 divide-y divide-slate-200 border border-slate-200 bg-white sm:grid-cols-3 sm:divide-x sm:divide-y-0 ${className}`}
    >
      {items.map((item) => {
        const hasDelta = typeof item.deltaPct === 'number';
        const isPositive = (item.deltaPct ?? 0) >= 0;

        return (
          <div key={item.label} className="relative px-7 py-6">
            <span className="pointer-events-none absolute top-2 left-2 h-2.5 w-2.5 border-t border-l border-slate-300" />
            <span className="pointer-events-none absolute top-2 right-2 h-2.5 w-2.5 border-t border-r border-slate-300" />
            <span className="pointer-events-none absolute bottom-2 left-2 h-2.5 w-2.5 border-b border-l border-slate-300" />
            <span className="pointer-events-none absolute bottom-2 right-2 h-2.5 w-2.5 border-b border-r border-slate-300" />

            <p className="text-sm font-medium text-slate-900">{item.label}</p>

            <div className="mt-3 flex items-baseline gap-2">
              <span
                className={`font-mono text-4xl font-semibold tracking-tight tabular-nums ${
                  item.valueClassName ?? 'text-slate-950'
                }`}
              >
                {item.value}
              </span>

              {hasDelta && (
                <span
                  className={`inline-flex items-center gap-0.5 text-xs font-medium tabular-nums ${
                    isPositive ? 'text-emerald-600' : 'text-red-600'
                  }`}
                >
                  {isPositive ? '↗' : '↘'} {Math.abs(item.deltaPct!)}%
                </span>
              )}
            </div>

            <p className="mt-2 text-xs text-slate-400">{item.subtext}</p>
          </div>
        );
      })}
    </div>
  );
}