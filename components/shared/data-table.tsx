"use client"

import { useMemo, useState } from "react"
import { motion } from "framer-motion"
import { Inbox, Search } from "lucide-react"
import { cn } from "@/lib/utils"
import { TableRowSkeleton } from "@/components/shared/skeletons"

export interface DataTableColumn<T> {
  key: string
  header: string
  cell: (row: T) => React.ReactNode
  className?: string
  /** Masque la colonne en dessous du breakpoint (ex. mobile) */
  hideBelow?: "md" | "lg"
}

interface DataTableProps<T> {
  title: string
  count?: number
  columns: DataTableColumn<T>[]
  data: T[]
  loading?: boolean
  searchable?: boolean
  searchPlaceholder?: string
  searchFilter?: (row: T, query: string) => boolean
  actions?: React.ReactNode
  onRowClick?: (row: T) => void
  emptyMessage?: string
  getRowKey: (row: T) => string | number
  /** Largeur minimale du tableau pour scroll horizontal */
  tableMinWidth?: string
}

export function DataTable<T>({
  title,
  count,
  columns,
  data,
  loading = false,
  searchable = false,
  searchPlaceholder = "Rechercher…",
  searchFilter,
  actions,
  onRowClick,
  emptyMessage = "Aucune donnée à afficher.",
  getRowKey,
  tableMinWidth = "min-w-0 sm:min-w-[520px] lg:min-w-[600px]",
}: DataTableProps<T>) {
  const [query, setQuery] = useState("")

  const filtered = useMemo(() => {
    if (!searchable || !query.trim() || !searchFilter) return data
    const q = query.trim().toLowerCase()
    return data.filter((row) => searchFilter(row, q))
  }, [data, query, searchable, searchFilter])

  const displayCount = count ?? filtered.length

  return (
    <div className="overflow-hidden rounded-xl bg-white ring-1 ring-gray-100 dark:bg-gray-900 dark:ring-gray-800">
      <div className="flex flex-col gap-3 border-b border-gray-100 px-4 py-4 sm:px-6 sm:flex-row sm:items-center sm:justify-between dark:border-gray-800">
        <div className="flex items-center gap-2">
          <h3 className="text-base font-semibold text-gray-900 sm:text-lg dark:text-white">
            {title}
          </h3>
          <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs text-gray-600 dark:bg-gray-800 dark:text-gray-400">
            {displayCount}
          </span>
        </div>
        <div className="flex items-center gap-2">
          {searchable ? (
            <div className="relative w-full sm:w-64">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={searchPlaceholder}
                className="w-full rounded-lg border border-gray-200 bg-gray-50 py-2 pl-9 pr-3 text-sm text-gray-900 placeholder:text-gray-400 focus:border-transparent focus:ring-2 focus:ring-emerald-500 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
              />
            </div>
          ) : null}
          {actions}
        </div>
      </div>

      <div className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
        <table className={cn("w-full", tableMinWidth)}>
          <thead className="bg-gray-50 dark:bg-gray-800/50">
            <tr>
              {columns.map((col) => (
                <th
                  key={col.key}
                  className={cn(
                    "border-b border-gray-100 px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500 sm:px-6 dark:border-gray-800 dark:text-gray-400",
                    col.hideBelow === "md" && "hidden md:table-cell",
                    col.hideBelow === "lg" && "hidden lg:table-cell",
                    col.className
                  )}
                >
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <TableRowSkeleton cols={columns.length} rows={8} />
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="px-6 py-16">
                  <div className="flex flex-col items-center justify-center">
                    <Inbox className="h-10 w-10 text-gray-300 dark:text-gray-600" />
                    <p className="mt-3 text-sm text-gray-400">{emptyMessage}</p>
                  </div>
                </td>
              </tr>
            ) : (
              filtered.map((row, index) => (
                <motion.tr
                  key={getRowKey(row)}
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.04 }}
                  onClick={onRowClick ? () => onRowClick(row) : undefined}
                  className={cn(
                    "border-b border-gray-50 transition-colors duration-100 dark:border-gray-800/50",
                    onRowClick &&
                      "cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800/50"
                  )}
                >
                  {columns.map((col) => (
                    <td
                      key={col.key}
                      className={cn(
                        "px-4 py-4 text-sm text-gray-700 sm:px-6 dark:text-gray-300",
                        col.hideBelow === "md" && "hidden md:table-cell",
                        col.hideBelow === "lg" && "hidden lg:table-cell",
                        col.className
                      )}
                    >
                      {col.cell(row)}
                    </td>
                  ))}
                </motion.tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
