import React from 'react'

interface ContentCardProps {
  header?: React.ReactNode
  footer?: React.ReactNode
  children: React.ReactNode
  className?: string
}

export default function ContentCard({
  header,
  footer,
  children,
  className = '',
}: ContentCardProps) {
  return (
    <div className={`bg-white border border-earth-200 rounded-xl shadow-sm overflow-hidden ${className}`}>
      {header && (
        <div className="px-6 py-4 border-b border-earth-200">
          {header}
        </div>
      )}
      <div className="p-6">{children}</div>
      {footer && (
        <div className="px-6 py-4 border-t border-earth-200 bg-earth-50">
          {footer}
        </div>
      )}
    </div>
  )
}
