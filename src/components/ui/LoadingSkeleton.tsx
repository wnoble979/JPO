import React from 'react'

interface SkeletonBlockProps {
  className?: string
}

export function SkeletonBlock({ className = '' }: SkeletonBlockProps) {
  return <div className={`skeleton rounded ${className}`} />
}

export function SkeletonCard() {
  return (
    <div className="bg-white border border-earth-200 rounded-xl shadow-sm border-l-4 border-l-gold-500 p-5">
      <div className="flex items-start gap-3">
        {/* Icon placeholder */}
        <SkeletonBlock className="w-10 h-10 rounded-lg flex-shrink-0" />
        <div className="flex-1 space-y-2">
          {/* Title */}
          <SkeletonBlock className="h-4 w-24" />
          {/* Value */}
          <SkeletonBlock className="h-8 w-32 mt-1" />
          {/* Trend */}
          <SkeletonBlock className="h-3 w-20" />
        </div>
      </div>
    </div>
  )
}

export function SkeletonRow() {
  return (
    <tr>
      {Array.from({ length: 5 }).map((_, i) => (
        <td key={i} className="px-4 py-3">
          <SkeletonBlock className="h-4 w-full" />
        </td>
      ))}
    </tr>
  )
}

interface SkeletonTableRowsProps {
  count?: number
}

export function SkeletonTableRows({ count = 5 }: SkeletonTableRowsProps) {
  return (
    <>
      {Array.from({ length: count }).map((_, i) => (
        <SkeletonRow key={i} />
      ))}
    </>
  )
}
