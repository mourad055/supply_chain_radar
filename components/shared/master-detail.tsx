"use client"

import { useEffect, useId, useRef } from "react"
import { cn } from "@/lib/utils"

export interface MasterDetailProps<T> {
  items: T[]
  getId: (item: T) => string | number
  selectedId: string | number | null
  onSelect: (item: T) => void
  renderItem: (item: T, selected: boolean) => React.ReactNode
  renderDetail: (item: T) => React.ReactNode
  loading?: boolean
  error?: string | null
  emptyTitle?: string
  emptyDescription?: string
  masterHeader?: React.ReactNode
  detailPlaceholder?: React.ReactNode
  className?: string
  /** Auto-sélectionne le premier élément si rien n’est sélectionné */
  autoSelectFirst?: boolean
}

/**
 * Layout ops : liste (master) + panneau détail.
 * États systématiques : skeleton → erreur → vide → liste → détail.
 */
export function MasterDetail<T>({
  items,
  getId,
  selectedId,
  onSelect,
  renderItem,
  renderDetail,
  loading = false,
  error = null,
  emptyTitle = "Aucun élément",
  emptyDescription,
  masterHeader,
  detailPlaceholder,
  className,
  autoSelectFirst = true,
}: MasterDetailProps<T>) {
  const listId = useId()
  const onSelectRef = useRef(onSelect)
  onSelectRef.current = onSelect
  const getIdRef = useRef(getId)
  getIdRef.current = getId

  const firstId = items.length > 0 ? getId(items[0]) : null
  const selectedStillValid =
    selectedId !== null &&
    items.some((item) => getId(item) === selectedId)

  useEffect(() => {
    if (!autoSelectFirst || loading || error || firstId === null) return
    if (selectedStillValid) return
    const first = items[0]
    if (first) onSelectRef.current(first)
    // items[0] via firstId — évite les boucles si onSelect n’est pas mémoïsé
    // eslint-disable-next-line react-hooks/exhaustive-deps -- firstId / selectedStillValid suffisent
  }, [autoSelectFirst, loading, error, firstId, selectedStillValid, items])

  const selected =
    selectedId === null
      ? null
      : (items.find((item) => getIdRef.current(item) === selectedId) ?? null)

  return (
    <div className={cn("scr-split", className)}>
      <aside className="scr-panel scr-panel--master" aria-labelledby={listId}>
        {masterHeader ? (
          <div
            id={listId}
            className="shrink-0 border-b border-border px-4 py-3"
          >
            {masterHeader}
          </div>
        ) : null}

        <div className="min-h-0 flex-1 overflow-y-auto">
          {loading ? (
            <ul className="space-y-2 p-3" aria-busy="true">
              {Array.from({ length: 5 }).map((_, i) => (
                <li
                  key={i}
                  className="h-16 animate-pulse rounded-lg bg-muted"
                />
              ))}
            </ul>
          ) : error ? (
            <div className="m-3 rounded-lg bg-danger/15 px-3 py-2 text-sm text-danger">
              {error}
            </div>
          ) : items.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-1 px-4 py-12 text-center">
              <p className="text-sm font-medium text-foreground">{emptyTitle}</p>
              {emptyDescription ? (
                <p className="max-w-xs text-xs text-muted-foreground">
                  {emptyDescription}
                </p>
              ) : null}
            </div>
          ) : (
            <ul className="p-2" role="listbox" aria-label="Liste">
              {items.map((item) => {
                const id = getId(item)
                const isSelected = id === selectedId
                return (
                  <li key={String(id)} role="option" aria-selected={isSelected}>
                    <button
                      type="button"
                      onClick={() => onSelect(item)}
                      className={cn(
                        "w-full rounded-lg px-3 py-2.5 text-left transition-colors",
                        isSelected
                          ? "bg-primary/10 ring-1 ring-primary/30"
                          : "hover:bg-muted"
                      )}
                    >
                      {renderItem(item, isSelected)}
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      </aside>

      <section className="scr-panel scr-panel--detail" aria-live="polite">
        {selected ? (
          renderDetail(selected)
        ) : (
          (detailPlaceholder ?? (
            <p className="text-sm text-muted-foreground">
              Sélectionnez un élément pour voir le détail.
            </p>
          ))
        )}
      </section>
    </div>
  )
}
