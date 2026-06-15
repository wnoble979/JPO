import React from 'react'

interface PageHeaderProps {
  title: string
  subtitle?: string
  actions?: React.ReactNode
}

export default function PageHeader({ title, subtitle, actions }: PageHeaderProps) {
  return (
    <div className="flex items-start justify-between gap-4 mb-6">
      <div>
        <h1
          className="font-display font-bold text-forest-900"
          style={{ fontSize: '28px', lineHeight: '1.2' }}
        >
          {title}
        </h1>
        {subtitle && (
          <p className="mt-1.5 text-earth-500 font-sans text-sm">{subtitle}</p>
        )}
      </div>
      {actions && (
        <div className="flex items-center gap-3 flex-shrink-0">{actions}</div>
      )}
    </div>
  )
}
