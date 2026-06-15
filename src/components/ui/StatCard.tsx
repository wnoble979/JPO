import React from 'react'
import { TrendingUp, TrendingDown } from 'lucide-react'

type BadgeVariant = 'warning' | 'danger' | 'success' | 'info'

interface StatCardProps {
  title: string
  value: React.ReactNode
  icon: React.ReactNode
  trend?: { value: number; label: string; positive: boolean }
  badge?: { text: string; variant: BadgeVariant }
  subtitle?: string
}

const BADGE_CLASSES: Record<BadgeVariant, string> = {
  warning: 'bg-gold-100 text-gold-700',
  danger: 'bg-red-50 text-red-600',
  success: 'bg-forest-100 text-forest-700',
  info: 'bg-blue-50 text-blue-600',
}

export default function StatCard({
  title,
  value,
  icon,
  trend,
  badge,
  subtitle,
}: StatCardProps) {
  return (
    <div className="bg-white border border-earth-200 rounded-xl shadow-sm border-l-4 border-l-gold-500 p-5 relative overflow-hidden">
      {/* Badge (top right) */}
      {badge && (
        <span
          className={`absolute top-3 right-3 inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${BADGE_CLASSES[badge.variant]}`}
        >
          {badge.text}
        </span>
      )}

      {/* Icon + title row */}
      <div className="flex items-start gap-3">
        <div className="bg-gold-50 rounded-lg p-2 flex-shrink-0">
          {icon}
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium text-earth-500 font-sans">{title}</p>

          {/* Value */}
          <p className="mt-1 font-display font-bold text-forest-900 text-3xl leading-tight">
            {value}
          </p>

          {/* Subtitle */}
          {subtitle && (
            <p className="mt-1 text-xs text-earth-500">{subtitle}</p>
          )}

          {/* Trend */}
          {trend && (
            <div className="flex items-center gap-1 mt-2">
              {trend.positive ? (
                <TrendingUp size={14} className="text-forest-500 flex-shrink-0" />
              ) : (
                <TrendingDown size={14} className="text-red-500 flex-shrink-0" />
              )}
              <span
                className={`text-xs font-medium ${
                  trend.positive ? 'text-forest-600' : 'text-red-500'
                }`}
              >
                {trend.positive ? '+' : ''}{trend.value}%
              </span>
              <span className="text-xs text-earth-400">{trend.label}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
