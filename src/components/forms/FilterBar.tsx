import React from 'react'

interface FilterBarProps {
  children: React.ReactNode
  onApply?: () => void
  onClear?: () => void
}

export default function FilterBar({ children, onApply, onClear }: FilterBarProps) {
  return (
    <div className="bg-white border border-earth-200 rounded-xl p-4 shadow-sm">
      <div className="flex flex-wrap items-end gap-3">
        {/* Filter controls slot */}
        <div className="flex flex-wrap gap-3 flex-1">{children}</div>

        {/* Action buttons */}
        <div className="flex items-center gap-2 flex-shrink-0">
          {onClear && (
            <button onClick={onClear} className="btn-ghost text-sm py-1.5">
              Clear
            </button>
          )}
          {onApply && (
            <button onClick={onApply} className="btn-primary text-sm py-1.5">
              Apply Filters
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
