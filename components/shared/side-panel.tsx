"use client"

import { AnimatePresence, motion } from "framer-motion"
import { X } from "lucide-react"
import { useMediaQuery } from "@/lib/hooks/useMediaQuery"
import { cn } from "@/lib/utils"

interface SidePanelProps {
  isOpen: boolean
  onClose: () => void
  title: string
  children: React.ReactNode
}

export function SidePanel({ isOpen, onClose, title, children }: SidePanelProps) {
  const isMobile = useMediaQuery("(max-width: 767px)")

  return (
    <AnimatePresence>
      {isOpen ? (
        <>
          <motion.div
            className="fixed inset-0 z-40 bg-black/20 backdrop-blur-sm dark:bg-black/40"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />
          <motion.aside
            className={cn(
              "fixed z-50 flex flex-col bg-white shadow-2xl dark:bg-gray-900",
              isMobile
                ? "inset-x-0 bottom-0 max-h-[85vh] w-full rounded-t-2xl"
                : "right-0 top-0 h-full w-full max-w-[480px]"
            )}
            initial={isMobile ? { y: "100%" } : { x: "100%" }}
            animate={isMobile ? { y: 0 } : { x: 0 }}
            exit={isMobile ? { y: "100%" } : { x: "100%" }}
            transition={{ type: "spring", damping: 30, stiffness: 300 }}
          >
            {isMobile ? (
              <div
                className="mx-auto mt-3 mb-2 h-1 w-10 shrink-0 rounded-full bg-gray-200 dark:bg-gray-700"
                aria-hidden
              />
            ) : null}
            <header className="flex items-center justify-between border-b border-gray-100 px-4 py-4 sm:px-6 dark:border-gray-800">
              <h2 className="text-base font-semibold text-gray-900 dark:text-white">
                {title}
              </h2>
              <button
                type="button"
                onClick={onClose}
                aria-label="Fermer"
                className="rounded-lg p-1.5 text-gray-500 transition-colors hover:bg-gray-100 dark:hover:bg-gray-800"
              >
                <X className="h-5 w-5" />
              </button>
            </header>
            <div className="flex-1 overflow-y-auto px-4 py-4 sm:px-6">
              {children}
            </div>
          </motion.aside>
        </>
      ) : null}
    </AnimatePresence>
  )
}
