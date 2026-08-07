const PULSE = "animate-pulse rounded bg-border dark:bg-muted"

export function KPICardSkeleton() {
  return (
    <div className="rounded-xl bg-card p-6 ring-1 ring-border dark:bg-card dark:ring-border">
      <div className="flex items-start justify-between">
        <div className={`${PULSE} h-3 w-24`} />
        <div className={`${PULSE} size-9 rounded-lg`} />
      </div>
      <div className={`${PULSE} mt-3 h-10 w-16`} />
      <div className={`${PULSE} mt-2 h-3 w-20 bg-muted dark:bg-muted`} />
    </div>
  )
}

export function KPIGridSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
      {Array.from({ length: count }).map((_, i) => (
        <KPICardSkeleton key={i} />
      ))}
    </div>
  )
}

export function ChartSkeleton() {
  return (
    <div
      className={`${PULSE} h-[280px] w-full rounded-xl bg-muted dark:bg-muted`}
    />
  )
}

export function TableRowSkeleton({
  rows = 8,
  cols = 5,
}: {
  rows?: number
  cols?: number
}) {
  const proportions = [0.9, 0.7, 1, 0.5, 0.6]
  return (
    <>
      {Array.from({ length: rows }).map((_, ri) => (
        <tr key={ri} className="border-b border-border dark:border-border/50">
          {Array.from({ length: cols }).map((_, ci) => (
            <td key={ci} className="px-6 py-4">
              <div
                className={`${PULSE} h-4`}
                style={{ width: `${(proportions[ci % proportions.length] ?? 0.8) * 100}%` }}
              />
            </td>
          ))}
        </tr>
      ))}
    </>
  )
}

/** Alias legacy — grille de lignes pour pages type users */
export function TableSkeleton({ rows = 8 }: { rows?: number }) {
  return (
    <div className="overflow-hidden rounded-xl bg-card ring-1 ring-border dark:bg-card dark:ring-border">
      <table className="w-full">
        <tbody>
          <TableRowSkeleton rows={rows} cols={6} />
        </tbody>
      </table>
    </div>
  )
}

export function WarehouseCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-xl bg-card ring-1 ring-border dark:bg-card dark:ring-border">
      <div className="px-5 pb-3 pt-5">
        <div className="flex justify-between">
          <div className={`${PULSE} h-5 w-36`} />
          <div className={`${PULSE} h-6 w-20 rounded-full`} />
        </div>
      </div>
      <div className="px-5 pb-4">
        <div className={`${PULSE} mb-4 h-3 w-28`} />
        <div className={`${PULSE} h-2 w-full rounded-full`} />
        <div className="mt-4 grid grid-cols-2 gap-2 border-t border-border pt-4 dark:border-border">
          <div className={`${PULSE} h-14 rounded-lg`} />
          <div className={`${PULSE} h-14 rounded-lg`} />
        </div>
      </div>
    </div>
  )
}

export function WarehouseGridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: count }).map((_, i) => (
        <WarehouseCardSkeleton key={i} />
      ))}
    </div>
  )
}
